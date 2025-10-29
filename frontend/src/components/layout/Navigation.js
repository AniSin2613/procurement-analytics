import React from 'react';
import styled from 'styled-components';
import { Home, PieChart, Users, Package, FileText, Settings } from 'react-feather';

const Nav = styled.nav`
  margin-top: ${props => props.theme.spacing.xl};
`;

const NavItem = styled.div`
  display: flex;
  align-items: center;
  padding: ${props => props.theme.spacing.md};
  color: ${props => props.active ? props.theme.colors.primary : props.theme.colors.textSecondary};
  cursor: pointer;
  border-radius: 8px;
  margin-bottom: ${props => props.theme.spacing.xs};

  &:hover {
    background: ${props => props.theme.colors.background};
  }

  svg {
    margin-right: ${props => props.theme.spacing.md};
  }
`;

const Navigation = ({ activePage, onPageChange }) => {
  const menuItems = [
    { id: 'dashboard', icon: Home, label: 'Dashboard' },
    { id: 'spend', icon: PieChart, label: 'Spend Analysis' },
    { id: 'suppliers', icon: Users, label: 'Suppliers' },
    { id: 'categories', icon: Package, label: 'Categories' },
    { id: 'reports', icon: FileText, label: 'Reports' },
    { id: 'settings', icon: Settings, label: 'Settings' }
  ];

  return (
    <Nav>
      {menuItems.map(item => (
        <NavItem
          key={item.id}
          active={activePage === item.id}
          onClick={() => onPageChange(item.id)}
        >
          <item.icon size={20} />
          {item.label}
        </NavItem>
      ))}
    </Nav>
  );
};

export default Navigation;
