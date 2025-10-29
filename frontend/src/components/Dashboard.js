import React, { useEffect, useState, useRef } from 'react';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import TenantSelector from './TenantSelector';

const Dashboard = () => {
  const { kpis, fetchKPIs, loading, spendData, fetchSpendAnalysis } = useData();
  const { user, logout, getToken } = useAuth();
  
  const isInternalUser = user?.user_type === 'internal';
  
  const [selectedTenant, setSelectedTenant] = useState(() => {
    if (isInternalUser) {
      return 'all';
    } else {
      return user?.tenant_id || 'demo_tenant';
    }
  });

  const [error, setError] = useState('');
  const fetchedRef = useRef(false);

  useEffect(() => {
    console.log('=== Dashboard useEffect ===');
    console.log('User:', user);
    console.log('Selected tenant:', selectedTenant);
    console.log('Is internal user:', isInternalUser);
    
    if (!user) {
      console.log('No user, skipping fetch');
      return;
    }
    
    let tenantToFetch;
    
    if (isInternalUser) {
      // Internal users: pass the selected tenant
      if (selectedTenant === 'all') {
        tenantToFetch = 'all';
      } else {
        tenantToFetch = selectedTenant;
      }
    } else {
      // Client users: always pass their specific tenant_id, never null
      tenantToFetch = user.tenant_id;
    }
    
    console.log('Calling fetchKPIs with:', tenantToFetch);
    fetchKPIs(tenantToFetch);
    fetchSpendAnalysis({ tenant_id: tenantToFetch });
    
  }, [fetchKPIs, fetchSpendAnalysis, selectedTenant, user, isInternalUser]);

  const fetchData = async () => {
    const token = getToken();
    console.log('Token in fetchData:', token);
    if (!token) {
      setError('No token available');
      return;
    }

    try {
      const headers = {
        'Authorization': `Bearer ${token}`,
      };
      console.log('Sending headers:', headers);
      const response = await fetch('http://localhost:8000/api/kpis', {
        headers,
      });
      console.log('Response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        // Handle successful data fetching
        setError(''); // clear error on success
      } else if (response.status === 401) {
        setError('Session expired. Please log in again.');
      } else {
        setError(`Failed to load dashboard: ${response.status}`);
      }
    } catch (error) {
      console.error('Fetch error:', error);
      setError('Network error. Please check if the backend is running.');
    }
  };

  useEffect(() => {
    if (!fetchedRef.current) {
      fetchedRef.current = true;
      fetchData();
    }
  }, []);

  const handleTenantChange = (tenantId) => {
    console.log('Dashboard: Tenant changed to:', tenantId);
    if (isInternalUser) {
      setSelectedTenant(tenantId);
    } else {
      console.log('Client user attempted to change tenant - ignored');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatPercent = (value) => {
    return `${value.toFixed(1)}%`;
  };

  // Dynamic monthly data based on actual total spend
  const getMonthlyData = () => {
    const totalSpend = kpis?.total_spend || 1000000;
    const monthlyBase = totalSpend / 12;
    
    return [
      { month: 'Jan', spend: monthlyBase * 0.9 },
      { month: 'Feb', spend: monthlyBase * 0.8 },
      { month: 'Mar', spend: monthlyBase * 1.1 },
      { month: 'Apr', spend: monthlyBase * 1.0 },
      { month: 'May', spend: monthlyBase * 1.2 },
      { month: 'Jun', spend: monthlyBase * 1.1 },
    ];
  };

  const categoryData = [
    { name: 'IT Hardware', value: 35, color: '#2196F3' },
    { name: 'Professional Services', value: 25, color: '#4CAF50' },
    { name: 'Office Supplies', value: 20, color: '#FF9800' },
    { name: 'Raw Materials', value: 15, color: '#9C27B0' },
    { name: 'Marketing', value: 5, color: '#F44336' },
  ];

  const toPieData = (obj) => {
    if (!obj || typeof obj !== 'object') return [];
    return Object.entries(obj).map(([name, value]) => ({ name, value }));
  };
  const palette = ['#2196F3', '#4CAF50', '#FF9800', '#9C27B0', '#F44336', '#00ACC1', '#8D6E63', '#5C6BC0', '#009688', '#EF6C00'];

  if (loading && !kpis) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (!user || user.user_type !== 'internal') {
    return <div>Access restricted</div>;
  }

  const currentTenantDisplay = isInternalUser 
    ? (selectedTenant === 'all' ? 'All Tenants' : selectedTenant)
    : user?.tenant_id;

  return (
    <div>
      {error && <div className="error-message">{error}</div>}
      <h1>Procurement Analytics Dashboard</h1>
      
      <TenantSelector 
        onTenantChange={handleTenantChange} 
        currentTenant={selectedTenant}
      />
      
      {/* Enhanced debug info */}
      <div style={{ 
        marginBottom: '20px', 
        padding: '15px', 
        backgroundColor: kpis?.queried_tenant === 'all' ? '#ffebee' : '#e8f5e8', 
        borderRadius: '4px',
        fontSize: '14px',
        border: `2px solid ${kpis?.queried_tenant === 'all' ? '#f44336' : '#4caf50'}`
      }}>
        <strong>🎯 Viewing Data For:</strong> {currentTenantDisplay}
        <br />
        <strong>🔍 Backend Source:</strong> 
        <span style={{ 
          fontWeight: 'bold', 
          color: kpis?.queried_tenant === 'all' ? '#d32f2f' : '#2e7d32',
          backgroundColor: kpis?.queried_tenant === 'all' ? '#ffcdd2' : '#c8e6c9',
          padding: '2px 6px',
          borderRadius: '3px',
          marginLeft: '5px'
        }}>
          {kpis?.queried_tenant || 'unknown'}
        </span>
        <br />
        <strong>👤 User:</strong> {user?.username} ({user?.role}) - {isInternalUser ? 'Internal User' : 'Client User'}
        <br />
        <strong>📊 Data Status:</strong> {kpis ? 'Loaded' : 'No Data'} | 
        <strong> Loading:</strong> {loading ? 'Yes' : 'No'}
        <br />
        <strong>🔧 Selected Tenant State:</strong> {selectedTenant}
      </div>
      
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-value">
            {kpis ? formatCurrency(kpis.total_spend) : '$0'}
          </div>
          <div className="metric-label">Total Spend (YTD)</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {kpis ? kpis.supplier_count : '0'}
          </div>
          <div className="metric-label">Active Suppliers</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {kpis ? formatPercent(kpis.avg_delivery_performance) : '0%'}
          </div>
          <div className="metric-label">Avg. On-Time Delivery</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {kpis ? formatPercent(kpis.maverick_spend_percent) : '0%'}
          </div>
          <div className="metric-label">Maverick Spend</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {kpis ? formatCurrency(kpis.cost_savings_ytd) : '$0'}
          </div>
          <div className="metric-label">Cost Savings (YTD)</div>
        </div>
      </div>

      <div className="chart-container">
        <h2>Monthly Spend Trend</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={getMonthlyData()}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            <Bar dataKey="spend" fill="#2196F3" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-container">
        <h2>Spend by Category</h2>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={categoryData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${name}: ${value}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {categoryData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* New Charts */}
      <div>
        <h3>Spend by Business Unit</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={toPieData(spendData?.spend_by_business_unit)}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${name}: ${((value || 0) / (kpis?.total_spend || 1) * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {toPieData(spendData?.spend_by_business_unit).map((entry, index) => (
                <Cell key={`cell-business-unit-${index}`} fill={palette[index % palette.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h3>Spend by Contract</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={toPieData(spendData?.spend_by_contract)}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${name}: ${((value || 0) / (kpis?.total_spend || 1) * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {toPieData(spendData?.spend_by_contract).map((entry, index) => (
                <Cell key={`cell-contract-${index}`} fill={palette[index % palette.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h3>Spend by Payment Term</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={toPieData(spendData?.spend_by_payment_term)}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${name}: ${((value || 0) / (kpis?.total_spend || 1) * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {toPieData(spendData?.spend_by_payment_term).map((entry, index) => (
                <Cell key={`cell-payment-term-${index}`} fill={palette[index % palette.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h3>Spend by Currency</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={toPieData(spendData?.spend_by_currency)}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${name}: ${((value || 0) / (kpis?.total_spend || 1) * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {toPieData(spendData?.spend_by_currency).map((entry, index) => (
                <Cell key={`cell-currency-${index}`} fill={palette[index % palette.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default Dashboard;