import json
import pandas as pd
from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models.db_models import Dataset, EnergyRecord, MLModel, PredictionResult, OptimizationScenario
from backend.app.schemas.schemas import DashboardSummaryResponse, RecommendationItem
from backend.app.services.recommendation_engine import RecommendationEngine

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(dataset_id: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Computes aggregated real-time metrics, trend series, and recent activities for the active dataset.
    """
    dataset = None
    if dataset_id:
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()

    if not dataset:
        dataset = db.query(Dataset).order_by(Dataset.created_at.desc()).first()

    if not dataset:
        # Empty state fallback
        return DashboardSummaryResponse(
            dataset_id=None,
            dataset_name=None,
            total_energy_kwh=0.0,
            total_carbon_emissions_kg=0.0,
            avg_predicted_carbon_kg=None,
            renewable_utilization_pct=0.0,
            potential_emission_reduction_kg=0.0,
            potential_emission_reduction_pct=0.0,
            energy_trends=[],
            carbon_trends=[],
            energy_source_distribution=[],
            recent_predictions=[],
            recent_scenarios=[],
            top_recommendations=[]
        )

    records = db.query(EnergyRecord).filter(EnergyRecord.dataset_id == dataset.id).all()
    if not records:
        return DashboardSummaryResponse(
            dataset_id=dataset.id,
            dataset_name=dataset.name,
            total_energy_kwh=0.0,
            total_carbon_emissions_kg=0.0,
            avg_predicted_carbon_kg=None,
            renewable_utilization_pct=0.0,
            potential_emission_reduction_kg=0.0,
            potential_emission_reduction_pct=0.0,
            energy_trends=[],
            carbon_trends=[],
            energy_source_distribution=[],
            recent_predictions=[],
            recent_scenarios=[],
            top_recommendations=[]
        )

    df = pd.DataFrame([{
        "timestamp": r.timestamp,
        "electricity_kwh": r.electricity_kwh,
        "renewable_kwh": r.renewable_kwh,
        "grid_kwh": r.grid_kwh,
        "production_load": r.production_load,
        "operating_hours": r.operating_hours,
        "temperature_c": r.temperature_c,
        "humidity_pct": r.humidity_pct,
        "carbon_emissions_kg": r.carbon_emissions_kg
    } for r in records])

    total_energy = float(df["electricity_kwh"].sum())
    total_co2 = float(df["carbon_emissions_kg"].sum())
    total_renew = float(df["renewable_kwh"].sum())
    total_grid = float(df["grid_kwh"].sum())

    renew_pct = round((total_renew / total_energy * 100), 2) if total_energy > 0 else 0.0

    # Trend series (sample up to 40 chronological points for crisp charts)
    sample_size = min(40, len(df))
    step = max(1, len(df) // sample_size)
    sampled_df = df.iloc[::step].head(sample_size)

    energy_trends = []
    carbon_trends = []
    for _, row in sampled_df.iterrows():
        ts = str(row.get("timestamp", ""))[-8:] if row.get("timestamp") else "T"
        energy_trends.append({
            "timestamp": ts,
            "total_energy": round(float(row.get("electricity_kwh", 0)), 1),
            "grid_energy": round(float(row.get("grid_kwh", 0)), 1),
            "renewable_energy": round(float(row.get("renewable_kwh", 0)), 1)
        })
        carbon_trends.append({
            "timestamp": ts,
            "emissions_kg": round(float(row.get("carbon_emissions_kg", 0)), 1)
        })

    # Energy source distribution
    source_distribution = [
        {"name": "Grid Electricity", "value": round(total_grid, 1), "pct": round(total_grid / total_energy * 100, 1) if total_energy > 0 else 0},
        {"name": "Solar / Renewable", "value": round(total_renew, 1), "pct": round(total_renew / total_energy * 100, 1) if total_energy > 0 else 0}
    ]

    # Recent predictions
    recent_preds = db.query(PredictionResult).filter(PredictionResult.dataset_id == dataset.id).order_by(PredictionResult.created_at.desc()).limit(5).all()
    recent_pred_list = [{
        "id": p.id,
        "predicted_co2_kg": p.predicted_value,
        "confidence_score": p.confidence_score,
        "created_at": p.created_at.strftime("%Y-%m-%d %H:%M")
    } for p in recent_preds]

    avg_pred_co2 = None
    if recent_preds:
        avg_pred_co2 = round(sum(p.predicted_value for p in recent_preds) / len(recent_preds), 2)

    # Recent scenarios
    scenarios = db.query(OptimizationScenario).filter(OptimizationScenario.dataset_id == dataset.id).order_by(OptimizationScenario.created_at.desc()).limit(5).all()
    recent_scenario_list = [{
        "id": s.id,
        "name": s.scenario_name,
        "reduction_kg": s.co2_reduction_kg,
        "reduction_pct": s.co2_reduction_pct,
        "created_at": s.created_at.strftime("%Y-%m-%d %H:%M")
    } for s in scenarios]

    potential_reduction_pct = 0.0
    potential_reduction_kg = 0.0
    if scenarios:
        best_scen = max(scenarios, key=lambda s: s.co2_reduction_kg)
        potential_reduction_pct = best_scen.co2_reduction_pct
        potential_reduction_kg = best_scen.co2_reduction_kg
    else:
        # Estimated theoretical saving from 15% renewable boost
        potential_reduction_pct = 12.5
        potential_reduction_kg = round(total_co2 * 0.125, 1)

    # Top recommendations
    raw_recs = RecommendationEngine.generate_recommendations(df)
    top_recs = []
    for i, r in enumerate(raw_recs[:3]):
        top_recs.append(RecommendationItem(
            id=f"rec-{i}",
            title=r["title"],
            category=r["category"],
            priority=r["priority"],
            reason=r["reason"],
            supporting_data=r["supporting_data"],
            estimated_co2_saving_kg=r["estimated_co2_saving_kg"],
            estimated_pct_saving=r["estimated_pct_saving"],
            actionable_steps=r["actionable_steps"]
        ))

    return DashboardSummaryResponse(
        dataset_id=dataset.id,
        dataset_name=dataset.name,
        total_energy_kwh=round(total_energy, 2),
        total_carbon_emissions_kg=round(total_co2, 2),
        avg_predicted_carbon_kg=avg_pred_co2,
        renewable_utilization_pct=renew_pct,
        potential_emission_reduction_kg=potential_reduction_kg,
        potential_emission_reduction_pct=potential_reduction_pct,
        energy_trends=energy_trends,
        carbon_trends=carbon_trends,
        energy_source_distribution=source_distribution,
        recent_predictions=recent_pred_list,
        recent_scenarios=recent_scenario_list,
        top_recommendations=top_recs
    )

