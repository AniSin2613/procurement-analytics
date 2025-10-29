-- =====================================================
-- PROCUREMENT ANALYTICS OLAP DATABASE SCHEMA
-- Multi-Tenant Star Schema Design
-- =====================================================

-- =====================================================
-- TENANT MANAGEMENT
-- =====================================================

-- Master tenant/customer table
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
);

-- Tenant users for authentication and access control
CREATE TABLE IF NOT EXISTS tenant_users (
    user_id VARCHAR(50) PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255),
    role VARCHAR(50) NOT NULL, -- procurement_analyst, category_manager, cfo, admin
    permissions TEXT, -- JSON array of permissions
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id)
);

-- =====================================================
-- DIMENSION TABLES (Type 2 Slowly Changing Dimensions)
-- =====================================================

-- Time Dimension (Shared across all tenants)
CREATE TABLE IF NOT EXISTS dim_time (
    time_key INTEGER PRIMARY KEY,
    date_actual DATE NOT NULL,
    day_of_week INTEGER NOT NULL,
    day_name VARCHAR(20) NOT NULL,
    day_of_month INTEGER NOT NULL,
    day_of_year INTEGER NOT NULL,
    week_of_year INTEGER NOT NULL,
    month_actual INTEGER NOT NULL,
    month_name VARCHAR(20) NOT NULL,
    quarter_actual INTEGER NOT NULL,
    quarter_name VARCHAR(10) NOT NULL,
    year_actual INTEGER NOT NULL,
    fiscal_year INTEGER NOT NULL,
    fiscal_quarter INTEGER NOT NULL,
    fiscal_month INTEGER NOT NULL,
    is_weekend BOOLEAN DEFAULT FALSE,
    is_holiday BOOLEAN DEFAULT FALSE,
    holiday_name VARCHAR(100),
    -- OLAP Optimization
    year_month VARCHAR(7), -- 2024-01
    year_quarter VARCHAR(7), -- 2024-Q1
    fiscal_period VARCHAR(20) -- FY2024-Q1
);

-- Supplier Dimension (Tenant-specific)
CREATE TABLE IF NOT EXISTS dim_supplier (
    supplier_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    supplier_id VARCHAR(50) NOT NULL, -- Business key from source system
    supplier_name VARCHAR(255) NOT NULL,
    supplier_code VARCHAR(50),
    
    -- Supplier Classification
    supplier_tier VARCHAR(20), -- Tier 1, Tier 2, Tier 3, Tier 4
    supplier_category VARCHAR(100), -- Strategic, Preferred, Approved, Conditional
    supplier_status VARCHAR(50), -- Active, Inactive, Suspended, Blacklisted
    risk_level VARCHAR(20), -- Low, Medium, High, Critical
    
    -- Location Hierarchy
    country VARCHAR(100),
    region VARCHAR(100),
    state_province VARCHAR(100),
    city VARCHAR(100),
    postal_code VARCHAR(20),
    
    -- Business Information
    industry VARCHAR(100),
    company_size VARCHAR(50), -- Small, Medium, Large, Enterprise
    ownership_type VARCHAR(50), -- Public, Private, Government, Non-profit
    
    -- Diversity & Sustainability
    is_diverse_supplier BOOLEAN DEFAULT FALSE,
    diversity_certifications TEXT, -- JSON array
    sustainability_rating VARCHAR(10),
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, supplier_id, effective_date)
);

-- Category Dimension (Tenant-specific with hierarchy)
CREATE TABLE IF NOT EXISTS dim_category (
    category_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    category_id VARCHAR(50) NOT NULL,
    
    -- Category Hierarchy (Level 1 = highest)
    category_level_1 VARCHAR(100), -- Direct/Indirect Materials
    category_level_2 VARCHAR(100), -- IT, Marketing, Raw Materials
    category_level_3 VARCHAR(100), -- Hardware, Software, Office Supplies
    category_level_4 VARCHAR(100), -- Laptops, Servers, Printers
    category_level_5 VARCHAR(100), -- Most granular level
    
    category_name VARCHAR(255) NOT NULL,
    category_code VARCHAR(50),
    category_description TEXT,
    
    -- Classification
    spend_type VARCHAR(50), -- Direct, Indirect, Services, CapEx, OpEx
    category_group VARCHAR(100),
    procurement_method VARCHAR(50), -- RFQ, Auction, Contract, Catalog
    
    -- Risk & Compliance
    risk_category VARCHAR(50),
    compliance_requirements TEXT, -- JSON array
    requires_approval BOOLEAN DEFAULT FALSE,
    approval_threshold DECIMAL(15,2),
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, category_id, effective_date)
);

