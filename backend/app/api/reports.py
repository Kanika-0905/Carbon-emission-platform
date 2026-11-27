import os
import json
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from backend.app.config import REPORT_DIR
from backend.app.database.session import get_db
from backend.app.models.db_models import Dataset, EnergyRecord, MLModel, OptimizationScenario, Report
from backend.app.schemas.schemas import GenerateReportRequest, ReportResponse
from backend.app.services.report_service import ReportService
from backend.app.services.recommendation_engine import RecommendationEngine
import pandas as pd

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.post("/generate", response_model=ReportResponse)
def generate_report(req: GenerateReportRequest, db: Session = Depends(get_db)):
    """
    Generates comprehensive analysis reports with exportable PDF and CSV files.
    """
    dataset = db.query(Dataset).filter(Dataset.id == req.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    records = db.query(EnergyRecord).filter(EnergyRecord.dataset_id == req.dataset_id).all()
    if not records:
        raise HTTPException(status_code=400, detail="Dataset contains no energy records.")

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

    models = db.query(MLModel).filter(MLModel.dataset_id == req.dataset_id).all()
    scenarios = db.query(OptimizationScenario).filter(OptimizationScenario.dataset_id == req.dataset_id).all()

    report_id = str(uuid.uuid4())
    title = req.title or f"ICOP {req.report_type.replace('_', ' ').title()} Report - {dataset.name}"

    summary_content = {}
    csv_headers = []
    csv_rows = []
    pdf_sections = []

    # 1. Dataset Summary & Energy Consumption
    total_energy = float(df["electricity_kwh"].sum())
    total_co2 = float(df["carbon_emissions_kg"].sum())
    avg_energy = float(df["electricity_kwh"].mean())
    avg_co2 = float(df["carbon_emissions_kg"].mean())
    renew_pct = float(df["renewable_kwh"].sum() / total_energy * 100) if total_energy > 0 else 0.0

    summary_content = {
        "dataset_name": dataset.name,
        "total_records": len(df),
        "total_energy_kwh": round(total_energy, 2),
        "total_carbon_emissions_kg": round(total_co2, 2),
        "average_energy_kwh": round(avg_energy, 2),
        "average_carbon_kg": round(avg_co2, 2),
        "renewable_percentage": round(renew_pct, 2),
        "emission_factor_used": dataset.emission_factor_used
    }

    pdf_sections.append({
        "heading": "1. Executive Summary & Energy Telemetry",
        "text": f"This report assesses operational energy consumption and environmental emissions for dataset '{dataset.name}'. Total recorded consumption is {total_energy:,.1f} kWh, yielding {total_co2:,.1f} kg CO2e.",
        "table_data": [
            ["Metric", "Value", "Unit"],
            ["Total Energy", f"{total_energy:,.2f}", "kWh"],
            ["Total Carbon Emissions", f"{total_co2:,.2f}", "kg CO2e"],
            ["Average Interval Energy", f"{avg_energy:.2f}", "kWh"],
            ["Average Interval Carbon", f"{avg_co2:.2f}", "kg CO2e"],
            ["Renewable Utilization", f"{renew_pct:.1f}%", "%"]
        ]
    })

    # 2. Model Evaluation Section
    if models:
        model_rows = []
        for m in models:
            model_rows.append([m.model_name, f"{m.r2_score:.4f}", f"{m.rmse:.2f}", f"{m.mae:.2f}", "Active" if m.is_active else "Standby"])
        
        summary_content["models_evaluated"] = [{
            "model_name": m.model_name,
            "r2_score": m.r2_score,
            "rmse": m.rmse,
            "mae": m.mae,
            "is_active": m.is_active
        } for m in models]

        pdf_sections.append({
            "heading": "2. Machine Learning Predictive Model Evaluation",
            "text": "Models evaluated on held-out chronological test sets without data leakage.",
            "table_data": [["Model Algorithm", "R² Score", "RMSE (kg)", "MAE (kg)", "Status"]] + model_rows
        })

    # 3. Optimization Scenarios
    if scenarios:
        scenario_rows = []
        for s in scenarios:
            scenario_rows.append([s.scenario_name, f"{s.baseline_co2_kg:.1f}", f"{s.scenario_co2_kg:.1f}", f"{s.co2_reduction_kg:.1f}", f"{s.co2_reduction_pct:.1f}%"])
        
        pdf_sections.append({
            "heading": "3. Optimization Scenarios Comparison",
            "text": "Alternative operational scenarios evaluated against baseline facility operations.",
            "table_data": [["Scenario Name", "Baseline CO₂", "Optimized CO₂", "Reduction", "% Saved"]] + scenario_rows
        })

    # 4. Recommendations
    recs = RecommendationEngine.generate_recommendations(df)
    if recs:
        rec_rows = []
        for r in recs[:4]:
            rec_rows.append([r["title"], r["category"], r["priority"], f"{r['estimated_pct_saving']}%"])

        pdf_sections.append({
            "heading": "4. Key Actionable Recommendations",
            "text": "Prioritized evidence-based actions identified from energy and operational telemetry patterns.",
            "table_data": [["Recommendation", "Domain", "Priority", "Target Reduction"]] + rec_rows
        })

    # Build CSV export rows
    csv_headers = ["timestamp", "electricity_kwh", "renewable_kwh", "grid_kwh", "production_load", "carbon_emissions_kg"]
    for _, row in df.head(500).iterrows():
        csv_rows.append([
            str(row.get("timestamp", "")),
            row.get("electricity_kwh", 0),
            row.get("renewable_kwh", 0),
            row.get("grid_kwh", 0),
            row.get("production_load", 0),
            row.get("carbon_emissions_kg", 0)
        ])

    pdf_filename = ReportService.generate_pdf_report(
        filename_prefix=f"icop_report_{req.report_type}",
        title=title,
        sections=pdf_sections
    )

    csv_filename = ReportService.generate_csv_report(
        filename_prefix=f"icop_data_{req.report_type}",
        headers=csv_headers,
        rows=csv_rows
    )

    db_report = Report(
        id=report_id,
        dataset_id=dataset.id,
        report_type=req.report_type,
        title=title,
        summary_content=json.dumps(summary_content),
        file_path_pdf=pdf_filename,
        file_path_csv=csv_filename
    )
    db.add(db_report)
    db.commit()
    db.refresh(db_report)

    return ReportResponse(
        id=report_id,
        dataset_id=dataset.id,
        report_type=req.report_type,
        title=title,
        summary_content=summary_content,
        download_pdf_url=f"/api/reports/download/{pdf_filename}",
        download_csv_url=f"/api/reports/download/{csv_filename}",
        created_at=db_report.created_at
    )

@router.get("", response_model=List[ReportResponse])
def list_reports(dataset_id: Optional[str] = None, db: Session = Depends(get_db)):
    """Lists previously generated reports."""
    query = db.query(Report)
    if dataset_id:
        query = query.filter(Report.dataset_id == dataset_id)
    reports = query.order_by(Report.created_at.desc()).all()

    results = []
    for r in reports:
        results.append(ReportResponse(
            id=r.id,
            dataset_id=r.dataset_id,
            report_type=r.report_type,
            title=r.title,
            summary_content=json.loads(r.summary_content or "{}"),
            download_pdf_url=f"/api/reports/download/{r.file_path_pdf}" if r.file_path_pdf else None,
            download_csv_url=f"/api/reports/download/{r.file_path_csv}" if r.file_path_csv else None,
            created_at=r.created_at
        ))
    return results

@router.get("/download/{filename}")
def download_report_file(filename: str):
    """Serves the generated PDF or CSV file for download."""
    # Sanitize filename
    safe_name = os.path.basename(filename)
    file_path = os.path.join(REPORT_DIR, safe_name)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Requested report file does not exist.")

    media_type = "application/pdf" if filename.endswith(".pdf") else "text/csv"
    return FileResponse(file_path, media_type=media_type, filename=safe_name)
