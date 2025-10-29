import React, { useState } from 'react';
import styled from 'styled-components';
import { useData } from '../../contexts/DataContext';
import { Treemap, ResponsiveContainer } from 'recharts';
import { Filter, ChevronRight, ChevronDown } from 'react-feather';

const Container = styled.div`
  display: grid;
  grid-template-columns: ${props => props.theme.components.sidebar.width} 1fr;
  gap: ${props => props.theme.spacing.lg};
  height: calc(100vh - ${props => props.theme.components.topBar.height});
`;

const FilterPanel = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.components.card.borderRadius};
  padding: ${props => props.theme.spacing.lg};
  box-shadow: ${props => props.theme.shadows.card};
`;

const VisualizationArea = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.components.card.borderRadius};
  padding: ${props => props.theme.spacing.lg};
  box-shadow: ${props => props.theme.shadows.card};
`;

const DimensionItem = styled.div`
  display: flex;
  align-items: center;
  padding: ${props => props.theme.spacing.sm};
  cursor: pointer;
  &:hover {
    background: ${props => props.theme.colors.background};
  }
`;

const SpendAnalysis = () => {
  const { spendData } = useData();
  const [dimensions] = useState([
    { id: 'region', label: 'Region', active: true },
    { id: 'category', label: 'Category', active: true },
    { id: 'supplier', label: 'Supplier', active: false },
    { id: 'costCenter', label: 'Cost Center', active: false }
  ]);

  return (
    <Container>
      <FilterPanel>
        <h3>Dimensions</h3>
        {dimensions.map(dim => (
          <DimensionItem key={dim.id}>
            <Filter size={16} style={{ marginRight: 8 }} />
            {dim.label}
            {dim.active ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </DimensionItem>
        ))}
      </FilterPanel>
      
      <VisualizationArea>
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={spendData}
            dataKey="value"
            nameKey="name"
            fill={theme => theme.colors.primary}
          />
        </ResponsiveContainer>
      </VisualizationArea>
    </Container>
  );
};

export default SpendAnalysis;
