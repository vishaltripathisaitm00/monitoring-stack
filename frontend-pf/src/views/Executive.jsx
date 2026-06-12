import React from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'

export default function Executive() {
  return (
    <PageSection>
      <div style={{ marginBottom: 24 }}>
        <Title headingLevel="h1" size="2xl">Executive Operations Center</Title>
        <Content component="p" style={{ color: 'var(--moh-text-muted)', marginTop: 4 }}>
          CTO & CIO Control Plane — Business metrics, compliance indices, and investment forecasting.
        </Content>
      </div>

      {/* Row 1: Bloomberg Style Large KPIs */}
      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={4}>
          <Card style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8 }}>
            <CardBody style={{ padding: 20 }}>
              <div style={{ fontSize: '0.68em', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 600 }}>Business Availability Index</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#2ea043', marginTop: 6 }}>99.982%</div>
              <div style={{ fontSize: '0.75rem', color: '#8b949e', marginTop: 4 }}>Within corporate SLA targets (99.95%)</div>
            </CardBody>
          </Card>
        </GridItem>
        <GridItem md={4}>
          <Card style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8 }}>
            <CardBody style={{ padding: 20 }}>
              <div style={{ fontSize: '0.68em', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 600 }}>Fleet Health Grade</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#58a6ff', marginTop: 6 }}>A+</div>
              <div style={{ fontSize: '0.75rem', color: '#8b949e', marginTop: 4 }}>Across all 12 multi-cluster regions</div>
            </CardBody>
          </Card>
        </GridItem>
        <GridItem md={4}>
          <Card style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8 }}>
            <CardBody style={{ padding: 20 }}>
              <div style={{ fontSize: '0.68em', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 600 }}>Regulatory Compliance</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#f0883e', marginTop: 6 }}>98.6%</div>
              <div style={{ fontSize: '0.75rem', color: '#8b949e', marginTop: 4 }}>Audit ready; minor secret expiry warnings</div>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>

      {/* Row 2: Cost & Growth Trends */}
      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={8}>
          <Card style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8 }}>
            <CardTitle style={{ borderBottom: '1px solid #21262d', color: '#f0f6fc' }}>FinOps & Cost Trends</CardTitle>
            <CardBody style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                  <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f0f6fc' }}>$248,450</span>
                  <span style={{ fontSize: '0.75rem', color: '#8b949e', marginLeft: 8 }}>Est. Monthly Spend</span>
                </div>
                <div>
                  <Label color="green" isCompact>-4.2% Optimization Save</Label>
                </div>
              </div>
              <svg viewBox="0 0 500 120" width="100%" height="120" style={{ display: 'block' }}>
                <polyline fill="none" stroke="#2ea043" strokeWidth="3" points="0,90 80,75 160,82 240,60 320,48 400,55 500,35" />
                <circle cx="500" cy="35" r="4" fill="#2ea043" />
                <line x1="0" y1="105" x2="500" y2="105" stroke="#30363d" strokeDasharray="3,3" />
                <text x="5" y="118" fill="#8b949e" fontSize="9">Jan</text>
                <text x="165" y="118" fill="#8b949e" fontSize="9">Feb</text>
                <text x="325" y="118" fill="#8b949e" fontSize="9">Mar</text>
                <text x="480" y="118" fill="#8b949e" fontSize="9">Apr</text>
              </svg>
            </CardBody>
          </Card>
        </GridItem>

        <GridItem md={4}>
          <Card style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8 }}>
            <CardTitle style={{ borderBottom: '1px solid #21262d', color: '#f0f6fc' }}>Risk Portfolio</CardTitle>
            <CardBody>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85em', color: '#f0f6fc' }}>Secret Exposure Risk</span>
                  <span style={{ fontSize: '0.85em', fontWeight: 700, color: '#f85149' }}>HIGH</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85em', color: '#f0f6fc' }}>Certificate Expiry Scope</span>
                  <span style={{ fontSize: '0.85em', fontWeight: 700, color: '#f0883e' }}>MODERATE</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85em', color: '#f0f6fc' }}>Unscheduled Pod Evictions</span>
                  <span style={{ fontSize: '0.85em', fontWeight: 700, color: '#58a6ff' }}>LOW</span>
                </div>
              </div>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>

      {/* Row 3: Fleet SLA Index */}
      <Card style={{ background: '#0d1117', border: '1px solid #30363d', borderRadius: 8 }}>
        <CardTitle style={{ borderBottom: '1px solid #21262d', color: '#f0f6fc' }}>Business availability across production workloads</CardTitle>
        <CardBody style={{ padding: '0 0 6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #21262d' }}>
                <th style={{ padding: 12, color: '#8b949e', textAlign: 'left' }}>Workload Domain</th>
                <th style={{ padding: 12, color: '#8b949e', textAlign: 'left' }}>SLA Commitment</th>
                <th style={{ padding: 12, color: '#8b949e', textAlign: 'left' }}>Operational SLA</th>
                <th style={{ padding: 12, color: '#8b949e', textAlign: 'left' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {['SBI Retail Banking Gateway', 'Corporate Remittance Core', 'NCMC Transit Engine', 'Sovereign Core Audit Logs'].map((srv, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #21262d' }}>
                  <td style={{ padding: 12, fontWeight: 600, color: '#c9d1d9' }}>{srv}</td>
                  <td style={{ padding: 12, color: '#8b949e' }}>99.95%</td>
                  <td style={{ padding: 12, color: '#2ea043', fontWeight: 700 }}>99.99%</td>
                  <td style={{ padding: 12 }}><Label color="green" isCompact>Compliant</Label></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </PageSection>
  )
}
