from fastapi import APIRouter, Depends, HTTPException
import pandas as pd
from app.core.db import engine
from app.core.security import get_current_user
from app.schemas import User

router = APIRouter()

@router.get("/api/tenants")
async def get_available_tenants(current_user: User = Depends(get_current_user)):
    try:
        df = pd.read_sql("SELECT tenant_id, tenant_name FROM tenants ORDER BY tenant_name", engine)
        tenants = df.to_dict(orient='records')
        tenants.insert(0, {"tenant_id": "all", "tenant_name": "All Tenants"})
        return tenants
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
