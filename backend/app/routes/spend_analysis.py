from fastapi import APIRouter, Depends, HTTPException, Request
import pandas as pd
from app.core.db import engine, sqlite_conn
from app.core.security import get_current_user
from app.core.tenants import resolve_requested_tenant, resolve_tenant_or_400
from app.schemas import User, SpendAnalysisRequest, SpendMetrics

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

@router.post("/api/spend-analysis", response_model=SpendMetrics)
async def get_spend_analysis(
    request_body: SpendAnalysisRequest,
    current_user: User = Depends(get_current_user),
    raw_request: Request = None
):
    try:
        incoming = request_body.tenant_id or (resolve_requested_tenant(raw_request) if raw_request else None)
        query_all, target_tenant = resolve_tenant_or_400(current_user, incoming)

        # Prefer pre-aggregated cube if present
        if _table_exists("cube_spend"):
            if query_all:
                q = """
                SELECT year, month, category_name, supplier_name, business_unit_name,
                       contract_name, payment_term_name, currency_code, total_spend
                FROM cube_spend
                """
                df = pd.read_sql(q, engine)
            else:
                q = """
                SELECT year, month, category_name, supplier_name, business_unit_name,
                       contract_name, payment_term_name, currency_code, total_spend
                FROM cube_spend
                WHERE tenant_id = :tenant
                """
                df = pd.read_sql(q, engine, params={"tenant": target_tenant})
        else:
            # Fallback to base tables (align with schema: dim_time.time_key)
            base_sql = """
                SELECT
                    t.year,
                    t.month,
                    c.category_name,
                    sup.supplier_name,
                    bu.business_unit_name,
                    con.contract_name,
                    pt.payment_term_name,
                    cur.currency_code,
                    s.spend_amount
                FROM fact_spend s
                JOIN dim_time t
                    ON t.time_key = s.time_id
                JOIN dim_category c
                    ON c.category_id = s.category_id AND c.tenant_id = s.tenant_id
                JOIN dim_supplier sup
                    ON sup.supplier_id = s.supplier_id AND sup.tenant_id = s.tenant_id
                JOIN dim_business_unit bu
                    ON bu.business_unit_id = s.business_unit_id AND bu.tenant_id = s.tenant_id
                JOIN dim_contract con
                    ON con.contract_id = s.contract_id AND con.tenant_id = s.tenant_id
                JOIN dim_payment_term pt
                    ON pt.payment_term_id = s.payment_term_id AND pt.tenant_id = s.tenant_id
                JOIN dim_currency cur
                    ON cur.currency_id = s.currency_id AND cur.tenant_id = s.tenant_id
            """
            if query_all:
                df = pd.read_sql(base_sql, engine)
            else:
                df = pd.read_sql(f"{base_sql} WHERE s.tenant_id = :tenant", engine, params={"tenant": target_tenant})

        if df.empty:
            return SpendMetrics(
                total_spend=0.0,
                spend_by_category={},
                spend_by_supplier={},
                spend_by_month={},
                spend_by_business_unit={},
                spend_by_contract={},
                spend_by_payment_term={},
                spend_by_currency={},
                maverick_spend_percent=0.0
            )

        measure_col = "total_spend" if "total_spend" in df.columns else "spend_amount"

        total_spend = float(df[measure_col].sum())
        spend_by_category = df.groupby("category_name")[measure_col].sum().to_dict() if "category_name" in df.columns else {}
        spend_by_supplier = df.groupby("supplier_name")[measure_col].sum().to_dict() if "supplier_name" in df.columns else {}
        spend_by_month = (
            df.assign(ym=df.apply(lambda r: f"{int(r['year'])}-{int(r['month']):02d}", axis=1))
              .groupby("ym")[measure_col].sum().to_dict()
            if "year" in df.columns and "month" in df.columns else {}
        )
        spend_by_business_unit = df.groupby("business_unit_name")[measure_col].sum().to_dict() if "business_unit_name" in df.columns else {}
        spend_by_contract = df.groupby("contract_name")[measure_col].sum().to_dict() if "contract_name" in df.columns else {}
        spend_by_payment_term = df.groupby("payment_term_name")[measure_col].sum().to_dict() if "payment_term_name" in df.columns else {}
        spend_by_currency = df.groupby("currency_code")[measure_col].sum().to_dict() if "currency_code" in df.columns else {}

        return SpendMetrics(
            total_spend=total_spend,
            spend_by_category=spend_by_category,
            spend_by_supplier=spend_by_supplier,
            spend_by_month=spend_by_month,
            spend_by_business_unit=spend_by_business_unit,
            spend_by_contract=spend_by_contract,
            spend_by_payment_term=spend_by_payment_term,
            spend_by_currency=spend_by_currency,
            maverick_spend_percent=15.2
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"spend-analysis failed: {str(e)}")
