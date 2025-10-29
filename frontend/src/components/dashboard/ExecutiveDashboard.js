import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import KPICard from './KPICard';
import ChartCard from './ChartCard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const DashboardContainer = styled.div`
  padding: ${props => props.theme.spacing.lg};
`;

const KPIGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.xl};
`;

const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: ${props => props.theme.spacing.lg};
`;

const ExecutiveDashboard = () => {
  const { kpis, spendData, loading, error, fetchKPIs, fetchSpendAnalysis } = useData();
  const { user } = useAuth();
  const [selectedTenant, setSelectedTenant] = useState(user?.tenant_id || 'demo_tenant');

  useEffect(() => {
    if (user) {
      const tenantToFetch = user.user_type === 'internal' ? selectedTenant : user.tenant_id;
      fetchKPIs(tenantToFetch);
      fetchSpendAnalysis({ tenant_id: tenantToFetch });
    }
  }, [user, selectedTenant, fetchKPIs, fetchSpendAnalysis]);

  // Use backend spendData for monthly chart
  const monthlyData = spendData?.spend_by_month
    ? Object.entries(spendData.spend_by_month).map(([month, spend]) => ({ month, spend }))
    : [];

  console.log('=== DASHBOARD RENDER ===');
  console.log('Current KPIs:', kpis);
  console.log('Current loading:', loading);
  console.log('Current error:', error);

  if (error) {
    return (
      <DashboardContainer>
        <h2>Error loading dashboard</h2>
        <p>{error}</p>
      </DashboardContainer>
    );
  }

  if (loading && !kpis) {
    return (
      <DashboardContainer>
        <h2>Loading dashboard data...</h2>
        <p>Please wait while we fetch your analytics...</p>
      </DashboardContainer>
    );
  }

  if (!kpis) {
    return (
      <DashboardContainer>
        <h2>No data available</h2>
        <p>Unable to load dashboard data. Please try refreshing the page.</p>
        <button onClick={() => user && fetchKPIs(user.user_type === 'internal' ? selectedTenant : user.tenant_id)}>Retry</button>
      </DashboardContainer>
    );
  }

  // Sample data for charts
  const categoryData = [
    { name: 'IT Hardware', value: 35, color: '#BF2D42' },
    { name: 'Services', value: 25, color: '#D4596A' },
    { name: 'Supplies', value: 20, color: '#8C212F' },
    { name: 'Raw Materials', value: 15, color: '#6C757D' },
    { name: 'Other', value: 5, color: '#DEE2E6' },
  ];

  return (
    <DashboardContainer>
      <h1>Executive Dashboard</h1>
      
      <KPIGrid>
        <KPICard
          title="Total Spend (YTD)"
          value={kpis.total_spend}
          trend={-5.2}
          format="currency"
        />
        <KPICard
          title="Active Suppliers"
          value={kpis.supplier_count}
          trend={2.1}
          format="number"
        />
        <KPICard
          title="On-Time Delivery"
          value={kpis.avg_delivery_performance}
          trend={1.5}
          format="percent"
        />
        <KPICard
          title="Maverick Spend"
          value={kpis.maverick_spend_percent}
          trend={-2.3}
          format="percent"
        />
      </KPIGrid>

      <ChartsGrid>
        <ChartCard title="Monthly Spend Trend">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => `$${(value / 1000).toFixed(0)}K`} />
              <Line type="monotone" dataKey="spend" stroke="#BF2D42" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Spend by Category">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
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
        </ChartCard>
      </ChartsGrid>
    </DashboardContainer>
  );
};

export default ExecutiveDashboard;
