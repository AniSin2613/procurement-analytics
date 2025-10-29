from __future__ import annotations
# Set DB path and env BEFORE importing app modules to prevent multiple SQLite files and "unable to open database file" errors.
import os
import sqlite3
from dotenv import load_dotenv

load_dotenv()

# Use a single absolute DB path everywhere and ensure directory exists
backend_dir = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(backend_dir, "procurement.db")
os.makedirs(backend_dir, exist_ok=True)
os.environ["DATABASE_URL"] = os.getenv("DATABASE_URL", f"sqlite:///{DB_PATH}")
print("SQLAlchemy connecting to:", os.environ["DATABASE_URL"])
print("SQLite file path:", DB_PATH)

# Now import app modules (they will see the absolute DATABASE_URL)
from app.app import create_app
from fastapi import Request, Depends
from typing import List, Dict, Union, Optional
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
import pandas as pd
from fastapi import HTTPException, status
from jose import JWTError, jwt
from app.schemas import Token, User, TokenData, SpendAnalysisRequest, SpendMetrics
from app.core.users import get_user, authenticate_user
# Reuse the shared engine configured in app.core.db (prevents path drift)
from app.core.db import engine

app = create_app()

# Configure CORS
# ...existing code...

# Configure logging (dev)
# ...existing code...

# Security
SECRET_KEY = os.getenv("SECRET_KEY", "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7")
print(f"SECRET_KEY: {SECRET_KEY}")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")  # make sure this is defined before Depends usage

# Implement get_current_user BEFORE any endpoint uses it
async def get_current_user(token: str = Depends(oauth2_scheme)):
    """Validate JWT and return current user, allow platform_admin fallback."""
    print(f"get_current_user called with token: {token[:20]}...")  # log first 20 chars
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: Optional[str] = payload.get("sub")
        print(f"Decoded username: {username}")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except JWTError as e:
        print(f"JWT decode error: {e}")
        raise credentials_exception
    user = get_user(username=token_data.username)
    print(f"User from get_user: {user}")
    if user is None:
        if token_data.username == "platform_admin":
            print("Using fallback for platform_admin")
            return User(
                username="platform_admin",
                role="Platform Administrator",
                permissions=["read", "write", "admin"],
                tenant_id="demo_tenant",
                user_type="internal",
            )
        raise credentials_exception
    return user

# Pydantic models
# ...existing code...

# Enhanced user database, helpers get_user/authenticate_user/create_access_token/get_current_user
# (make sure get_current_user is defined above any endpoint that uses it in Depends)
# ...existing code...

