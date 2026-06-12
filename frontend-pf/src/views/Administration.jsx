import React, { useState } from 'react'
import { PageSection, Title, Content, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import Settings from './Settings.jsx'

export default function Administration() {
  const [tab, setTab] = useState('settings')

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">System Administration &amp; Integrations</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Configure integrations, authentication providers, AI assistants, and backend endpoint clusters.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>Endpoints &amp; Targets</button>
          <button className={`moh-tab-btn ${tab === 'sso' ? 'active' : ''}`} onClick={() => setTab('sso')}>SSO &amp; Authentication</button>
          <button className={`moh-tab-btn ${tab === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}>AI Providers</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)' }}>
        {tab === 'settings' && <Settings />}
        {tab === 'sso' && (
          <PageSection>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Single Sign-On (SSO)</Title>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <Card>
                <CardTitle>OpenID Connect (OIDC)</CardTitle>
                <CardBody>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>Issuer URL: <code>https://keycloak.apps.sbi.in/auth/realms/sovereign</code></div>
                    <div>Client ID: <code>meghadoot-console</code></div>
                    <Label color="green" isCompact>Status: Active</Label>
                  </div>
                </CardBody>
              </Card>
              <Card>
                <CardTitle>LDAP Directory Integration</CardTitle>
                <CardBody>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>Directory Server: <code>ldap://ad.sbi.in:389</code></div>
                    <div>Base DN: <code>OU=Users,OU=Sovereign,DC=sbi,DC=in</code></div>
                    <Label color="green" isCompact>Status: Active</Label>
                  </div>
                </CardBody>
              </Card>
            </div>
          </PageSection>
        )}
        {tab === 'ai' && (
          <PageSection>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>AI Engine &amp; SRE Agents</Title>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Card>
                <CardTitle>Meghadoot SRE Assistant (HolmesGPT)</CardTitle>
                <CardBody>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div>Enabled: <b>True</b></div>
                    <div>API Provider: <code>OpenAI / gpt-4o</code></div>
                    <div>Diagnostics Narrative Generation: <span style={{ color: 'var(--state-ok)', fontWeight: 700 }}>Active</span></div>
                  </div>
                </CardBody>
              </Card>
            </div>
          </PageSection>
        )}
      </div>
    </PageSection>
  )
}
