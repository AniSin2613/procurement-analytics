import React from 'react';
import styled from 'styled-components';
import { 
  ScatterChart, Scatter, XAxis, YAxis, 
  ResponsiveContainer, Tooltip 
} from 'recharts';
import KPICard from '../dashboard/KPICard';

const Container = styled.div`
  display: grid;
  gap: ${props => props.theme.spacing.lg};
`;

const KPIContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${props => props.theme.spacing.lg};
`;

const ChartCard = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.components.card.borderRadius};
  padding: ${props => props.theme.spacing.lg};
  height: 400px;
`;

const SupplierPerformance = () => {
  return (
    <Container>
      <KPIContainer>
        <KPICard
          title="On-time Delivery"
          value={92.5}
          trend={2.1}
          format="percent"
        />
        <KPICard
          title="Quality Score"
          value={95.0}
          trend={-0.5}
          format="percent"
        />
        <KPICard
          title="Contract Compliance"
          value={88.7}
          trend={1.2}
          format="percent"
        />
      </KPIContainer>

      <ChartCard>
        <h3>Supplier Risk Matrix</h3>
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <XAxis type="number" dataKey="spend" name="Spend" unit="M" />
            <YAxis type="number" dataKey="risk" name="Risk Score" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Scatter data={[]} fill={theme => theme.colors.primary} />
          </ScatterChart>
        </ResponsiveContainer>
      </ChartCard>
    </Container>
  );
};

export default SupplierPerformance;
