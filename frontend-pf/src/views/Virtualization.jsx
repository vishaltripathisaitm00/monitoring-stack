import React, { useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import { Kpi } from '../components.jsx'

export default function Virtualization() {
  const [vms, setVms] = useState([
    { name: 'sbi-core-db-01', status: 'Running', cpu: '8 Cores', ram: '32 GB', IP: '10.128.4.12', cluster: 'SBI-PROD-01' },
    { name: 'sbi-app-worker-2b', status: 'Running', cpu: '4 Cores', ram: '16 GB', IP: '10.128.4.15', cluster: 'SBI-PROD-01' },
    { name: 'ncmc-transit-api', status: 'Migrating', cpu: '16 Cores', ram: '64 GB', IP: '10.129.2.80', cluster: 'SBI-PROD-02' },
    { name: 'sbi-sandbox-dev', status: 'Stopped', cpu: '2 Cores', ram: '8 GB', IP: '-', cluster: 'SBI-DEV-01' },
  ])

  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">OpenShift Virtualization Control Plane</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Run and manage virtual machines alongside containerized workloads on a unified platform.
        </Content>
      </div>

      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={3} sm={6}><Kpi value="142" label="Total VMs" accent="#00c4c4" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="138" label="Running" accent="#22c55e" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="1" label="Migrating" accent="#f59e0b" /></GridItem>
        <GridItem md={3} sm={6}><Kpi value="3" label="Stopped" accent="#64748b" /></GridItem>
      </Grid>

      <Card>
        <CardTitle>Virtual Machine Inventory</CardTitle>
        <CardBody style={{ padding: '0 0 6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>VM Name</th>
                <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Cluster</th>
                <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>State</th>
                <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>vCPU</th>
                <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Memory</th>
                <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>IP Address</th>
                <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vms.map(vm => (
                <tr key={vm.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                  <td style={{ padding: 10, fontWeight: 600, color: 'var(--moh-text-heading)' }}>{vm.name}</td>
                  <td style={{ padding: 10 }}>{vm.cluster}</td>
                  <td style={{ padding: 10 }}>
                    <Label isCompact color={vm.status === 'Running' ? 'green' : vm.status === 'Migrating' ? 'gold' : 'grey'}>
                      {vm.status}
                    </Label>
                  </td>
                  <td style={{ padding: 10 }}>{vm.cpu}</td>
                  <td style={{ padding: 10 }}>{vm.ram}</td>
                  <td style={{ padding: 10 }} className="moh-mono">{vm.IP}</td>
                  <td style={{ padding: 10 }}>
                    <button className="pf-v6-c-button pf-m-secondary" style={{ padding: '4px 8px', fontSize: '0.75em' }}>Console</button>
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
