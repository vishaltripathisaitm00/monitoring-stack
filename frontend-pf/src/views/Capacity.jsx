import React from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import { Kpi } from '../components.jsx'

export default function Capacity() {
  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">Capacity Forecasting &amp; FinOps</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Track infrastructure growth metrics, optimize cloud workloads, and forecast future hardware requirements.
        </Content>
      </div>

      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={3} sm={6}><Kpi value="74%" label="Average CPU Allocation" accent="#00c4c4" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="68%" label="Average RAM Allocation" accent="#22c55e" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="14 Days" label="Min Storage Exhaustion" accent="#f43f5e" sub="thin-encrypted on SBI-PROD-01" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="$12,450" label="Estimated Monthly Savings" accent="#a78bfa" sub="Via cluster downsizing" /></GridItem>
      </Grid>

      <Card style={{ marginBottom: 20 }}>
        <CardTitle>Capacity Exhaustion Forecast (AI Engine)</CardTitle>
        <CardBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { resource: 'Storage (thin-encrypted)', cluster: 'SBI-PROD-01', days: 14, status: 'red', recommendation: 'Expand volume or execute etcd defragmentation' },
              { resource: 'Memory limits', cluster: 'SBI-DEV-02', days: 38, status: 'gold', recommendation: 'Clean up orphan dev namespaces' },
              { resource: 'IP address space', cluster: 'SBI-PROD-02', days: 120, status: 'green', recommendation: 'Increase CIDR range' },
            ].map((f, i) => (
              <div key={i} style={{ padding: 12, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{f.resource} <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.9em' }}>on {f.cluster}</span></div>
                  <div style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)', marginTop: 2 }}>Recommendation: {f.recommendation}</div>
                </div>
                <Label color={f.status} isCompact>Exhaustion in {f.days} days</Label>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </PageSection>
  )
}
