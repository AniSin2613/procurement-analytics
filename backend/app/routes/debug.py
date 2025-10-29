from fastapi import APIRouter
import pandas as pd
from app.core.db import engine, sqlite_conn

router = APIRouter()

@router.get("/api/debug/database-content")
async def debug_database_content():
    try:
        with sqlite_conn() as conn:
            spend_summary = pd.read_sql("""
                SELECT tenant_id, COUNT(*) as record_count, SUM(spend_amount) as total_spend,
                       MIN(spend_amount) as min_spend, MAX(spend_amount) as max_spend
                FROM fact_spend GROUP BY tenant_id
            """, conn)
            supplier_summary = pd.read_sql("""
                SELECT tenant_id, COUNT(*) as supplier_count
                FROM dim_supplier GROUP BY tenant_id
            """, conn)
        return {
            "spend_by_tenant": spend_summary.to_dict('records'),
            "suppliers_by_tenant": supplier_summary.to_dict('records')
        }
    except Exception as e:
        return {"error": str(e)}

@router.get("/api/debug/raw-spend")
async def debug_raw_spend():
    try:
        spend_df = pd.read_sql("SELECT * FROM fact_spend LIMIT 20", engine)
        time_df = pd.read_sql('SELECT DISTINCT "year" FROM dim_time ORDER BY "year" DESC', engine)
        return {
            "spend_sample": spend_df.to_dict(orient="records"),
            "years_in_dim_time": time_df["year"].tolist()
        }
    except Exception as e:
        return {"error": str(e)}
