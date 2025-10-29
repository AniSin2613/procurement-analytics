import React, { useState } from 'react';
import styled from 'styled-components';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Navigation from './Navigation';
import ThemeToggle from '../common/ThemeToggle';
import TenantSelector from '../TenantSelector';

const LayoutContainer = styled.div`
  display: grid;
  grid-template-areas:
    "header header"
    "sidebar main";
  grid-template-columns: ${props => props.theme.components.sidebar.width} 1fr;
  grid-template-rows: ${props => props.theme.components.topBar.height} 1fr;
  min-height: 100vh;
  background: ${props => props.theme.colors.background};
`;

const Header = styled.header`
  grid-area: header;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 ${props => props.theme.spacing.lg};
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
`;

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
`;

const Logo = styled.h1`
  color: ${props => props.theme.colors.primary};
  margin: 0;
  font-size: 1.5rem;
`;

const UserInfo = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
`;

const Sidebar = styled.aside`
  grid-area: sidebar;
  background: ${props => props.theme.colors.surface};
  border-right: 1px solid ${props => props.theme.colors.border};
  padding: ${props => props.theme.spacing.md};
  overflow-y: auto;
`;

const Main = styled.main`
  grid-area: main;
  padding: ${props => props.theme.spacing.lg};
  background: ${props => props.theme.colors.background};
  overflow-y: auto;
`;

const DashboardLayout = ({ isDarkMode, toggleTheme }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedTenant, setSelectedTenant] = useState(user?.tenant_id || 'demo_tenant');

  const handlePageChange = (pageId) => {
    setActivePage(pageId);
    const routes = {
      dashboard: '/',
      spend: '/spend',
      suppliers: '/suppliers',
      'procurement-flow': '/procurement-flow',
      reports: '/reports',
      settings: '/settings'
    };
    navigate(routes[pageId] || '/');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <LayoutContainer>
      <Header>
        <HeaderLeft>
          <Logo>Procurement Analytics</Logo>
        </HeaderLeft>
        <HeaderRight>
          <UserInfo>
            <span>{user?.username}</span>
            <small>{user?.role}</small>
          </UserInfo>
          <ThemeToggle isDark={isDarkMode} toggle={toggleTheme} />
          <button onClick={handleLogout}>Logout</button>
        </HeaderRight>
      </Header>
      
      <Sidebar>
        <TenantSelector 
          currentTenant={selectedTenant}
          onTenantChange={setSelectedTenant}
        />
        <Navigation 
          activePage={activePage}
          onPageChange={handlePageChange}
        />
      </Sidebar>
      
      <Main>
        <Outlet />
      </Main>
    </LayoutContainer>
  );
};

export default DashboardLayout;
