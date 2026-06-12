import React, { useEffect, useState } from 'react'
import {
  PageSection, Title, Content, Label, ToggleGroup, ToggleGroupItem, Grid, GridItem,
} from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api } from '../api.js'
import { Loading, Kpi } from '../components.jsx'
import ClusterSelect from './ClusterSelect.jsx'

export default function Operators() {
  const [cluster, setCluster] = useState('')
  const [ops, setOps]         = useState(null)
  const [filter, setFilter]   = useState('all')

  useEffect(() => {
    if (!cluster) return
    setOps(null)
    api(`/operators?cluster=${encodeURIComponent(cluster)}`).then(setOps).catch(() => setOps([]))
  }, [cluster])

  const shown = (ops || []).filter((o) =>
    filter === 'all' || (filter === 'degraded' && o.degraded) ||
    (filter === 'progressing' && o.progressing) || (filter === 'unavailable' && !o.available))

  const badge = (on, okColor, label) => <Label color={on ? okColor : 'grey'} isCompact>{label}</Label>

  const degraded     = (ops || []).filter((o) => o.degraded).length
  const progressing  = (ops || []).filter((o) => o.progressing).length
  const unavailable  = (ops || []).filter((o) => !o.available).length
  const healthy      = (ops || []).length - degraded - progressing

  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">Cluster Operator Health Matrix</Title>
        <Content component="p" style={{ marginTop: 4 }}>
          All cluster operators — Available / Progressing / Degraded conditions (<span className="moh-mono">oc get co</span>).
        </Content>
      </div>

      <ClusterSelect value={cluster} onChange={setCluster} />

      {!ops ? (cluster ? <Loading /> : null) : (
        <>
          <Grid hasGutter style={{ margin: '16px 0' }}>
            <GridItem md={3} sm={6}><Kpi value={(ops || []).length} label="Total Operators" accent="#00c4c4" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={healthy > 0 ? healthy : 0} label="Healthy"    accent="#22c55e" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={degraded}                  label="Degraded"   accent="#f43f5e" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={progressing + unavailable} label="Progressing/Unavail" accent="#f59e0b" /></GridItem>
          </Grid>

          <ToggleGroup aria-label="filter" style={{ marginBottom: 12 }}>
            {['all', 'degraded', 'progressing', 'unavailable'].map((f) => (
              <ToggleGroupItem key={f} text={f} buttonId={f} isSelected={filter === f} onChange={() => setFilter(f)} />
            ))}
          </ToggleGroup>

          <Table aria-label="operators" variant="compact">
            <Thead>
              <Tr><Th>Operator</Th><Th>Version</Th><Th>Available</Th><Th>Progressing</Th><Th>Degraded</Th><Th>Message</Th></Tr>
            </Thead>
            <Tbody>
              {shown.map((o) => (
                <Tr key={o.name}>
                  <Td className="moh-mono">{o.name}</Td>
                  <Td>{o.version}</Td>
                  <Td>{badge(o.available, 'green', o.available ? 'True' : 'False')}</Td>
                  <Td>{badge(o.progressing, 'gold', o.progressing ? 'True' : 'False')}</Td>
                  <Td>{badge(o.degraded, 'red', o.degraded ? 'True' : 'False')}</Td>
                  <Td>{o.message}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </>
      )}
    </PageSection>
  )
}
