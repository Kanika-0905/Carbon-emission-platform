import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.database.session import engine, Base, SessionLocal
from backend.app.config import REPORT_DIR
from backend.app.api.datasets import router as datasets_router, seed_demo_dataset
from backend.app.api.preprocessing import router as preprocessing_router
from backend.app.api.ml import router as ml_router
from backend.app.api.optimization import router as optimization_router
from backend.app.api.recommendations import router as recommendations_router
from backend.app.api.reports import router as reports_router
from backend.app.api.dashboard import router as dashboard_router

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("icop-api")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=engine)
    
    # Auto-seed demo dataset if table is empty
    db = SessionLocal()
    try:
        from backend.app.models.db_models import Dataset
        count = db.query(Dataset).count()
        if count == 0:
            logger.info("No datasets found. Seeding initial benchmark demo dataset...")
            seed_demo_dataset(db)
    except Exception as e:
        logger.warning(f"Could not seed demo dataset automatically: {e}")
    finally:
        db.close()

    yield
    logger.info("Shutting down ICOP API...")

app = FastAPI(
    title="ICOP – Intelligent Carbon Optimization Platform API",
    description="Full-stack AI-driven carbon emission monitoring, prediction, scenario analysis and reduction platform.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers under /api
app.include_router(dashboard_router, prefix="/api")
app.include_router(datasets_router, prefix="/api")
app.include_router(preprocessing_router, prefix="/api")
app.include_router(ml_router, prefix="/api")
app.include_router(optimization_router, prefix="/api")
app.include_router(recommendations_router, prefix="/api")
app.include_router(reports_router, prefix="/api")

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ICOP Carbon Intelligence API",
        "version": "1.0.0"
    }

# Serve frontend build if dist directory exists
import os
from pathlib import Path
from fastapi.responses import FileResponse

dist_dir = Path(__file__).resolve().parent.parent.parent / "dist"
if dist_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(dist_dir / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        file_path = dist_dir / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(dist_dir / "index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="127.0.0.1", port=8000, reload=True)
