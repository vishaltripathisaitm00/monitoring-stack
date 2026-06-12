import React, { useEffect, useState } from 'react'
import {
  PageSection, Title, Content, Grid, GridItem, Label, Card, CardTitle, CardBody,
} from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api, sevColor } from '../api.js'
import { StatusDot, Loading, Kpi } from '../components.jsx'

export default function Overview() {
  const [health, setHealth]   = useState(null)
  const [fleet,  setFleet]    = useState(null)
  const [alerts, setAlerts]   = useState(null)

  useEffect(() => {
    api('/health').then(setHealth).catch(() => {})
    api('/fleet').then(setFleet).catch(() => setFleet({ summary: {}, clusters: [] }))
    api('/alerts').then(setAlerts).catch(() => setAlerts([]))
  }, [])

  const firing   = (alerts || []).filter((a) => a.status === 'Firing')
  const critical = firing.filter((a) => String(a.severity).toUpperCase() === 'CRITICAL').length

  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">Cluster Command Centre</Title>
        <Content component="p" style={{ marginTop: 4 }}>
          Mode&nbsp;<Label color={health?.provider?.mode === 'live' ? 'green' : 'blue'} isCompact>
            {health?.provider?.mode || '…'}
          </Label>
          &nbsp;— federating Prometheus · Loki · Alertmanager · OpenShift API across the SBI sovereign fleet.
        </Content>
      </div>

      {!fleet ? <Loading /> : (
        <>
          {/* KPI band */}
          <Grid hasGutter style={{ marginBottom: 20 }}>
            <GridItem md={3} sm={6}>
              <Kpi value={fleet.summary.total   ?? '—'} label="Total Clusters"  accent="#00c4c4" />
            </GridItem>
            <GridItem md={3} sm={6}>
              <Kpi value={fleet.summary.healthy  ?? '—'} label="Healthy"         accent="#22c55e" />
            </GridItem>
            <GridItem md={3} sm={6}>
              <Kpi value={fleet.summary.degraded ?? '—'} label="Degraded"        accent="#f59e0b" />
            </GridItem>
            <GridItem md={3} sm={6}>
              <Kpi value={critical}               label="Critical Alerts"  accent="#f43f5e" />
            </GridItem>
          </Grid>

          <Grid hasGutter>
            {/* Active alerts */}
            <GridItem lg={7}>
              <Card isFullHeight>
                <CardTitle>
                  Active Alerts
                  <Label color={firing.length ? 'red' : 'green'} isCompact style={{ marginLeft: 8 }}>
                    {firing.length} firing
                  </Label>
                </CardTitle>
                <CardBody style={{ padding: '0 0 4px' }}>
                  {!alerts ? <Loading /> : firing.length === 0 ? (
                    <Content component="p" style={{ padding: '12px 20px' }}>No firing alerts. Fleet is quiet. ✅</Content>
                  ) : (
                    <Table aria-label="active alerts" variant="compact">
                      <Thead>
                        <Tr><Th>Severity</Th><Th>Alert</Th><Th>Target</Th><Th>Since</Th></Tr>
                      </Thead>
                      <Tbody>
                        {firing.map((a) => (
                          <Tr key={a.id}>
                            <Td><Label color={sevColor(a.severity)} isCompact>{a.severity}</Label></Td>
                            <Td className="moh-mono">{a.name}</Td>
                            <Td>{a.target}</Td>
                            <Td style={{ whiteSpace: 'nowrap', color: 'var(--dk-text-muted, #64748b)' }}>{a.since}</Td>
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  )}
                </CardBody>
              </Card>
            </GridItem>

            {/* Fleet status */}
            <GridItem lg={5}>
              <Card isFullHeight>
                <CardTitle>Fleet Status</CardTitle>
                <CardBody style={{ padding: '4px 0' }}>
                  {(fleet.clusters || []).map((c) => (
                    <div key={c.cluster} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 20px',
                      borderBottom: '1px solid rgba(148,163,184,0.08)',
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.cluster}</div>
                        <div className="moh-mono" style={{ fontSize: '0.75rem', marginTop: 2, opacity: 0.65 }}>
                          v{c.version} · nodes {c.nodes_ready}/{c.nodes_total} · etcd {c.etcd_members_healthy}/{c.etcd_members_total}
                        </div>
                      </div>
                      <StatusDot verdict={c.verdict} />
                    </div>
                  ))}
                  {(fleet.clusters || []).length === 0 && (
                    <Content component="p" style={{ padding: '12px 20px' }}>No clusters registered.</Content>
                  )}
                </CardBody>
              </Card>
            </GridItem>
          </Grid>
        </>
      )}
    </PageSection>
  )
}
