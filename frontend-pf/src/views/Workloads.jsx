import React, { useEffect, useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Label } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api } from '../api.js'
import { Loading, Kpi } from '../components.jsx'
import ClusterSelect from './ClusterSelect.jsx'

const riskColor = (r) => ({ HIGH: 'red', MEDIUM: 'gold', LOW: 'green' }[r] || 'grey')
const yn = (b) => <Label color={b ? 'green' : 'red'} isCompact>{b ? 'yes' : 'no'}</Label>

export default function Workloads() {
  const [cluster, setCluster] = useState('')
  const [d, setD] = useState(null)
  useEffect(() => {
    if (!cluster) return
    setD(null)
    api(`/scheduling?cluster=${encodeURIComponent(cluster)}`).then(setD).catch(() => setD(null))
  }, [cluster])

  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">Workload &amp; Scheduling Health</Title>
      <Content component="p">
        Deep resilience analysis — readiness/liveness probes, PodDisruptionBudgets, (anti-)affinity,
        tolerations, node taints and NetworkPolicies. Workloads ranked by resilience score.
      </Content>
      <ClusterSelect value={cluster} onChange={setCluster} />
      {!d ? <Loading /> : (
        <>
          <Grid hasGutter style={{ marginBottom: 16 }}>
            <GridItem md={2} sm={4}><Kpi value={d.summary.workloads}            label="Workloads"       accent="#00c4c4" /></GridItem>
            <GridItem md={2} sm={4}><Kpi value={d.summary.high_risk}            label="High risk"       accent="#f43f5e" /></GridItem>
            <GridItem md={2} sm={4}><Kpi value={d.summary.without_readiness}    label="No readiness"    accent="#f59e0b" /></GridItem>
            <GridItem md={2} sm={4}><Kpi value={d.summary.without_pdb}          label="No PDB"          accent="#f59e0b" /></GridItem>
            <GridItem md={2} sm={4}><Kpi value={d.summary.without_anti_affinity} label="No anti-affinity" accent="#f59e0b" /></GridItem>
            <GridItem md={2} sm={4}><Kpi value={d.summary.tainted_nodes}        label="Tainted nodes"   accent="#a78bfa" /></GridItem>
          </Grid>

          <Title headingLevel="h2" size="lg" style={{ margin: '20px 0 8px' }}>Workload resilience</Title>
          <Table aria-label="workloads" variant="compact">
            <Thead><Tr>
              <Th>Risk</Th><Th>Workload</Th><Th>Namespace</Th><Th>Kind</Th><Th>Ready</Th>
              <Th>Readiness</Th><Th>Liveness</Th><Th>PDB</Th><Th>Anti-affinity</Th><Th>Tolerations</Th><Th>Score</Th>
            </Tr></Thead>
            <Tbody>
              {d.workloads.map((w) => (
                <Tr key={`${w.namespace}/${w.name}`}>
                  <Td><Label color={riskColor(w.risk)} isCompact>{w.risk}</Label></Td>
                  <Td className="moh-mono">{w.name}</Td><Td>{w.namespace}</Td><Td>{w.kind}</Td>
                  <Td>{w.ready}/{w.replicas}</Td>
                  <Td>{yn(w.readiness_probe)}</Td><Td>{yn(w.liveness_probe)}</Td>
                  <Td>{yn(w.pdb)}</Td><Td>{yn(w.anti_affinity)}</Td><Td>{w.tolerations}</Td>
                  <Td><b>{w.resilience}</b></Td>
                </Tr>
              ))}
            </Tbody>
          </Table>

          <Grid hasGutter style={{ marginTop: 20 }}>
            <GridItem md={6}>
              <Title headingLevel="h2" size="lg" style={{ margin: '0 0 8px' }}>Node taints</Title>
              <Table aria-label="taints" variant="compact">
                <Thead><Tr><Th>Node</Th><Th>Taints</Th></Tr></Thead>
                <Tbody>
                  {d.node_taints.map((n) => (
                    <Tr key={n.node}>
                      <Td className="moh-mono">{n.node}</Td>
                      <Td>{n.taints.length === 0 ? <Label color="green" isCompact>schedulable</Label>
                        : n.taints.map((t, i) => <Label key={i} color="orange" isCompact style={{ marginRight: 4 }}>{t.key}{t.value ? `=${t.value}` : ''}:{t.effect}</Label>)}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </GridItem>
            <GridItem md={6}>
              <Title headingLevel="h2" size="lg" style={{ margin: '0 0 8px' }}>NetworkPolicies</Title>
              <Table aria-label="netpol" variant="compact">
                <Thead><Tr><Th>Namespace</Th><Th>Policy</Th><Th>Ingress</Th><Th>Egress</Th></Tr></Thead>
                <Tbody>
                  {d.network_policies.map((p, i) => (
                    <Tr key={i}><Td>{p.namespace}</Td><Td className="moh-mono">{p.name}</Td>
                      <Td><Label color={p.ingress === 'deny' ? 'red' : 'blue'} isCompact>{p.ingress}</Label></Td>
                      <Td><Label color={p.egress === 'deny' ? 'red' : 'blue'} isCompact>{p.egress}</Label></Td></Tr>
                  ))}
                </Tbody>
              </Table>
            </GridItem>
          </Grid>
        </>
      )}
    </PageSection>
  )
}
