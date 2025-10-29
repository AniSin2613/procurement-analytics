import React from 'react';
import styled from 'styled-components';
import { MoreHorizontal } from 'react-feather';

const Card = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: 8px;
  padding: ${props => props.theme.spacing.lg};
  box-shadow: ${props => props.theme.shadows.card};
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const Title = styled.h3`
  color: ${props => props.theme.colors.text};
  font-size: ${props => props.theme.typography.h2.fontSize};
  margin: 0;
`;

const ChartContainer = styled.div`
  height: ${props => props.height || '300px'};
  width: 100%;
`;

const ChartCard = ({ title, height, children }) => {
  return (
    <Card>
      <Header>
        <Title>{title}</Title>
        <MoreHorizontal size={20} color="currentColor" style={{ cursor: 'pointer' }} />
      </Header>
      <ChartContainer height={height}>
        {children}
      </ChartContainer>
    </Card>
  );
};

export default ChartCard;
