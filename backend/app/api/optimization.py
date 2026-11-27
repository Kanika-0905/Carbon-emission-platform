import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models.db_models import Dataset, EnergyRecord, OptimizationScenario
from backend.app.schemas.schemas import OptimizationScenarioRequest, ScenarioComparisonResponse
from backend.app.optimization.optimizer import ScenarioOptimizer

router = APIRouter(prefix="/optimization", tags=["Energy Optimization"])

@router.post("/scenarios", response_model=ScenarioComparisonResponse)
def create_scenario(req: OptimizationScenarioRequest, db: Session = Depends(get_db)):
    """
    Computes a scenario comparison against historical baseline averages
    and persists the scenario in the database without altering original records.
    """
    # Fetch baseline from dataset if available, otherwise use defaults
    baseline_dict = {
        "electricity_kwh": 520.0,
        "renewable_pct": 20.0,
        "renewable_kwh": 104.0,
        "grid_kwh": 416.0,
        "production_load": 75.0
    }

    if req.dataset_id:
        records = db.query(EnergyRecord).filter(EnergyRecord.dataset_id == req.dataset_id).all()
        if records:
            avg_elec = sum(r.electricity_kwh for r in records) / len(records)
            avg_renew = sum(r.renewable_kwh for r in records) / len(records)
            avg_grid = sum(r.grid_kwh for r in records) / len(records)
            avg_prod = sum(r.production_load for r in records) / len(records)
            renew_pct = (avg_renew / avg_elec * 100) if avg_elec > 0 else 0.0

            baseline_dict = {
                "electricity_kwh": avg_elec,
                "renewable_pct": renew_pct,
                "renewable_kwh": avg_renew,
                "grid_kwh": avg_grid,
                "production_load": avg_prod
            }

    scenario_inputs = {
        "total_energy_kwh": req.total_energy_kwh,
        "renewable_pct": req.renewable_pct,
        "grid_electricity_kwh": req.grid_electricity_kwh,
        "production_load": req.production_load
    }

    res = ScenarioOptimizer.calculate_scenario(
        baseline_data=baseline_dict,
        scenario_inputs=scenario_inputs,
        grid_emission_factor=req.emission_factor_grid,
        renewable_emission_factor=req.emission_factor_renewable
    )

    scenario_id = str(uuid.uuid4())
    db_scenario = OptimizationScenario(
        id=scenario_id,
        dataset_id=req.dataset_id,
        scenario_name=req.scenario_name,
        baseline_energy_kwh=res["baseline"]["total_energy_kwh"],
        scenario_energy_kwh=res["scenario"]["total_energy_kwh"],
        baseline_renewable_pct=res["baseline"]["renewable_pct"],
        scenario_renewable_pct=res["scenario"]["renewable_pct"],
        baseline_grid_kwh=res["baseline"]["grid_kwh"],
        scenario_grid_kwh=res["scenario"]["grid_kwh"],
        baseline_production_load=res["baseline"]["production_load"],
        scenario_production_load=res["scenario"]["production_load"],
        baseline_co2_kg=res["baseline"]["co2_kg"],
        scenario_co2_kg=res["scenario"]["co2_kg"],
        co2_reduction_kg=res["reduction"]["co2_reduction_kg"],
        co2_reduction_pct=res["reduction"]["co2_reduction_pct"],
        energy_difference_kwh=res["reduction"]["energy_difference_kwh"],
        notes=req.notes
    )
    db.add(db_scenario)
    db.commit()
    db.refresh(db_scenario)

    return ScenarioComparisonResponse(
        scenario_id=scenario_id,
        scenario_name=req.scenario_name,
        baseline=res["baseline"],
        optimized=res["scenario"],
        reduction=res["reduction"],
        notes=req.notes,
        created_at=db_scenario.created_at
    )

@router.get("/scenarios", response_model=List[ScenarioComparisonResponse])
def list_scenarios(dataset_id: Optional[str] = None, db: Session = Depends(get_db)):
    """Lists saved optimization scenarios."""
    query = db.query(OptimizationScenario)
    if dataset_id:
        query = query.filter(OptimizationScenario.dataset_id == dataset_id)
    scenarios = query.order_by(OptimizationScenario.created_at.desc()).all()

    results = []
    for s in scenarios:
        results.append(ScenarioComparisonResponse(
            scenario_id=s.id,
            scenario_name=s.scenario_name,
            baseline={
                "total_energy_kwh": s.baseline_energy_kwh,
                "renewable_pct": s.baseline_renewable_pct,
                "grid_kwh": s.baseline_grid_kwh,
                "production_load": s.baseline_production_load,
                "co2_kg": s.baseline_co2_kg
            },
            optimized={
                "total_energy_kwh": s.scenario_energy_kwh,
                "renewable_pct": s.scenario_renewable_pct,
                "grid_kwh": s.scenario_grid_kwh,
                "production_load": s.scenario_production_load,
                "co2_kg": s.scenario_co2_kg
            },
            reduction={
                "co2_reduction_kg": s.co2_reduction_kg,
                "co2_reduction_pct": s.co2_reduction_pct,
                "energy_difference_kwh": s.energy_difference_kwh
            },
            notes=s.notes,
            created_at=s.created_at
        ))
    return results

@router.delete("/scenarios/{scenario_id}")
def delete_scenario(scenario_id: str, db: Session = Depends(get_db)):
    """Deletes an optimization scenario."""
    scenario = db.query(OptimizationScenario).filter(OptimizationScenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found.")
    db.delete(scenario)
    db.commit()
    return {"message": "Scenario deleted successfully."}
