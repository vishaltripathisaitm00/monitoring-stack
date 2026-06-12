import React, { useEffect, useState } from 'react'
import { PageSection, Title, Content, Label } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api } from '../api.js'
import { Loading } from '../components.jsx'

export default function Binaries() {
  const [d, setD] = useState(null)
  useEffect(() => { api('/binaries').then(setD).catch(() => {}) }, [])
  if (!d) return <PageSection><Loading /></PageSection>
  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">Binary Store &amp; Tools Inventory</Title>
      <Content component="p">Bastion <b>{d.bastion}</b> — version + SHA256 integrity per Red Hat tool.</Content>
      <Table aria-label="binaries" variant="compact">
        <Thead><Tr><Th>Tool</Th><Th>Version</Th><Th>Path</Th><Th>SHA256</Th><Th>Updated</Th></Tr></Thead>
        <Tbody>
          {d.binaries.map((b) => (
            <Tr key={b.tool}>
              <Td className="moh-mono">{b.tool}</Td><Td>{b.version}</Td><Td className="moh-mono">{b.path}</Td>
              <Td><Label color={b.sha256_verified ? 'green' : 'gold'} isCompact>{b.sha256_verified ? 'Verified' : 'N/A'}</Label></Td>
              <Td>{b.last_updated}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <Title headingLevel="h2" size="lg" style={{ margin: '20px 0 8px' }}>RHCOS image store</Title>
      <Table aria-label="rhcos" variant="compact">
        <Thead><Tr><Th>Version</Th><Th>Arch</Th><Th>Type</Th><Th>Size</Th></Tr></Thead>
        <Tbody>
          {d.rhcos_images.map((r, i) => (
            <Tr key={i}><Td className="moh-mono">{r.version}</Td><Td>{r.arch}</Td><Td>{r.type}</Td><Td>{r.size_mb} MB</Td></Tr>
          ))}
        </Tbody>
      </Table>
      <Content component="small" style={{ marginTop: 8, display: 'block' }}>
        Local HTTP boot server: <Label color="green" isCompact>{d.http_server.status}</Label> — {d.http_server.note}
      </Content>
    </PageSection>
  )
}
