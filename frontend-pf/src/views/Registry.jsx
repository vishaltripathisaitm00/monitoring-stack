import React, { useState } from 'react'
import { PageSection, Title, Content } from '@patternfly/react-core'
import Disconnected from './Disconnected.jsx'

export default function Registry() {
  const [tab, setTab] = useState('mirrors')

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Quay Registry &amp; Mirror Control</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Manage local container registries, Quay replication flows, mirror policies, and offline syncs.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'mirrors' ? 'active' : ''}`} onClick={() => setTab('mirrors')}>Mirror registries</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)' }}>
        {tab === 'mirrors' && <Disconnected />}
      </div>
    </PageSection>
  )
}
