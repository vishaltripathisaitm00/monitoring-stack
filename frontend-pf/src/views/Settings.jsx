import React, { useEffect, useState } from 'react'
import {
  PageSection, Title, Content, Form, FormGroup, TextInput, Button, Grid, GridItem,
  Card, CardTitle, CardBody, Alert as PfAlert, Label,
} from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import PlusCircleIcon from '@patternfly/react-icons/dist/esm/icons/plus-circle-icon'
import TrashIcon from '@patternfly/react-icons/dist/esm/icons/trash-icon'
import { api, post } from '../api.js'
import { Loading } from '../components.jsx'

// Reusable inline-editable list of objects.
function EditableList({ title, cols, rows, onChange, secret = [] }) {
  const update = (i, key, v) => onChange(rows.map((r, j) => (i === j ? { ...r, [key]: v } : r)))
  const add = () => onChange([...rows, Object.fromEntries(cols.map((c) => [c, '']))])
  const remove = (i) => onChange(rows.filter((_, j) => j !== i))
  return (
    <Card isFullHeight style={{ marginTop: 16 }}>
      <CardTitle>{title} <Label isCompact>{rows.length}</Label></CardTitle>
      <CardBody>
        <Table aria-label={title} variant="compact">
          <Thead><Tr>{cols.map((c) => <Th key={c} style={{ textTransform: 'capitalize' }}>{c}</Th>)}<Th /></Tr></Thead>
          <Tbody>
            {rows.map((r, i) => (
              <Tr key={i}>
                {cols.map((c) => (
                  <Td key={c}>
                    <TextInput aria-label={`${title}-${c}-${i}`} value={r[c] ?? ''}
                      type={secret.includes(c) ? 'password' : 'text'}
                      onChange={(_e, v) => update(i, c, v)} />
                  </Td>
                ))}
                <Td><Button variant="plain" aria-label="remove" onClick={() => remove(i)}><TrashIcon /></Button></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
        <Button variant="link" icon={<PlusCircleIcon />} onClick={add}>Add {title.replace(/s$/, '')}</Button>
      </CardBody>
    </Card>
  )
}

export default function Settings() {
  const [settings, setSettings] = useState(null)
  const [targets, setTargets] = useState(null)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    api('/settings').then((s) => setSettings({ backends: {}, ...s })).catch(() => setSettings({ backends: {} }))
    api('/targets').then((t) => setTargets({ clusters: [], bastions: [], registries: [], ...t })).catch(() => setTargets({ clusters: [], bastions: [], registries: [] }))
  }, [])

  const setS = (k, v) => setSettings((s) => ({ ...s, [k]: v }))
  const setB = (k, v) => setSettings((s) => ({ ...s, backends: { ...(s.backends || {}), [k]: v } }))
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(null), 3500) }

  const saveSettings = () => post('/settings', settings).then(() => flash('Platform connection & backends saved.'))
  const saveTargets = () => post('/targets', targets).then(() => flash('Targets (clusters / bastions / registries) saved.'))

  if (!settings || !targets) return <PageSection><Loading /></PageSection>
  const b = settings.backends || {}

  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">Settings &amp; Connections</Title>
      <Content component="p">
        Configure how MOH reaches your clusters and observability backends. Secrets are write-through:
        when <span className="moh-mono">MOH_REDACT_SECRETS=1</span> they show masked and are preserved on save; ENV
        (<span className="moh-mono">MOH_OCP_TOKEN</span>, <span className="moh-mono">MOH_PROMETHEUS_URL</span>…) overrides these.
      </Content>
      {msg && <PfAlert variant="success" isInline title={msg} style={{ margin: '12px 0' }} />}

      <Grid hasGutter style={{ marginTop: 8 }}>
        <GridItem md={6}>
          <Card isFullHeight>
            <CardTitle>Platform Connection (OpenShift API)</CardTitle>
            <CardBody>
              <Form>
                <FormGroup label="API URL" fieldId="api_url">
                  <TextInput id="api_url" value={settings.api_url || ''} onChange={(_e, v) => setS('api_url', v)}
                    placeholder="https://api.cluster.example:6443" />
                </FormGroup>
                <FormGroup label="Bearer token" fieldId="token">
                  <TextInput id="token" type="password" value={settings.token || ''} onChange={(_e, v) => setS('token', v)}
                    placeholder="sha256~…" />
                </FormGroup>
                <FormGroup label="Pass key (unlock)" fieldId="pass_key">
                  <TextInput id="pass_key" type="password" value={settings.pass_key || ''} onChange={(_e, v) => setS('pass_key', v)} />
                </FormGroup>
                <FormGroup label="Namespaces (comma-separated)" fieldId="ns">
                  <TextInput id="ns" value={settings.namespaces || ''} onChange={(_e, v) => setS('namespaces', v)}
                    placeholder="openshift-monitoring,openshift-logging" />
                </FormGroup>
              </Form>
            </CardBody>
          </Card>
        </GridItem>
        <GridItem md={6}>
          <Card isFullHeight>
            <CardTitle>Observability Backends (federation)</CardTitle>
            <CardBody>
              <Form>
                <FormGroup label="Prometheus / Thanos URL" fieldId="prom">
                  <TextInput id="prom" value={b.prometheus_url || ''} onChange={(_e, v) => setB('prometheus_url', v)}
                    placeholder="https://thanos-querier-openshift-monitoring.apps…" />
                </FormGroup>
                <FormGroup label="Loki gateway URL" fieldId="loki">
                  <TextInput id="loki" value={b.loki_url || ''} onChange={(_e, v) => setB('loki_url', v)} />
                </FormGroup>
                <FormGroup label="Alertmanager URL" fieldId="am">
                  <TextInput id="am" value={b.alertmanager_url || ''} onChange={(_e, v) => setB('alertmanager_url', v)} />
                </FormGroup>
                <FormGroup label="Grafana URL (embedded dashboards)" fieldId="graf">
                  <TextInput id="graf" value={b.grafana_url || ''} onChange={(_e, v) => setB('grafana_url', v)}
                    placeholder="https://grafana.apps…" />
                </FormGroup>
                <FormGroup label="Kiali URL (service mesh)" fieldId="kiali">
                  <TextInput id="kiali" value={b.kiali_url || ''} onChange={(_e, v) => setB('kiali_url', v)} />
                </FormGroup>
                <FormGroup label="Backends token (optional)" fieldId="btok">
                  <TextInput id="btok" type="password" value={b.token || ''} onChange={(_e, v) => setB('token', v)} />
                </FormGroup>
              </Form>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>
      <Button variant="primary" onClick={saveSettings} style={{ marginTop: 16 }}>Save connection &amp; backends</Button>

      <EditableList title="Clusters" cols={['name', 'url', 'token']} secret={['token']}
        rows={targets.clusters} onChange={(r) => setTargets({ ...targets, clusters: r })} />
      <EditableList title="Bastions" cols={['name', 'ip', 'user', 'key']} secret={['key']}
        rows={targets.bastions} onChange={(r) => setTargets({ ...targets, bastions: r })} />
      <EditableList title="Registries" cols={['name', 'url', 'port']}
        rows={targets.registries} onChange={(r) => setTargets({ ...targets, registries: r })} />
      <Button variant="primary" onClick={saveTargets} style={{ marginTop: 16 }}>Save targets</Button>
    </PageSection>
  )
}
