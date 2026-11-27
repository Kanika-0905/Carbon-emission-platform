import os
import json
import uuid
import shutil
import pandas as pd
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session

from backend.app.config import UPLOAD_DIR, SAMPLE_DIR, ALLOWED_EXTENSIONS, MAX_FILE_SIZE_BYTES, DEFAULT_GRID_EMISSION_FACTOR
from backend.app.database.session import get_db
from backend.app.models.db_models import Dataset, EnergyRecord
from backend.app.schemas.schemas import DatasetSummary, DatasetPreviewResponse, ManualEnergyEntry
from backend.app.utils.emission_factors import calculate_carbon_emissions

router = APIRouter(prefix="/datasets", tags=["Datasets"])

def map_column_names(df_cols: List[str]) -> dict:
    """Smart heuristic mapping from uploaded column headers to canonical names."""
    mapping = {}
    lower_cols = {c.lower().strip().replace(" ", "_"): c for c in df_cols}

    aliases = {
        "timestamp": ["timestamp", "datetime", "date", "time", "date_time", "recorded_at"],
        "electricity_kwh": ["electricity_kwh", "electricity", "energy_kwh", "energy", "power_kwh", "consumption_kwh", "total_energy"],
        "renewable_kwh": ["renewable_kwh", "renewable_energy", "solar_kwh", "renewable", "solar_generation"],
        "grid_kwh": ["grid_kwh", "grid_electricity", "grid_usage", "grid"],
        "production_load": ["production_load", "load", "production", "units_produced", "capacity_utilization"],
        "operating_hours": ["operating_hours", "op_hours", "hours", "duration_hours"],
        "temperature_c": ["temperature_c", "temperature", "temp", "temp_c", "ambient_temp"],
        "humidity_pct": ["humidity_pct", "humidity", "rel_humidity", "humidity_percent"],
        "carbon_emissions_kg": ["carbon_emissions_kg", "carbon_emissions", "emissions_kg", "co2_kg", "co2e", "co2"]
    }

    for canonical, names in aliases.items():
        for n in names:
            if n in lower_cols:
                mapping[canonical] = lower_cols[n]
                break

    return mapping

@router.get("", response_model=List[DatasetSummary])
def list_datasets(db: Session = Depends(get_db)):
    """Lists all registered datasets with metadata."""
    datasets = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
    results = []
    for d in datasets:
        results.append(DatasetSummary(
            id=d.id,
            name=d.name,
            filename=d.filename,
            description=d.description,
            row_count=d.row_count,
            column_count=d.column_count,
            columns=json.loads(d.columns_json),
            column_mapping=json.loads(d.column_mapping_json),
            is_demo=d.is_demo,
            has_labels=d.has_labels,
            emission_factor_used=d.emission_factor_used,
            created_at=d.created_at
        ))
    return results

