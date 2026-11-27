import os
from pathlib import Path
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
MODEL_DIR = DATA_DIR / "models_storage"
REPORT_DIR = DATA_DIR / "reports"
SAMPLE_DIR = BASE_DIR / "app" / "sample_data"

# Create directories if they do not exist
for directory in [DATA_DIR, UPLOAD_DIR, MODEL_DIR, REPORT_DIR, SAMPLE_DIR]:
    directory.mkdir(parents=True, exist_ok=True)

DATABASE_PATH = DATA_DIR / "icop.db"
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATABASE_PATH.as_posix()}")

# Default emission factor in kg CO2e per kWh (standard grid baseline)
DEFAULT_GRID_EMISSION_FACTOR = float(os.getenv("DEFAULT_GRID_EMISSION_FACTOR", "0.82"))
DEFAULT_RENEWABLE_EMISSION_FACTOR = float(os.getenv("DEFAULT_RENEWABLE_EMISSION_FACTOR", "0.04"))

ALLOWED_EXTENSIONS = {".csv"}
MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB

