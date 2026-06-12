import React, { useEffect, useState, useCallback } from 'react'
import {
  PageSection, Title, Label, Button, Content, Alert as PfAlert, Grid, GridItem,
  Drawer, DrawerContent, DrawerContentBody, DrawerPanelContent, DrawerHead,
  DrawerActions, DrawerCloseButton, Split, SplitItem,
} from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api, post, sevColor } from '../api.js'
import { Loading, Kpi } from '../components.jsx'

export default function Alerts() {
  const [alerts, setAlerts] = useState(null)
  const [diag, setDiag] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  const refresh = useCallback(() => api('/alerts').then(setAlerts).catch(() => setAlerts([])), [])
  useEffect(() => { refresh() }, [refresh])

  const runDiag = (a) => { setBusy(true); setDiag(null); post('/diagnostics', { alert: a }).then((d) => setDiag(d.diagnosis)).finally(() => setBusy(false)) }
  const notify = (a) => post('/alerts/notify', { alert: a }).then((d) => setToast(d.dispatch.message))
  const remedy = (a) => post('/alerts/remedy', { name: a.name, target: a.target, severity: a.severity })
    .then((d) => setToast(`Remediation (${d.remediation.path}): ${d.remediation.status}`))

  const firing    = (alerts || []).filter((a) => a.status === 'Firing')
  const critical  = firing.filter((a) => String(a.severity).toUpperCase() === 'CRITICAL').length
  const warning   = firing.filter((a) => String(a.severity).toUpperCase() === 'WARNING').length
  const pending   = (alerts || []).filter((a) => a.status === 'Pending').length

  const panel = (
    <DrawerPanelContent widths={{ default: 'width_50' }}>
      <DrawerHead>
        <Title headingLevel="h2" size="lg">Root-Cause Diagnostics</Title>
        <DrawerActions><DrawerCloseButton onClick={() => setDiag(null)} /></DrawerActions>
      </DrawerHead>
      <div style={{ padding: '0 24px 24px' }}>
        {busy && <Loading />}
        {diag && (
          <>
            <Label color={sevColor(diag.severity)}>{diag.severity}</Label>{' '}
            <Label color="grey" isCompact>{diag.category}</Label>
            <h3 style={{ marginTop: 16 }}>Impact</h3><Content component="p">{diag.impact}</Content>
            <h3>Likely root cause</h3><Content component="p">{diag.root_cause}</Content>
            {diag.ai_narrative && <PfAlert variant="info" isInline title="AI narrative (Claude)" style={{ margin: '8px 0' }}>{diag.ai_narrative}</PfAlert>}
            <h3>Remediation</h3>
            {diag.remediation.map((c, i) => <div key={i} className="moh-remedy">{c}</div>)}
            <Content component="small">Reference: {diag.reference} · engine: {diag.engine}</Content>
          </>
        )}
      </div>
    </DrawerPanelContent>
  )

  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">Prometheus Alerting &amp; Diagnostics</Title>
        <Content component="p" style={{ marginTop: 4 }}>
          Real-time alert feed from federated Alertmanager — AI-assisted root-cause analysis and one-click remediation.
        </Content>
      </div>

      {!alerts ? <Loading /> : (
        <>
          <Grid hasGutter style={{ marginBottom: 20 }}>
            <GridItem md={3} sm={6}><Kpi value={(alerts || []).length} label="Total Alerts"   accent="#00c4c4" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={firing.length}         label="Firing"         accent="#f43f5e" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={critical}              label="Critical"       accent="#f43f5e" /></GridItem>
            <GridItem md={3} sm={6}><Kpi value={warning + pending}     label="Warning/Pending" accent="#f59e0b" /></GridItem>
          </Grid>

          {toast && <PfAlert variant="success" isInline title={toast} style={{ margin: '0 0 12px' }} actionClose={<DrawerCloseButton onClick={() => setToast(null)} />} />}

          <Drawer isExpanded={busy || !!diag} isInline>
            <DrawerContent panelContent={panel}>
              <DrawerContentBody>
                <Table aria-label="alerts" variant="compact">
                  <Thead><Tr><Th>Severity</Th><Th>Alert</Th><Th>Target</Th><Th>Since</Th><Th>Status</Th><Th>Actions</Th></Tr></Thead>
                  <Tbody>
                    {alerts.map((a) => (
                      <Tr key={a.id}>
                        <Td><Label color={sevColor(a.severity)} isCompact>{a.severity}</Label></Td>
                        <Td className="moh-mono">{a.name}</Td><Td>{a.target}</Td><Td>{a.since}</Td><Td>{a.status}</Td>
                        <Td>
                          <Split hasGutter>
                            <SplitItem><Button variant="secondary" size="sm" onClick={() => runDiag(a)}>Diagnose</Button></SplitItem>
                            <SplitItem><Button variant="tertiary" size="sm" onClick={() => notify(a)}>Notify</Button></SplitItem>
                            <SplitItem><Button variant="warning" size="sm" onClick={() => remedy(a)}>Remediate</Button></SplitItem>
                          </Split>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </DrawerContentBody>
            </DrawerContent>
          </Drawer>
        </>
      )}
    </PageSection>
  )
}
