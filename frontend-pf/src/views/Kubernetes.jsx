import React, { useState, useEffect } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Label, Card, CardBody } from '@patternfly/react-core'
import { api } from '../api.js'
import { Loading } from '../components.jsx'
import ClusterSelect from './ClusterSelect.jsx'
import Workloads from './Workloads.jsx'

export default function Kubernetes() {
  const [tab, setTab] = useState('inventory')
  const [cluster, setCluster] = useState('')
  const [nodes, setNodes] = useState(null)

  useEffect(() => {
    if (!cluster) return
    setNodes(null)
    api(`/platform/nodes?cluster=${encodeURIComponent(cluster)}`).then(setNodes).catch(() => setNodes([]))
  }, [cluster])

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Kubernetes &amp; OpenShift Operations</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Detailed cluster inventory, node topology, MachineConfigPool statuses, and scheduler metrics.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>Node Inventory</button>
          <button className={`moh-tab-btn ${tab === 'mcp' ? 'active' : ''}`} onClick={() => setTab('mcp')}>Machine Config Pools</button>
          <button className={`moh-tab-btn ${tab === 'workloads' ? 'active' : ''}`} onClick={() => setTab('workloads')}>Workload Scheduling</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)' }}>
        {tab === 'inventory' && (
          <PageSection>
            <div style={{ marginBottom: 12 }}>
              <ClusterSelect value={cluster} onChange={setCluster} />
            </div>
            {!cluster ? (
              <div style={{ padding: 20, color: 'var(--moh-text-muted)' }}>Select a cluster to view node inventory.</div>
            ) : !nodes ? (
              <Loading />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Node Name</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Role</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>CPU</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Memory</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Pods</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {nodes.map(n => (
                    <tr key={n.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                      <td style={{ padding: 10, fontWeight: 600, color: 'var(--moh-text-heading)' }}>{n.name}</td>
                      <td style={{ padding: 10 }}><Label isCompact color={n.role === 'master' ? 'purple' : 'blue'}>{n.role}</Label></td>
                      <td style={{ padding: 10, color: '#22d3ee' }}>{n.cpu}%</td>
                      <td style={{ padding: 10, color: '#38bdf8' }}>{n.mem}%</td>
                      <td style={{ padding: 10 }}>{n.pods}</td>
                      <td style={{ padding: 10 }}>
                        <Label isCompact color={n.status === 'Ready' ? 'green' : 'red'}>{n.status}</Label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </PageSection>
        )}

        {tab === 'mcp' && (
          <PageSection>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>MachineConfigPool (MCP) Status</Title>
            <Grid hasGutter>
              {['master', 'worker', 'infra'].map(pool => (
                <GridItem md={4} key={pool}>
                  <Card>
                    <CardBody>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{pool} Pool</span>
                        <Label color="green" isCompact>Updated</Label>
                      </div>
                      <div style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div>Degraded: <b style={{ color: 'var(--state-ok)' }}>False</b></div>
                        <div>Machine Count: <b>{pool === 'master' ? 3 : 9}</b></div>
                        <div>Ready Count: <b>{pool === 'master' ? 3 : 9}</b></div>
                      </div>
                    </CardBody>
                  </Card>
                </GridItem>
              ))}
            </Grid>
          </PageSection>
        )}

        {tab === 'workloads' && <Workloads />}
      </div>
    </PageSection>
  )
}
