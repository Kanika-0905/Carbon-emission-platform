import json
import uuid
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models.db_models import Dataset, EnergyRecord, PreprocessedDataMetadata
from backend.app.schemas.schemas import PreprocessRequest, PreprocessResponse
from backend.app.preprocessing.preprocessor import DataPreprocessor

router = APIRouter(prefix="/preprocessing", tags=["Data Preprocessing"])

@router.post("/run", response_model=PreprocessResponse)
def run_preprocessing(request: PreprocessRequest, db: Session = Depends(get_db)):
    """
    Executes end-to-end preprocessing pipeline on dataset records:
    imputation, deduplication, outlier clipping/filtering, normalization, and chronological split.
    """
    dataset = db.query(Dataset).filter(Dataset.id == request.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    records = db.query(EnergyRecord).filter(EnergyRecord.dataset_id == request.dataset_id).all()
    if not records:
        raise HTTPException(status_code=400, detail="Dataset has no associated energy records to preprocess.")

    data = [{
        "timestamp": r.timestamp,
        "electricity_kwh": r.electricity_kwh,
        "renewable_kwh": r.renewable_kwh,
        "grid_kwh": r.grid_kwh,
        "production_load": r.production_load,
        "operating_hours": r.operating_hours,
        "temperature_c": r.temperature_c,
        "humidity_pct": r.humidity_pct,
        "carbon_emissions_kg": r.carbon_emissions_kg
    } for r in records]

    df = pd.DataFrame(data)

    preprocessor = DataPreprocessor(
        missing_strategy=request.missing_strategy,
        remove_duplicates=request.remove_duplicates,
        handle_outliers=request.handle_outliers,
        outlier_method=request.outlier_method,
        selected_features=request.selected_features,
        target_column=request.target_column,
        normalization=request.normalization,
        test_size=request.test_size,
        split_method=request.split_method
    )

    try:
        train_df, test_df, meta = preprocessor.process(df)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Preprocessing failed: {str(e)}")

    preprocessed_id = str(uuid.uuid4())
    db_meta = PreprocessedDataMetadata(
        id=preprocessed_id,
        dataset_id=dataset.id,
        missing_values_handled=meta["missing_strategy"],
        duplicates_removed=meta["duplicates_removed"],
        outliers_detected=meta["outliers_detected"],
        outlier_treatment=request.outlier_method,
        train_rows=meta["train_rows"],
        test_rows=meta["test_rows"],
        feature_columns_json=json.dumps(meta["feature_columns"]),
        target_column=meta["target_column"],
        normalization_applied=meta["normalization"],
        summary_before_json=json.dumps(meta["summary_before"]),
        summary_after_json=json.dumps(meta["summary_after"]),
        split_method=meta["split_method"]
    )
    db.add(db_meta)
    db.commit()

    return PreprocessResponse(
        preprocessed_id=preprocessed_id,
        dataset_id=dataset.id,
        missing_strategy=meta["missing_strategy"],
        duplicates_removed=meta["duplicates_removed"],
        outliers_detected=meta["outliers_detected"],
        total_original_rows=meta["total_original_rows"],
        train_rows=meta["train_rows"],
        test_rows=meta["test_rows"],
        feature_columns=meta["feature_columns"],
        target_column=meta["target_column"],
        normalization=meta["normalization"],
        summary_before=meta["summary_before"],
        summary_after=meta["summary_after"]
    )

@router.get("/{dataset_id}/latest")
def get_latest_preprocessing(dataset_id: str, db: Session = Depends(get_db)):
    """Retrieves the latest preprocessing metadata for a dataset."""
    meta = db.query(PreprocessedDataMetadata).filter(
        PreprocessedDataMetadata.dataset_id == dataset_id
    ).order_by(PreprocessedDataMetadata.created_at.desc()).first()

    if not meta:
        return {"status": "none", "message": "No preprocessing has been run for this dataset yet."}

    return {
        "status": "ready",
        "preprocessed_id": meta.id,
        "dataset_id": meta.dataset_id,
        "missing_strategy": meta.missing_values_handled,
        "duplicates_removed": meta.duplicates_removed,
        "outliers_detected": meta.outliers_detected,
        "train_rows": meta.train_rows,
        "test_rows": meta.test_rows,
        "feature_columns": json.loads(meta.feature_columns_json),
        "target_column": meta.target_column,
        "normalization": meta.normalization_applied,
        "split_method": meta.split_method,
        "summary_before": json.loads(meta.summary_before_json),
        "summary_after": json.loads(meta.summary_after_json),
        "created_at": meta.created_at
    }

