from typing import Union
from fastapi import APIRouter, Depends, HTTPException, Request
import pandas as pd
from app.core.db import engine, sqlite_conn
from app.core.security import get_current_user
from app.core.tenants import resolve_requested_tenant, resolve_tenant_or_400
from app.schemas import User

router = APIRouter()

def _table_exists(table_name: str) -> bool:
    try:
        with sqlite_conn() as c:
            row = c.execute(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name=? LIMIT 1",
                (table_name,),
            ).fetchone()
            return bool(row)
    except Exception:
        return False

@router.get("/api/supplier-performance")
async def get_supplier_performance(
    request: Request,
    current_user: User = Depends(get_current_user),
    tenant_id: Union[str, None] = None
):
    try:
        requested = resolve_requested_tenant(request)
        query_all, target_tenant = resolve_tenant_or_400(current_user, requested if requested is not None else tenant_id)

        if _table_exists("cube_supplier_perf"):
            if query_all:
                q = """
                SELECT supplier_id, supplier_name,
                       AVG(avg_delivery_rate) as avg_delivery_rate,
                       AVG(avg_quality_score) as avg_quality_score,
                       AVG(avg_compliance_score) as avg_compliance_score,
                       SUM(measurement_count) as measurement_count
                FROM cube_supplier_perf
                GROUP BY supplier_id, supplier_name
                """
                df = pd.read_sql(q, engine)
            else:
                q = """
                SELECT supplier_id, supplier_name,
                       avg_delivery_rate, avg_quality_score, avg_compliance_score, measurement_count
                FROM cube_supplier_perf WHERE tenant_id = :tenant
                """
                df = pd.read_sql(q, engine, params={"tenant": target_tenant})
            return df.to_dict(orient='records')

        # Fallback to base tables
        if query_all:
            query = '''
            SELECT sp.supplier_id, s.supplier_name, s.tenant_id,
                   AVG(sp.on_time_delivery_rate) as avg_delivery_rate,
                   AVG(sp.quality_score) as avg_quality_score,
                   AVG(sp.compliance_score) as avg_compliance_score,
                   COUNT(*) as measurement_count
            FROM fact_supplier_performance sp
            JOIN dim_supplier s ON sp.supplier_id = s.supplier_id AND sp.tenant_id = s.tenant_id
            GROUP BY sp.supplier_id, s.supplier_name, s.tenant_id
            '''
            df = pd.read_sql(query, engine)
        else:
            query = '''
            SELECT sp.supplier_id, s.supplier_name,
                   AVG(sp.on_time_delivery_rate) as avg_delivery_rate,
                   AVG(sp.quality_score) as avg_quality_score,
                   AVG(sp.compliance_score) as avg_compliance_score,
                   COUNT(*) as measurement_count
            FROM fact_supplier_performance sp
            JOIN dim_supplier s ON sp.supplier_id = s.supplier_id AND sp.tenant_id = s.tenant_id
            WHERE sp.tenant_id = :tenant
            GROUP BY sp.supplier_id, s.supplier_name
            '''
            df = pd.read_sql(query, engine, params={"tenant": target_tenant})
        return df.to_dict(orient='records')
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
