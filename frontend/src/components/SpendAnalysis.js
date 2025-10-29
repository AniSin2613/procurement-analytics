import React, { useEffect, useState } from 'react';
import { useData } from '../contexts/DataContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

const SpendAnalysis = () => {
  const { spendData, fetchSpendAnalysis, loading } = useData();
  const [filters, setFilters] = useState({});

  useEffect(() => {
    fetchSpendAnalysis(filters);
  }, [fetchSpendAnalysis, filters]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const categoryChartData = spendData?.spend_by_category 
    ? Object.entries(spendData.spend_by_category).map(([name, value]) => ({
        name,
        amount: value
      }))
    : [];

  const supplierChartData = spendData?.spend_by_supplier
    ? Object.entries(spendData.spend_by_supplier).slice(0, 10).map(([name, value]) => ({
        name: name.length > 15 ? name.substring(0, 15) + '...' : name,
        amount: value
      }))
    : [];

  const monthlyChartData = spendData?.spend_by_month
    ? Object.entries(spendData.spend_by_month).map(([month, amount]) => ({
        month,
        amount
      }))
    : [];

  if (loading && !spendData) {
    return <div className="loading">Loading spend analysis...</div>;
  }

  return (
    <div>
      <h1>Spend Analysis</h1>
      
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-value">
            {formatCurrency(spendData?.total_spend || 0)}
          </div>
          <div className="metric-label">Total Spend</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {spendData?.maverick_spend_percent?.toFixed(1) || '0.0'}%
          </div>
          <div className="metric-label">Maverick Spend</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {Object.keys(spendData?.spend_by_category || {}).length}
          </div>
          <div className="metric-label">Active Categories</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {Object.keys(spendData?.spend_by_supplier || {}).length}
          </div>
          <div className="metric-label">Active Suppliers</div>
        </div>
      </div>

      {categoryChartData.length > 0 && (
        <div className="chart-container">
          <h2>Spend by Category</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="amount" fill="#2196F3" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {supplierChartData.length > 0 && (
        <div className="chart-container">
          <h2>Top 10 Suppliers by Spend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={supplierChartData} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`} />
              <YAxis type="category" dataKey="name" width={100} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="amount" fill="#4CAF50" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {monthlyChartData.length > 0 && (
        <div className="chart-container">
          <h2>Monthly Spend Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Line type="monotone" dataKey="amount" stroke="#FF9800" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default SpendAnalysis;