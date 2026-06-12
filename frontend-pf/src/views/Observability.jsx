import React, { useState } from 'react'
import { PageSection, Title, Content, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import { Grafana, Prometheus, Loki } from './Consoles.jsx'
import Alerts from './Alerts.jsx'

export default function Observability() {
  const [tab, setTab] = useState('dashboards')

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Observability &amp; Telemetry Suite</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Unified portal mapping dashboards, metrics, log analysis, alert engines, and SLO budgets.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'dashboards' ? 'active' : ''}`} onClick={() => setTab('dashboards')}>Dashboards</button>
          <button className={`moh-tab-btn ${tab === 'metrics' ? 'active' : ''}`} onClick={() => setTab('metrics')}>Metrics</button>
          <button className={`moh-tab-btn ${tab === 'logs' ? 'active' : ''}`} onClick={() => setTab('logs')}>Logs</button>
          <button className={`moh-tab-btn ${tab === 'alerts' ? 'active' : ''}`} onClick={() => setTab('alerts')}>Alerts</button>
          <button className={`moh-tab-btn ${tab === 'slos' ? 'active' : ''}`} onClick={() => setTab('slos')}>SLO Budgets</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)' }}>
        {tab === 'dashboards' && <Grafana />}
        {tab === 'metrics' && <Prometheus />}
        {tab === 'logs' && <Loki />}
        {tab === 'alerts' && <Alerts />}
        {tab === 'slos' && (
          <PageSection>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Service Level Objectives (SLOs)</Title>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                  <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>SLO Target Name</th>
                  <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>SLA Commitment</th>
                  <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Current SLA</th>
                  <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Error Budget Remaining</th>
                  <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { name: 'API Server Availability', target: '99.9%', current: '99.98%', budget: '84%', status: 'green' },
                  { name: 'Ingress Route Latency (p99 < 200ms)', target: '99.0%', current: '99.45%', budget: '45%', status: 'green' },
                  { name: 'Database write success', target: '99.99%', current: '99.97%', budget: '12%', status: 'gold' },
                ].map(slo => (
                  <tr key={slo.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                    <td style={{ padding: 10, fontWeight: 600, color: 'var(--moh-text-heading)' }}>{slo.name}</td>
                    <td style={{ padding: 10 }}>{slo.target}</td>
                    <td style={{ padding: 10, color: '#22d3ee', fontWeight: 700 }}>{slo.current}</td>
                    <td style={{ padding: 10, color: '#a78bfa' }}>{slo.budget}</td>
                    <td style={{ padding: 10 }}>
                      <Label color={slo.status} isCompact>{slo.status === 'green' ? 'Healthy' : 'Degraded'}</Label>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </PageSection>
        )}
      </div>
    </PageSection>
  )
}