def init_database_with_real_differences():
    """Initialize database with REAL different data per tenant"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Existing tables
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tenants (
        tenant_id VARCHAR(50) PRIMARY KEY,
        tenant_name VARCHAR(255) NOT NULL,
        tenant_type VARCHAR(50) DEFAULT 'enterprise', -- enterprise, sme, startup
        subscription_tier VARCHAR(50) DEFAULT 'basic', -- basic, premium, enterprise
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT TRUE,
        data_retention_days INTEGER DEFAULT 365,
        max_users INTEGER DEFAULT 100
    )""")
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        username VARCHAR(100) PRIMARY KEY,
        password_hash TEXT NOT NULL,
        role VARCHAR(50) NOT NULL,
        permissions TEXT,
        tenant_id VARCHAR(50) NOT NULL,
        user_type VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )""")

    # New dimension tables
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_business_unit (
        business_unit_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        business_unit_id VARCHAR(50) NOT NULL,
        business_unit_name VARCHAR(255) NOT NULL,
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, business_unit_id, effective_date)
    )""")
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_contract (
        contract_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        contract_id VARCHAR(50) NOT NULL,
        contract_name VARCHAR(255) NOT NULL,
        contract_code VARCHAR(50),
        supplier_id VARCHAR(50) NOT NULL,
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, contract_id, effective_date)
    )""")
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_payment_term (
        payment_term_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        payment_term_id VARCHAR(50) NOT NULL,
        payment_term_name VARCHAR(255) NOT NULL,
        payment_term_code VARCHAR(50),
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, payment_term_id, effective_date)
    )""")
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_currency (
        currency_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50),
        currency_id VARCHAR(10) NOT NULL,
        currency_name VARCHAR(100),
        currency_code VARCHAR(10) NOT NULL,
        currency_symbol VARCHAR(10),
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(currency_code, tenant_id, effective_date)
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_time (
        time_key INTEGER PRIMARY KEY,
        year INTEGER NOT NULL,
        month INTEGER NOT NULL,
        quarter INTEGER NOT NULL
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_category (
        category_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        category_id VARCHAR(50) NOT NULL,
        category_name VARCHAR(255) NOT NULL,
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, category_id, effective_date)
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_supplier (
        supplier_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        supplier_id VARCHAR(50) NOT NULL,
        supplier_name VARCHAR(255) NOT NULL,
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, supplier_id, effective_date)
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_buyer (
        buyer_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        buyer_id VARCHAR(50) NOT NULL,
        buyer_name VARCHAR(255) NOT NULL,
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, buyer_id, effective_date)
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_cost_center (
        cost_center_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        cost_center_id VARCHAR(50) NOT NULL,
        cost_center_name VARCHAR(255) NOT NULL,
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, cost_center_id, effective_date)
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_material (
        material_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        material_id VARCHAR(50) NOT NULL,
        material_name VARCHAR(255) NOT NULL,
        effective_date DATE NOT NULL,
        expiry_date DATE DEFAULT '2099-12-31',
        is_current BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
        UNIQUE(tenant_id, material_id, effective_date)
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_geography (
        geography_key INTEGER PRIMARY KEY,
        tenant_id VARCHAR(50),
        location_id VARCHAR(50) NOT NULL,
        country VARCHAR(100),
        region VARCHAR(100),
        city VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id)
    )""")

    # Facts
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS fact_spend (
        spend_id INTEGER PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        time_id INTEGER NOT NULL,
        category_id VARCHAR(50) NOT NULL,
        supplier_id VARCHAR(50) NOT NULL,
        buyer_id VARCHAR(50) NOT NULL,
        cost_center_id VARCHAR(50) NOT NULL,
        business_unit_id VARCHAR(50) NOT NULL,
        contract_id VARCHAR(50) NOT NULL,
        payment_term_id VARCHAR(50) NOT NULL,
        currency_id VARCHAR(50) NOT NULL,
        spend_amount REAL NOT NULL,
        FOREIGN KEY (time_id) REFERENCES dim_time (time_key),
        FOREIGN KEY (category_id) REFERENCES dim_category (category_id),
        FOREIGN KEY (supplier_id) REFERENCES dim_supplier (supplier_id),
        FOREIGN KEY (buyer_id) REFERENCES dim_buyer (buyer_id),
        FOREIGN KEY (cost_center_id) REFERENCES dim_cost_center (cost_center_id),
        FOREIGN KEY (business_unit_id) REFERENCES dim_business_unit (business_unit_id),
        FOREIGN KEY (contract_id) REFERENCES dim_contract (contract_id),
        FOREIGN KEY (payment_term_id) REFERENCES dim_payment_term (payment_term_id),
        FOREIGN KEY (currency_id) REFERENCES dim_currency (currency_id)
    )""")
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS fact_supplier_performance (
        performance_id INTEGER PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        supplier_id VARCHAR(50) NOT NULL,
        contract_id VARCHAR(50) NOT NULL,
        on_time_delivery_rate REAL NOT NULL,
        quality_score REAL NOT NULL,
        compliance_score REAL NOT NULL,
        FOREIGN KEY (supplier_id) REFERENCES dim_supplier (supplier_id),
        FOREIGN KEY (contract_id) REFERENCES dim_contract (contract_id)
    )""")

    # Sample data for tenants
    tenants = [
        ("demo_corp", "Demo Corporation"),
        ("acme_corp", "Acme Corporation"),
        ("tech_solutions", "Tech Solutions Inc."),
    ]
    cursor.executemany("INSERT OR IGNORE INTO tenants (tenant_id, tenant_name) VALUES (?, ?)", tenants)

    # Sample users
    users = [
        ("platform_admin", "$2b$12$...", "Platform Administrator", "read,write,admin", "demo_corp", "internal"),
        ("analyst", "$2b$12$...", "Procurement Analyst", "read", "demo_corp", "client"),
        ("manager", "$2b$12$...", "Category Manager", "read,write", "demo_corp", "client"),
        ("cfo", "$2b$12$...", "Client CFO", "read", "demo_corp", "client"),
    ]
    cursor.executemany("INSERT OR IGNORE INTO users (username, password_hash, role, permissions, tenant_id, user_type) VALUES (?, ?, ?, ?, ?, ?)", users)

    # Time dimension
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS dim_time (
        time_key INTEGER PRIMARY KEY,
        year INTEGER NOT NULL,
        month INTEGER NOT NULL,
        quarter INTEGER NOT NULL
    )""")
    times = [
        (1, 2023, 1, 1), (2, 2023, 2, 1), (3, 2023, 3, 1), (4, 2023, 4, 2),
        (5, 2023, 5, 2), (6, 2023, 6, 2), (7, 2023, 7, 3), (8, 2023, 8, 3),
        (9, 2023, 9, 3), (10, 2023, 10, 4), (11, 2023, 11, 4), (12, 2023, 12, 4),
        (13, 2024, 1, 1), (14, 2024, 2, 1), (15, 2024, 3, 1),
    ]
    cursor.executemany("INSERT OR IGNORE INTO dim_time (time_key, year, month, quarter) VALUES (?, ?, ?, ?)", times)

    for tenant_id, tenant_name in tenants:
        # Categories
        categories = [
            (f"{tenant_id}_1", tenant_id, "IT Hardware", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "Software", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "Services", "2023-01-01"),
            (f"{tenant_id}_4", tenant_id, "Office Supplies", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_category (category_id, tenant_id, category_name, effective_date) VALUES (?, ?, ?, ?)", categories)

        # Suppliers
        suppliers = [
            (f"{tenant_id}_1", tenant_id, "Supplier A", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "Supplier B", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "Supplier C", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_supplier (supplier_id, tenant_id, supplier_name, effective_date) VALUES (?, ?, ?, ?)", suppliers)

        # Business Units
        business_units = [
            (f"{tenant_id}_1", tenant_id, "Finance", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "HR", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "IT", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_business_unit (business_unit_id, tenant_id, business_unit_name, effective_date) VALUES (?, ?, ?, ?)", business_units)

        # Contracts
        contracts = [
            (f"{tenant_id}_1", tenant_id, "Contract 1", f"{tenant_id}_1", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "Contract 2", f"{tenant_id}_2", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "Contract 3", f"{tenant_id}_3", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_contract (contract_id, tenant_id, contract_name, supplier_id, effective_date) VALUES (?, ?, ?, ?, ?)", contracts)

        # Payment Terms
        payment_terms = [
            (f"{tenant_id}_1", tenant_id, "Net 30", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "Net 60", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "Cash on Delivery", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_payment_term (payment_term_id, tenant_id, payment_term_name, effective_date) VALUES (?, ?, ?, ?)", payment_terms)

        # Currencies
        currencies = [
            (f"{tenant_id}_1", tenant_id, "USD", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "EUR", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "GBP", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_currency (currency_id, tenant_id, currency_code, effective_date) VALUES (?, ?, ?, ?)", currencies)

        # Buyers
        buyers = [
            (f"{tenant_id}_1", tenant_id, "Buyer A", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "Buyer B", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "Buyer C", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_buyer (buyer_id, tenant_id, buyer_name, effective_date) VALUES (?, ?, ?, ?)", buyers)

        # Cost Centers
        cost_centers = [
            (f"{tenant_id}_1", tenant_id, "Cost Center A", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "Cost Center B", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "Cost Center C", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_cost_center (cost_center_id, tenant_id, cost_center_name, effective_date) VALUES (?, ?, ?, ?)", cost_centers)

        # Materials
        materials = [
            (f"{tenant_id}_1", tenant_id, "Material A", "2023-01-01"),
            (f"{tenant_id}_2", tenant_id, "Material B", "2023-01-01"),
            (f"{tenant_id}_3", tenant_id, "Material C", "2023-01-01"),
        ]
        cursor.executemany("INSERT OR IGNORE INTO dim_material (material_id, tenant_id, material_name, effective_date) VALUES (?, ?, ?, ?)", materials)

        # Fact Spend
        spends = []
        for i in range(1, 51):  # 50 records per tenant
            time_id = (i % 15) + 1
            category_id = f"{tenant_id}_{((i-1) % 4) + 1}"
            supplier_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            buyer_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            cost_center_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            business_unit_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            contract_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            payment_term_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            currency_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            spend_amount = round(1000 + (i * 50) + (hash(tenant_id) % 1000), 2)
            spends.append((tenant_id, time_id, category_id, supplier_id, buyer_id, cost_center_id, business_unit_id, contract_id, payment_term_id, currency_id, spend_amount))
        cursor.executemany("INSERT OR IGNORE INTO fact_spend (tenant_id, time_id, category_id, supplier_id, buyer_id, cost_center_id, business_unit_id, contract_id, payment_term_id, currency_id, spend_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", spends)

        # Fact Supplier Performance
        performances = []
        for i in range(1, 16):  # 15 records per tenant
            supplier_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            contract_id = f"{tenant_id}_{((i-1) % 3) + 1}"
            on_time_delivery_rate = round(0.8 + (i * 0.01), 2)
            quality_score = round(4.0 + (i * 0.05), 1)
            compliance_score = round(3.5 + (i * 0.03), 1)
            performances.append((tenant_id, supplier_id, contract_id, on_time_delivery_rate, quality_score, compliance_score))
        cursor.executemany("INSERT OR IGNORE INTO fact_supplier_performance (tenant_id, supplier_id, contract_id, on_time_delivery_rate, quality_score, compliance_score) VALUES (?, ?, ?, ?, ?, ?)", performances)
    cursor.execute("PRAGMA foreign_keys=on")
    conn.commit()
    conn.close()
    print("Database created with REAL different data per tenant!")

# --- Tenant utilities (new) ---
def tenant_exists(tenant_id: str) -> bool:
    try:
        with sqlite3.connect(DB_PATH) as c:
            row = c.execute("SELECT 1 FROM tenants WHERE tenant_id = ? LIMIT 1", (tenant_id,)).fetchone()
            return bool(row)
    except Exception as e:
        print(f"tenant_exists error: {e}")
        return False

def get_tenant_id_by_name(tenant_name: str) -> Optional[str]:
    try:
        with sqlite3.connect(DB_PATH) as c:
            row = c.execute("SELECT tenant_id FROM tenants WHERE tenant_name = ?", (tenant_name,)).fetchone()
            return row[0] if row else None
    except Exception as e:
        print(f"get_tenant_id_by_name error: {e}")
        return None

def resolve_requested_tenant(request: Request) -> Optional[str]:
    qp = request.query_params
    # priority: explicit id in qp/header, else map name
    tenant_id = qp.get("tenant_id") or qp.get("tenant") or request.headers.get("X-Tenant-Id")
    tenant_name = qp.get("tenant_name")
    if tenant_id:
        return tenant_id.strip()
    if tenant_name:
        mapped = get_tenant_id_by_name(tenant_name.strip())
        return (mapped or tenant_name.strip())
    return None

def resolve_tenant_or_400(current_user: User, requested: Optional[str]):
    """
    Normalize tenant selection and validate.
    - Client users: always their own tenant
    - Internal users:
      - None/'all'/'internal' => query all
      - valid tenant_id => use it
      - tenant_name => map to tenant_id
      - otherwise 400
    Returns: (query_all: bool, target_tenant: Optional[str])
    """
    if current_user.user_type != "internal":
        return False, current_user.tenant_id

    if requested is None:
        return True, None
    rq = str(requested).strip()
    if rq.lower() in ("all", "internal"):
        return True, None
    if tenant_exists(rq):
        return False, rq
    mapped = get_tenant_id_by_name(rq)
    if mapped and tenant_exists(mapped):
        return False, mapped
    raise HTTPException(status_code=400, detail=f"Unknown tenant: {requested}")

@app.on_event("startup")
async def startup_event():
    print("Starting up the application...")
    init_database_with_real_differences()
    build_cubes()
    print("Multi-tenant OLAP database + cubes ready!")

@app.get("/users/me", response_model=User)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@app.get("/")
async def root():
    return {"message": "Procurement Analytics Multi-Tenant API", "status": "running"}

@app.get("/api/tenants")
async def get_available_tenants(current_user: User = Depends(get_current_user)):
    try:
        query = "SELECT tenant_id, tenant_name FROM tenants ORDER BY tenant_name"
        df = pd.read_sql(query, engine)
        tenants = df.to_dict(orient='records')
        tenants.insert(0, {"tenant_id": "all", "tenant_name": "All Tenants"})
        return tenants
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/debug/database-content")
async def debug_database_content():
    """Debug endpoint to see actual database content"""
    try:
        conn = sqlite3.connect(DB_PATH)
        spend_summary = pd.read_sql("""
            SELECT tenant_id, COUNT(*) as record_count, SUM(spend_amount) as total_spend,
                   MIN(spend_amount) as min_spend, MAX(spend_amount) as max_spend
            FROM fact_spend GROUP BY tenant_id
        """, conn)
        supplier_summary = pd.read_sql("""
            SELECT tenant_id, COUNT(*) as supplier_count
            FROM dim_supplier GROUP BY tenant_id
        """, conn)
        conn.close()
        return {
            "spend_by_tenant": spend_summary.to_dict('records'),
            "suppliers_by_tenant": supplier_summary.to_dict('records')
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/debug/raw-spend")
async def debug_raw_spend():
    try:
        import pandas as pd  # local import to avoid module-level dependency issues
        spend_df = pd.read_sql("SELECT * FROM fact_spend LIMIT 20", engine)
        time_df = pd.read_sql('SELECT DISTINCT "year" FROM dim_time ORDER BY "year" DESC', engine)
        return {
            "db_path": DB_PATH,
            "spend_sample": spend_df.to_dict(orient="records"),
            "years_in_dim_time": time_df["year"].tolist()
        }
    except Exception as e:
        return {"error": str(e)}

def _safe_scalar(df: pd.DataFrame, col: str):
    try:
        v = df.iloc[0][col]
        if v is None or (isinstance(v, float) and pd.isna(v)):
            return 0
        return v
    except Exception:
        return 0

@app.get("/api/kpis")
async def get_procurement_kpis(
    request: Request,
    current_user: User = Depends(get_current_user),
    tenant_id: Union[str, None] = None
):
    print("Starting KPI query")
    try:
        requested = resolve_requested_tenant(request)
        query_all, target_tenant = resolve_tenant_or_400(current_user, requested if requested is not None else tenant_id)
        source = "all" if query_all else target_tenant

        q = "SELECT total_spend, supplier_count, avg_delivery FROM cube_kpi WHERE tenant_id = :tenant"
        df = pd.read_sql(q, engine, params={"tenant": source})
        print("KPI query done")
        total_spend = float(df.iloc[0]["total_spend"]) if not df.empty else 0.0
        supplier_count = int(df.iloc[0]["supplier_count"]) if not df.empty else 0
        avg_delivery = float(df.iloc[0]["avg_delivery"]) if not df.empty else 0.0

        return {
            "total_spend": total_spend,
            "supplier_count": supplier_count,
            "avg_delivery_performance": avg_delivery * 100 if avg_delivery else 85.0,
            "maverick_spend_percent": 15.2,
            "cost_savings_ytd": 2450000.0,
            "queried_tenant": source,
            "user_type": current_user.user_type
        }
    except Exception as e:
        print(f"KPI error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/admin/refresh-cubes")
async def refresh_cubes(current_user: User = Depends(get_current_user)):
    """Rebuild all cubes (admin/internal only)."""
    if current_user.user_type != "internal":
        raise HTTPException(status_code=403, detail="Forbidden")
    build_cubes()
    return {"status": "ok", "message": "Cubes refreshed"}

# --- Switch Spend Analysis to use cube_spend ---
@app.post("/api/spend-analysis", response_model=SpendMetrics)
async def get_spend_analysis(
    request: SpendAnalysisRequest,
    current_user: User = Depends(get_current_user),
    raw_request: Request = None
):
    try:
        incoming = request.tenant_id or (resolve_requested_tenant(raw_request) if raw_request else None)
        query_all, target_tenant = resolve_tenant_or_400(current_user, incoming)

        if query_all:
            q = "SELECT year, month, category_name, supplier_name, business_unit_name, contract_name, payment_term_name, currency_code, total_spend FROM cube_spend"
            df = pd.read_sql(q, engine)
        else:
            q = "SELECT year, month, category_name, supplier_name, business_unit_name, contract_name, payment_term_name, currency_code, total_spend FROM cube_spend WHERE tenant_id = :tenant"
            df = pd.read_sql(q, engine, params={"tenant": target_tenant})

        if df.empty:
            return SpendMetrics(
                total_spend=0,
                spend_by_category={},
                spend_by_supplier={},
                spend_by_month={},
                spend_by_business_unit={},
                spend_by_contract={},
                spend_by_payment_term={},
                spend_by_currency={},
                maverick_spend_percent=0
            )

        total_spend = float(df["total_spend"].sum())
        spend_by_category = df.groupby("category_name")["total_spend"].sum().to_dict()
        spend_by_supplier = df.groupby("supplier_name")["total_spend"].sum().to_dict()
        spend_by_month = df.assign(ym=df.apply(lambda r: f"{int(r['year'])}-{int(r['month']):02d}", axis=1)) \
                           .groupby("ym")["total_spend"].sum().to_dict()
        spend_by_business_unit = df.groupby("business_unit_name")["total_spend"].sum().to_dict()
        spend_by_contract = df.groupby("contract_name")["total_spend"].sum().to_dict()
        spend_by_payment_term = df.groupby("payment_term_name")["total_spend"].sum().to_dict()
        spend_by_currency = df.groupby("currency_code")["total_spend"].sum().to_dict()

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
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- Switch Supplier Performance to use cube_supplier_perf ---
@app.get("/api/supplier-performance")
async def get_supplier_performance(
    request: Request,
    current_user: User = Depends(get_current_user),
    tenant_id: Union[str, None] = None
):
    try:
        requested = resolve_requested_tenant(request)
        query_all, target_tenant = resolve_tenant_or_400(current_user, requested if requested is not None else tenant_id)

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

        return df.to_dict(orient="records")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.middleware("http")
async def log_requests(request: Request, call_next):
    import time
    start = time.time()
    tenant_hint = request.query_params.get("tenant_id") or request.headers.get("x-tenant-id") or "-"
    debug_mark = request.headers.get("x-debug-log", "0")
    try:
        response = await call_next(request)
    except Exception as e:
        duration = (time.time() - start) * 1000
        print(f'[DEBUG] {request.method} {request.url.path} 500 {duration:.1f}ms tenant={tenant_hint} debug={debug_mark} error="{str(e)}"')
        raise
    duration = (time.time() - start) * 1000
    print(f'[DEBUG] {request.method} {request.url.path} {response.status_code} {duration:.1f}ms tenant={tenant_hint} debug={debug_mark}')
    return response

# Build reporting cubes once at startup and on refresh
def build_cubes():
    """Build/refresh reporting cubes from base tables."""
    with sqlite3.connect(DB_PATH) as conn:
        cur = conn.cursor()

        # KPI cube
        cur.execute("""
        CREATE TABLE IF NOT EXISTS cube_kpi (
            tenant_id TEXT PRIMARY KEY,
            total_spend REAL NOT NULL,
            supplier_count INTEGER NOT NULL,
            avg_delivery REAL NOT NULL
        )""")
        cur.execute("DELETE FROM cube_kpi")
        cur.execute("""
        INSERT INTO cube_kpi (tenant_id, total_spend, supplier_count, avg_delivery)
        SELECT
            t.tenant_id,
            COALESCE(fs.total_spend, 0.0),
            COALESCE(ds.supplier_count, 0),
            COALESCE(sp.avg_delivery, 0.0)
        FROM tenants t
        LEFT JOIN (SELECT tenant_id, SUM(spend_amount) AS total_spend FROM fact_spend GROUP BY tenant_id) fs
            ON fs.tenant_id = t.tenant_id
        LEFT JOIN (SELECT tenant_id, COUNT(DISTINCT supplier_id) AS supplier_count FROM dim_supplier GROUP BY tenant_id) ds
            ON ds.tenant_id = t.tenant_id
        LEFT JOIN (SELECT tenant_id, AVG(on_time_delivery_rate) AS avg_delivery FROM fact_supplier_performance GROUP BY tenant_id) sp
            ON sp.tenant_id = t.tenant_id
        """)
        cur.execute("""
        INSERT INTO cube_kpi (tenant_id, total_spend, supplier_count, avg_delivery)
        SELECT
            'all',
            COALESCE(SUM(spend_amount), 0.0),
            (SELECT COUNT(DISTINCT supplier_id) FROM dim_supplier),
            COALESCE((SELECT AVG(on_time_delivery_rate) FROM fact_supplier_performance), 0.0)
        FROM fact_spend
        """)

        # Spend cube - updated to include new dimensions
        cur.execute("""
        CREATE TABLE IF NOT EXISTS cube_spend (
            tenant_id TEXT NOT NULL,
            year INTEGER NOT NULL,
            month INTEGER NOT NULL,
            category_name TEXT NOT NULL,
            supplier_name TEXT NOT NULL,
            business_unit_name TEXT NOT NULL,
            contract_name TEXT NOT NULL,
            payment_term_name TEXT NOT NULL,
            currency_code TEXT NOT NULL,
            total_spend REAL NOT NULL,
            txn_count INTEGER NOT NULL,
            PRIMARY KEY (tenant_id, year, month, category_name, supplier_name, business_unit_name, contract_name, payment_term_name, currency_code)
        )""")
        cur.execute("DELETE FROM cube_spend")
        cur.execute("""
        INSERT INTO cube_spend (tenant_id, year, month, category_name, supplier_name, business_unit_name, contract_name, payment_term_name, currency_code, total_spend, txn_count)
        SELECT
            s.tenant_id, t.year, t.month, c.category_name, sup.supplier_name,
            bu.business_unit_name, con.contract_name, pt.payment_term_name, cur.currency_code,
            COALESCE(SUM(s.spend_amount), 0.0) AS total_spend, COUNT(*) AS txn_count
        FROM fact_spend s
        JOIN dim_time t ON t.time_key = s.time_id
        JOIN dim_category c ON c.category_id = s.category_id AND c.tenant_id = s.tenant_id
        JOIN dim_supplier sup ON sup.supplier_id = s.supplier_id AND sup.tenant_id = s.tenant_id
        JOIN dim_business_unit bu ON bu.business_unit_id = s.business_unit_id AND bu.tenant_id = s.tenant_id
        JOIN dim_contract con ON con.contract_id = s.contract_id AND con.tenant_id = s.tenant_id
        JOIN dim_payment_term pt ON pt.payment_term_id = s.payment_term_id AND pt.tenant_id = s.tenant_id
        JOIN dim_currency cur ON cur.currency_id = s.currency_id AND cur.tenant_id = s.tenant_id
        GROUP BY s.tenant_id, t.year, t.month, c.category_name, sup.supplier_name, bu.business_unit_name, con.contract_name, pt.payment_term_name, cur.currency_code
        """)

        # Supplier performance cube (string ids)
        cur.execute("""
        CREATE TABLE IF NOT EXISTS cube_supplier_perf (
            tenant_id TEXT NOT NULL,
            supplier_id VARCHAR(50) NOT NULL,
            supplier_name TEXT NOT NULL,
            avg_delivery_rate REAL NOT NULL,
            avg_quality_score REAL NOT NULL,
            avg_compliance_score REAL NOT NULL,
            measurement_count INTEGER NOT NULL,
            PRIMARY KEY (tenant_id, supplier_id)
        )""")
        cur.execute("DELETE FROM cube_supplier_perf")
        cur.execute("""
        INSERT INTO cube_supplier_perf (tenant_id, supplier_id, supplier_name, avg_delivery_rate, avg_quality_score, avg_compliance_score, measurement_count)
        SELECT
            sp.tenant_id, sp.supplier_id, s.supplier_name,
            COALESCE(AVG(sp.on_time_delivery_rate), 0.0),
            COALESCE(AVG(sp.quality_score), 0.0),
            COALESCE(AVG(sp.compliance_score), 0.0),
            COUNT(*) AS measurement_count
        FROM fact_supplier_performance sp
        JOIN dim_supplier s ON s.supplier_id = sp.supplier_id AND s.tenant_id = sp.tenant_id
        GROUP BY sp.tenant_id, sp.supplier_id, s.supplier_name
        """)

        conn.commit()
        print("Reporting cubes built: cube_kpi, cube_spend, cube_supplier_perf")

# --- smart refresh support ---
def _get_signatures(conn):
    cur = conn.cursor()
    # simple signatures: counts/sums/avg that are fast to compute
    fs = cur.execute("SELECT COUNT(*) AS cnt, COALESCE(ROUND(SUM(spend_amount),2),0) AS s FROM fact_spend").fetchone()
    sp = cur.execute("SELECT COUNT(*) AS cnt, COALESCE(ROUND(AVG(on_time_delivery_rate),4),0) AS a FROM fact_supplier_performance").fetchone()
    ds = cur.execute("SELECT COUNT(DISTINCT supplier_id) FROM dim_supplier").fetchone()
    return {
        "fact_spend": f"{fs[0]}:{fs[1]}",
        "fact_supplier_performance": f"{sp[0]}:{sp[1]}",
        "dim_supplier": f"{ds[0]}"
    }

def build_cubes_if_needed():
    with sqlite3.connect(DB_PATH) as conn:
        cur = conn.cursor()
        cur.execute("""
        CREATE TABLE IF NOT EXISTS cube_refresh_state (
            name TEXT PRIMARY KEY,
            signature TEXT NOT NULL
        )""")
        new_sigs = _get_signatures(conn)
        cur_sigs = {name: sig for name, sig in cur.execute("SELECT name, signature FROM cube_refresh_state").fetchall()}
        changed = any(cur_sigs.get(k) != v for k, v in new_sigs.items())
        if not changed:
            print("Cubes are up-to-date. Skipping rebuild.")
            return
        build_cubes()
        for k, v in new_sigs.items():
            cur.execute("INSERT INTO cube_refresh_state(name, signature) VALUES(?, ?) ON CONFLICT(name) DO UPDATE SET signature=excluded.signature", (k, v))
        conn.commit()