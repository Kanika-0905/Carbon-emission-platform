"""
Database Initialization Script for ICOP.
Initializes SQLite database tables and seeds benchmark dataset.
"""
import sys
from pathlib import Path

# Add project root to path
root_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root_dir))

from backend.app.database.session import engine, Base, SessionLocal
from backend.app.api.datasets import seed_demo_dataset

def init_database():
    print("Creating all database tables for ICOP...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully:")
    for table_name in Base.metadata.tables.keys():
        print(f" - {table_name}")

    print("\nSeeding benchmark demonstration dataset...")
    db = SessionLocal()
    try:
        res = seed_demo_dataset(db)
        print(f"Seed result: {res}")
    finally:
        db.close()
    print("\nDatabase initialization complete! SQLite database is ready.")

if __name__ == "__main__":
    init_database()

