import os
import json
import uuid
import pandas as pd
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models.db_models import Dataset, EnergyRecord, MLModel, PredictionResult, PreprocessedDataMetadata
from backend.app.schemas.schemas import (
    TrainModelsRequest, TrainModelsResponse, ModelEvaluationSummary,
    ModelMetric, PredictRequest, PredictionOutput
)
from backend.app.preprocessing.preprocessor import DataPreprocessor
from backend.app.ml.trainer import ModelTrainer, ALGORITHM_MAP
from backend.app.ml.predictor import ModelPredictor

router = APIRouter(prefix="/ml", tags=["Machine Learning"])

@router.post("/train", response_model=TrainModelsResponse)
def train_models(request: TrainModelsRequest, db: Session = Depends(get_db)):
    """
    Trains and compares Linear Regression, Random Forest, and Gradient Boosting Regressors.
    Evaluates real metrics on held-out test split and persists models using Joblib.
    """
    dataset = db.query(Dataset).filter(Dataset.id == request.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    records = db.query(EnergyRecord).filter(EnergyRecord.dataset_id == request.dataset_id).all()
    if len(records) < 20:
        raise HTTPException(status_code=400, detail="Insufficient records for model training (need at least 20 records).")

    raw_df = pd.DataFrame([{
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

    # Preprocess
    preprocessor = DataPreprocessor(
        missing_strategy="median",
        remove_duplicates=True,
        handle_outliers=True,
        outlier_method="clip_iqr",
        selected_features=request.feature_columns,
        target_column=request.target_column,
        normalization="StandardScaler",
        test_size=0.2,
        split_method="chronological"
    )
    train_df, test_df, meta = preprocessor.process(raw_df)

    trainer = ModelTrainer(
        feature_columns=meta["feature_columns"],
        target_column=request.target_column
    )

    algorithms_to_run = request.algorithms or ["linear_regression", "random_forest", "gradient_boosting"]
    trained_summaries = []
    best_model_name = ""
    best_algo_key = ""
    best_r2 = -float("inf")

    # Set existing models for this dataset to inactive
    db.query(MLModel).filter(MLModel.dataset_id == request.dataset_id).update({"is_active": False})

    for algo_key in algorithms_to_run:
        if algo_key not in ALGORITHM_MAP:
            continue

        model_id = str(uuid.uuid4())
        res = trainer.train_and_evaluate(
            algorithm_key=algo_key,
            train_df=train_df,
            test_df=test_df,
            model_id=model_id,
            scaler=preprocessor.scaler
        )

        now = datetime.utcnow()
        db_model = MLModel(
            id=model_id,
            dataset_id=dataset.id,
            preprocessed_id=request.preprocessed_id,
            model_name=res["model_name"],
            algorithm_key=res["algorithm_key"],
            target_column=request.target_column,
            feature_columns_json=json.dumps(meta["feature_columns"]),
            mae=res["metrics"]["mae"],
            mse=res["metrics"]["mse"],
            rmse=res["metrics"]["rmse"],
            r2_score=res["metrics"]["r2_score"],
            feature_importances_json=json.dumps(res["feature_importances"]),
            test_actuals_preds_json=json.dumps(res["actual_vs_predicted"]),
            model_file_path=res["model_file_path"],
            is_active=False,
            created_at=now
        )
        db.add(db_model)

        summary = ModelEvaluationSummary(
            model_id=model_id,
            model_name=res["model_name"],
            algorithm_key=res["algorithm_key"],
            metrics=ModelMetric(**res["metrics"]),
            feature_importances=res["feature_importances"],
            actual_vs_predicted=res["actual_vs_predicted"],
            is_active=False,
            created_at=now
        )
        trained_summaries.append(summary)

        if res["metrics"]["r2_score"] > best_r2:
            best_r2 = res["metrics"]["r2_score"]
            best_model_name = res["model_name"]
            best_algo_key = res["algorithm_key"]

    db.commit()

    # Mark best model as active
    best_db_model = db.query(MLModel).filter(MLModel.dataset_id == request.dataset_id, MLModel.algorithm_key == best_algo_key).order_by(MLModel.created_at.desc()).first()
    if best_db_model:
        best_db_model.is_active = True
        db.commit()
        for s in trained_summaries:
            if s.model_id == best_db_model.id:
                s.is_active = True

    return TrainModelsResponse(
        dataset_id=dataset.id,
        trained_models=trained_summaries,
        best_model_name=best_model_name,
        best_algorithm_key=best_algo_key
    )

@router.get("/models", response_model=List[ModelEvaluationSummary])
def list_models(dataset_id: Optional[str] = None, db: Session = Depends(get_db)):
    """Retrieves all trained models, optionally filtered by dataset."""
    query = db.query(MLModel)
    if dataset_id:
        query = query.filter(MLModel.dataset_id == dataset_id)
    models = query.order_by(MLModel.created_at.desc()).all()

    results = []
    for m in models:
        results.append(ModelEvaluationSummary(
            model_id=m.id,
            model_name=m.model_name,
            algorithm_key=m.algorithm_key,
            metrics=ModelMetric(mae=m.mae, mse=m.mse, rmse=m.rmse, r2_score=m.r2_score),
            feature_importances=json.loads(m.feature_importances_json or "{}"),
            actual_vs_predicted=json.loads(m.test_actuals_preds_json or "[]"),
            is_active=m.is_active,
            created_at=m.created_at
        ))
    return results

@router.post("/predict", response_model=PredictionOutput)
def predict_emissions(req: PredictRequest, db: Session = Depends(get_db)):
    """
    Predicts future carbon emissions using a trained model.
    Falls back to active dataset model or documented emission calculations.
    """
    model = None
    if req.model_id:
        model = db.query(MLModel).filter(MLModel.id == req.model_id).first()
    elif req.dataset_id:
        model = db.query(MLModel).filter(MLModel.dataset_id == req.dataset_id, MLModel.is_active == True).first()
        if not model:
            model = db.query(MLModel).filter(MLModel.dataset_id == req.dataset_id).order_by(MLModel.created_at.desc()).first()

    if not model:
        # Check any active model
        model = db.query(MLModel).filter(MLModel.is_active == True).first()
        if not model:
            model = db.query(MLModel).order_by(MLModel.created_at.desc()).first()

    if not model or not os.path.exists(model.model_file_path):
        raise HTTPException(
            status_code=400,
            detail="No trained machine learning model is available. Please train models on a dataset first."
        )

    model_package = ModelPredictor.load_model(model.model_file_path)

    features = {
        "electricity_kwh": req.electricity_kwh,
        "renewable_kwh": req.renewable_kwh,
        "grid_kwh": req.grid_kwh if req.grid_kwh is not None else max(0.0, req.electricity_kwh - req.renewable_kwh),
        "production_load": req.production_load,
        "operating_hours": req.operating_hours,
        "temperature_c": req.temperature_c,
        "humidity_pct": req.humidity_pct,
        "hour": 14,
        "day_of_week": 2,
        "is_weekend": 0
    }

    pred_res = ModelPredictor.predict(
        model_package=model_package,
        features=features,
        previous_co2=req.previous_co2
    )

    pred_id = str(uuid.uuid4())
    db_pred = PredictionResult(
        id=pred_id,
        model_id=model.id,
        dataset_id=model.dataset_id,
        input_features_json=json.dumps(features),
        predicted_value=pred_res["predicted_co2_kg"],
        confidence_score=pred_res["confidence_score"]
    )
    db.add(db_pred)
    db.commit()

    return PredictionOutput(
        prediction_id=pred_id,
        model_id=model.id,
        model_name=model.model_name,
        predicted_co2_kg=pred_res["predicted_co2_kg"],
        confidence_score=pred_res["confidence_score"],
        expected_change_pct=pred_res["expected_change_pct"],
        risk_level=pred_res["risk_level"],
        hourly_projection=pred_res["hourly_projection"],
        daily_projection=pred_res["daily_projection"],
        feature_contributions=pred_res["feature_contributions"]
    )