-- Buyer/Procurement Team Dimension (Tenant-specific)
CREATE TABLE IF NOT EXISTS dim_buyer (
    buyer_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    buyer_id VARCHAR(50) NOT NULL,
    buyer_name VARCHAR(255) NOT NULL,
    employee_id VARCHAR(50),
    
    -- Organizational Hierarchy
    department VARCHAR(100),
    business_unit VARCHAR(100),
    cost_center VARCHAR(50),
    location VARCHAR(100),
    
    -- Role Information
    job_title VARCHAR(100),
    procurement_role VARCHAR(50), -- Senior Buyer, Category Manager, Strategic Sourcing
    approval_limit DECIMAL(15,2),
    manager_name VARCHAR(255),
    
    -- Contact Information
    email VARCHAR(255),
    phone VARCHAR(50),
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, buyer_id, effective_date)
);

-- Cost Center Dimension (Tenant-specific with hierarchy)
CREATE TABLE IF NOT EXISTS dim_cost_center (
    cost_center_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    cost_center_id VARCHAR(50) NOT NULL,
    cost_center_name VARCHAR(255) NOT NULL,
    cost_center_code VARCHAR(50),
    
    -- Organizational Hierarchy
    company_code VARCHAR(50),
    business_unit VARCHAR(100),
    department VARCHAR(100),
    sub_department VARCHAR(100),
    project_code VARCHAR(50),
    
    -- Financial Information
    budget_amount DECIMAL(15,2),
    currency VARCHAR(10),
    budget_period VARCHAR(20), -- Annual, Quarterly, Monthly
    
    -- Management
    manager_name VARCHAR(255),
    budget_owner VARCHAR(255),
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, cost_center_id, effective_date)
);

-- Material/Product Dimension (Tenant-specific)
CREATE TABLE IF NOT EXISTS dim_material (
    material_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    material_id VARCHAR(50) NOT NULL,
    material_name VARCHAR(255) NOT NULL,
    material_code VARCHAR(50),
    material_description TEXT,
    
    -- Product Hierarchy
    material_group VARCHAR(100),
    material_subgroup VARCHAR(100),
    product_line VARCHAR(100),
    brand VARCHAR(100),
    
    -- Specifications
    unit_of_measure VARCHAR(50),
    standard_price DECIMAL(15,2),
    currency VARCHAR(10),
    weight DECIMAL(10,3),
    weight_unit VARCHAR(10),
    
    -- Classification
    abc_classification VARCHAR(5), -- A, B, C classification
    xyz_classification VARCHAR(5), -- X, Y, Z classification
    criticality VARCHAR(20), -- Critical, Important, Standard
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, material_id, effective_date)
);

-- Geography/Region Dimension (Can be shared or tenant-specific)
CREATE TABLE IF NOT EXISTS dim_geography (
    geography_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50), -- NULL for shared geography
    location_id VARCHAR(50) NOT NULL,
    
    -- Geographic Hierarchy
    continent VARCHAR(50),
    region VARCHAR(100),
    country VARCHAR(100),
    country_code VARCHAR(10),
    state_province VARCHAR(100),
    city VARCHAR(100),
    postal_code VARCHAR(20),
    
    -- Additional Information
    time_zone VARCHAR(50),
    currency VARCHAR(10),
    language VARCHAR(50),
    
    -- Business Information
    is_domestic BOOLEAN DEFAULT FALSE,
    trade_region VARCHAR(100), -- NAFTA, EU, APAC, etc.
    tax_jurisdiction VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id)
);

-- Business Unit Dimension (Tenant-specific)
CREATE TABLE IF NOT EXISTS dim_business_unit (
    business_unit_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    business_unit_id VARCHAR(50) NOT NULL,
    business_unit_name VARCHAR(255) NOT NULL,
    business_unit_code VARCHAR(50),
    
    -- Organizational Hierarchy
    parent_business_unit VARCHAR(100),
    department VARCHAR(100),
    division VARCHAR(100),
    
    -- Financial Information
    budget_amount DECIMAL(15,2),
    currency VARCHAR(10),
    
    -- Management
    manager_name VARCHAR(255),
    location VARCHAR(100),
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, business_unit_id, effective_date)
);

