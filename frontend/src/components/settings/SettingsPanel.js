import React from 'react';
import styled from 'styled-components';
import { Sun, Moon, RefreshCw, Download } from 'react-feather';

const Container = styled.div`
  max-width: 800px;
  margin: 0 auto;
`;

const Section = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.components.card.borderRadius};
  padding: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const SettingRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${props => props.theme.spacing.md} 0;
  border-bottom: 1px solid ${props => props.theme.colors.border};

  &:last-child {
    border-bottom: none;
  }
`;

const SettingsPanel = ({ isDarkMode, toggleTheme, refreshData }) => {
  return (
    <Container>
      <h1>Settings</h1>
      
      <Section>
        <h2>Appearance</h2>
        <SettingRow>
          <div>
            <h3>Theme</h3>
            <p>Switch between light and dark mode</p>
          </div>
          <button onClick={toggleTheme}>
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </SettingRow>
      </Section>

      <Section>
        <h2>Data Management</h2>
        <SettingRow>
          <div>
            <h3>Refresh Data</h3>
            <p>Update all analytics data</p>
          </div>
          <button onClick={refreshData}>
            <RefreshCw size={20} />
          </button>
        </SettingRow>
        <SettingRow>
          <div>
            <h3>Export Options</h3>
            <p>Download data in different formats</p>
          </div>
          <div>
            <button onClick={() => {}}>PDF</button>
            <button onClick={() => {}}>Excel</button>
          </div>
        </SettingRow>
      </Section>
    </Container>
  );
};

export default SettingsPanel;
