# Intelligent Carbon Optimization Platform (ICOP)

**ICOP** is a complete, production-grade, full-stack environmental analytics web application that monitors industrial energy consumption, predicts future carbon emissions using machine learning regression models, evaluates alternative operational scenarios, and generates data-driven decarbonization recommendations.

---

## 1. Technology Stack

### Frontend
- **Framework**: React.js 18 with Vite 5 & TypeScript
- **Styling**: Tailwind CSS (Professional emerald/green, white, and slate theme)
- **Visualizations**: Recharts (Interactive dual-axis line charts, pie charts, and comparative bar charts)
- **Icons**: Lucide React
- **API Client**: Axios with REST endpoint bindings and active dataset context
- **Routing**: React Router v6

### Backend
- **Framework**: Python 3.13, FastAPI & Uvicorn
- **Validation**: Pydantic v2 schemas
- **Database ORM**: SQLAlchemy 2.0 with SQLite persistent storage
- **Reporting Engine**: ReportLab (Official PDF compilation) and Python standard CSV exporter

### Machine Learning & Data Processing
- **Libraries**: Scikit-Learn, Pandas, NumPy, Joblib
- **Algorithms**:
  1. **Linear Regression**
  2. **Random Forest Regressor**
  3. **Gradient Boosting Regressor**
- **Evaluation Metrics**: Mean Absolute Error (MAE), Mean Squared Error (MSE), Root Mean Squared Error (RMSE), and Coefficient of Determination (R² Score) evaluated on held-out chronological test sets without lookahead data leakage.

---

## 2. System Architecture & Directory Structure

```
ML_project/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── dashboard.py         # Real-time aggregated metrics & telemetry trends
│   │   │   ├── datasets.py          # CSV ingestion, validation, column mapping, demo seeding
│   │   │   ├── preprocessing.py    # Missing imputation, outlier clipping, scaling
│   │   │   ├── ml.py                # ML training, evaluation, inference, and persistence
│   │   │   ├── optimization.py      # Alternative scenario modeling & difference calculation
│   │   │   ├── recommendations.py   # Data-driven decarbonization recommendations
│   │   │   └── reports.py           # Report generation, PDF & CSV downloads
│   │   ├── config.py                # File paths, emission factors, thresholds
│   │   ├── database/
│   │   │   └── session.py           # SQLite connection engine & session factory
│   │   ├── ml/
│   │   │   ├── predictor.py         # Near-term forecasting & feature contributions
│   │   │   └── trainer.py           # Model training, test metrics, Joblib serialization
│   │   ├── models/
│   │   │   └── db_models.py         # 8 SQLAlchemy relational database tables
│   │   ├── optimization/
│   │   │   └── optimizer.py         # Comparative scenario calculation engine
│   │   ├── preprocessing/
│   │   │   └── preprocessor.py      # IQR winsorization, imputation, chronological split
│   │   ├── sample_data/
│   │   │   ├── generator.py         # Realistic telemetry generator with diurnal cycles
│   │   │   └── sample_energy_data.csv
│   │   ├── schemas/
│   │   │   └── schemas.py           # Pydantic request and response schemas
│   │   ├── services/
│   │   │   ├── recommendation_engine.py  # Evidence-based telemetry rules
│   │   │   └── report_service.py    # ReportLab PDF & CSV builders
│   │   ├── utils/
│   │   │   ├── emission_factors.py  # Regional emission factor multipliers
│   │   │   └── metrics.py           # MAE, MSE, RMSE, R² calculation
│   │   └── main.py                  # FastAPI application entry point
│   ├── data/
│   │   ├── icop.db                  # SQLite persistent database
│   │   ├── models_storage/          # Serialized .joblib trained models
│   │   ├── reports/                 # Compiled PDF and CSV reports
│   │   └── uploads/                 # Ingested telemetry CSV datasets
│   ├── init_db.py                   # Database schema creation & demo seeding script
│   └── test_api.py                  # Comprehensive end-to-end integration test suite
├── src/
│   ├── components/
│   │   ├── ChartCard.tsx            # Responsive chart container
│   │   ├── Header.tsx               # Header with dataset selector & live status
│   │   ├── KPICard.tsx              # Elevated KPI metric cards with trends
│   │   ├── MainLayout.tsx           # Application layout wrapper
│   │   ├── RecommendationCard.tsx   # Actionable strategy cards with evidence
│   │   └── Sidebar.tsx              # Sidebar navigation with active indicators
│   ├── context/
│   │   └── DatasetContext.tsx       # Global active dataset React context
│   ├── pages/
│   │   ├── Dashboard.tsx            # Central overview with real-time telemetry
│   │   ├── DataIngestion.tsx        # CSV upload, column mapping & dataset preview
│   │   ├── DataPreprocessing.tsx    # Imputation, outlier handling, train/test split
│   │   ├── MLPrediction.tsx         # Algorithm benchmark & interactive forecasting
│   │   ├── Optimization.tsx         # What-if scenario analysis & savings calculation
│   │   ├── Recommendations.tsx      # Filterable decarbonization roadmaps
│   │   ├── Reports.tsx              # Executive audit report generator & PDF download
│   │   └── Settings.tsx             # Emission factor configuration & methodology
│   ├── services/
│   │   └── api.ts                   # Axios REST API client
│   ├── types.ts                     # TypeScript interfaces
│   ├── App.tsx                      # React router configuration
│   └── main.tsx
├── package.json
├── requirements.txt
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 3. Database Design

ICOP employs SQLite (or PostgreSQL-ready SQLAlchemy ORM) with 8 normalized relational tables:

1. **`datasets`**: Tracks uploaded CSV files, schema metadata, row counts, column mappings, and emission factors.
2. **`energy_records`**: Stores individual telemetry readings (electricity, renewable solar, grid draw, production load, operating hours, temperature, humidity, and carbon emissions).
3. **`preprocessed_data_metadata`**: Persists data transformation logs, imputation methods, duplicate counts, treated outliers, and train/test shapes.
4. **`ml_models`**: Stores model evaluation metrics ($R^2$, RMSE, MSE, MAE), algorithm keys, feature importances, and serialized `.joblib` file paths.
5. **`prediction_results`**: Historical point predictions, confidence intervals, risk levels, and input feature logs.
6. **`optimization_scenarios`**: Baseline vs alternative operational scenarios (renewable percentage, grid reduction, avoided emissions).
7. **`recommendations`**: Tailored engineering recommendations linked to telemetry evidence.
8. **`reports`**: Formally compiled audits with links to downloadable `.pdf` and `.csv` files.

---

## 4. Carbon Emission Calculation Methodology

Carbon emissions are calculated using international standards (IPCC / CEA):

$$\text{Carbon Emissions (kg CO}_2\text{e)} = \left(\text{Grid Electricity (kWh)} \times \text{EF}_{\text{grid}}\right) + \left(\text{Renewable Solar (kWh)} \times \text{EF}_{\text{renewable}}\right)$$

Where:
- $\text{EF}_{\text{grid}}$ default is **0.82 kg CO₂e/kWh** (India CEA Central Grid Baseline, configurable in Settings).
- $\text{EF}_{\text{renewable}}$ default is **0.041 kg CO₂e/kWh** (Lifecycle solar photovoltaic emission factor).
- The platform clearly distinguishes direct emission calculations from machine learning predictive forecasts.

---

## 5. Machine Learning Regression Models

Three regression algorithms are trained and compared side by side on held-out chronological test sets (80% train / 20% test) to prevent time-series lookahead leakage:

1. **Linear Regression**: Transparent baseline capturing direct linear relationships between power draw, production load, and emissions.
2. **Random Forest Regressor**: Non-linear ensemble model capturing complex diurnal and operational interactions with 100 decision trees.
3. **Gradient Boosting Regressor**: High-precision boosted regression model optimizing squared error residuals.

Evaluation metrics are computed strictly on the held-out test split:
- **MAE**: Mean Absolute Error ($\text{kg CO}_2\text{e}$)
- **MSE**: Mean Squared Error
- **RMSE**: Root Mean Squared Error ($\text{kg CO}_2\text{e}$)
- **R² Score**: Coefficient of determination ($0.0 \to 1.0$)

---

## 6. How to Run the Application

### Prerequisites
- **Python**: 3.10+ (tested on Python 3.13)
- **Node.js**: v18+ (tested on Node v24)
- **npm**

### Step 1: Initialize Database & Seed Benchmark Telemetry
In your terminal, run:

```bash
python backend/init_db.py
```

This creates the database tables and seeds 1,080 rows of benchmark telemetry (`demo-benchmark-dataset-01`).

### Step 2: Start the FastAPI Backend
Run the backend server independently on port 8000:

```bash
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

