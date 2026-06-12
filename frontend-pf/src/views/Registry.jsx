import React, { useState, useEffect } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Label, Card, CardTitle, CardBody, Alert } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api } from '../api.js'
import { Loading, Kpi } from '../components.jsx'

export default function Registry() {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)

  // In-memory CRUD states for realistic operations
  const [repos, setRepos] = useState([
    { path: 'sbi-banking/payment-api', tags: 4, visibility: 'Private', vulns: '0 Critical, 2 High', size: '482 MB', updated: '2 hours ago' },
    { path: 'sbi-security/auth-service', tags: 2, visibility: 'Private', vulns: '0 Critical, 0 High', size: '210 MB', updated: '5 hours ago' },
    { path: 'openshift/rhacm-operator', tags: 1, visibility: 'Public Mirror', vulns: '1 Critical, 5 High', size: '1.2 GB', updated: '1 day ago' },
    { path: 'openshift/compliance-operator', tags: 1, visibility: 'Public Mirror', vulns: '0 Critical, 1 High', size: '840 MB', updated: '1 day ago' },
    { path: 'rhel/ubi8-minimal', tags: 5, visibility: 'Public Mirror', vulns: '0 Critical, 0 High', size: '110 MB', updated: '3 days ago' },
  ])

  const [repRules, setRepRules] = useState([
    { id: 1, name: 'Core Payments Sync', source: 'registry.redhat.io/rhel8', target: 'local-registry.sbi.in/rhel8', trigger: 'Scheduled (Daily)', status: 'Active' },
    { id: 2, name: 'Auth Service Sync', source: 'quay.io/sbi-security', target: 'local-registry.sbi.in/auth', trigger: 'On Image Push', status: 'Active' },
  ])

  const [auditLogs, setAuditLogs] = useState([
    { time: '2026-06-13 02:12:11', user: 'sre-admin@sbi.in', action: 'Modified replication rule "Core Payments Sync"', status: 'Success' },
    { time: '2026-06-13 01:45:22', user: 'system-agent', action: 'Scheduled image mirror sync: rhel/ubi8-minimal', status: 'Success' },
    { time: '2026-06-13 00:30:04', user: 'sre-admin@sbi.in', action: 'Rotated credentials for target: local-registry.sbi.in', status: 'Success' },
    { time: '2026-06-12 23:15:10', user: 'auditor@sbi.in', action: 'Exported security scanning report', status: 'Success' },
  ])

  // Form states
  const [newRuleName, setNewRuleName] = useState('')
  const [newRuleSource, setNewRuleSource] = useState('')
  const [newRuleTarget, setNewRuleTarget] = useState('')
  const [newRuleTrigger, setNewRuleTrigger] = useState('Scheduled (Daily)')
  const [showAddRuleForm, setShowAddRuleForm] = useState(false)

  // Connection testing states
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)

  // Active sync job execution state
  const [syncStatus, setSyncStatus] = useState('Idle') // 'Idle' | 'Checking' | 'Pulling' | 'Completed'
  const [syncProgress, setSyncProgress] = useState(0)

  // settings form state
  const [tlsVerify, setTlsVerify] = useState(true)
  const [storageProvider, setStorageProvider] = useState('Ceph S3')
  const [storageBucket, setStorageBucket] = useState('sbi-registry-sovereign-vault')

  useEffect(() => {
    api('/disconnected').then(setData).catch(() => {})
  }, [])

  if (!data) return <PageSection><Loading /></PageSection>

  // Handlers
  const handleTestConnection = () => {
    setIsTesting(true)
    setTestResult(null)
    setTimeout(() => {
      setIsTesting(false)
      setTestResult({ status: 'success', msg: 'Handshake successful. Endpoint local-registry.sbi.in matches authority certificate.' })
      setAuditLogs(prev => [
        { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: 'Triggered Test Connection: local-registry.sbi.in', status: 'Success' },
        ...prev
      ])
    }, 1200)
  }

  const handleAddRuleSubmit = (e) => {
    e.preventDefault()
    if (!newRuleName || !newRuleSource || !newRuleTarget) return
    const newRule = {
      id: Date.now(),
      name: newRuleName,
      source: newRuleSource,
      target: newRuleTarget,
      trigger: newRuleTrigger,
      status: 'Active'
    }
    setRepRules(prev => [...prev, newRule])
    setAuditLogs(prev => [
      { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: `Created replication rule "${newRuleName}"`, status: 'Success' },
      ...prev
    ])
    setNewRuleName('')
    setNewRuleSource('')
    setNewRuleTarget('')
    setShowAddRuleForm(false)
  }

  const handleDeleteRule = (id, name) => {
    setRepRules(prev => prev.filter(r => r.id !== id))
    setAuditLogs(prev => [
      { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: `Deleted replication rule "${name}"`, status: 'Success' },
      ...prev
    ])
  }

  const handleTriggerMirrorSync = () => {
    setSyncStatus('Checking')
    setSyncProgress(10)
    setTimeout(() => {
      setSyncStatus('Pulling')
      setSyncProgress(55)
      setTimeout(() => {
        setSyncStatus('Completed')
        setSyncProgress(100)
        setAuditLogs(prev => [
          { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'system-agent', action: 'Manual mirror sync triggered: Completed 12 target layers', status: 'Success' },
          ...prev
        ])
        setTimeout(() => {
          setSyncStatus('Idle')
        }, 3000)
      }, 1500)
    }, 1200)
  }

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      {/* Page Title & Tab Navigation Bar */}
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Sovereign Container Registry &amp; Mirror Console</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)', fontSize: '0.88rem' }}>
          Production-grade air-gapped registry. Configure local sync chains, image storage paths, active mirror operations, and compliance policies.
        </Content>

        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Overview</button>
          <button className={`moh-tab-btn ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>Inventory</button>
          <button className={`moh-tab-btn ${tab === 'configuration' ? 'active' : ''}`} onClick={() => setTab('configuration')}>Configuration</button>
          <button className={`moh-tab-btn ${tab === 'operations' ? 'active' : ''}`} onClick={() => setTab('operations')}>Operations</button>
          <button className={`moh-tab-btn ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>Analytics</button>
          <button className={`moh-tab-btn ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>Audit Logs</button>
          <button className={`moh-tab-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>Settings</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)', padding: '20px 24px' }}>

        {/* 1. OVERVIEW SCREEN */}
        {tab === 'overview' && (
          <div>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={4}>
                <Kpi value="5 Repos" label="Total Repositories" sub="Managed local namespaces" accent="var(--sbi-teal)" />
              </GridItem>
              <GridItem md={4}>
                <Kpi value={data?.oc_mirror.last_sync || 'Today'} label="Last Sync State" sub="Local registry replica status" accent="var(--state-ok)" />
              </GridItem>
              <GridItem md={4}>
                <Kpi value="99.2%" label="Garbage Collector Score" sub="Active storage optimization" accent="var(--state-ok)" />
              </GridItem>
            </Grid>

            <Grid hasGutter>
              <GridItem md={8}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>Sovereign System Status</CardTitle>
                  <CardBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Target Local Mirror Address:</span>
                        <code style={{ fontSize: '0.9em', color: 'var(--moh-text-heading)' }}>local-registry.sbi.in</code>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Storage Backend Authority:</span>
                        <span style={{ fontSize: '0.9em', fontWeight: 600 }}>Ceph S3 Storage Cluster</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Sync Handshake status:</span>
                        <Label color="green" isCompact>Valid Trust Certificate</Label>
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                        <button className="pf-v6-c-button pf-m-primary" onClick={handleTestConnection} disabled={isTesting} style={{ fontSize: '0.8rem' }}>
                          {isTesting ? 'Testing connection...' : 'Test Connection'}
                        </button>
                        <button className="pf-v6-c-button pf-m-secondary" onClick={() => setTab('operations')} style={{ fontSize: '0.8rem' }}>
                          Manage Operations
                        </button>
                      </div>
                      {testResult && (
                        <Alert variant="success" isInline title="Handshake Succeeded" style={{ marginTop: 10 }}>
                          {testResult.msg}
                        </Alert>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </GridItem>

              <GridItem md={4}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', height: '100%' }}>
                  <CardTitle>Quick Insights</CardTitle>
                  <CardBody style={{ fontSize: '0.82rem', color: 'var(--moh-text-muted)' }}>
                    <p style={{ marginBottom: 10 }}><b>Storage Projection:</b> Low storage expansion pressure. Current utilization is at 42%.</p>
                    <p style={{ marginBottom: 10 }}><b>Vulnerabilities:</b> 0 critical vulnerabilities reported in local images. High-scoring packages (OpenSSL, Glibc) scheduled for sync upgrades.</p>
                  </CardBody>
                </Card>
              </GridItem>
            </Grid>
          </div>
        )}

        {/* 2. INVENTORY SCREEN */}
        {tab === 'inventory' && (
          <div>
            <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Title headingLevel="h3" size="lg">Registry Inventory Catalog</Title>
              <button className="pf-v6-c-button pf-m-secondary" style={{ fontSize: '0.8rem' }} onClick={() => {
                const name = prompt("Enter new repository path:")
                if (name) {
                  setRepos(prev => [...prev, { path: name, tags: 0, visibility: 'Private', vulns: 'Clean', size: '0 MB', updated: 'Just now' }])
                  setAuditLogs(prev => [
                    { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: `Added repository to catalog: ${name}`, status: 'Success' },
                    ...prev
                  ])
                }
              }}>+ Add Repository</button>
            </div>

            <Table aria-label="repositories" variant="compact">
              <Thead>
                <Tr>
                  <Th>Repository Path</Th>
                  <Th>Tags</Th>
                  <Th>Visibility</Th>
                  <Th>Vulnerabilities</Th>
                  <Th>Size</Th>
                  <Th>Last Modified</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {repos.map(r => (
                  <Tr key={r.path}>
                    <Td style={{ fontWeight: 600 }}>{r.path}</Td>
                    <Td><Label color="blue" isCompact>{r.tags} Tags</Label></Td>
                    <Td><Label color={r.visibility === 'Private' ? 'purple' : 'grey'} isCompact>{r.visibility}</Label></Td>
                    <Td>
                      <span style={{ color: r.vulns.includes('Critical') && !r.vulns.startsWith('0') ? 'var(--state-crit)' : 'var(--moh-text-muted)' }}>
                        {r.vulns}
                      </span>
                    </Td>
                    <Td>{r.size}</Td>
                    <Td>{r.updated}</Td>
                    <Td>
                      <button className="pf-v6-c-button pf-m-link" style={{ padding: 0, fontSize: '0.78rem', color: 'var(--state-crit)' }} onClick={() => {
                        if (confirm(`Are you sure you want to delete ${r.path}?`)) {
                          setRepos(prev => prev.filter(x => x.path !== r.path))
                          setAuditLogs(prev => [
                            { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: `Removed repository ${r.path} from catalog`, status: 'Success' },
                            ...prev
                          ])
                        }
                      }}>Delete</button>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 3. CONFIGURATION SCREEN */}
        {tab === 'configuration' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Title headingLevel="h3" size="lg">Replication &amp; Mirror Policies</Title>
              <button className="pf-v6-c-button pf-m-primary" style={{ fontSize: '0.8rem' }} onClick={() => setShowAddRuleForm(!showAddRuleForm)}>
                {showAddRuleForm ? 'Cancel' : '+ Create Replication Rule'}
              </button>
            </div>

            {showAddRuleForm && (
              <Card style={{ marginBottom: 20, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                <CardBody>
                  <form onSubmit={handleAddRuleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <Grid hasGutter>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Rule Name</label>
                          <input type="text" value={newRuleName} onChange={e => setNewRuleName(e.target.value)} required style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="e.g. Daily UBI Sync" />
                        </div>
                      </GridItem>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Trigger Policy</label>
                          <select value={newRuleTrigger} onChange={e => setNewRuleTrigger(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }}>
                            <option value="Scheduled (Daily)">Scheduled (Daily)</option>
                            <option value="Scheduled (Weekly)">Scheduled (Weekly)</option>
                            <option value="On Image Push">On Image Push</option>
                          </select>
                        </div>
                      </GridItem>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Upstream Registry Source</label>
                          <input type="text" value={newRuleSource} onChange={e => setNewRuleSource(e.target.value)} required style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="registry.redhat.io/rhel9" />
                        </div>
                      </GridItem>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Local Mirror Target</label>
                          <input type="text" value={newRuleTarget} onChange={e => setNewRuleTarget(e.target.value)} required style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="local-registry.sbi.in/rhel9" />
                        </div>
                      </GridItem>
                    </Grid>
                    <div>
                      <button type="submit" className="pf-v6-c-button pf-m-primary" style={{ marginRight: 8, fontSize: '0.8rem' }}>Save Rule</button>
                      <button type="button" className="pf-v6-c-button pf-m-link" onClick={() => setShowAddRuleForm(false)} style={{ fontSize: '0.8rem' }}>Cancel</button>
                    </div>
                  </form>
                </CardBody>
              </Card>
            )}

            <Table aria-label="replication-rules" variant="compact">
              <Thead>
                <Tr>
                  <Th>Rule Name</Th>
                  <Th>Source Upstream</Th>
                  <Th>Target Mirror</Th>
                  <Th>Trigger Policy</Th>
                  <Th>Status</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {repRules.map(rule => (
                  <Tr key={rule.id}>
                    <td style={{ fontWeight: 600 }}>{rule.name}</td>
                    <td className="moh-mono">{rule.source}</td>
                    <td className="moh-mono">{rule.target}</td>
                    <td>{rule.trigger}</td>
                    <td><Label color="green" isCompact>{rule.status}</Label></td>
                    <td>
                      <button className="pf-v6-c-button pf-m-link" style={{ padding: 0, fontSize: '0.78rem', color: 'var(--state-crit)' }} onClick={() => handleDeleteRule(rule.id, rule.name)}>Delete</button>
                    </td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 4. OPERATIONS SCREEN */}
        {tab === 'operations' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Registry Mirror Operations</Title>
            <Grid hasGutter>
              <GridItem md={6}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>Manual Sync Trigger</CardTitle>
                  <CardBody>
                    <p style={{ fontSize: '0.84rem', color: 'var(--moh-text-muted)', marginBottom: 14 }}>
                      Enforce target synchronization chain now. This discovers upstream revisions, parses catalog dependencies, and mirrors layers to S3.
                    </p>
                    <button className="pf-v6-c-button pf-m-primary" style={{ fontSize: '0.8rem' }} onClick={handleTriggerMirrorSync} disabled={syncStatus !== 'Idle'}>
                      {syncStatus === 'Idle' ? 'Trigger Mirror Sync' : 'Executing Sync...'}
                    </button>

                    {syncStatus !== 'Idle' && (
                      <div style={{ marginTop: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                          <span>Status: <b>{syncStatus}</b></span>
                          <span>{syncProgress}%</span>
                        </div>
                        <div style={{ width: '100%', height: 6, background: 'var(--moh-surface)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${syncProgress}%`, height: '100%', background: 'var(--sbi-teal)', transition: 'width 0.4s ease' }} />
                        </div>
                      </div>
                    )}
                  </CardBody>
                </Card>
              </GridItem>

              <GridItem md={6}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', height: '100%' }}>
                  <CardTitle>Garbage Collector Worker</CardTitle>
                  <CardBody>
                    <p style={{ fontSize: '0.84rem', color: 'var(--moh-text-muted)', marginBottom: 14 }}>
                      Reclaim storage space by pruning unreferenced manifests, orphaned image tags, and expired temp signatures.
                    </p>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button className="pf-v6-c-button pf-m-secondary" style={{ fontSize: '0.8rem' }} onClick={() => {
                        alert("Dry Run GC Initiated. Estimated reclaimable space: 14.8 GB.")
                        setAuditLogs(prev => [
                          { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: 'Dry Run Garbage Collection triggered', status: 'Success' },
                          ...prev
                        ])
                      }}>Dry Run GC</button>
                      <button className="pf-v6-c-button pf-m-danger" style={{ fontSize: '0.8rem' }} onClick={() => {
                        if (confirm("Run active Garbage Collection? This action will write delete operations to backend Ceph storage.")) {
                          alert("Active GC triggered. Pruning workers executing in background.")
                          setAuditLogs(prev => [
                            { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: 'Active Garbage Collection triggered', status: 'Success' },
                            ...prev
                          ])
                        }
                      }}>Run Garbage Collection</button>
                    </div>
                  </CardBody>
                </Card>
              </GridItem>
            </Grid>
          </div>
        )}

        {/* 5. ANALYTICS SCREEN */}
        {tab === 'analytics' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 14 }}>Pull Trends &amp; Vulnerability Scanning</Title>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={6}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>Top Pulled Repositories (Last 30 Days)</CardTitle>
                  <CardBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.85rem' }}>
                      {[
                        { repo: 'sbi-banking/payment-api', pulls: 4230, pct: 100 },
                        { repo: 'rhel/ubi8-minimal', pulls: 2890, pct: 68 },
                        { repo: 'sbi-security/auth-service', pulls: 1420, pct: 33 },
                        { repo: 'openshift/compliance-operator', pulls: 840, pct: 20 },
                      ].map(item => (
                        <div key={item.repo}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                            <span>{item.repo}</span>
                            <b>{item.pulls} pulls</b>
                          </div>
                          <div style={{ width: '100%', height: 4, background: 'var(--moh-surface)', borderRadius: 2 }}>
                            <div style={{ width: `${item.pct}%`, height: '100%', background: 'var(--sbi-teal)' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardBody>
                </Card>
              </GridItem>

              <GridItem md={6}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', height: '100%' }}>
                  <CardTitle>Vulnerability Distribution</CardTitle>
                  <CardBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Critical CVSS (9.0 - 10.0)</span>
                        <Label color="red">0 Detected</Label>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>High CVSS (7.0 - 8.9)</span>
                        <Label color="orange">8 Detected</Label>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Medium CVSS (4.0 - 6.9)</span>
                        <Label color="yellow">22 Detected</Label>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Low CVSS (0.1 - 3.9)</span>
                        <Label color="blue">48 Detected</Label>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </GridItem>
            </Grid>
          </div>
        )}

        {/* 6. AUDIT LOGS SCREEN */}
        {tab === 'audit' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Registry System Audit Logs</Title>
            <Table aria-label="audit-logs" variant="compact">
              <Thead>
                <Tr>
                  <Th>Timestamp</Th>
                  <Th>Authorized User</Th>
                  <Th>Operational Action</Th>
                  <Th>Result</Th>
                </Tr>
              </Thead>
              <Tbody>
                {auditLogs.map((log, i) => (
                  <Tr key={i}>
                    <Td className="moh-mono" style={{ fontSize: '0.82rem' }}>{log.time}</Td>
                    <Td>{log.user}</Td>
                    <Td>{log.action}</Td>
                    <Td><Label color={log.status === 'Success' ? 'green' : 'red'} isCompact>{log.status}</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 7. SETTINGS SCREEN */}
        {tab === 'settings' && (
          <div>
            <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
              <CardTitle>Registry Global Settings</CardTitle>
              <CardBody>
                <form onSubmit={(e) => {
                  e.preventDefault()
                  alert("Settings successfully saved.")
                  setAuditLogs(prev => [
                    { time: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', action: 'Modified Registry Global Settings', status: 'Success' },
                    ...prev
                  ])
                }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <Grid hasGutter>
                    <GridItem md={6}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Storage Provider</label>
                        <input type="text" value={storageProvider} onChange={e => setStorageProvider(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} />
                      </div>
                    </GridItem>
                    <GridItem md={6}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Storage Bucket Target</label>
                        <input type="text" value={storageBucket} onChange={e => setStorageBucket(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} />
                      </div>
                    </GridItem>
                    <GridItem md={12}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input type="checkbox" id="tls" checked={tlsVerify} onChange={e => setTlsVerify(e.target.checked)} />
                        <label htmlFor="tls" style={{ fontSize: '0.84rem', fontWeight: 600 }}>Enforce TLS Certificate Verification on Upstream Registries</label>
                      </div>
                    </GridItem>
                  </Grid>

                  <div>
                    <button type="submit" className="pf-v6-c-button pf-m-primary" style={{ fontSize: '0.8rem' }}>Save Settings</button>
                  </div>
                </form>
              </CardBody>
            </Card>
          </div>
        )}

      </div>
    </PageSection>
  )
}