@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    dataset_name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    emission_factor: float = Form(DEFAULT_GRID_EMISSION_FACTOR),
    db: Session = Depends(get_db)
):
    """
    Validates, saves, and ingests a CSV dataset.
    Detects column mapping and calculates emissions if labels are missing.
    """
    filename = file.filename or "dataset.csv"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Invalid file type. Only CSV files (.csv) are accepted.")

    # Generate safe unique filename
    unique_id = str(uuid.uuid4())
    safe_filename = f"{unique_id}_{filename}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)

    # Save file contents with size check
    size = 0
    with open(file_path, "wb") as buffer:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_FILE_SIZE_BYTES:
                buffer.close()
                if os.path.exists(file_path):
                    os.remove(file_path)
                raise HTTPException(status_code=400, detail="File too large. Maximum size allowed is 25 MB.")
            buffer.write(chunk)

    try:
        df = pd.read_csv(file_path)
    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail=f"Malformed CSV file. Could not parse table: {str(e)}")

    if df.empty or len(df.columns) == 0:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")

    original_cols = list(df.columns)
    column_mapping = map_column_names(original_cols)

    # Check for energy consumption column
    if "electricity_kwh" not in column_mapping:
        num_cols = df.select_dtypes(include=['float64', 'int64']).columns
        if len(num_cols) > 0:
            column_mapping["electricity_kwh"] = num_cols[0]
        else:
            if os.path.exists(file_path):
                os.remove(file_path)
            raise HTTPException(status_code=400, detail="Dataset must contain at least one numerical energy consumption column.")

    has_labels = "carbon_emissions_kg" in column_mapping

    dataset_record = Dataset(
        id=unique_id,
        name=dataset_name or filename,
        filename=filename,
        description=description or f"Uploaded on {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
        row_count=len(df),
        column_count=len(df.columns),
        columns_json=json.dumps(original_cols),
        column_mapping_json=json.dumps(column_mapping),
        file_path=file_path,
        is_demo=False,
        has_labels=has_labels,
        emission_factor_used=emission_factor
    )
    db.add(dataset_record)

    # Populate EnergyRecord entries
    records = []
    for _, row in df.iterrows():
        elec = float(row[column_mapping["electricity_kwh"]]) if pd.notna(row.get(column_mapping.get("electricity_kwh", ""))) else 0.0
        renew = float(row[column_mapping["renewable_kwh"]]) if "renewable_kwh" in column_mapping and pd.notna(row.get(column_mapping["renewable_kwh"])) else 0.0
        grid = float(row[column_mapping["grid_kwh"]]) if "grid_kwh" in column_mapping and pd.notna(row.get(column_mapping["grid_kwh"])) else max(0.0, elec - renew)
        prod = float(row[column_mapping["production_load"]]) if "production_load" in column_mapping and pd.notna(row.get(column_mapping["production_load"])) else 50.0
        op_h = float(row[column_mapping["operating_hours"]]) if "operating_hours" in column_mapping and pd.notna(row.get(column_mapping["operating_hours"])) else 8.0
        temp = float(row[column_mapping["temperature_c"]]) if "temperature_c" in column_mapping and pd.notna(row.get(column_mapping["temperature_c"])) else 25.0
        hum = float(row[column_mapping["humidity_pct"]]) if "humidity_pct" in column_mapping and pd.notna(row.get(column_mapping["humidity_pct"])) else 50.0

        if has_labels and pd.notna(row.get(column_mapping["carbon_emissions_kg"])):
            co2 = float(row[column_mapping["carbon_emissions_kg"]])
            is_calc = False
        else:
            co2 = calculate_carbon_emissions(electricity_kwh=elec, renewable_kwh=renew, grid_emission_factor=emission_factor)
            is_calc = True

        ts = str(row[column_mapping["timestamp"]]) if "timestamp" in column_mapping and pd.notna(row.get(column_mapping["timestamp"])) else datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

        records.append(EnergyRecord(
            dataset_id=unique_id,
            timestamp=ts,
            electricity_kwh=round(elec, 2),
            renewable_kwh=round(renew, 2),
            grid_kwh=round(grid, 2),
            production_load=round(prod, 1),
            operating_hours=round(op_h, 1),
            temperature_c=round(temp, 1),
            humidity_pct=round(hum, 1),
            carbon_emissions_kg=round(co2, 2),
            is_emission_calculated=is_calc
        ))

    db.bulk_save_objects(records)
    db.commit()

    return {
        "message": "Dataset uploaded and ingested successfully.",
        "dataset_id": unique_id,
        "row_count": len(df),
        "columns": original_cols,
        "column_mapping": column_mapping,
        "has_labels": has_labels
    }

@router.post("/seed-demo")
def seed_demo_dataset(db: Session = Depends(get_db)):
    """Loads and registers the bundled benchmark sample energy dataset."""
    sample_file = SAMPLE_DIR / "sample_energy_data.csv"
    if not sample_file.exists():
        from backend.app.sample_data.generator import generate_sample_dataset
        df = generate_sample_dataset()
        df.to_csv(sample_file, index=False)
    else:
        df = pd.read_csv(sample_file)

    demo_id = "demo-benchmark-dataset-01"
    existing = db.query(Dataset).filter(Dataset.id == demo_id).first()
    if existing:
        return {"message": "Demo benchmark dataset is already loaded.", "dataset_id": demo_id}

    dest_file = os.path.join(UPLOAD_DIR, "demo_sample_energy_data.csv")
    shutil.copyfile(str(sample_file), dest_file)

    column_mapping = {
        "timestamp": "timestamp",
        "electricity_kwh": "electricity_kwh",
        "renewable_kwh": "renewable_kwh",
        "grid_kwh": "grid_kwh",
        "production_load": "production_load",
        "operating_hours": "operating_hours",
        "temperature_c": "temperature_c",
        "humidity_pct": "humidity_pct",
        "carbon_emissions_kg": "carbon_emissions_kg"
    }

    dataset_record = Dataset(
        id=demo_id,
        name="Demo Industrial Facility Dataset",
        filename="sample_energy_data.csv",
        description="Standard 45-day high-resolution hourly energy & emissions telemetry dataset.",
        row_count=len(df),
        column_count=len(df.columns),
        columns_json=json.dumps(list(df.columns)),
        column_mapping_json=json.dumps(column_mapping),
        file_path=dest_file,
        is_demo=True,
        has_labels=True,
        emission_factor_used=0.82
    )
    db.add(dataset_record)

    records = []
    for _, row in df.iterrows():
        records.append(EnergyRecord(
            dataset_id=demo_id,
            timestamp=str(row["timestamp"]),
            electricity_kwh=float(row["electricity_kwh"]),
            renewable_kwh=float(row["renewable_kwh"]),
            grid_kwh=float(row["grid_kwh"]),
            production_load=float(row["production_load"]),
            operating_hours=float(row["operating_hours"]),
            temperature_c=float(row["temperature_c"]),
            humidity_pct=float(row["humidity_pct"]),
            carbon_emissions_kg=float(row["carbon_emissions_kg"]),
            is_emission_calculated=False
        ))

    db.bulk_save_objects(records)
    db.commit()

    return {"message": "Demo dataset loaded successfully.", "dataset_id": demo_id, "row_count": len(df)}

