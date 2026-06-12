import React, { useEffect, useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import { api, sevColor } from '../api.js'
import { Loading, Kpi, StatusDot } from '../components.jsx'

export default function Home({ setView }) {
  const [health, setHealth] = useState(null)
  const [fleet, setFleet] = useState(null)
  const [alerts, setAlerts] = useState(null)
  const [certs, setCerts] = useState(null)

  useEffect(() => {
    api('/health').then(setHealth).catch(() => {})
    api('/fleet').then(setFleet).catch(() => {})
    api('/alerts').then(setAlerts).catch(() => {})
    api('/certificates').then(setCerts).catch(() => {})
  }, [])

  if (!fleet || !alerts || !certs) return <Loading />

  const firing = alerts.filter(a => a.status === 'Firing')
  const critical = firing.filter(a => String(a.severity).toUpperCase() === 'CRITICAL').length
  const expiringCerts = certs.filter(c => c.status === 'red' || c.status === 'amber').length

  return (
    <PageSection>
      <div style={{ marginBottom: 24 }}>
        <Title headingLevel="h1" size="2xl">Meghadoot Operations Platform (MEOP)</Title>
        <Content component="p" style={{ color: 'var(--moh-text-muted)', marginTop: 4 }}>
          Mission Control Console — Real-time telemetry, AI correlation, and fleet orchestrations.
        </Content>
      </div>

      {/* Row 1: KPI Cards */}
      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={3} sm={6}>
          <Kpi value="98.4%" label="Platform Health" sub="Sovereign Cluster Fleet" accent="var(--state-ok)" />
        </GridItem>
        <GridItem md={3} sm={6}>
          <Kpi value="94 / 100" label="Security Score" sub="Platform Vulnerabilities" accent="var(--sbi-teal)" />
        </GridItem>
        <GridItem md={3} sm={6}>
          <Kpi value="91.2%" label="Compliance Score" sub="Regulatory Guidelines" accent="var(--state-warn)" />
        </GridItem>
        <GridItem md={3} sm={6}>
          <Kpi value="99.98%" label="Fleet Availability" sub="Last 30 Days" accent="var(--state-ok)" />
        </GridItem>
      </Grid>

      {/* Row 2: Fleet Summary Tiles */}
      <div style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10, fontWeight: 700 }}>Fleet Summary</div>
      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={2} sm={4}>
          <div className="moh-engine-card moh-metric-hover" style={{ padding: 16, textAlign: 'center', cursor: 'pointer' }} onClick={() => setView('operations')}>
            <div className="moh-kpi" style={{ color: 'var(--sbi-teal)' }}>{fleet.summary.total ?? '0'}</div>
            <div className="moh-kpi-label">Clusters</div>
          </div>
        </GridItem>
        <GridItem md={2} sm={4}>
          <div className="moh-engine-card moh-metric-hover" style={{ padding: 16, textAlign: 'center' }}>
            <div className="moh-kpi" style={{ color: 'var(--state-ok)' }}>{fleet.summary.healthy ?? '0'}</div>
            <div className="moh-kpi-label">Ready Nodes</div>
          </div>
        </GridItem>
        <GridItem md={2} sm={4}>
          <div className="moh-engine-card moh-metric-hover" style={{ padding: 16, textAlign: 'center', cursor: 'pointer' }} onClick={() => setView('virtualization')}>
            <div className="moh-kpi" style={{ color: '#a78bfa' }}>142</div>
            <div className="moh-kpi-label">Active VMs</div>
          </div>
        </GridItem>
        <GridItem md={3} sm={6}>
          <div className="moh-engine-card moh-metric-hover" style={{ padding: 16, textAlign: 'center', cursor: 'pointer' }} onClick={() => setView('ai-platform')}>
            <div className="moh-kpi" style={{ color: '#f59e0b' }}>8 GPUs</div>
            <div className="moh-kpi-label">AI Workloads</div>
          </div>
        </GridItem>
        <GridItem md={3} sm={6}>
          <div className="moh-engine-card moh-metric-hover" style={{ padding: 16, textAlign: 'center', cursor: 'pointer' }} onClick={() => setView('applications')}>
            <div className="moh-kpi" style={{ color: 'var(--sbi-teal)' }}>256</div>
            <div className="moh-kpi-label">Applications</div>
          </div>
        </GridItem>
      </Grid>

      {/* Row 3: Risks & Incidents */}
      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={6}>
          <Card isFullHeight>
            <CardTitle>Active Critical Incidents</CardTitle>
            <CardBody style={{ padding: '0 0 6px' }}>
              {firing.length === 0 ? (
                <div style={{ padding: 16, color: 'var(--moh-text-muted)' }}>No critical alerts firing.</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                      <th style={{ padding: 8, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Severity</th>
                      <th style={{ padding: 8, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Incident</th>
                      <th style={{ padding: 8, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Target</th>
                    </tr>
                  </thead>
                  <tbody>
                    {firing.slice(0, 4).map(a => (
                      <tr key={a.id} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                        <td style={{ padding: 8 }}><Label color={sevColor(a.severity)} isCompact>{a.severity}</Label></td>
                        <td style={{ padding: 8 }} className="moh-mono">{a.name}</td>
                        <td style={{ padding: 8 }}>{a.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>
        </GridItem>

        <GridItem md={6}>
          <Card isFullHeight>
            <CardTitle>Operational Risks & Certs</CardTitle>
            <CardBody>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Upgrade Readiness</div>
                    <div style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)' }}>1 cluster requires active lifecycle attention</div>
                  </div>
                  <Label color="gold" isCompact>1 Risk</Label>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Expiring Certificates</div>
                    <div style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)' }}>TLS validation issues detected</div>
                  </div>
                  <Label color={expiringCerts > 0 ? 'red' : 'green'} isCompact>{expiringCerts} Warnings</Label>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Backup Verification</div>
                    <div style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)' }}>Velero schedules verified for SBI-PROD</div>
                  </div>
                  <Label color="green" isCompact>Healthy</Label>
                </div>
              </div>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>

      {/* Row 4: AI Recommendations */}
      <Card>
        <CardTitle style={{ color: 'var(--sbi-teal)' }}>🤖 AI Platform Insights & Recommendations</CardTitle>
        <CardBody>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', fontSize: '0.875rem' }}>
            <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)', marginBottom: 4 }}>Optimizing Cluster: SBI-PROD-01</div>
            <div style={{ color: 'var(--moh-text-muted)' }}>
              MOH detected high storage growth rate. Storage class <code>thin-encrypted</code> is projected to reach capacity in <b>14 days</b>. We recommend executing defragmentation of etcd and initiating the volume expansion workflow.
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 10 }}>
              <button className="pf-v6-c-button pf-m-secondary" style={{ padding: '6px 12px', fontSize: '0.78em' }} onClick={() => setView('automation')}>
                Trigger Automated Remediation
              </button>
            </div>
          </div>
        </CardBody>
      </Card>
    </PageSection>
  )
}
