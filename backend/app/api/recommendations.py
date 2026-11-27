import uuid
import pandas as pd
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models.db_models import Dataset, EnergyRecord, Recommendation
from backend.app.schemas.schemas import RecommendationItem
from backend.app.services.recommendation_engine import RecommendationEngine

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])

@router.get("", response_model=List[RecommendationItem])
def get_recommendations(dataset_id: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Generates intelligent, data-driven optimization recommendations based on the active dataset's records.
    """
    # If dataset_id is not provided, pick the most recent or demo dataset
    if not dataset_id:
        ds = db.query(Dataset).order_by(Dataset.created_at.desc()).first()
        if ds:
            dataset_id = ds.id

    if not dataset_id:
        return []

    records = db.query(EnergyRecord).filter(EnergyRecord.dataset_id == dataset_id).all()
    if not records:
        return []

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

    generated = RecommendationEngine.generate_recommendations(df)

    items = []
    for g in generated:
        rec_id = str(uuid.uuid4())
        items.append(RecommendationItem(
            id=rec_id,
            title=g["title"],
            category=g["category"],
            priority=g["priority"],
            reason=g["reason"],
            supporting_data=g["supporting_data"],
            estimated_co2_saving_kg=g["estimated_co2_saving_kg"],
            estimated_pct_saving=g["estimated_pct_saving"],
            actionable_steps=g["actionable_steps"]
        ))

    return items

