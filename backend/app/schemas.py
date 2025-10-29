from typing import List, Dict, Union
from pydantic import BaseModel

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Union[str, None] = None

class User(BaseModel):
    username: str
    role: str
    permissions: List[str]
    tenant_id: str = "demo_tenant"
    user_type: str = "client"

class UserInDB(User):
    hashed_password: str

class SpendAnalysisRequest(BaseModel):
    start_date: Union[str, None] = None
    end_date: Union[str, None] = None
    categories: Union[List[str], None] = None
    suppliers: Union[List[str], None] = None
    regions: Union[List[str], None] = None
    tenant_id: Union[str, None] = None

class SpendMetrics(BaseModel):
    total_spend: float
    spend_by_category: Dict[str, float]
    spend_by_supplier: Dict[str, float]
    spend_by_month: Dict[str, float]
    spend_by_business_unit: Dict[str, float]
    spend_by_contract: Dict[str, float]
    spend_by_payment_term: Dict[str, float]
    spend_by_currency: Dict[str, float]
    maverick_spend_percent: float
