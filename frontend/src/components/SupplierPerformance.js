import React, { useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const SupplierPerformance = () => {
  const { supplierData, fetchSupplierPerformance, loading } = useData();

  useEffect(() => {
    fetchSupplierPerformance();
  }, [fetchSupplierPerformance]);

  const formatPercent = (value) => {
    return `${(value * 100).toFixed(1)}%`;
  };

  const performanceData = supplierData?.map(supplier => ({
    name: supplier.supplier_name.length > 15 
      ? supplier.supplier_name.substring(0, 15) + '...' 
      : supplier.supplier_name,
    delivery: supplier.avg_delivery_rate * 100,
    quality: supplier.avg_quality_score * 100,
    compliance: supplier.avg_compliance_score * 100
  })) || [];

  if (loading && !supplierData) {
    return <div className="loading">Loading supplier performance...</div>;
  }

  return (
    <div>
      <h1>Supplier Performance</h1>
      
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-value">
            {supplierData?.length || 0}
          </div>
          <div className="metric-label">Total Suppliers</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {supplierData?.length 
              ? formatPercent(supplierData.reduce((acc, s) => acc + s.avg_delivery_rate, 0) / supplierData.length)
              : '0%'
            }
          </div>
          <div className="metric-label">Avg. Delivery Rate</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {supplierData?.length 
              ? formatPercent(supplierData.reduce((acc, s) => acc + s.avg_quality_score, 0) / supplierData.length)
              : '0%'
            }
          </div>
          <div className="metric-label">Avg. Quality Score</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-value">
            {supplierData?.length 
              ? formatPercent(supplierData.reduce((acc, s) => acc + s.avg_compliance_score, 0) / supplierData.length)
              : '0%'
            }
          </div>
          <div className="metric-label">Avg. Compliance</div>
        </div>
      </div>

      {performanceData.length > 0 && (
        <div className="chart-container">
          <h2>Supplier Performance Metrics</h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
              <Tooltip formatter={(value) => `${value.toFixed(1)}%`} />
              <Legend />
              <Bar dataKey="delivery" fill="#2196F3" name="On-Time Delivery" />
              <Bar dataKey="quality" fill="#4CAF50" name="Quality Score" />
              <Bar dataKey="compliance" fill="#FF9800" name="Compliance Score" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {supplierData && (
        <div className="card">
          <h2>Supplier Performance Details</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #ddd' }}>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Supplier</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Delivery Rate</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Quality Score</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Compliance</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Measurements</th>
                </tr>
              </thead>
              <tbody>
                {supplierData.map((supplier, index) => (
                  <tr key={supplier.supplier_id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px' }}>{supplier.supplier_name}</td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      {formatPercent(supplier.avg_delivery_rate)}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      {formatPercent(supplier.avg_quality_score)}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      {formatPercent(supplier.avg_compliance_score)}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      {supplier.measurement_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierPerformance;
