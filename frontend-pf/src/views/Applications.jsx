import React, { useState, useEffect } from 'react'
import { PageSection, Title, Content, Label } from '@patternfly/react-core'
import { api } from '../api.js'
import { Loading } from '../components.jsx'
import ClusterSelect from './ClusterSelect.jsx'
import { ServiceMesh } from './Consoles.jsx'

export default function Applications() {
  const [tab, setTab] = useState('namespaces')
  const [cluster, setCluster] = useState('')
  const [namespaces, setNamespaces] = useState(null)

  useEffect(() => {
    if (!cluster) return
    setNamespaces(null)
    api(`/platform/namespaces?cluster=${encodeURIComponent(cluster)}`).then(setNamespaces).catch(() => setNamespaces([]))
  }, [cluster])

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Application Workloads &amp; Mesh</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Trace namespaces, routes, and services using Istio service mesh configurations and traffic topology graphs.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'namespaces' ? 'active' : ''}`} onClick={() => setTab('namespaces')}>Namespaces</button>
          <button className={`moh-tab-btn ${tab === 'mesh' ? 'active' : ''}`} onClick={() => setTab('mesh')}>Service Mesh Graph</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)' }}>
        {tab === 'namespaces' && (
          <PageSection>
            <div style={{ marginBottom: 12 }}>
              <ClusterSelect value={cluster} onChange={setCluster} />
            </div>
            {!cluster ? (
              <div style={{ padding: 20, color: 'var(--moh-text-muted)' }}>Select a cluster to view namespaces.</div>
            ) : !namespaces ? (
              <Loading />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Namespace</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Pods</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>CPU Limit</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Memory Limit</th>
                    <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {namespaces.map(ns => (
                    <tr key={ns.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                      <td style={{ padding: 10, fontWeight: 600, color: 'var(--moh-text-heading)' }}>{ns.name}</td>
                      <td style={{ padding: 10 }}>{ns.pods}</td>
                      <td style={{ padding: 10, color: '#22d3ee' }}>{ns.cpu}</td>
                      <td style={{ padding: 10, color: '#38bdf8' }}>{ns.mem}</td>
                      <td style={{ padding: 10 }}>
                        <Label isCompact color={ns.status === 'ok' ? 'green' : 'gold'}>
                          {ns.status === 'ok' ? 'Healthy' : 'Quota Warning'}
                        </Label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </PageSection>
        )}

        {tab === 'mesh' && <ServiceMesh />}
      </div>
    </PageSection>
  )
}
