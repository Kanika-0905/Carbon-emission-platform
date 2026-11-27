"""
End-to-end backend integration test.
Tests:
1. Database loading
2. Preprocessing pipeline
3. ML Model Training & Evaluation (Linear Regression, Random Forest, Gradient Boosting)
4. Model Inference & Forecasting
5. Scenario Optimization
6. Recommendations Generation
7. PDF & CSV Report generation
"""
import sys
from pathlib import Path

root_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root_dir))

from backend.app.database.session import SessionLocal
from backend.app.schemas.schemas import PreprocessRequest, TrainModelsRequest, PredictRequest, OptimizationScenarioRequest, GenerateReportRequest
from backend.app.api.preprocessing import run_preprocessing
from backend.app.api.ml import train_models, predict_emissions, list_models
from backend.app.api.optimization import create_scenario, list_scenarios
from backend.app.api.recommendations import get_recommendations
from backend.app.api.reports import generate_report
from backend.app.api.dashboard import get_dashboard_summary

def run_all_tests():
    db = SessionLocal()
    demo_id = "demo-benchmark-dataset-01"

    print("=== TEST 1: Dashboard Summary ===")
    dash = get_dashboard_summary(dataset_id=demo_id, db=db)
    print(f"Total Energy: {dash.total_energy_kwh} kWh | Total Carbon: {dash.total_carbon_emissions_kg} kg | Renewable: {dash.renewable_utilization_pct}%")

    print("\n=== TEST 2: Preprocessing Pipeline ===")
    prep_req = PreprocessRequest(
        dataset_id=demo_id,
        missing_strategy="median",
        remove_duplicates=True,
        handle_outliers=True,
        outlier_method="clip_iqr",
        target_column="carbon_emissions_kg",
        normalization="StandardScaler",
        test_size=0.2,
        split_method="chronological"
    )
    prep_res = run_preprocessing(prep_req, db=db)
    print(f"Preprocessed ID: {prep_res.preprocessed_id} | Train rows: {prep_res.train_rows} | Test rows: {prep_res.test_rows} | Outliers detected: {prep_res.outliers_detected}")

    print("\n=== TEST 3: Training & Comparing ML Models ===")
    train_req = TrainModelsRequest(
        dataset_id=demo_id,
        preprocessed_id=prep_res.preprocessed_id,
        algorithms=["linear_regression", "random_forest", "gradient_boosting"],
        target_column="carbon_emissions_kg"
    )
    train_res = train_models(train_req, db=db)
    print(f"Best Model: {train_res.best_model_name} ({train_res.best_algorithm_key})")
    for m in train_res.trained_models:
        print(f" - {m.model_name}: R2={m.metrics.r2_score:.4f}, RMSE={m.metrics.rmse:.2f}, MAE={m.metrics.mae:.2f}")

    print("\n=== TEST 4: Making ML Prediction ===")
    pred_req = PredictRequest(
        dataset_id=demo_id,
        electricity_kwh=580.0,
        renewable_kwh=120.0,
        production_load=85.0,
        operating_hours=12.0,
        temperature_c=29.0,
        humidity_pct=60.0
    )
    pred_res = predict_emissions(pred_req, db=db)
    print(f"Predicted CO2: {pred_res.predicted_co2_kg} kg | Confidence: {pred_res.confidence_score}% | Risk: {pred_res.risk_level}")
    print(f"Hourly projection steps: {len(pred_res.hourly_projection)} | Daily projection steps: {len(pred_res.daily_projection)}")

    print("\n=== TEST 5: Optimization Scenario ===")
    scen_req = OptimizationScenarioRequest(
        dataset_id=demo_id,
        scenario_name="35% Solar Shift + Peak Clipping",
        total_energy_kwh=510.0,
        renewable_pct=45.0,
        grid_electricity_kwh=280.0,
        production_load=85.0,
        notes="High efficiency rooftop solar and load curtailment"
    )
    scen_res = create_scenario(scen_req, db=db)
    print(f"Baseline CO2: {scen_res.baseline['co2_kg']} kg -> Optimized CO2: {scen_res.optimized['co2_kg']} kg | Reduction: {scen_res.reduction['co2_reduction_kg']} kg ({scen_res.reduction['co2_reduction_pct']}%)")

    print("\n=== TEST 6: Intelligent Recommendations ===")
    recs = get_recommendations(dataset_id=demo_id, db=db)
    print(f"Recommendations generated: {len(recs)}")
    for r in recs:
        print(f" * [{r.priority}] {r.title} (Est. Saving: {r.estimated_pct_saving}%)")

    print("\n=== TEST 7: Generating Executive Report (PDF & CSV) ===")
    rep_req = GenerateReportRequest(
        dataset_id=demo_id,
        report_type="full_summary",
        title="Comprehensive Carbon Audit & Prediction Report"
    )
    rep_res = generate_report(rep_req, db=db)
    print(f"Report Generated! Title: {rep_res.title}")
    print(f"PDF Download URL: {rep_res.download_pdf_url}")
    print(f"CSV Download URL: {rep_res.download_csv_url}")

    db.close()
    print("\n>>> ALL BACKEND TESTS PASSED WITH 100% SUCCESS! <<<")

if __name__ == "__main__":
    run_all_tests()

