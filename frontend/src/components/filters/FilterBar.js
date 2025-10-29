import React from 'react';
import styled from 'styled-components';
import { Calendar, Filter } from 'react-feather';

const FilterContainer = styled.div`
  display: flex;
  gap: ${props => props.theme.spacing.md};
  margin-bottom: ${props => props.theme.spacing.xl};
  padding: ${props => props.theme.spacing.md};
  background: ${props => props.theme.colors.surface};
  border-radius: 8px;
  box-shadow: ${props => props.theme.shadows.card};
`;

const FilterGroup = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

const Select = styled.select`
  padding: ${props => props.theme.spacing.sm} ${props => props.theme.spacing.md};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 4px;
  background: ${props => props.theme.colors.background};
  color: ${props => props.theme.colors.text};
  font-size: ${props => props.theme.typography.small.fontSize};
`;

const FilterBar = ({ onFilterChange }) => {
  return (
    <FilterContainer>
      <FilterGroup>
        <Calendar size={16} />
        <Select onChange={e => onFilterChange('period', e.target.value)}>
          <option value="ytd">Year to Date</option>
          <option value="last_quarter">Last Quarter</option>
          <option value="last_year">Last Year</option>
        </Select>
      </FilterGroup>

      <FilterGroup>
        <Filter size={16} />
        <Select onChange={e => onFilterChange('region', e.target.value)}>
          <option value="all">All Regions</option>
          <option value="na">North America</option>
          <option value="emea">EMEA</option>
          <option value="apac">APAC</option>
        </Select>
      </FilterGroup>
    </FilterContainer>
  );
};

export default FilterBar;