-- Contract Dimension (Tenant-specific)
CREATE TABLE IF NOT EXISTS dim_contract (
    contract_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    contract_id VARCHAR(50) NOT NULL,
    contract_name VARCHAR(255) NOT NULL,
    contract_code VARCHAR(50),
    supplier_id VARCHAR(50) NOT NULL,
    
    -- Contract Details
    contract_type VARCHAR(50), -- Framework, Spot, Long-term
    contract_status VARCHAR(50), -- Active, Expired, Terminated
    start_date DATE,
    end_date DATE,
    renewal_date DATE,
    
    -- Financial Terms
    total_contract_value DECIMAL(15,2),
    currency VARCHAR(10),
    payment_terms VARCHAR(100),
    
    -- Terms and Conditions
    delivery_terms VARCHAR(255),
    warranty_period INTEGER, -- months
    penalty_clauses TEXT,
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, contract_id, effective_date)
);

-- Payment Term Dimension (Tenant-specific)
CREATE TABLE IF NOT EXISTS dim_payment_term (
    payment_term_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    payment_term_id VARCHAR(50) NOT NULL,
    payment_term_name VARCHAR(255) NOT NULL,
    payment_term_code VARCHAR(50),
    
    -- Payment Details
    payment_method VARCHAR(50), -- Net, COD, Credit Card, Wire Transfer
    payment_window INTEGER, -- days
    discount_percentage DECIMAL(5,4),
    discount_days INTEGER,
    
    -- Terms Description
    description TEXT,
    
    -- SCD Type 2 fields
    effective_date DATE NOT NULL,
    expiry_date DATE DEFAULT '2099-12-31',
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(tenant_id, payment_term_id, effective_date)
);

-- Currency Dimension (Shared or tenant-specific)
CREATE TABLE IF NOT EXISTS dim_currency (
    currency_key INTEGER PRIMARY KEY,
    tenant_id VARCHAR(50), -- NULL for shared currencies
    currency_id VARCHAR(10) NOT NULL,
    currency_name VARCHAR(100),
    currency_code VARCHAR(10) NOT NULL,
    currency_symbol VARCHAR(10),
    
    -- Exchange Rate Information
    exchange_rate_to_base DECIMAL(10,4),
    base_currency VARCHAR(10) DEFAULT 'USD',
    last_updated TIMESTAMP,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    UNIQUE(currency_code, tenant_id)
);

-- =====================================================
-- FACT TABLES (Transaction-level data)
-- =====================================================

-- Spend Fact Table (Core transaction data)
CREATE TABLE IF NOT EXISTS fact_spend (
    spend_fact_id BIGINT PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    
    -- Dimension Keys
    time_key INTEGER NOT NULL,
    supplier_key INTEGER NOT NULL,
    category_key INTEGER NOT NULL,
    buyer_key INTEGER NOT NULL,
    cost_center_key INTEGER NOT NULL,
    material_key INTEGER,
    geography_key INTEGER,
    business_unit_key INTEGER NOT NULL,
    contract_key INTEGER NOT NULL,
    payment_term_key INTEGER NOT NULL,
    currency_key INTEGER NOT NULL,
    
    -- Business Keys (for data lineage)
    transaction_id VARCHAR(100),
    po_number VARCHAR(50),
    invoice_number VARCHAR(50),
    line_number INTEGER,
    
    -- Measures (Additive)
    spend_amount DECIMAL(15,2) NOT NULL,
    quantity DECIMAL(15,3),
    unit_price DECIMAL(15,4),
    discount_amount DECIMAL(15,2) DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    total_amount DECIMAL(15,2) NOT NULL,
    
    -- Currency Information
    original_currency VARCHAR(10),
    exchange_rate DECIMAL(10,4) DEFAULT 1,
    base_currency VARCHAR(10) DEFAULT 'USD',
    
    -- Semi-Additive Measures
    budget_amount DECIMAL(15,2),
    savings_amount DECIMAL(15,2),
    
    -- Non-Additive Measures/Attributes
    transaction_type VARCHAR(50), -- PO, Invoice, Payment, Credit
    payment_terms VARCHAR(100),
    delivery_terms VARCHAR(100),
    
    -- Flags for Analysis
    is_maverick_spend BOOLEAN DEFAULT FALSE,
    is_emergency_purchase BOOLEAN DEFAULT FALSE,
    is_strategic_category BOOLEAN DEFAULT FALSE,
    
    -- Audit Fields
    source_system VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign Keys
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    FOREIGN KEY (time_key) REFERENCES dim_time(time_key),
    FOREIGN KEY (supplier_key) REFERENCES dim_supplier(supplier_key),
    FOREIGN KEY (category_key) REFERENCES dim_category(category_key),
    FOREIGN KEY (buyer_key) REFERENCES dim_buyer(buyer_key),
    FOREIGN KEY (cost_center_key) REFERENCES dim_cost_center(cost_center_key),
    FOREIGN KEY (material_key) REFERENCES dim_material(material_key),
    FOREIGN KEY (geography_key) REFERENCES dim_geography(geography_key),
    FOREIGN KEY (business_unit_key) REFERENCES dim_business_unit(business_unit_key),
    FOREIGN KEY (contract_key) REFERENCES dim_contract(contract_key),
    FOREIGN KEY (payment_term_key) REFERENCES dim_payment_term(payment_term_key),
    FOREIGN KEY (currency_key) REFERENCES dim_currency(currency_key)
);

