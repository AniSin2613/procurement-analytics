import React from 'react';
import styled from 'styled-components';
import { TrendingUp, TrendingDown } from 'react-feather';

const Card = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.components.card.borderRadius};
  padding: ${props => props.theme.spacing.lg};
  box-shadow: ${props => props.theme.shadows.card};
  transition: ${props => props.theme.components.transition.default};

  &:hover {
    box-shadow: ${props => props.theme.shadows.elevated};
  }
`;

const Title = styled.h3`
  color: ${props => props.theme.colors.textSecondary};
  font-size: ${props => props.theme.typography.small.fontSize};
  margin: 0 0 ${props => props.theme.spacing.sm};
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const Value = styled.div`
  color: ${props => props.theme.colors.text};
  font-size: 2rem;
  font-weight: 600;
  margin-bottom: ${props => props.theme.spacing.xs};
`;

// Use $trend for transient prop
const Trend = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.xs};
  color: ${props => props.$trend > 0 
    ? props.theme.colors.success 
    : props.theme.colors.error};
  font-size: ${props => props.theme.typography.small.fontSize};
  font-weight: 500;
`;

const KPICard = ({ title, value, trend, format = 'number' }) => {
  const formatValue = (val) => {
    if (format === 'currency') {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        notation: 'compact',
        maximumFractionDigits: 1
      }).format(val);
    }
    if (format === 'percent') {
      return `${val.toFixed(1)}%`;
    }
    if (format === 'days') {
      return `${val.toFixed(1)} days`;
    }
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(val);
  };

  return (
    <Card>
      <Title>{title}</Title>
      <Value>{formatValue(value)}</Value>
      {trend !== undefined && trend !== null && (
        <Trend $trend={trend}>
          {trend > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          {Math.abs(trend).toFixed(1)}% vs prev. period
        </Trend>
      )}
    </Card>
  );
};

export default KPICard;
