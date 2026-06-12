import React from 'react'
import { PageSection, Title, Content, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'

export default function Governance() {
  return (
    <PageSection>
      <div style={{ marginBottom: 20 }}>
        <Title headingLevel="h1" size="2xl">Governance &amp; Multi-Tenancy</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Audit cluster access, enforce RBAC schemas, verify security boundaries, and manage tenant organizations.
        </Content>
      </div>

      <Grid hasGutter style={{ marginBottom: 20 }}>
        <GridItem md={4}>
          <Card>
            <CardTitle>RBAC Audit Status</CardTitle>
            <CardBody>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Cluster Admins</span>
                  <b>12 users</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Service Accounts</span>
                  <b>148 active</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Over-privileged accounts</span>
                  <Label color="gold" isCompact>3 Warnings</Label>
                </div>
              </div>
            </CardBody>
          </Card>
        </GridItem>

        <GridItem md={8}>
          <Card>
            <CardTitle>Active Tenants</CardTitle>
            <CardBody style={{ padding: '0 0 6px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Tenant Group</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Assigned Namespaces</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>CPU Limit</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Memory Limit</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: 'retail-banking', ns: 'sbi-retail-prod, sbi-retail-stage', cpu: '64 Cores', ram: '256 GB' },
                    { name: 'remittance-core', ns: 'remit-prod, remit-dev', cpu: '128 Cores', ram: '512 GB' },
                    { name: 'transit-operations', ns: 'ncmc-transit-api', cpu: '32 Cores', ram: '128 GB' },
                  ].map(t => (
                    <tr key={t.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                      <td style={{ padding: 10, fontWeight: 600, color: 'var(--moh-text-heading)' }}>{t.name}</td>
                      <td style={{ padding: 10 }}>{t.ns}</td>
                      <td style={{ padding: 10, color: '#22d3ee' }}>{t.cpu}</td>
                      <td style={{ padding: 10, color: '#38bdf8' }}>{t.ram}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>
    </PageSection>
  )
}
import { Grid, GridItem } from '@patternfly/react-core'