-- Purchase Order Fact Table
CREATE TABLE IF NOT EXISTS fact_purchase_order (
    po_fact_id BIGINT PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    
    -- Dimension Keys
    time_key INTEGER NOT NULL, -- PO Creation Date
    supplier_key INTEGER NOT NULL,
    category_key INTEGER NOT NULL,
    buyer_key INTEGER NOT NULL,
    cost_center_key INTEGER NOT NULL,
    
    -- Business Keys
    po_number VARCHAR(50) NOT NULL,
    po_line_number INTEGER,
    pr_number VARCHAR(50), -- Purchase Requisition
    
    -- Measures
    po_amount DECIMAL(15,2) NOT NULL,
    po_quantity DECIMAL(15,3),
    po_unit_price DECIMAL(15,4),
    
    -- Process Metrics (Days)
    pr_to_po_days INTEGER,
    po_approval_days INTEGER,
    supplier_confirmation_days INTEGER,
    
    -- Status Information
    po_status VARCHAR(50),
    approval_status VARCHAR(50),
    
    -- Important Dates (as dimension keys)
    requested_delivery_date_key INTEGER,
    promised_delivery_date_key INTEGER,
    actual_delivery_date_key INTEGER,
    
    -- Audit Fields
    source_system VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    FOREIGN KEY (time_key) REFERENCES dim_time(time_key),
    FOREIGN KEY (supplier_key) REFERENCES dim_supplier(supplier_key),
    FOREIGN KEY (category_key) REFERENCES dim_category(category_key),
    FOREIGN KEY (buyer_key) REFERENCES dim_buyer(buyer_key),
    FOREIGN KEY (cost_center_key) REFERENCES dim_cost_center(cost_center_key)
);

-- Supplier Performance Fact Table
CREATE TABLE IF NOT EXISTS fact_supplier_performance (
    performance_fact_id BIGINT PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    
    -- Dimension Keys
    time_key INTEGER NOT NULL, -- Measurement Period
    supplier_key INTEGER NOT NULL,
    category_key INTEGER,
    contract_key INTEGER,
    
    -- Performance Measures (Ratios/Percentages)
    on_time_delivery_rate DECIMAL(5,4), -- 0.0000 to 1.0000
    quality_score DECIMAL(5,4),
    compliance_score DECIMAL(5,4),
    cost_competitiveness DECIMAL(5,4),
    innovation_score DECIMAL(5,4),
    
    -- Volume Measures
    total_orders INTEGER DEFAULT 0,
    delivered_on_time INTEGER DEFAULT 0,
    quality_issues INTEGER DEFAULT 0,
    compliance_violations INTEGER DEFAULT 0,
    
    -- Financial Impact
    total_spend_amount DECIMAL(15,2),
    savings_delivered DECIMAL(15,2),
    cost_avoidance DECIMAL(15,2),
    
    -- Service Measures
    response_time_hours DECIMAL(8,2),
    resolution_time_hours DECIMAL(8,2),
    
    -- Risk Measures
    risk_incidents INTEGER DEFAULT 0,
    audit_score DECIMAL(5,4),
    
    -- Measurement Period
    measurement_period VARCHAR(20), -- Monthly, Quarterly, Annual
    
    -- Audit Fields
    source_system VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    FOREIGN KEY (time_key) REFERENCES dim_time(time_key),
    FOREIGN KEY (supplier_key) REFERENCES dim_supplier(supplier_key),
    FOREIGN KEY (category_key) REFERENCES dim_category(category_key),
    FOREIGN KEY (contract_key) REFERENCES dim_contract(contract_key)
);

