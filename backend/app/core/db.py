from sqlalchemy import create_engine
import sqlite3
from app.core.config import DATABASE_URL, DB_PATH

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=True
)

def sqlite_conn():
    return sqlite3.connect(DB_PATH)

def init_database_with_real_differences():
    """Move the seeding function from main.py here."""
    conn = sqlite_conn()
    cursor = conn.cursor()
    # ...existing code...
    # (drop/create tables, insert tenants, build dim_time, seed dim_* and fact_* per tenant)
    # ...existing code...
    conn.commit()
    conn.close()
    print("Database created with REAL different data per tenant!")