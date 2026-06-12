import React, { useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label, Button } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { Kpi } from '../components.jsx'

export default function Automation() {
  const [tab, setTab] = useState('jobs')
  const [jobs, setJobs] = useState([
    { id: 'JOB-940', playbook: 'etcd-defrag.yml', target: 'SBI-PROD-01', status: 'Running', started: '2 mins ago' },
    { id: 'JOB-938', playbook: 'renew-ingress-certs.yml', target: 'SBI-DEV-02', status: 'Successful', started: '1 hour ago' },
    { id: 'JOB-937', playbook: 'resize-pvc-volume.yml', target: 'SBI-PROD-01', status: 'Successful', started: '2 hours ago' },
  ])

  const [approvals, setApprovals] = useState([
    { id: 'APP-102', action: 'Scale-up etcd replica pool', requestor: 'HolmesGPT SRE Agent', time: '10 mins ago', severity: 'Critical' },
    { id: 'APP-101', action: 'Force reboot Node sbi-prod-01-node-3', requestor: 'System Health Checker', time: '20 mins ago', severity: 'High' },
  ])

  const approve = (id) => {
    setApprovals(curr => curr.filter(x => x.id !== id))
  }

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Automation &amp; Remediation Console</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Execute playbooks, approve infrastructure jobs, coordinate cluster orchestrations, and manage self-healing systems.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'runbooks' ? 'active' : ''}`} onClick={() => setTab('runbooks')}>Runbooks</button>
          <button className={`moh-tab-btn ${tab === 'approvals' ? 'active' : ''}`} onClick={() => setTab('approvals')}>Approvals</button>
          <button className={`moh-tab-btn ${tab === 'workflows' ? 'active' : ''}`} onClick={() => setTab('workflows')}>Workflows</button>
          <button className={`moh-tab-btn ${tab === 'jobs' ? 'active' : ''}`} onClick={() => setTab('jobs')}>Jobs</button>
          <button className={`moh-tab-btn ${tab === 'remediations' ? 'active' : ''}`} onClick={() => setTab('remediations')}>Remediations</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)', padding: '20px 24px' }}>
        {/* 1. RUNBOOKS */}
        {tab === 'runbooks' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Registered Playbook Runbooks</Title>
            <Table aria-label="runbooks" variant="compact">
              <Thead>
                <Tr>
                  <Th>Runbook Name</Th>
                  <Th>Description</Th>
                  <Th>Target Fleet Scope</Th>
                  <Th>Repository Source</Th>
                  <Th>Last Execution</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { name: 'etcd-defrag.yml', desc: 'Performs defragmentation on etcd cluster members.', target: 'Control Plane Nodes', src: 'git/infra-playbooks', status: 'Success' },
                  { name: 'renew-ingress-certs.yml', desc: 'Auto-renews Let\'s Encrypt ingress TLS certificates.', target: 'Router / Ingress Pods', src: 'git/security-playbooks', status: 'Success' },
                  { name: 'resize-pvc-volume.yml', desc: 'Expands underlying Persistent Volume size on demand.', target: 'Storage Classes', src: 'git/ops-playbooks', status: 'Success' },
                  { name: 'node-drain-cordon.yml', desc: 'Prepares an infrastructure node safely for maintenance.', target: 'All Compute Nodes', src: 'git/ops-playbooks', status: 'Idle' },
                ].map(r => (
                  <Tr key={r.name}>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <Td>{r.desc}</Td>
                    <Td><Label color="blue" isCompact>{r.target}</Label></Td>
                    <Td className="moh-mono" style={{ fontSize: '0.82em' }}>{r.src}</Td>
                    <Td><Label color="green" isCompact>{r.status}</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 2. APPROVALS */}
        {tab === 'approvals' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Manual Safety Approvals</Title>
            {approvals.length === 0 ? (
              <div style={{ color: 'var(--moh-text-muted)', padding: 12 }}>No pending runbook approvals.</div>
            ) : (
              <Table aria-label="approvals" variant="compact">
                <Thead>
                  <Tr>
                    <Th>Request ID</Th>
                    <Th>Action Detail</Th>
                    <Th>Triggered By</Th>
                    <Th>Time</Th>
                    <Th>Risk Level</Th>
                    <Th></Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {approvals.map(a => (
                    <Tr key={a.id}>
                      <Td className="moh-mono" style={{ fontWeight: 700 }}>{a.id}</Td>
                      <Td style={{ fontWeight: 600, color: 'var(--moh-text-heading)' }}>{a.action}</Td>
                      <Td>{a.requestor}</Td>
                      <Td>{a.time}</Td>
                      <Td><Label color={a.severity === 'Critical' ? 'red' : 'orange'} isCompact>{a.severity}</Label></Td>
                      <Td style={{ textAlign: 'right' }}>
                        <Button variant="primary" style={{ marginRight: 8 }} onClick={() => approve(a.id)}>Approve</Button>
                        <Button variant="secondary" onClick={() => approve(a.id)}>Deny</Button>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </div>
        )}

        {/* 3. WORKFLOWS */}
        {tab === 'workflows' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Automation Workflows</Title>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { name: 'SBI-Day2-Patching-Flow', desc: 'Drain node → Apply Kernel OS patch → Reboot → Verify Kubelet → Uncordon', status: 'Configured', trigger: 'GitOps Push' },
                { name: 'Emergency-Etcd-Restore-Flow', desc: 'Stop api-servers → Restore snapshot → Spin etcd members → Verify health', status: 'Dry-run Mode', trigger: 'Manual Trigger' }
              ].map(w => (
                <Card key={w.name} style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{w.name}</span>
                    <Label color={w.status === 'Configured' ? 'green' : 'gold'} isCompact>{w.status}</Label>
                  </CardTitle>
                  <CardBody>
                    <div style={{ fontSize: '0.85em', color: 'var(--moh-text-muted)', marginBottom: 8 }}>{w.desc}</div>
                    <div style={{ fontSize: '0.82em' }}>Trigger Mode: <code style={{ color: '#22d3ee' }}>{w.trigger}</code></div>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* 4. JOBS */}
        {tab === 'jobs' && (
          <div>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={3} sm={6}><Kpi value="1" label="Active Jobs" accent="#00c4c4" /></GridItem>
              <GridItem md={3} sm={6}><Kpi value="98.5%" label="Remediation Success" accent="#22c55e" /></GridItem>
              <GridItem md={3} sm={6}><Kpi value="24" label="Jobs Run Today" accent="#a78bfa" /></GridItem>
              <GridItem md={3} sm={6}><Kpi value="89%" label="Workflow Coverage" accent="#22d3ee" /></GridItem>
            </Grid>

            <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
              <CardTitle>Playbook Executions</CardTitle>
              <CardBody style={{ padding: '0 0 6px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                      <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Job ID</th>
                      <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Playbook</th>
                      <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Target Cluster</th>
                      <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Started</th>
                      <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.map(j => (
                      <tr key={j.id} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                        <td style={{ padding: 10, fontWeight: 700 }} className="moh-mono">{j.id}</td>
                        <td style={{ padding: 10, color: 'var(--moh-text-heading)' }}>{j.playbook}</td>
                        <td style={{ padding: 10 }}>{j.target}</td>
                        <td style={{ padding: 10, color: 'var(--moh-text-muted)' }}>{j.started}</td>
                        <td style={{ padding: 10 }}>
                          <Label isCompact color={j.status === 'Running' ? 'blue' : 'green'}>{j.status}</Label>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardBody>
            </Card>
          </div>
        )}

        {/* 5. REMEDIATIONS */}
        {tab === 'remediations' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Automated Remediation Rules</Title>
            <Table aria-label="remediations" variant="compact">
              <Thead>
                <Tr>
                  <Th>Rule Identifier</Th>
                  <Th>System Alert Trigger</Th>
                  <Th>Remediation Playbook</Th>
                  <Th>Target Scope</Th>
                  <Th>Execution Limit</Th>
                  <Th>Policy State</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { id: 'REM-204', alert: 'EtcdDBSizeDiskSpaceAlarm', playbook: 'etcd-defrag.yml', target: 'All Control Planes', limit: '1 run per 12h', state: 'Active' },
                  { id: 'REM-203', alert: 'KubePersistentVolumeFillingUp', playbook: 'resize-pvc-volume.yml', target: 'sbi-prod-pvcs', limit: '3 attempts max', state: 'Active' },
                  { id: 'REM-202', alert: 'TargetIngressCertificateExpiring', playbook: 'renew-ingress-certs.yml', target: 'Ingress Gateways', limit: '1 run per 24h', state: 'Active' },
                ].map(rem => (
                  <Tr key={rem.id}>
                    <td style={{ fontWeight: 700 }} className="moh-mono">{rem.id}</td>
                    <Td style={{ color: 'var(--moh-warning)', fontWeight: 600 }}>{rem.alert}</Td>
                    <Td className="moh-mono">{rem.playbook}</Td>
                    <Td>{rem.target}</Td>
                    <Td>{rem.limit}</Td>
                    <Td><Label color="green" isCompact>{rem.state}</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}
      </div>
    </PageSection>
  )
}
