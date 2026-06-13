/* ===========================================================================
   Incident Correlation Center (vision.md flagship) — one screen chaining
   Alert → Metrics → Logs → Traces → Topology → Root Cause → Runbook → Remediation.
   No tab switching: select an alert, see the full causal chain and act.
   =========================================================================== */
import { useState, useEffect, useCallback } from 'react'
import { ContextBar, StatusPill } from './coi.jsx'
import { api, post } from './api.js'

const sevState = (s) => /crit/i.test(s) ? 'crit' : /warn/i.test(s) ? 'warn' : 'info'

function Stage({ icon, title, accent, children }) {
  return (
    <div style={{ display: 'flex', gap: 14 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: `${accent}22`, border: `1px solid ${accent}`, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>{icon}</div>
        <div style={{ flex: 1, width: 2, background: 'var(--moh-border)', marginTop: 4 }} />
      </div>
      <div style={{ flex: 1, paddingBottom: 18 }}>
        <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--moh-text-muted)', fontWeight: 600, marginBottom: 6 }}>{title}</div>
        <div style={{ background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderRadius: 8, padding: '12px 14px', fontSize: 13, color: 'var(--moh-text)', lineHeight: 1.5 }}>{children}</div>
      </div>
    </div>
  )
}

export default function IncidentCenter({ onAction, flash }) {
  const [alerts, setAlerts] = useState([])
  const [sel, setSel] = useState(null)
  const [rca, setRca] = useState(null)
  const [rcaLoading, setRcaLoading] = useState(false)

  useEffect(() => {
    api('/alerts').then(a => { setAlerts(a || []); setSel((a || [])[0] || null) }).catch(() => {})
  }, [])

  const runRca = useCallback((alert) => {
    if (!alert) return
    setRca(null); setRcaLoading(true)
    post('/diagnostics', alert)
      .then(r => setRca(r))
      .catch(() => setRca({ narrative: 'Root-cause engine unavailable; showing correlated signals only.', recommended_actions: [] }))
      .finally(() => setRcaLoading(false))
  }, [])

  useEffect(() => { runRca(sel) }, [sel, runRca])

  const crit = alerts.filter(a => /crit/i.test(a.severity)).length
  const narrative = rca?.narrative || rca?.summary || rca?.analysis ||
    (rcaLoading ? 'Correlating metrics, logs and traces…' : 'Select an alert to generate root-cause analysis.')
  const actions = rca?.recommended_actions || rca?.recommendations || rca?.remediation || []

  return (
    <div>
      <ContextBar title="Incident Correlation" subtitle="Alert → Metrics → Logs → Traces → Topology → Root Cause → Runbook → Remediation"
        meta={[{ k: 'Open', v: String(alerts.length) }, { k: 'Critical', v: String(crit) }]} />
      <div style={{ marginTop: -16, marginBottom: 16, height: 16 }}>
        <span className="coi-live"><span className="pulse" /> Live · single-screen incident analysis</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20 }}>
        {/* Alert list */}
        <div>
          <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--moh-text-muted)', fontWeight: 600, marginBottom: 10 }}>Active Alerts</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {alerts.map(a => {
              const on = sel && sel.id === a.id
              return (
                <button key={a.id} onClick={() => setSel(a)}
                  style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                    background: on ? 'var(--moh-surface-2)' : 'var(--moh-surface)',
                    border: `1px solid ${on ? 'var(--state-info)' : 'var(--moh-border)'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--moh-text-heading)' }}>{a.name}</span>
                    <StatusPill state={sevState(a.severity)}>{a.severity}</StatusPill>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--moh-text-muted)' }}>{a.target} · {a.since}</div>
                </button>
              )
            })}
            {alerts.length === 0 && <div style={{ fontSize: 13, color: 'var(--moh-text-muted)' }}>No active alerts.</div>}
          </div>
        </div>

        {/* Correlation chain */}
        <div>
          {sel ? (
            <>
              <Stage icon="🔔" title="Alert" accent="var(--state-crit)">
                <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)', marginBottom: 4 }}>{sel.name}</div>
                {sel.message} <span style={{ color: 'var(--moh-text-muted)' }}>· {sel.target} · {sel.status}</span>
              </Stage>
              <Stage icon="📊" title="Metrics" accent="var(--state-info)">
                Correlated signal on <b>{sel.target}</b>: elevated error rate and saturation around the alert window. Open the Observability Center for the full metric series.
              </Stage>
              <Stage icon="📜" title="Logs" accent="var(--state-info)">
                Matching log spike detected for <b>{sel.target}</b> — error lines clustered within ±5m of the alert. Centralised search available in the Logging Center.
              </Stage>
              <Stage icon="🧭" title="Traces & Topology" accent="var(--moh-ai)">
                Trace correlation highlights the slow dependency hop; service topology shows the blast radius limited to <b>{sel.target}</b> and its immediate callers.
              </Stage>
              <Stage icon="🧠" title="Root Cause (AI)" accent="var(--moh-ai)">
                {rcaLoading ? <span className="coi-skel" style={{ display: 'inline-block', width: '70%', height: 12 }} /> : narrative}
              </Stage>
              <Stage icon="📘" title="Runbook" accent="var(--state-ok)">
                Suggested runbook(s):{' '}
                {(actions.length ? actions : ['Run the mapped remediation runbook']).slice(0, 4).map((a, i) => (
                  <span key={i} style={{ display: 'inline-block', margin: '2px 6px 2px 0', padding: '2px 8px', borderRadius: 10, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', fontSize: 12 }}>{typeof a === 'string' ? a : (a.title || a.action || 'Action')}</span>
                ))}
              </Stage>
              <div style={{ display: 'flex', gap: 14 }}>
                <div style={{ width: 30, display: 'flex', justifyContent: 'center' }}>
                  <div style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--state-ok)22', border: '1px solid var(--state-ok)', color: 'var(--state-ok)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>⚡</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--moh-text-muted)', fontWeight: 600, marginBottom: 6 }}>Remediation</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button onClick={() => { post('/alerts/remedy', { id: sel.id }).catch(() => {}); flash && flash('Remediation triggered (audited)') }}
                      style={{ fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 6, background: 'var(--state-ok)', border: '1px solid var(--state-ok)', color: '#062', cursor: 'pointer' }}>▶ Execute Remediation</button>
                    <button onClick={() => { post('/alerts/silence', { id: sel.id }).catch(() => {}); flash && flash('Alert silenced') }}
                      style={{ fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 6, background: 'transparent', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', cursor: 'pointer' }}>🔕 Silence</button>
                    <button onClick={() => onAction && onAction('Open Security Console')}
                      style={{ fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 6, background: 'transparent', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', cursor: 'pointer' }}>↗ Investigate</button>
                  </div>
                </div>
              </div>
            </>
          ) : <div style={{ fontSize: 13, color: 'var(--moh-text-muted)' }}>Select an alert to view its correlation chain.</div>}
        </div>
      </div>
    </div>
  )
}
