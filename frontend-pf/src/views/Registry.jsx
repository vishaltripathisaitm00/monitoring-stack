import React, { useState, useEffect } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Label, Card, CardTitle, CardBody } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { api } from '../api.js'
import { Loading, Kpi } from '../components.jsx'

export default function Registry() {
  const [tab, setTab] = useState('repositories')
  const [data, setData] = useState(null)

  useEffect(() => {
    api('/disconnected').then(setData).catch(() => {})
  }, [])

  if (!data) return <PageSection><Loading /></PageSection>

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Container Registry &amp; Mirror Console</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Enterprise secure container registry for disconnected fleets. Manage images, validation, and local replication.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'repositories' ? 'active' : ''}`} onClick={() => setTab('repositories')}>Repositories</button>
          <button className={`moh-tab-btn ${tab === 'images' ? 'active' : ''}`} onClick={() => setTab('images')}>Images</button>
          <button className={`moh-tab-btn ${tab === 'replication' ? 'active' : ''}`} onClick={() => setTab('replication')}>Replication</button>
          <button className={`moh-tab-btn ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}>Security</button>
          <button className={`moh-tab-btn ${tab === 'certificates' ? 'active' : ''}`} onClick={() => setTab('certificates')}>Certificates</button>
          <button className={`moh-tab-btn ${tab === 'storage' ? 'active' : ''}`} onClick={() => setTab('storage')}>Storage</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)', padding: '20px 24px' }}>
        {/* 1. REPOSITORIES */}
        {tab === 'repositories' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Local Repositories</Title>
            <Table aria-label="repositories" variant="compact">
              <Thead>
                <Tr>
                  <Th>Repository Path</Th>
                  <Th>Tags</Th>
                  <Th>Visibility</Th>
                  <Th>Vulnerabilities</Th>
                  <Th>Size</Th>
                  <Th>Last Modified</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { path: 'sbi-banking/payment-api', tags: 4, visibility: 'Private', vulns: '0 Critical, 2 High', size: '482 MB', updated: '2 hours ago' },
                  { path: 'sbi-security/auth-service', tags: 2, visibility: 'Private', vulns: '0 Critical, 0 High', size: '210 MB', updated: '5 hours ago' },
                  { path: 'openshift/rhacm-operator', tags: 1, visibility: 'Public Mirror', vulns: '1 Critical, 5 High', size: '1.2 GB', updated: '1 day ago' },
                  { path: 'openshift/compliance-operator', tags: 1, visibility: 'Public Mirror', vulns: '0 Critical, 1 High', size: '840 MB', updated: '1 day ago' },
                  { path: 'rhel/ubi8-minimal', tags: 5, visibility: 'Public Mirror', vulns: '0 Critical, 0 High', size: '110 MB', updated: '3 days ago' },
                ].map(r => (
                  <Tr key={r.path}>
                    <Td style={{ fontWeight: 600 }}>{r.path}</Td>
                    <Td><Label color="blue" isCompact>{r.tags} Tags</Label></Td>
                    <Td><Label color={r.visibility === 'Private' ? 'purple' : 'grey'} isCompact>{r.visibility}</Label></Td>
                    <Td>
                      <span style={{ color: r.vulns.includes('Critical') && !r.vulns.startsWith('0') ? 'var(--moh-critical)' : 'var(--moh-text-muted)' }}>
                        {r.vulns}
                      </span>
                    </Td>
                    <Td>{r.size}</Td>
                    <Td>{r.updated}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 2. IMAGES */}
        {tab === 'images' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Image Catalog</Title>
            <Table aria-label="images" variant="compact">
              <Thead>
                <Tr>
                  <Th>Tag / Digest</Th>
                  <Th>Repository</Th>
                  <Th>Architecture</Th>
                  <Th>OS</Th>
                  <Th>Vulnerabilities</Th>
                  <Th>Pull Count</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { tag: 'v1.2.4', repo: 'sbi-banking/payment-api', arch: 'amd64', os: 'linux', vulns: 'Clean', pulls: 1420 },
                  { tag: 'v1.2.3', repo: 'sbi-banking/payment-api', arch: 'amd64', os: 'linux', vulns: '2 Medium', pulls: 4230 },
                  { tag: '2.8.0-build2', repo: 'openshift/rhacm-operator', arch: 'multi-arch', os: 'linux', vulns: '1 Critical, 5 High', pulls: 89 },
                  { tag: '8.8-released', repo: 'rhel/ubi8-minimal', arch: 'amd64', os: 'linux', vulns: 'Clean', pulls: 12890 },
                ].map((img, i) => (
                  <Tr key={i}>
                    <Td style={{ fontWeight: 600 }} className="moh-mono">{img.tag}</Td>
                    <Td>{img.repo}</Td>
                    <Td><Label color="blue" isCompact>{img.arch}</Label></Td>
                    <Td className="moh-mono">{img.os}</Td>
                    <Td>
                      <Label color={img.vulns.includes('Critical') ? 'red' : img.vulns === 'Clean' ? 'green' : 'orange'} isCompact>
                        {img.vulns}
                      </Label>
                    </Td>
                    <Td>{img.pulls}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 3. REPLICATION */}
        {tab === 'replication' && (
          <div>
            <Grid hasGutter>
              <GridItem md={6}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>Mirror Utility Sync Status</CardTitle>
                  <CardBody>
                    <div className="moh-mono" style={{ fontSize: '0.85em', lineHeight: 1.8 }}>
                      Last Mirror Sync: <span style={{ color: 'var(--moh-text-heading)' }}>{data.oc_mirror.last_sync}</span><br />
                      Monitored Channels: <span style={{ color: '#22d3ee' }}>{data.oc_mirror.channels.join(', ')}</span><br />
                      Images Synchronized: <span style={{ color: '#a78bfa' }}>{data.oc_mirror.images_synced}</span> · Errors: <span style={{ color: 'var(--moh-critical)' }}>{data.oc_mirror.errors}</span>
                    </div>
                    <div className="moh-remedy" style={{ marginTop: 12, fontSize: '0.8em', padding: 8 }}>
                      <code>{data.oc_mirror.command}</code>
                    </div>
                  </CardBody>
                </Card>
              </GridItem>
              <GridItem md={6}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>Global Registry Credentials</CardTitle>
                  <CardBody>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <span style={{ fontSize: '0.9em' }}>Security Handshake status:</span>
                      <Label color={data.pull_secret.auth_valid ? 'green' : 'red'}>
                        {data.pull_secret.auth_valid ? 'Verified' : 'Failed'}</Label>
                    </div>
                    <div className="moh-mono" style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>
                      Active endpoints: {data.pull_secret.registries.join(', ')}
                    </div>
                  </CardBody>
                </Card>
              </GridItem>
            </Grid>

            <Title headingLevel="h3" size="lg" style={{ margin: '24px 0 12px' }}>Sovereign Mirror Registries</Title>
            <Table aria-label="registries" variant="compact">
              <Thead>
                <Tr>
                  <Th>Registry Instance</Th>
                  <Th>Host Endpoint</Th>
                  <Th>Cluster Pods</Th>
                  <Th>Storage Util</Th>
                  <Th>Sync Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {data.registries.map((r) => (
                  <Tr key={r.name}>
                    <Td style={{ fontWeight: 600 }}>{r.name}</Td>
                    <Td className="moh-mono">{r.host}</Td>
                    <Td>{r.pods.map((p) => <Label key={p.name} color="green" isCompact style={{ marginRight: 4 }}>{p.name}</Label>)}</Td>
                    <Td>{r.storage_used_pct}%</Td>
                    <Td><Label color="green" isCompact>{r.sync_status}</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>

            <Title headingLevel="h3" size="lg" style={{ margin: '24px 0 12px' }}>Image Digest Mirror Configurations (IDMS)</Title>
            <Table aria-label="idms" variant="compact">
              <Thead>
                <Tr>
                  <Th>Upstream Registry Source</Th>
                  <Th>Disconnected Target Mirror</Th>
                  <Th>Deployment Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {data.idms.map((m, i) => (
                  <Tr key={i}>
                    <Td className="moh-mono">{m.source}</Td>
                    <Td className="moh-mono">{m.mirror}</Td>
                    <Td><Label color={m.applied ? 'green' : 'gold'} isCompact>{m.applied ? 'Applied' : 'Pending'}</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 4. SECURITY */}
        {tab === 'security' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Image Security Center</Title>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={4}><Kpi value="0" label="Active Critical Vulnerabilities" accent="var(--moh-healthy)" /></GridItem>
              <GridItem md={4}><Kpi value="8" label="High CVSS Vulnerabilities" accent="var(--moh-warning)" /></GridItem>
              <GridItem md={4}><Kpi value="Verified" label="Clair Scanner Status" accent="var(--moh-info)" /></GridItem>
            </Grid>

            <Table aria-label="security-details" variant="compact">
              <Thead>
                <Tr>
                  <Th>CVE Identifier</Th>
                  <Th>CVSS Score</Th>
                  <Th>Package Affected</Th>
                  <Th>Fixing Version</Th>
                  <Th>Impact Range</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { cve: 'CVE-2026-4029', cvss: '8.4', pkg: 'openssl', fix: '3.0.12-r2', impact: '2 images' },
                  { cve: 'CVE-2026-1930', cvss: '7.8', pkg: 'glibc', fix: '2.34-104.el9', impact: '4 images' },
                  { cve: 'CVE-2025-9988', cvss: '5.2', pkg: 'libxml2', fix: '2.9.13-5', impact: '1 image' },
                ].map(v => (
                  <Tr key={v.cve}>
                    <Td style={{ fontWeight: 600, color: 'var(--moh-warning)' }} className="moh-mono">{v.cve}</Td>
                    <Td style={{ fontWeight: 700 }}>{v.cvss}</Td>
                    <Td className="moh-mono">{v.pkg}</Td>
                    <Td className="moh-mono" style={{ color: 'var(--moh-healthy)' }}>{v.fix}</Td>
                    <Td>{v.impact}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 5. CERTIFICATES */}
        {tab === 'certificates' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>TLS Registry Certificates</Title>
            <Table aria-label="certificates" variant="compact">
              <Thead>
                <Tr>
                  <Th>Domain Name</Th>
                  <Th>Issuer</Th>
                  <Th>Type</Th>
                  <Th>Days to Expiry</Th>
                  <Th>Verification Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {data.registries.map((r) => (
                  <Tr key={r.name}>
                    <Td style={{ fontWeight: 600 }} className="moh-mono">{r.host}</Td>
                    <Td>SBI Enterprise Root CA</Td>
                    <Td>Ingress Route Certificate</Td>
                    <Td>
                      <Label color={r.tls_days_to_expiry < 30 ? 'red' : 'green'} isCompact>
                        {r.tls_days_to_expiry} Days
                      </Label>
                    </Td>
                    <Td><Label color="green" isCompact>Verified SSL</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 6. STORAGE */}
        {tab === 'storage' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Registry Backend Storage</Title>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={4}><Kpi value="Ceph S3" label="Storage Provider" accent="var(--moh-info)" /></GridItem>
              <GridItem md={4}><Kpi value="42%" label="Bucket Capacity Used" accent="var(--moh-healthy)" /></GridItem>
              <GridItem md={4}><Kpi value="Healthy" label="Garbage Collector Status" accent="var(--moh-healthy)" /></GridItem>
            </Grid>

            <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', marginTop: 16 }}>
              <CardTitle>Storage Performance &amp; GC Job Records</CardTitle>
              <CardBody>
                <div className="moh-mono" style={{ fontSize: '0.85em', lineHeight: 1.8 }}>
                  Active GC Worker Job State: <span style={{ color: 'var(--moh-healthy)' }}>Idle (Completed)</span><br />
                  Last Garbage Collector Executed: <span style={{ color: 'var(--moh-text-heading)' }}>Today at 02:00 AM</span><br />
                  Space Reclaimed: <span style={{ color: '#22d3ee' }}>42.4 GB</span><br />
                  Read IOPS (p99): <span style={{ color: '#a78bfa' }}>3,240 IOPS</span> · Write IOPS (p99): <span style={{ color: '#a78bfa' }}>1,890 IOPS</span>
                </div>
              </CardBody>
            </Card>
          </div>
        )}
      </div>
    </PageSection>
  )
}
