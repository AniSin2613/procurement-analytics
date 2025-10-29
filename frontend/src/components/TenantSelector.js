import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';

const TenantSelector = ({ onTenantChange, currentTenant }) => {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Updated logic: only internal users can see all tenants
  const isInternalUser = user?.user_type === 'internal';

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        if (isInternalUser) {
          const tenantsData = await apiService.getAvailableTenants();
          setTenants(tenantsData);
        } else {
          setTenants([{
            tenant_id: user.tenant_id,
            tenant_name: getTenantDisplayName(user.tenant_id)
          }]);
        }
      } catch (error) {
        console.error('Error fetching tenants:', error);
        if (!isInternalUser) {
          setTenants([{
            tenant_id: user.tenant_id,
            tenant_name: getTenantDisplayName(user.tenant_id)
          }]);
        }
      }
      setLoading(false);
    };

    if (user) {
      fetchTenants();
    }
  }, [user, isInternalUser]);

  const getTenantDisplayName = (tenantId) => {
    const tenantNames = {
      'demo_tenant': 'Demo Corporation',
      'acme_corp': 'Acme Corporation',
      'global_tech': 'Global Tech Solutions'
    };
    return tenantNames[tenantId] || tenantId;
  };

  const handleTenantChange = (e) => {
    const selectedTenant = e.target.value;
    onTenantChange(selectedTenant);
  };

  if (loading) {
    return <div>Loading tenant information...</div>;
  }

  // Show read-only info for client users
  if (!isInternalUser) {
    return (
      <div style={{ 
        marginBottom: '20px', 
        padding: '15px', 
        backgroundColor: '#e8f5e8', 
        borderRadius: '8px',
        border: '1px solid #4caf50'
      }}>
        <div style={{ 
          fontWeight: 'bold',
          color: '#2e7d32',
          marginBottom: '5px'
        }}>
          Your Organization:
        </div>
        <div style={{ 
          fontSize: '16px',
          color: '#1b5e20'
        }}>
          {getTenantDisplayName(user.tenant_id)}
        </div>
        <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
          Client User - Access restricted to your organization only
        </div>
      </div>
    );
  }

  // Show dropdown for internal users
  return (
    <div style={{ 
      marginBottom: '20px', 
      padding: '15px', 
      backgroundColor: '#fff3e0', 
      borderRadius: '8px',
      border: '1px solid #ff9800'
    }}>
      <div style={{ 
        marginBottom: '10px', 
        fontWeight: 'bold',
        color: '#e65100'
      }}>
        🔧 Platform Internal User: Multi-Tenant Access
      </div>
      <label htmlFor="tenant-selector" style={{ 
        display: 'block', 
        marginBottom: '8px', 
        fontWeight: 'bold',
        color: '#333'
      }}>
        Select Tenant to Analyze:
      </label>
      <select
        id="tenant-selector"
        value={currentTenant}
        onChange={handleTenantChange}
        style={{
          width: '100%',
          padding: '8px 12px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          fontSize: '14px',
          backgroundColor: 'white'
        }}
      >
        {tenants.map((tenant) => (
          <option key={tenant.tenant_id} value={tenant.tenant_id}>
            {tenant.tenant_name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default TenantSelector;