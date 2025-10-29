import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (loading) return; // prevent double submit
    setLoading(true);
    setError('');

    console.log('Attempting login with:', { username, password });

    try {
      const result = await login(username, password);

      if (result.success) {
        navigate('/dashboard'); // Redirect on success
      } else {
        setError(result.error || 'Login failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Connection error. Please check if the backend server is running.');
    }

    setLoading(false);
  };

  const demoAccounts = [
    {
      tenant: 'Demo Corporation (Client Users)',
      accounts: [
        { username: 'analyst', password: 'analyst123', role: 'Procurement Analyst' },
        { username: 'manager', password: 'manager123', role: 'Category Manager' },
        { username: 'cfo', password: 'cfo123', role: 'Client CFO' }
      ]
    },
    {
      tenant: 'Platform Internal Users',
      accounts: [
        { username: 'platform_admin', password: 'admin123', role: 'Platform Administrator' },
        { username: 'platform_analyst', password: 'platform123', role: 'Platform Analyst' }
      ]
    }
  ];

  const fillCredentials = (username, password) => {
    setUsername(username);
    setPassword(password);
  };

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={(e) => e.preventDefault()}>
        <h2>Procurement Analytics Platform</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>Multi-Tenant OLAP System</p>

        <div className="form-group">
          <label htmlFor="username">Username:</label>
          <input
            type="text"
            id="username"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!loading) handleSubmit(e);
              }
            }}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password:</label>
          <input
            type="password"
            id="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!loading) handleSubmit(e);
              }
            }}
            required
          />
        </div>

        <button
          type="button"
          className="btn-primary"
          disabled={loading}
          onClick={handleSubmit}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>

        {error && <div className="error-message">{error}</div>}

        <div style={{ marginTop: '30px', fontSize: '0.85em', color: '#666' }}>
          <h3 style={{ marginBottom: '15px' }}>Demo Accounts (Click to Fill):</h3>
          {demoAccounts.map((group, index) => (
            <div key={index} style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#333', marginBottom: '8px' }}>{group.tenant}:</h4>
              {group.accounts.map((account, accIndex) => (
                <div
                  key={accIndex}
                  style={{
                    marginBottom: '5px',
                    padding: '5px',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                  onClick={() => fillCredentials(account.username, account.password)}
                >
                  <strong>{account.username}</strong> / {account.password} ({account.role})
                </div>
              ))}
            </div>
          ))}
        </div>
      </form>
    </div>
  );
};

export default Login;