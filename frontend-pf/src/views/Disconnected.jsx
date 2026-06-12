import React, { useEffect, useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Label } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api } from '../api.js'
import { Loading, Panel } from '../components.jsx'

export default function Disconnected() {
  const [d, setD] = useState(null)
  useEffect(() => { api('/disconnected').then(setD).catch(() => {}) }, [])
  if (!d) return <PageSection><Loading /></PageSection>
  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">Disconnected Stack Inspector</Title>
      <Content component="p">Air-gapped sync chain: oc-mirror → Local Registry → ICSP/IDMS → cluster.</Content>
      <Grid hasGutter style={{ marginTop: 16 }}>
        <GridItem md={6}>
          <Panel title="oc-mirror">
            <div className="moh-mono">
              last sync: {d.oc_mirror.last_sync}<br />
              channels: {d.oc_mirror.channels.join(', ')}<br />
              images synced: {d.oc_mirror.images_synced} · errors: {d.oc_mirror.errors}
            </div>
            <div className="moh-remedy" style={{ marginTop: 8 }}>{d.oc_mirror.command}</div>
          </Panel>
        </GridItem>
        <GridItem md={6}>
          <Panel title="Pull secret">
            <Label color={d.pull_secret.auth_valid ? 'green' : 'red'}>
              {d.pull_secret.auth_valid ? 'Valid' : 'Invalid/expired'}</Label>
            <div className="moh-mono" style={{ marginTop: 8 }}>{d.pull_secret.registries.join(', ')}</div>
          </Panel>
        </GridItem>
      </Grid>
      <Title headingLevel="h2" size="lg" style={{ margin: '20px 0 8px' }}>Sovereign mirror registries</Title>
      <Table aria-label="registries" variant="compact">
        <Thead><Tr><Th>Registry</Th><Th>Host</Th><Th>Pods</Th><Th>Storage</Th><Th>TLS days</Th><Th>Sync</Th></Tr></Thead>
        <Tbody>
          {d.registries.map((r) => (
            <Tr key={r.name}>
              <Td>{r.name}</Td><Td className="moh-mono">{r.host}</Td>
              <Td>{r.pods.map((p) => <Label key={p.name} color="green" isCompact style={{ marginRight: 4 }}>{p.name}</Label>)}</Td>
              <Td>{r.storage_used_pct}%</Td>
              <Td><Label color={r.tls_days_to_expiry < 30 ? 'red' : 'green'} isCompact>{r.tls_days_to_expiry}d</Label></Td>
              <Td><Label color="green" isCompact>{r.sync_status}</Label></Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <Title headingLevel="h2" size="lg" style={{ margin: '20px 0 8px' }}>ImageDigestMirrorSet</Title>
      <Table aria-label="idms" variant="compact">
        <Thead><Tr><Th>Source</Th><Th>Mirror</Th><Th>Applied</Th></Tr></Thead>
        <Tbody>
          {d.idms.map((m, i) => (
            <Tr key={i}><Td className="moh-mono">{m.source}</Td><Td className="moh-mono">{m.mirror}</Td>
              <Td><Label color={m.applied ? 'green' : 'gold'} isCompact>{m.applied ? 'Applied' : 'Pending'}</Label></Td></Tr>
          ))}
        </Tbody>
      </Table>
    </PageSection>
  )
}
