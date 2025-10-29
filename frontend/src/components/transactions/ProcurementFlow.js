import React from 'react';
import styled from 'styled-components';
import { Sankey, Layer, ResponsiveContainer } from 'recharts';
import KPICard from '../dashboard/KPICard';

const Container = styled.div`
  display: grid;
  gap: ${props => props.theme.spacing.lg};
`;

const MetricsContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${props => props.theme.spacing.lg};
`;

const FlowContainer = styled.div`
  background: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.components.card.borderRadius};
  padding: ${props => props.theme.spacing.lg};
  height: 500px;
`;

const ProcurementFlow = () => {
  const flowData = {
    nodes: [
      { name: 'PR' },
      { name: 'PO' },
      { name: 'Invoice' },
      { name: 'Payment' }
    ],
    links: [
      { source: 0, target: 1, value: 100 },
      { source: 1, target: 2, value: 85 },
      { source: 2, target: 3, value: 75 }
    ]
  };

  return (
    <Container>
      <MetricsContainer>
        <KPICard
          title="PR to PO Cycle Time"
          value={2.5}
          trend={-0.5}
          format="days"
        />
        <KPICard
          title="PO to Invoice Match Rate"
          value={92}
          trend={1.5}
          format="percent"
        />
        <KPICard
          title="Invoice Processing Time"
          value={3.2}
          trend={-0.3}
          format="days"
        />
      </MetricsContainer>

      <FlowContainer>
        <ResponsiveContainer>
          <Sankey
            data={flowData}
            nodeWidth={20}
            nodePadding={50}
            margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
            link={{ stroke: theme => theme.colors.primaryLight }}
          >
            <Layer />
          </Sankey>
        </ResponsiveContainer>
      </FlowContainer>
    </Container>
  );
};

export default ProcurementFlow;
