import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database.session import Base

def generate_uuid():
    return str(uuid.uuid4())

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    filename = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    row_count = Column(Integer, default=0)
    column_count = Column(Integer, default=0)
    columns_json = Column(Text, nullable=False, default="[]")
    column_mapping_json = Column(Text, nullable=False, default="{}")
    file_path = Column(String(512), nullable=False)
    is_demo = Column(Boolean, default=False)
    has_labels = Column(Boolean, default=False)
    emission_factor_used = Column(Float, default=0.82)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    records = relationship("EnergyRecord", back_populates="dataset", cascade="all, delete-orphan")
    preprocessed_meta = relationship("PreprocessedDataMetadata", back_populates="dataset", cascade="all, delete-orphan")
    ml_models = relationship("MLModel", back_populates="dataset", cascade="all, delete-orphan")
    prediction_results = relationship("PredictionResult", back_populates="dataset", cascade="all, delete-orphan")
    scenarios = relationship("OptimizationScenario", back_populates="dataset", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="dataset", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="dataset", cascade="all, delete-orphan")

class EnergyRecord(Base):
    __tablename__ = "energy_records"

    id = Column(Integer, primary_key=True, autoincrement=True)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(String(64), nullable=True, index=True)
    electricity_kwh = Column(Float, nullable=False)
    renewable_kwh = Column(Float, default=0.0)
    grid_kwh = Column(Float, default=0.0)
    production_load = Column(Float, default=0.0)
    operating_hours = Column(Float, default=0.0)
    temperature_c = Column(Float, default=25.0)
    humidity_pct = Column(Float, default=50.0)
    carbon_emissions_kg = Column(Float, nullable=False)
    is_emission_calculated = Column(Boolean, default=True)

    dataset = relationship("Dataset", back_populates="records")

class PreprocessedDataMetadata(Base):
    __tablename__ = "preprocessed_data_metadata"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False, index=True)
    missing_values_handled = Column(String(64), default="median_imputation")
    duplicates_removed = Column(Integer, default=0)
    outliers_detected = Column(Integer, default=0)
    outlier_treatment = Column(String(64), default="IQR_clipping")
    train_rows = Column(Integer, default=0)
    test_rows = Column(Integer, default=0)
    feature_columns_json = Column(Text, default="[]")
    target_column = Column(String(64), default="carbon_emissions_kg")
    normalization_applied = Column(String(64), default="StandardScaler")
    summary_before_json = Column(Text, default="{}")
    summary_after_json = Column(Text, default="{}")
    split_method = Column(String(64), default="chronological_80_20")
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="preprocessed_meta")
    ml_models = relationship("MLModel", back_populates="preprocessed_meta")

class MLModel(Base):
    __tablename__ = "ml_models"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False, index=True)
    preprocessed_id = Column(String(36), ForeignKey("preprocessed_data_metadata.id", ondelete="SET NULL"), nullable=True)
    model_name = Column(String(128), nullable=False)
    algorithm_key = Column(String(64), nullable=False)  # linear_regression, random_forest, gradient_boosting
    target_column = Column(String(64), default="carbon_emissions_kg")
    feature_columns_json = Column(Text, default="[]")
    hyperparameters_json = Column(Text, default="{}")
    mae = Column(Float, nullable=False)
    mse = Column(Float, nullable=False)
    rmse = Column(Float, nullable=False)
    r2_score = Column(Float, nullable=False)
    feature_importances_json = Column(Text, default="{}")
    test_actuals_preds_json = Column(Text, default="[]")  # Sample of test actual vs predicted
    model_file_path = Column(String(512), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="ml_models")
    preprocessed_meta = relationship("PreprocessedDataMetadata", back_populates="ml_models")
    predictions = relationship("PredictionResult", back_populates="model", cascade="all, delete-orphan")

class PredictionResult(Base):
    __tablename__ = "prediction_results"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    model_id = Column(String(36), ForeignKey("ml_models.id", ondelete="CASCADE"), nullable=False, index=True)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=True)
    input_features_json = Column(Text, nullable=False)
    predicted_value = Column(Float, nullable=False)
    confidence_score = Column(Float, default=95.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    model = relationship("MLModel", back_populates="predictions")
    dataset = relationship("Dataset", back_populates="prediction_results")

class OptimizationScenario(Base):
    __tablename__ = "optimization_scenarios"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=True)
    scenario_name = Column(String(128), nullable=False)
    baseline_energy_kwh = Column(Float, nullable=False)
    scenario_energy_kwh = Column(Float, nullable=False)
    baseline_renewable_pct = Column(Float, nullable=False)
    scenario_renewable_pct = Column(Float, nullable=False)
    baseline_grid_kwh = Column(Float, nullable=False)
    scenario_grid_kwh = Column(Float, nullable=False)
    baseline_production_load = Column(Float, nullable=False)
    scenario_production_load = Column(Float, nullable=False)
    baseline_co2_kg = Column(Float, nullable=False)
    scenario_co2_kg = Column(Float, nullable=False)
    co2_reduction_kg = Column(Float, nullable=False)
    co2_reduction_pct = Column(Float, nullable=False)
    energy_difference_kwh = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="scenarios")
    recommendations = relationship("Recommendation", back_populates="scenario")

class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=True)
    scenario_id = Column(String(36), ForeignKey("optimization_scenarios.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    category = Column(String(64), nullable=False)
    priority = Column(String(32), nullable=False)  # High, Medium, Low
    reason = Column(Text, nullable=False)
    supporting_data = Column(Text, nullable=False)
    estimated_co2_saving_kg = Column(Float, default=0.0)
    estimated_pct_saving = Column(Float, default=0.0)
    actionable_steps_json = Column(Text, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="recommendations")
    scenario = relationship("OptimizationScenario", back_populates="recommendations")

class Report(Base):
    __tablename__ = "reports"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    report_type = Column(String(64), nullable=False)
    title = Column(String(255), nullable=False)
    summary_content = Column(Text, nullable=False)
    file_path_pdf = Column(String(512), nullable=True)
    file_path_csv = Column(String(512), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="reports")