@router.get("/{dataset_id}/preview", response_model=DatasetPreviewResponse)
def preview_dataset(dataset_id: str, limit: int = 15, db: Session = Depends(get_db)):
    """Returns sample rows, column types, and missing statistics for a dataset."""
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    if not os.path.exists(dataset.file_path):
        raise HTTPException(status_code=404, detail="Underlying dataset CSV file is missing on server.")

    df = pd.read_csv(dataset.file_path)
    missing = {col: int(df[col].isna().sum()) for col in df.columns}
    dtypes = {col: str(df[col].dtype) for col in df.columns}
    sample = df.head(limit).fillna("").to_dict(orient="records")

    return DatasetPreviewResponse(
        dataset_id=dataset.id,
        name=dataset.name,
        total_rows=len(df),
        columns=list(df.columns),
        missing_counts=missing,
        dtypes=dtypes,
        sample_rows=sample,
        column_mapping=json.loads(dataset.column_mapping_json),
        has_carbon_label=dataset.has_labels
    )

@router.post("/manual-entry")
def add_manual_energy_entry(entry: ManualEnergyEntry, db: Session = Depends(get_db)):
    """Appends a single manual energy observation to the manual dataset."""
    manual_id = "manual-ingestion-dataset"
    dataset = db.query(Dataset).filter(Dataset.id == manual_id).first()
    if not dataset:
        file_path = os.path.join(UPLOAD_DIR, "manual_data.csv")
        dataset = Dataset(
            id=manual_id,
            name="Manual Energy Telemetry",
            filename="manual_data.csv",
            description="Manually recorded energy observations.",
            row_count=0,
            column_count=9,
            columns_json=json.dumps([
                "timestamp", "electricity_kwh", "renewable_kwh", "grid_kwh",
                "production_load", "operating_hours", "temperature_c", "humidity_pct", "carbon_emissions_kg"
            ]),
            column_mapping_json=json.dumps({
                "timestamp": "timestamp",
                "electricity_kwh": "electricity_kwh",
                "renewable_kwh": "renewable_kwh",
                "grid_kwh": "grid_kwh",
                "production_load": "production_load",
                "operating_hours": "operating_hours",
                "temperature_c": "temperature_c",
                "humidity_pct": "humidity_pct",
                "carbon_emissions_kg": "carbon_emissions_kg"
            }),
            file_path=file_path,
            is_demo=False,
            has_labels=True,
            emission_factor_used=entry.emission_factor
        )
        db.add(dataset)
        db.commit()

    grid = entry.grid_kwh if entry.grid_kwh is not None else max(0.0, entry.electricity_kwh - entry.renewable_kwh)
    if entry.carbon_emissions_kg is not None:
        co2 = entry.carbon_emissions_kg
        is_calc = False
    else:
        co2 = calculate_carbon_emissions(entry.electricity_kwh, entry.renewable_kwh, entry.emission_factor)
        is_calc = True

    ts = entry.timestamp or datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    rec = EnergyRecord(
        dataset_id=manual_id,
        timestamp=ts,
        electricity_kwh=entry.electricity_kwh,
        renewable_kwh=entry.renewable_kwh,
        grid_kwh=grid,
        production_load=entry.production_load,
        operating_hours=entry.operating_hours,
        temperature_c=entry.temperature_c,
        humidity_pct=entry.humidity_pct,
        carbon_emissions_kg=co2,
        is_emission_calculated=is_calc
    )
    db.add(rec)
    dataset.row_count = (dataset.row_count or 0) + 1
    db.commit()

    return {"message": "Manual record added successfully.", "dataset_id": manual_id, "record_id": rec.id}

@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: str, db: Session = Depends(get_db)):
    """Deletes a dataset and all associated records, models, predictions, and reports."""
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    if os.path.exists(dataset.file_path):
        try:
            os.remove(dataset.file_path)
        except Exception:
            pass

    db.delete(dataset)
    db.commit()
    return {"message": f"Dataset '{dataset.name}' and all associated entities deleted successfully."}

