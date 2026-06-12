import React, { useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import { Kpi } from '../components.jsx'

export default function Automation() {
  const [jobs, setJobs] = useState([
    { id: 'AAP-940', playbook: 'etcd-defrag.yml', target: 'SBI-PROD-01', status: 'Running', started: '2 mins ago' },
    { id: 'AAP-938', playbook: 'renew-ingress-certs.yml', target: 'SBI-DEV-02', status: 'Successful', started: '1 hour ago' },
    { id: 'AAP-937', playbook: 'resize-pvc-volume.yml', target: 'SBI-PROD-01', status: 'Successful', started: '2 hours ago' },
  ])

  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">Ansible Automation &amp; Remediation (AAP)</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Automate day-2 cluster operations, execute incident playbooks, and monitor webhook runbooks.
        </Content>
      </div>

      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={3} sm={6}><Kpi value="1" label="Active Jobs" accent="#00c4c4" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="98.5%" label="Remediation Success" accent="#22c55e" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="24" label="Jobs Run Today" accent="#a78bfa" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="89%" label="Workflow Coverage" accent="#22d3ee" /></GridItem>
      </Grid>

      <Card>
        <CardTitle>Ansible Playbook Executions</CardTitle>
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
    </PageSection>
  )
}