-- Invoice and Payment Fact Table
CREATE TABLE IF NOT EXISTS fact_invoice_payment (
    invoice_fact_id BIGINT PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    
    -- Dimension Keys
    invoice_date_key INTEGER NOT NULL,
    payment_date_key INTEGER,
    supplier_key INTEGER NOT NULL,
    cost_center_key INTEGER NOT NULL,
    
    -- Business Keys
    invoice_number VARCHAR(50) NOT NULL,
    po_number VARCHAR(50),
    payment_reference VARCHAR(50),
    
    -- Measures
    invoice_amount DECIMAL(15,2) NOT NULL,
    payment_amount DECIMAL(15,2),
    discount_taken DECIMAL(15,2) DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    
    -- Process Metrics
    days_to_approve INTEGER,
    days_to_pay INTEGER,
    early_payment_discount_rate DECIMAL(5,4),
    
    -- Status
    invoice_status VARCHAR(50),
    payment_status VARCHAR(50),
    payment_method VARCHAR(50),
    
    -- Flags
    is_early_payment BOOLEAN DEFAULT FALSE,
    is_disputed BOOLEAN DEFAULT FALSE,
    
    -- Audit Fields
    source_system VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    FOREIGN KEY (invoice_date_key) REFERENCES dim_time(time_key),
    FOREIGN KEY (payment_date_key) REFERENCES dim_time(time_key),
    FOREIGN KEY (supplier_key) REFERENCES dim_supplier(supplier_key),
    FOREIGN KEY (cost_center_key) REFERENCES dim_cost_center(cost_center_key)
);

-- =====================================================
-- AGGREGATE FACT TABLES (For Performance)
-- =====================================================

-- Monthly Spend Summary
CREATE TABLE IF NOT EXISTS fact_spend_monthly (
    monthly_spend_id BIGINT PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    
    -- Dimension Keys
    time_key INTEGER NOT NULL, -- First day of month
    supplier_key INTEGER NOT NULL,
    category_key INTEGER NOT NULL,
    cost_center_key INTEGER NOT NULL,
    business_unit_key INTEGER NOT NULL,
    
    -- Aggregated Measures
    total_spend_amount DECIMAL(15,2) NOT NULL,
    transaction_count INTEGER NOT NULL,
    unique_po_count INTEGER NOT NULL,
    avg_transaction_amount DECIMAL(15,2),
    
    -- Period-over-Period
    previous_month_spend DECIMAL(15,2),
    spend_growth_rate DECIMAL(7,4),
    
    -- Pre-calculated KPIs
    maverick_spend_amount DECIMAL(15,2) DEFAULT 0,
    maverick_spend_percentage DECIMAL(5,4) DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id),
    FOREIGN KEY (time_key) REFERENCES dim_time(time_key),
    FOREIGN KEY (supplier_key) REFERENCES dim_supplier(supplier_key),
    FOREIGN KEY (category_key) REFERENCES dim_category(category_key),
    FOREIGN KEY (cost_center_key) REFERENCES dim_cost_center(cost_center_key),
    FOREIGN KEY (business_unit_key) REFERENCES dim_business_unit(business_unit_key),
    
    UNIQUE(tenant_id, time_key, supplier_key, category_key, cost_center_key, business_unit_key)
);

-- =====================================================
-- OLAP INDEXES FOR PERFORMANCE
-- =====================================================

-- Time Dimension Indexes
CREATE INDEX IF NOT EXISTS idx_time_date ON dim_time(date_actual);
CREATE INDEX IF NOT EXISTS idx_time_year_month ON dim_time(year_actual, month_actual);
CREATE INDEX IF NOT EXISTS idx_time_fiscal ON dim_time(fiscal_year, fiscal_quarter);

-- Supplier Dimension Indexes
CREATE INDEX IF NOT EXISTS idx_supplier_tenant ON dim_supplier(tenant_id, is_current);
CREATE INDEX IF NOT EXISTS idx_supplier_tier ON dim_supplier(supplier_tier, is_current);
CREATE INDEX IF NOT EXISTS idx_supplier_risk ON dim_supplier(risk_level, is_current);

