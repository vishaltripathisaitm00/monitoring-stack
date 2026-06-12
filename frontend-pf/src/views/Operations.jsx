import React, { useState } from 'react'
import { PageSection, Title, Content } from '@patternfly/react-core'
import { MultiClusterManager } from './Consoles.jsx'
import Operators from './Operators.jsx'
import Etcd from './Etcd.jsx'
import Certificates from './Certificates.jsx'

export default function Operations() {
  const [tab, setTab] = useState('fleet')

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Platform Operations Center</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Manage multi-cluster fleet configurations, etcd states, operators, and cert expiries.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'fleet' ? 'active' : ''}`} onClick={() => setTab('fleet')}>Fleet Clusters</button>
          <button className={`moh-tab-btn ${tab === 'operators' ? 'active' : ''}`} onClick={() => setTab('operators')}>Operator Health</button>
          <button className={`moh-tab-btn ${tab === 'etcd' ? 'active' : ''}`} onClick={() => setTab('etcd')}>etcd Health</button>
          <button className={`moh-tab-btn ${tab === 'certs' ? 'active' : ''}`} onClick={() => setTab('certs')}>Certificates</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)' }}>
        {tab === 'fleet' && <MultiClusterManager />}
        {tab === 'operators' && <Operators />}
        {tab === 'etcd' && <Etcd />}
        {tab === 'certs' && <Certificates />}
      </div>
    </PageSection>
  )
}
