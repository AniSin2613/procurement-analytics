import React, { useState, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import { lightTheme, darkTheme } from './styles/theme';
import GlobalStyles from './styles/GlobalStyles';

// Context providers and hooks
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';

// Pages / Layout
import LoginPage from './components/auth/LoginPage';
import DashboardLayout from './components/layout/DashboardLayout';

// Route pages
import ExecutiveDashboard from './components/dashboard/ExecutiveDashboard';
import SpendAnalysis from './components/analysis/SpendAnalysis';
import SupplierPerformance from './components/suppliers/SupplierPerformance';
import ProcurementFlow from './components/transactions/ProcurementFlow';
import SettingsPanel from './components/settings/SettingsPanel';

// Guarded route using auth context
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  return isAuthenticated() ? children : <Navigate to="/login" />;
};

const App = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const toggleTheme = () => setIsDarkMode((v) => !v);

  console.log('App component rendered');

  return (
    <ThemeProvider theme={isDarkMode ? darkTheme : lightTheme}>
      <GlobalStyles />
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <Suspense fallback={<div>Loading...</div>}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                {/* Layout route with nested pages */}
                <Route
                  path="/*"
                  element={
                    <ProtectedRoute>
                      <DashboardLayout isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<ExecutiveDashboard />} />
                  <Route path="spend" element={<SpendAnalysis />} />
                  <Route path="suppliers" element={<SupplierPerformance />} />
                  <Route path="procurement-flow" element={<ProcurementFlow />} />
                  <Route
                    path="settings"
                    element={
                      <SettingsPanel
                        isDarkMode={isDarkMode}
                        toggleTheme={toggleTheme}
                        // ...existing code (pass refreshData if available)...
                      />
                    }
                  />
                </Route>
                <Route path="/" element={<Navigate to="/dashboard" />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;