The API will be available at:
- **API Base URL**: `http://127.0.0.1:8000/api`
- **Interactive OpenAPI Docs**: `http://127.0.0.1:8000/docs`
- **Health Check**: `http://127.0.0.1:8000/api/health`

### Step 3: Start the Frontend (Vite Development Server)
In a separate terminal, run:

```bash
npm run dev
```

The frontend will start at:
- **Web UI**: `http://localhost:5173`
- (API requests to `/api` are automatically proxied to `http://127.0.0.1:8000`)

### Optional: Production Build
To create a production build of the frontend:

```bash
npm run build
```

When `dist/` is present, the FastAPI server can also serve the compiled frontend directly at `http://127.0.0.1:8000`!

---

## 7. Running Verification & Integration Tests

To run the automated backend test suite (testing all 8 modules, ML model training, evaluation metrics, scenario calculations, and PDF generation):

```bash
python backend/test_api.py
```

Expected output:
```
=== TEST 1: Dashboard Summary ===
Total Energy: 528,232.12 kWh | Total Carbon: 384,433.82 kg | Renewable: 13.27%

=== TEST 2: Preprocessing Pipeline ===
Train rows: 864 | Test rows: 216 | Outliers detected: 1

=== TEST 3: Training & Comparing ML Models ===
Best Model: Linear Regression
 - Linear Regression: R2=0.9993, RMSE=4.31, MAE=3.32
 - Random Forest Regressor: R2=0.9990, RMSE=5.15, MAE=3.65
 - Gradient Boosting Regressor: R2=0.9992, RMSE=4.66, MAE=3.35

=== TEST 4: Making ML Prediction ===
Predicted CO2: 398.75 kg | Confidence: 99.3% | Risk: Low

=== TEST 5: Optimization Scenario ===
Baseline CO2: 350.42 kg -> Optimized CO2: 239.19 kg | Reduction: 111.23 kg (31.74%)

=== TEST 6: Intelligent Recommendations ===
Recommendations generated: 4

=== TEST 7: Generating Executive Report (PDF & CSV) ===
PDF Download URL: /api/reports/download/icop_report_full_summary_...pdf
CSV Download URL: /api/reports/download/icop_data_full_summary_...csv

>>> ALL BACKEND TESTS PASSED WITH 100% SUCCESS! <<<
```
