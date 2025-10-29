import React, { createContext, useState, useContext, useCallback } from 'react';
import { apiService } from '../services/api';
import { useAuth } from './AuthContext';
import axios from 'axios';

const DataContext = createContext();

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within DataProvider');
  }
  return context;
};

export const DataProvider = ({ children }) => {
  const { getToken } = useAuth();
  const [kpis, setKpis] = useState(null);
  const [spendData, setSpendData] = useState({
    total_spend: 0,
    spend_by_category: {},
    spend_by_supplier: {},
    spend_by_month: {},
    spend_by_business_unit: {},
    spend_by_contract: {},
    spend_by_payment_term: {},
    spend_by_currency: {},
    maverick_spend_percent: 0
  });
  const [supplierPerformance, setSupplierPerformance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchKPIs = useCallback(async (tenantId) => {
    try {
      console.log('DataContext: Fetching KPIs for tenant:', tenantId);
      setLoading(true);
      setError(null);
      const token = getToken();
      const response = await axios.get('http://localhost:8000/api/kpis', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        timeout: 10000,  // 10 seconds timeout
      });
      const data = response.data;
      console.log('DataContext: KPIs received:', data);
      setKpis(data);
    } catch (err) {
      console.error('DataContext: Error fetching KPIs:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  const fetchSpendAnalysis = useCallback(async (params) => {
    try {
      setLoading(true);
      const token = getToken();
      const response = await axios.post('http://localhost:8000/api/spend-analysis', params, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        timeout: 10000,  // 10 seconds timeout
      });
      setSpendData(response.data);
    } catch (err) {
      console.error('Error fetching spend analysis:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  const fetchSupplierPerformance = useCallback(async (tenantId) => {
    try {
      setLoading(true);
      const data = await apiService.getSupplierPerformance(tenantId);
      setSupplierPerformance(data);
    } catch (err) {
      console.error('Error fetching supplier performance:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const value = {
    kpis,
    spendData,
    supplierPerformance,
    loading,
    error,
    fetchKPIs,
    fetchSpendAnalysis,
    fetchSupplierPerformance
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};