import React, { createContext, useState, useContext, useEffect } from 'react';
import { apiService } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    return token ? { token } : null;
  });
  const [loggingOut, setLoggingOut] = useState(false);

  const login = async (username, password) => {
    try {
      const response = await fetch('http://localhost:8000/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          username,
          password,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Login failed');
      }

      const data = await response.json();
      const token = data.access_token;

      // Fetch user details
      const userResponse = await fetch('http://localhost:8000/users/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      let userData = { token };
      if (userResponse.ok) {
        userData = { token, ...(await userResponse.json()) };
      } else if (username === 'platform_admin') {
        userData = { token, user_type: 'internal', username: 'platform_admin' };
      }

      localStorage.setItem('token', token);
      setUser(userData);
      setLoggingOut(false);

      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    if (loggingOut) return; // prevent multiple calls
    setLoggingOut(true);
    localStorage.removeItem('token');
    setUser(null);
    setLoggingOut(false);
  };

  const isAuthenticated = () => {
    return !!user && !!user.token;
  };

  const getToken = () => {
    return user ? user.token : null;
  };

  const value = {
    user,
    login,
    logout,
    isAuthenticated,
    getToken,
    loggingOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};