import React, { useEffect, useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Label } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api } from '../api.js'
import { Loading, Kpi, StatusDot } from '../components.jsx'
import ClusterSelect from './ClusterSelect.jsx'

const CMDS = [
  'oc rsh -n openshift-etcd etcd-master-0 etcdctl endpoint health --cluster',
  'oc rsh -n openshift-etcd etcd-master-0 etcdctl member list -w table',
  'oc rsh -n openshift-etcd etcd-master-0 etcdctl endpoint status --cluster -w table',
]

export default function Etcd() {
  const [cluster, setCluster] = useState('')
  const [d, setD] = useState(null)
  useEffect(() => {
    if (!cluster) return
    setD(null)
    api(`/etcd?cluster=${encodeURIComponent(cluster)}`).then(setD).catch(() => {})
  }, [cluster])

  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">etcd Deep Health Inspector</Title>
      <Content component="p">Quorum, latency, alarms — slow-apply &gt; 500ms is the KCS alert threshold.</Content>
      <ClusterSelect value={cluster} onChange={setCluster} />
      {!d ? (cluster ? <Loading /> : null) : (
        <>
          <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <StatusDot verdict={d.verdict} />
          </div>
          <Grid hasGutter style={{ marginBottom: 20 }}>
            <GridItem md={3}><Kpi value={`${d.members.length}/3`}       label="Members"      accent={d.members.length >= 3 ? '#22c55e' : '#f43f5e'} /></GridItem>
            <GridItem md={3}><Kpi value={`${d.db_size_total_gb} GB`}    label="DB size"      accent="#00c4c4" /></GridItem>
            <GridItem md={3}><Kpi value={`${d.wal_fsync_p99_ms} ms`}    label="WAL fsync p99" accent={d.wal_fsync_p99_ms > 500 ? '#f43f5e' : d.wal_fsync_p99_ms > 200 ? '#f59e0b' : '#22c55e'} /></GridItem>
            <GridItem md={3}><Kpi value={`${d.peer_rtt_ms} ms`}         label="Peer RTT"     accent={d.peer_rtt_ms > 50 ? '#f59e0b' : '#22c55e'} /></GridItem>
          </Grid>
          <Title headingLevel="h2" size="lg" style={{ margin: '20px 0 8px' }}>Members</Title>
          <Table aria-label="etcd members" variant="compact">
            <Thead><Tr><Th>Name</Th><Th>ID</Th><Th>Leader</Th><Th>DB (MB)</Th><Th>Raft term</Th><Th>Health</Th></Tr></Thead>
            <Tbody>
              {d.members.map((m) => (
                <Tr key={m.id}>
                  <Td className="moh-mono">{m.name}</Td><Td className="moh-mono">{m.id}</Td>
                  <Td>{m.is_leader ? <Label color="blue" isCompact>leader</Label> : '—'}</Td>
                  <Td>{m.db_size_mb}</Td><Td>{m.raft_term}</Td>
                  <Td><Label color="green" isCompact>{m.health}</Label></Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
          <Title headingLevel="h2" size="lg" style={{ margin: '20px 0 8px' }}>Diagnostic commands</Title>
          {CMDS.map((c, i) => <div key={i} className="moh-remedy">{c}</div>)}
          <Content component="small">Alarms: {d.alarms.length ? d.alarms.join(', ') : 'none'} · last defrag {d.last_defrag} · slow-apply alerts 24h: {d.slow_apply_alerts_24h}</Content>
        </>
      )}
    </PageSection>
  )
}
