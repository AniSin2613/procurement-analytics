import sqlite3
import pandas as pd
from datetime import datetime, timedelta
import random
import os

class DatabaseManager:
    def __init__(self, db_path="./procurement.db"):
        self.db_path = db_path
        self.schema_path = "../data/schema/create_tables.sql"
    
    def initialize_database(self):
        """Initialize database with OLAP schema"""
        print("Initializing OLAP database schema...")
        
        # Create database and execute schema
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Read and execute schema file
        if os.path.exists(self.schema_path):
            with open(self.schema_path, 'r') as f:
                schema_sql = f.read()
                cursor.executescript(schema_sql)
            print("Database schema created successfully!")
        else:
            print("Schema file not found, using basic schema...")
            self._create_basic_schema(cursor)
        
        # Generate sample data
        self._generate_sample_data(cursor)
        
        conn.commit()
        conn.close()
        print("Database initialization complete!")
    
    def _create_basic_schema(self, cursor):
        """Fallback basic schema if file not found"""
        cursor.executescript('''
        CREATE TABLE IF NOT EXISTS tenants (
            tenant_id VARCHAR(50) PRIMARY KEY,
            tenant_name VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS dim_time (
            time_key INTEGER PRIMARY KEY,
            date_actual DATE NOT NULL,
            year_actual INTEGER NOT NULL,
            month_actual INTEGER NOT NULL,
            quarter_actual INTEGER NOT NULL
        );
        
        CREATE TABLE IF NOT EXISTS dim_supplier (
            supplier_key INTEGER PRIMARY KEY,
            tenant_id VARCHAR(50) NOT NULL,
            supplier_name VARCHAR(255) NOT NULL,
            country VARCHAR(100),
            supplier_tier VARCHAR(20),
            risk_level VARCHAR(20)
        );
        
        CREATE TABLE IF NOT EXISTS fact_spend (
            spend_fact_id INTEGER PRIMARY KEY,
            tenant_id VARCHAR(50) NOT NULL,
            time_key INTEGER NOT NULL,
            supplier_key INTEGER NOT NULL,
            spend_amount DECIMAL(15,2) NOT NULL
        );
        ''')
    
    def _generate_sample_data(self, cursor):
        """Generate multi-tenant sample data"""
        
        # Insert tenants
        tenants = [
            ('demo_tenant', 'Demo Corporation'),
            ('acme_corp', 'Acme Corporation'),
            ('global_tech', 'Global Tech Solutions')
        ]
        
        cursor.executemany(
            'INSERT OR IGNORE INTO tenants (tenant_id, tenant_name) VALUES (?, ?)',
            tenants
        )
        
        # Generate time dimension (shared across tenants)
        self._generate_time_dimension(cursor)
        
        # Generate data for each tenant
        for tenant_id, tenant_name in tenants:
            print(f"Generating sample data for {tenant_name}...")
            self._generate_tenant_data(cursor, tenant_id)
    
    def _generate_time_dimension(self, cursor):
        """Generate time dimension for 2 years"""
        start_date = datetime(2023, 1, 1)
        time_data = []
        
        for i in range(730):  # 2 years
            date = start_date + timedelta(days=i)
            time_data.append((
                i + 1,  # time_key
                date.strftime('%Y-%m-%d'),  # date_actual
                date.year,  # year_actual
                date.month,  # month_actual
                (date.month - 1) // 3 + 1  # quarter_actual
            ))
        
        cursor.executemany('''
            INSERT OR IGNORE INTO dim_time 
            (time_key, date_actual, year_actual, month_actual, quarter_actual)
            VALUES (?, ?, ?, ?, ?)
        ''', time_data)
    
    def _generate_tenant_data(self, cursor, tenant_id):
        """Generate sample data for a specific tenant"""
        
        # Suppliers for this tenant
        suppliers = [
            (f'{tenant_id}_sup_1', 'Acme Corp', 'USA', 'Tier 1', 'Low'),
            (f'{tenant_id}_sup_2', 'Global Tech Ltd', 'UK', 'Tier 1', 'Medium'),
            (f'{tenant_id}_sup_3', 'Asia Manufacturing', 'China', 'Tier 2', 'High'),
            (f'{tenant_id}_sup_4', 'Euro Supplies', 'Germany', 'Tier 1', 'Low'),
            (f'{tenant_id}_sup_5', 'Local Vendor', 'USA', 'Tier 3', 'Medium')
        ]
        
        supplier_keys = []
        for i, (sup_id, name, country, tier, risk) in enumerate(suppliers):
            supplier_key = int(f"{hash(tenant_id) % 1000}{i + 1}")
            supplier_keys.append(supplier_key)
            
            cursor.execute('''
                INSERT OR IGNORE INTO dim_supplier 
                (supplier_key, tenant_id, supplier_name, country, supplier_tier, risk_level)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (supplier_key, tenant_id, name, country, tier, risk))
        
        # Generate spend facts
        spend_data = []
        for i in range(200):  # 200 transactions per tenant
            spend_fact_id = int(f"{hash(tenant_id) % 10000}{i + 1}")
            spend_data.append((
                spend_fact_id,
                tenant_id,
                random.randint(1, 730),  # time_key
                random.choice(supplier_keys),  # supplier_key
                round(random.uniform(1000, 50000), 2)  # spend_amount
            ))
        
        cursor.executemany('''
            INSERT OR IGNORE INTO fact_spend 
            (spend_fact_id, tenant_id, time_key, supplier_key, spend_amount)
            VALUES (?, ?, ?, ?, ?)
        ''', spend_data)

    def get_tenant_spend_data(self, tenant_id):
        """Get spend data for specific tenant"""
        conn = sqlite3.connect(self.db_path)
        
        query = '''
        SELECT 
            fs.spend_amount,
            ds.supplier_name,
            dt.date_actual,
            dt.year_actual,
            dt.month_actual
        FROM fact_spend fs
        JOIN dim_supplier ds ON fs.supplier_key = ds.supplier_key
        JOIN dim_time dt ON fs.time_key = dt.time_key
        WHERE fs.tenant_id = ?
        '''
        
        df = pd.read_sql(query, conn, params=[tenant_id])
        conn.close()
        return df

    def get_tenant_kpis(self, tenant_id):
        """Get KPIs for specific tenant"""
        conn = sqlite3.connect(self.db_path)
        
        # Total spend for tenant
        spend_query = "SELECT SUM(spend_amount) as total FROM fact_spend WHERE tenant_id = ?"
        spend_df = pd.read_sql(spend_query, conn, params=[tenant_id])
        total_spend = spend_df.iloc[0]['total'] if not spend_df.empty else 0
        
        # Supplier count for tenant
        supplier_query = '''
            SELECT COUNT(DISTINCT supplier_key) as count 
            FROM dim_supplier WHERE tenant_id = ?
        '''
        supplier_df = pd.read_sql(supplier_query, conn, params=[tenant_id])
        supplier_count = supplier_df.iloc[0]['count'] if not supplier_df.empty else 0
        
        conn.close()
        
        return {
            "total_spend": float(total_spend) if total_spend else 0,
            "supplier_count": int(supplier_count),
            "avg_delivery_performance": 88.5,  # Placeholder
            "maverick_spend_percent": 12.3,    # Placeholder
            "cost_savings_ytd": 1250000.0      # Placeholder
        }