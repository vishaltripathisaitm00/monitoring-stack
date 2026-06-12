import React, { useEffect, useState } from 'react'
import { PageSection, Title, Content, Label, Grid, GridItem } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api, lightColor } from '../api.js'
import { Loading, Kpi } from '../components.jsx'
import ClusterSelect from './ClusterSelect.jsx'

export default function Certificates() {
  const [cluster, setCluster] = useState('')
  const [certs, setCerts]     = useState(null)

  useEffect(() => {
    if (!cluster) return
    setCerts(null)
    api(`/certificates?cluster=${encodeURIComponent(cluster)}`).then(setCerts).catch(() => {})
  }, [cluster])

  const critical  = (certs || []).filter((c) => c.light === 'red').length
  const renew     = (certs || []).filter((c) => c.light === 'amber').length
  const valid     = (certs || []).filter((c) => c.light === 'green').length

  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">Certificate Lifecycle Manager</Title>
        <Content component="p" style={{ marginTop: 4 }}>
          Traffic-light: <Label color="green" isCompact>&gt;60d</Label>{' '}
          <Label color="gold" isCompact>30–60d</Label>{' '}
          <Label color="red" isCompact>&lt;30d</Label>. Sorted soonest-first.
        </Content>
      </div>

      <ClusterSelect value={cluster} onChange={setCluster} />

      {!certs ? (cluster ? <Loading /> : null) : (
        <>
          <Grid hasGutter style={{ margin: '16px 0' }}>
            <GridItem md={3} sm={6}><Kpi value={(certs || []).length} label="Total Certs"  accent="#00c4c4" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={valid}                label="Valid"        accent="#22c55e" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={renew}                label="Renew Soon"   accent="#f59e0b" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={critical}             label="Critical"     accent="#f43f5e" /></GridItem>
          </Grid>

          <Table aria-label="certs" variant="compact">
            <Thead>
              <Tr><Th>Certificate</Th><Th>Source</Th><Th>Expires</Th><Th>Days left</Th><Th>Status</Th><Th>Rotation</Th></Tr>
            </Thead>
            <Tbody>
              {certs.map((c) => (
                <Tr key={c.name}>
                  <Td>{c.name}</Td>
                  <Td className="moh-mono">{c.source}</Td>
                  <Td>{c.expires}</Td>
                  <Td style={{ fontWeight: c.light === 'red' ? 700 : 400 }}>{c.days_to_expiry}</Td>
                  <Td>
                    <Label color={lightColor(c.light)} isCompact>
                      {c.light === 'green' ? 'Valid' : c.light === 'amber' ? 'Renew soon' : 'Critical'}
                    </Label>
                  </Td>
                  <Td>{c.auto_rotation}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </>
      )}
    </PageSection>
  )
}