-- Category Dimension Indexes
CREATE INDEX IF NOT EXISTS idx_category_tenant ON dim_category(tenant_id, is_current);
CREATE INDEX IF NOT EXISTS idx_category_hierarchy ON dim_category(category_level_1, category_level_2, category_level_3);
CREATE INDEX IF NOT EXISTS idx_category_type ON dim_category(spend_type, is_current);

-- New Dimension Indexes
CREATE INDEX IF NOT EXISTS idx_business_unit_tenant ON dim_business_unit(tenant_id, is_current);
CREATE INDEX IF NOT EXISTS idx_contract_tenant ON dim_contract(tenant_id, is_current);
CREATE INDEX IF NOT EXISTS idx_payment_term_tenant ON dim_payment_term(tenant_id, is_current);
CREATE INDEX IF NOT EXISTS idx_currency_code ON dim_currency(currency_code);

-- Fact Table Indexes (Critical for OLAP Performance)
CREATE INDEX IF NOT EXISTS idx_spend_tenant_time ON fact_spend(tenant_id, time_key);
CREATE INDEX IF NOT EXISTS idx_spend_supplier ON fact_spend(supplier_key);
CREATE INDEX IF NOT EXISTS idx_spend_category ON fact_spend(category_key);
CREATE INDEX IF NOT EXISTS idx_spend_buyer ON fact_spend(buyer_key);
CREATE INDEX IF NOT EXISTS idx_spend_cost_center ON fact_spend(cost_center_key);
CREATE INDEX IF NOT EXISTS idx_spend_business_unit ON fact_spend(business_unit_key);
CREATE INDEX IF NOT EXISTS idx_spend_contract ON fact_spend(contract_key);
CREATE INDEX IF NOT EXISTS idx_spend_payment_term ON fact_spend(payment_term_key);
CREATE INDEX IF NOT EXISTS idx_spend_currency ON fact_spend(currency_key);

-- Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_spend_tenant_time_supplier ON fact_spend(tenant_id, time_key, supplier_key);
CREATE INDEX IF NOT EXISTS idx_spend_tenant_time_category ON fact_spend(tenant_id, time_key, category_key);
CREATE INDEX IF NOT EXISTS idx_spend_tenant_time_business_unit ON fact_spend(tenant_id, time_key, business_unit_key);

-- Performance Fact Indexes
CREATE INDEX IF NOT EXISTS idx_performance_tenant_time ON fact_supplier_performance(tenant_id, time_key);
CREATE INDEX IF NOT EXISTS idx_performance_supplier ON fact_supplier_performance(supplier_key);
CREATE INDEX IF NOT EXISTS idx_performance_contract ON fact_supplier_performance(contract_key);

-- Monthly Aggregate Indexes
CREATE INDEX IF NOT EXISTS idx_monthly_tenant_time ON fact_spend_monthly(tenant_id, time_key);

-- =====================================================
-- DATA GOVERNANCE TABLES
-- =====================================================

-- Data Lineage Tracking
CREATE TABLE IF NOT EXISTS data_lineage (
    lineage_id BIGINT PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    source_system VARCHAR(50) NOT NULL,
    source_table VARCHAR(100) NOT NULL,
    target_table VARCHAR(100) NOT NULL,
    transformation_rules TEXT,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    record_count BIGINT,
    data_quality_score DECIMAL(5,4),
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id)
);

-- Data Quality Monitoring
CREATE TABLE IF NOT EXISTS data_quality_metrics (
    quality_id BIGINT PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    column_name VARCHAR(100),
    quality_rule VARCHAR(255) NOT NULL,
    quality_score DECIMAL(5,4) NOT NULL,
    failed_records INTEGER DEFAULT 0,
    total_records INTEGER NOT NULL,
    measurement_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id)
);

-- =====================================================
-- INITIAL DATA SETUP
-- =====================================================

-- Insert default tenant for demo
INSERT OR IGNORE INTO tenants (tenant_id, tenant_name, tenant_type, subscription_tier) 
VALUES ('demo_tenant', 'Demo Corporation', 'enterprise', 'premium');

-- Insert demo users
INSERT OR IGNORE INTO tenant_users (user_id, tenant_id, username, role, permissions) VALUES 
('analyst_001', 'demo_tenant', 'analyst', 'procurement_analyst', '["read_spend", "read_suppliers"]'),
('manager_001', 'demo_tenant', 'manager', 'category_manager', '["read_spend", "read_suppliers", "manage_categories"]'),
('cfo_001', 'demo_tenant', 'cfo', 'cfo', '["read_all", "export_all", "manage_users"]');