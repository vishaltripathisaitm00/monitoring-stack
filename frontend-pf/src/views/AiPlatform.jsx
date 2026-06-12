import React from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import { Kpi } from '../components.jsx'

export default function AiPlatform() {
  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">OpenShift AI Platform (RHOAI)</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Model serving, GPU slicing, training pipelines, and vector databases at scale.
        </Content>
      </div>

      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={3} sm={6}><Kpi value="8" label="Active Nvidia GPUs" accent="#00c4c4" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="84.2%" label="GPU Memory Allocation" accent="#22c55e" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="142 req/s" label="Inference rate" accent="#f59e0b" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="6" label="Models Serving" accent="#a78bfa" /></GridItem>
      </Grid>

      <Grid hasGutter>
        <GridItem md={8}>
          <Card isFullHeight>
            <CardTitle>Served Models</CardTitle>
            <CardBody style={{ padding: '0 0 6px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Model Name</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Runtime</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Replicas</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Latency</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: 'llama-3-8b-instruct', runtime: 'vLLM', replicas: '2 / 2', latency: '42ms', status: 'green' },
                    { name: 'granite-code-20b', runtime: 'TGIS', replicas: '1 / 1', latency: '68ms', status: 'green' },
                    { name: 'bert-base-uncased', runtime: 'Triton', replicas: '4 / 4', latency: '12ms', status: 'green' },
                  ].map(m => (
                    <tr key={m.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                      <td style={{ padding: 10, fontWeight: 600, color: 'var(--moh-text-heading)' }}>{m.name}</td>
                      <td style={{ padding: 10 }}>{m.runtime}</td>
                      <td style={{ padding: 10 }}>{m.replicas}</td>
                      <td style={{ padding: 10 }} className="moh-mono">{m.latency}</td>
                      <td style={{ padding: 10 }}>
                        <Label isCompact color={m.status}>Ready</Label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </GridItem>

        <GridItem md={4}>
          <Card isFullHeight>
            <CardTitle>GPU Temperature &amp; Slices</CardTitle>
            <CardBody>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85em', color: 'var(--moh-text)' }}>GPU-01 (NVIDIA A100)</span>
                  <Label color="green" isCompact>62°C · Healthy</Label>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85em', color: 'var(--moh-text)' }}>GPU-02 (NVIDIA A100)</span>
                  <Label color="green" isCompact>64°C · Healthy</Label>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85em', color: 'var(--moh-text)' }}>vGPU slices (MIG)</span>
                  <Label color="blue" isCompact>4 slices active</Label>
                </div>
              </div>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>
    </PageSection>
  )
}
