import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('access_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      // Add lightweight debug headers
      config.headers['X-Debug-Log'] = '1';
      config.headers['X-Client'] = 'frontend';
      console.log('API Request:', config.method.toUpperCase(), config.url, config.params || config.data);
      return config;
    });

    this.api.interceptors.response.use(
      (response) => {
        console.log('API Response:', response.config.url, response.data);
        return response;
      },
      (error) => {
        console.error('API Error:', error.response?.data || error.message);
        if (error.response?.status === 401) {
          localStorage.removeItem('access_token');
          window.location.reload();
        }
        return Promise.reject(error);
      }
    );
  }

  async login(username, password) {
    try {
      console.log('ApiService.login called with:', username);
      const form = new URLSearchParams();
      form.append('username', username);
      form.append('password', password);

      const response = await this.api.post('/token', form.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });
      console.log('Login response received:', response.data);
      return response.data;
    } catch (error) {
      console.error('Login API error:', error);
      throw error;
    }
  }

  async getCurrentUser() {
    try {
      const response = await this.api.get('/users/me');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async getAvailableTenants() {
    try {
      const response = await this.api.get('/api/tenants');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async getKPIs(tenantId = null) {
    try {
      console.log('ApiService.getKPIs called with tenantId:', tenantId);
      
      // Build URL with query parameter if tenantId is provided
      let url = '/api/kpis';
      const params = {};
      
      if (tenantId !== null && tenantId !== undefined) {
        params.tenant_id = tenantId;
      }
      
      console.log('Making KPI request with params:', params);
      const response = await this.api.get(url, { params });
      return response.data;
    } catch (error) {
      console.error('Get KPIs error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getSpendAnalysis(filters = {}) {
    try {
      console.log('ApiService.getSpendAnalysis called with filters:', filters);
      const response = await this.api.post('/api/spend-analysis', filters);
      return response.data;
    } catch (error) {
      console.error('Get spend analysis error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getSupplierPerformance(tenantId = null) {
    try {
      console.log('ApiService.getSupplierPerformance called with tenantId:', tenantId);
      
      let url = '/api/supplier-performance';
      const params = {};
      
      if (tenantId !== null && tenantId !== undefined) {
        params.tenant_id = tenantId;
      }
      
      console.log('Making supplier performance request with params:', params);
      const response = await this.api.get(url, { params });
      return response.data;
    } catch (error) {
      console.error('Get supplier performance error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getDebugInfo() {
    try {
      const response = await this.api.get('/api/debug/database-content');
      return response.data;
    } catch (error) {
      throw error;
    }
  }
}

export const apiService = new ApiService();