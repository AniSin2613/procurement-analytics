from typing import Union, Optional
from fastapi import HTTPException, Request
from app.schemas import User
from app.core.db import sqlite_conn

def tenant_exists(tenant_id: str) -> bool:
    try:
        with sqlite_conn() as c:
            row = c.execute("SELECT 1 FROM tenants WHERE tenant_id = ? LIMIT 1", (tenant_id,)).fetchone()
            return bool(row)
    except Exception:
        return False

def get_tenant_id_by_name(tenant_name: str) -> Optional[str]:
    try:
        with sqlite_conn() as c:
            row = c.execute("SELECT tenant_id FROM tenants WHERE tenant_name = ?", (tenant_name,)).fetchone()
            return row[0] if row else None
    except Exception:
        return None

def resolve_requested_tenant(request: Request) -> Union[str, None]:
    qp = request.query_params
    tenant_id = qp.get("tenant_id") or qp.get("tenant") or request.headers.get("X-Tenant-Id")
    tenant_name = qp.get("tenant_name")
    if tenant_id:
        return tenant_id.strip()
    if tenant_name:
        mapped = get_tenant_id_by_name(tenant_name.strip())
        return mapped or tenant_name.strip()
    return None

def resolve_tenant_or_400(current_user: User, requested: Union[str, None]):
    if current_user.user_type != "internal":
        return False, current_user.tenant_id
    if requested is None or requested.lower() in ("all", "internal"):
        return True, None
    if tenant_exists(requested):
        return False, requested
    mapped = get_tenant_id_by_name(requested)
    if mapped and tenant_exists(mapped):
        return False, mapped
    raise HTTPException(status_code=400, detail=f"Unknown tenant: {requested}")
