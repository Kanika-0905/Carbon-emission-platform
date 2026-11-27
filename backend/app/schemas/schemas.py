from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field
from datetime import datetime

# ==================== DATASET SCHEMAS ====================

class ColumnMapping(BaseModel):
    timestamp: Optional[str] = None
    electricity_kwh: str = "electricity_kwh"
    renewable_kwh: Optional[str] = None
    grid_kwh: Optional[str] = None
    production_load: Optional[str] = None
    operating_hours: Optional[str] = None
    temperature_c: Optional[str] = None
    humidity_pct: Optional[str] = None
    carbon_emissions_kg: Optional[str] = None

class ManualEnergyEntry(BaseModel):
    dataset_name: Optional[str] = "Manual Ingestion"
    timestamp: Optional[str] = None
    electricity_kwh: float = Field(..., gt=0, description="Total electricity in kWh")
    renewable_kwh: float = Field(0.0, ge=0, description="Renewable energy in kWh")
    grid_kwh: Optional[float] = Field(None, ge=0)
    production_load: float = Field(50.0, ge=0)
    operating_hours: float = Field(8.0, ge=0, le=24)
    temperature_c: float = Field(25.0)
    humidity_pct: float = Field(50.0, ge=0, le=100)
    carbon_emissions_kg: Optional[float] = Field(None, ge=0)
    emission_factor: float = Field(0.82, gt=0)

class DatasetSummary(BaseModel):
    id: str
    name: str
    filename: str
    description: Optional[str] = None
    row_count: int
    column_count: int
    columns: List[str]
    column_mapping: Dict[str, str]
    is_demo: bool
    has_labels: bool
    emission_factor_used: float
    created_at: datetime

    class Config:
        from_attributes = True

class DatasetPreviewResponse(BaseModel):
    dataset_id: str
    name: str
    total_rows: int
    columns: List[str]
    missing_counts: Dict[str, int]
    dtypes: Dict[str, str]
    sample_rows: List[Dict[str, Any]]
    column_mapping: Dict[str, str]
    has_carbon_label: bool

# ==================== PREPROCESSING SCHEMAS ====================

class PreprocessRequest(BaseModel):
    dataset_id: str
    missing_strategy: str = Field("median", description="median, mean, drop, forward_fill")
    remove_duplicates: bool = True
    handle_outliers: bool = True
    outlier_method: str = Field("clip_iqr", description="clip_iqr, drop_iqr, zscore, none")
    selected_features: Optional[List[str]] = None
    target_column: str = "carbon_emissions_kg"
    normalization: str = Field("StandardScaler", description="StandardScaler, MinMaxScaler, none")
    test_size: float = Field(0.2, ge=0.05, le=0.5)
    split_method: str = Field("chronological", description="chronological or random")

class PreprocessResponse(BaseModel):
    preprocessed_id: str
    dataset_id: str
    missing_strategy: str
    duplicates_removed: int
    outliers_detected: int
    total_original_rows: int
    train_rows: int
    test_rows: int
    feature_columns: List[str]
    target_column: str
    normalization: str
    summary_before: Dict[str, Any]
    summary_after: Dict[str, Any]

# ==================== ML MODEL SCHEMAS ====================

class TrainModelsRequest(BaseModel):
    dataset_id: str
    preprocessed_id: Optional[str] = None
    algorithms: List[str] = Field(
        default=["linear_regression", "random_forest", "gradient_boosting"],
        description="Algorithms to train and compare"
    )
    feature_columns: Optional[List[str]] = None
    target_column: str = "carbon_emissions_kg"
    emission_factor: float = 0.82

class ModelMetric(BaseModel):
    mae: float
    mse: float
    rmse: float
    r2_score: float

class ModelEvaluationSummary(BaseModel):
    model_id: str
    model_name: str
    algorithm_key: str
    metrics: ModelMetric
    feature_importances: Dict[str, float]
    actual_vs_predicted: List[Dict[str, Any]]
    is_active: bool
    created_at: datetime

class TrainModelsResponse(BaseModel):
    dataset_id: str
    trained_models: List[ModelEvaluationSummary]
    best_model_name: str
    best_algorithm_key: str

class PredictRequest(BaseModel):
    model_id: Optional[str] = None
    dataset_id: Optional[str] = None
    electricity_kwh: float = Field(..., gt=0)
    renewable_kwh: float = Field(0.0, ge=0)
    grid_kwh: Optional[float] = None
    production_load: float = 50.0
    operating_hours: float = 8.0
    temperature_c: float = 25.0
    humidity_pct: float = 50.0
    previous_co2: Optional[float] = None

class PredictionOutput(BaseModel):
    prediction_id: str
    model_id: str
    model_name: str
    predicted_co2_kg: float
    confidence_score: float
    expected_change_pct: float
    risk_level: str
    hourly_projection: List[Dict[str, Any]]
    daily_projection: List[Dict[str, Any]]
    feature_contributions: List[Dict[str, Any]]

# ==================== OPTIMIZATION SCHEMAS ====================

class OptimizationScenarioRequest(BaseModel):
    dataset_id: Optional[str] = None
    scenario_name: str
    grid_electricity_kwh: float = Field(..., ge=0)
    renewable_pct: float = Field(..., ge=0, le=100)
    total_energy_kwh: float = Field(..., gt=0)
    production_load: float = Field(..., ge=0)
    notes: Optional[str] = None
    emission_factor_grid: float = 0.82
    emission_factor_renewable: float = 0.04

class ScenarioComparisonResponse(BaseModel):
    scenario_id: str
    scenario_name: str
    baseline: Dict[str, float]
    optimized: Dict[str, float]
    reduction: Dict[str, float]
    notes: Optional[str]
    created_at: datetime

# ==================== RECOMMENDATION SCHEMAS ====================

class RecommendationItem(BaseModel):
    id: str
    title: str
    category: str
    priority: str
    reason: str
    supporting_data: str
    estimated_co2_saving_kg: float
    estimated_pct_saving: float
    actionable_steps: List[str]

# ==================== REPORT SCHEMAS ====================

class GenerateReportRequest(BaseModel):
    dataset_id: str
    report_type: str = "full_summary"
    title: Optional[str] = None

class ReportResponse(BaseModel):
    id: str
    dataset_id: str
    report_type: str
    title: str
    summary_content: Dict[str, Any]
    download_pdf_url: Optional[str] = None
    download_csv_url: Optional[str] = None
    created_at: datetime

# ==================== DASHBOARD SCHEMAS ====================

class DashboardSummaryResponse(BaseModel):
    dataset_id: Optional[str]
    dataset_name: Optional[str]
    total_energy_kwh: float
    total_carbon_emissions_kg: float
    avg_predicted_carbon_kg: Optional[float]
    renewable_utilization_pct: float
    potential_emission_reduction_kg: float
    potential_emission_reduction_pct: float
    energy_trends: List[Dict[str, Any]]
    carbon_trends: List[Dict[str, Any]]
    energy_source_distribution: List[Dict[str, Any]]
    recent_predictions: List[Dict[str, Any]]
    recent_scenarios: List[Dict[str, Any]]
    top_recommendations: List[RecommendationItem]

