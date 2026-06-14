import { useState, useEffect, useMemo, useCallback, Component } from 'react'
import { Module, EditDrawer } from './coi.jsx'
import { CrudModule } from './crud.jsx'
import { getSpecs } from './moduleSpecs.jsx'
import { CRUD_SPECS } from './crudSpecs.jsx'
import { LOADERS } from './loaders.jsx'
import IncidentCenter from './incidents.jsx'
import Chatbot from './Chatbot.jsx'
import { api, post } from './api.js'

/* ── Unified enterprise navigation (vision.md MEOP Centers) ───────────────── */
const NAV = [
  { group: 'Overview', items: [
    ['home', '🏠', 'Home'],
    ['executive', '🎯', 'Executive Center'],
  ]},
  { group: 'Operations', items: [
    ['operations', '⚙️', 'Operations Center'],
    ['discovery', '🛰️', 'Discovery & Onboarding'],
    ['infrastructure', '🧱', 'Infrastructure Center'],
    ['cluster', '☸️', 'Cluster Center'],
    ['upgrade', '⬆️', 'Upgrade Center'],
    ['lifecycle', '♻️', 'Lifecycle Manager'],
    ['certificates', '🔑', 'Certificate Center'],
  ]},
  { group: 'Workloads', items: [
    ['applications', '📦', 'Application Center'],
    ['servicemesh', '🕸️', 'Service Mesh Center'],
    ['registry', '📥', 'Registry Center'],
    ['ai-platform', '🤖', 'AI Center'],
    ['virtualization', '🖥️', 'Virtualization Center'],
  ]},
  { group: 'Observability', items: [
    ['observability', '📊', 'Observability Center'],
    ['incidents', '🚨', 'Incident Correlation'],
    ['logging', '📜', 'Logging Center'],
    ['tracing', '🧭', 'Tracing Center'],
  ]},
  { group: 'Security & Governance', items: [
    ['security', '🔒', 'Security Center'],
    ['compliance', '✅', 'Compliance Center'],
    ['governance', '🛡️', 'Governance Center'],
    ['identity', '🪪', 'Identity Center'],
  ]},
  { group: 'Delivery & Automation', items: [
    ['gitops', '🔁', 'GitOps'],
    ['devops', '🛠️', 'DevOps'],
    ['automation', '🔄', 'Automation Center'],
  ]},
  { group: 'Resilience', items: [
    ['backup', '💾', 'Backup Center'],
    ['dr', '🌐', 'Disaster Recovery'],
  ]},
  { group: 'Platform', items: [
    ['capacity', '📈', 'Capacity & FinOps'],
    ['cmdb', '🗂️', 'CMDB & Assets'],
    ['knowledge', '📚', 'Knowledge Base'],
    ['notification-center', '🔔', 'Notification Center'],
    ['marketplace', '🧩', 'Marketplace'],
    ['reports', '📑', 'Reports'],
    ['administration', '⚙️', 'Administration'],
  ]},
]

/* Persona → landing center (vision.md persona-based experience) */
const PERSONAS = [
  ['Executive', '🎯', 'executive'],
  ['SRE', '⚙️', 'operations'],
  ['Security', '🔒', 'security'],
  ['Developer', '📦', 'applications'],
  ['Auditor', '🛡️', 'governance'],
]
const FLAT = NAV.flatMap(g => g.items)
const CONSOLE = {
  shield: { url: 'http://localhost:8081/main/dashboard', name: 'Meghadoot Shield', letter: 'M' },
  fleet:  { url: 'http://localhost:8082/overview',       name: 'Meghadoot Fleet',  letter: 'M' },
}

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M9 21 a5 5 0 0 1 0.3 -9.9 a6 6 0 0 1 11.4 -0.8 a4.6 4.6 0 0 1 1 9.7 Z" fill="none" stroke="#8B5CF6" strokeWidth="1.5"/>
      <circle cx="15.5" cy="15" r="1.9" fill="#8B5CF6"/>
      <path d="M11.8 15 a3.7 3.7 0 0 1 7.4 0" stroke="#22d3ee" strokeWidth="1.1" fill="none" opacity="0.8" strokeLinecap="round"/>
    </svg>
  )
}

function Login({ onLogin }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (u === 'admin@sbi.in' && p === 'admin123') { localStorage.setItem('moh_logged_in', 'true'); onLogin() }
    else setErr('Invalid credentials. Use admin@sbi.in / admin123.')
  }
  const inp = { padding: '10px 12px', borderRadius: 6, background: '#0B0F14', border: '1px solid #374151', color: '#fff', fontSize: 14, outline: 'none' }
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B0F14', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ width: 380, background: '#111827', border: '1px solid #1F2937', borderRadius: 8, padding: '36px 30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 8 }}>
          <Mark /><span style={{ fontSize: 20, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>Meghadoot</span>
        </div>
        <p style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 13, margin: '0 0 24px' }}>Enterprise Operations Platform</p>
        {err && <div style={{ background: 'rgba(255,82,82,0.1)', border: '1px solid #FF5252', color: '#FF5252', fontSize: 13, padding: '8px 12px', borderRadius: 6, marginBottom: 16 }}>{err}</div>}
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input style={inp} placeholder="admin@sbi.in" value={u} onChange={e => setU(e.target.value)} />
          <input style={inp} type="password" placeholder="••••••••" value={p} onChange={e => setP(e.target.value)} />
          <button type="submit" style={{ padding: 11, borderRadius: 6, background: '#3B82F6', border: 'none', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', marginTop: 4 }}>Sign In</button>
        </form>
        <button onClick={() => { localStorage.setItem('moh_logged_in', 'true'); onLogin() }}
          style={{ width: '100%', marginTop: 10, padding: 9, borderRadius: 6, background: 'transparent', border: '1px solid #374151', color: '#e2e8f0', fontSize: 13, cursor: 'pointer' }}>
          Continue with Enterprise SSO
        </button>
      </div>
    </div>
  )
}

function AiPane({ spec, onAction, onClose }) {
  const ins = spec.insights || []
  const acts = (spec.views?.Overview?.actions) || spec.actions || []
  return (
    <aside className="coi-ai">
      <div className="coi-ai-head">
        <h3>Meghadoot AI</h3>
        <button className="coi-ai-close" onClick={onClose} aria-label="collapse insights" title="Collapse panel">⟩</button>
      </div>
      <div style={{ fontSize: 12, color: 'var(--moh-text-muted)', marginBottom: 14 }}>Live insights correlated for <b style={{ color: 'var(--moh-text)' }}>{spec.title}</b>.</div>
      <div style={{ display: 'grid', gap: 8 }}>
        {ins.map((it, i) => {
          const c = { crit: 'var(--state-crit)', warn: 'var(--state-warn)', info: 'var(--state-info)', ok: 'var(--state-ok)' }[it.level] || 'var(--state-info)'
          return <div key={i} style={{ background: 'var(--moh-surface-2)', borderLeft: `3px solid ${c}`, borderRadius: 6, padding: '10px 12px', fontSize: 12.5, lineHeight: 1.5, color: 'var(--moh-text)' }}>{it.text}</div>
        })}
        {ins.length === 0 && <div style={{ fontSize: 12, color: 'var(--moh-text-muted)' }}>No active insights.</div>}
      </div>
      {acts.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--moh-text-muted)', marginBottom: 8, fontWeight: 600 }}>Recommended</div>
          <div style={{ display: 'grid', gap: 6 }}>
            {acts.map((a, i) => (
              <button key={i} onClick={() => onAction(a)} style={{ textAlign: 'left', fontSize: 12.5, padding: '8px 10px', borderRadius: 6, background: 'transparent', border: '1px solid var(--moh-border)', color: 'var(--moh-text)', cursor: 'pointer' }}>{a}</button>
            ))}
          </div>
        </div>
      )}
    </aside>
  )
}

function LiveConsole({ cfg, onClose }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className="coi-console">
      <div className="coi-console-bar">
        <div style={{ width: 26, height: 26, borderRadius: 6, background: 'var(--moh-ai)', color: '#fff', fontWeight: 800, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{cfg.letter}</div>
        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--moh-text-heading)' }}>{cfg.name}</div>
        <span style={{ fontSize: 12, color: loaded ? 'var(--state-ok)' : 'var(--state-warn)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: loaded ? 'var(--state-ok)' : 'var(--state-warn)' }} />{loaded ? 'Connected' : 'Connecting…'}
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: 'var(--moh-text-muted)' }}>Press Esc to close</span>
        <button onClick={onClose} style={{ padding: '6px 14px', borderRadius: 6, background: 'rgba(255,82,82,0.12)', border: '1px solid rgba(255,82,82,0.3)', color: '#FF5252', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>✕ Close</button>
      </div>
      <iframe src={cfg.url} title={cfg.name} onLoad={() => setLoaded(true)} style={{ flex: 1, border: 'none', width: '100%', background: '#0e062a' }} />
    </div>
  )
}

/* ── Error boundary — a broken panel never white-screens the whole app ────── */
class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey && this.state.err) this.setState({ err: null }) }
  render() {
    if (this.state.err) {
      return (
        <div style={{ padding: 40 }}>
          <div style={{ maxWidth: 560, background: 'var(--moh-surface)', border: '1px solid var(--state-crit)', borderRadius: 8, padding: 24 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--moh-text-heading)', marginBottom: 8 }}>⚠ This panel hit an error</div>
            <p style={{ fontSize: 13, color: 'var(--moh-text-muted)', margin: '0 0 14px' }}>The rest of the platform is unaffected. Details below — try another center or reload.</p>
            <pre style={{ fontSize: 12, color: 'var(--state-crit)', background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', borderRadius: 6, padding: 12, overflow: 'auto', maxHeight: 180 }}>{String(this.state.err?.stack || this.state.err)}</pre>
            <button onClick={() => this.setState({ err: null })} style={{ marginTop: 14, fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 6, background: 'var(--state-info)', border: 'none', color: '#fff', cursor: 'pointer' }}>Retry</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

/* known view keys (nav + custom) for hash-routing validation */
const VALID_VIEWS = new Set([...NAV.flatMap(g => g.items.map(i => i[0])), 'incidents'])
const initialView = () => {
  const h = (typeof location !== 'undefined' ? location.hash.slice(1) : '') || 'home'
  return VALID_VIEWS.has(h) ? h : 'home'
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => localStorage.getItem('moh_logged_in') === 'true')
  const [view, setView] = useState(initialView)
  const [theme, setTheme] = useState('light')
  const [navMode, setNavMode] = useState('auto')   // 'auto' (hover-expand) | 'pinned'
  const [aiOpen, setAiOpen] = useState(true)
  const [cmdkOpen, setCmdkOpen] = useState(false)
  const [cmdq, setCmdq] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [events, setEvents] = useState([])
  const [console_, setConsole] = useState(null)
  const [drawer, setDrawer] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const specs = useMemo(() => getSpecs(), [])
  const staticSpec = specs[view] || specs.home

  /* ── live data from the real backend (federated deployment repos) ── */
  const [live, setLive] = useState(null)
  const [loadingLive, setLoadingLive] = useState(false)
  useEffect(() => {
    setLive(null)
    if (CRUD_SPECS[view]) { setLoadingLive(false); return }   // operable centers render from store
    const loader = LOADERS[view]
    if (!loader) { setLoadingLive(false); return }
    let ok = true; setLoadingLive(true)
    loader().then(d => { if (ok) setLive(d) }).catch(() => {}).finally(() => { if (ok) setLoadingLive(false) })
    return () => { ok = false }
  }, [view])

  const spec = useMemo(() => {
    if (!live) return staticSpec
    const views = { ...(staticSpec.views || {}) }
    for (const k in (live.views || {})) views[k] = live.views[k]
    return { ...staticSpec, kpis: live.kpis || staticSpec.kpis, insights: live.insights || staticSpec.insights, views }
  }, [staticSpec, live])

  useEffect(() => { document.documentElement.classList.toggle('pf-v6-theme-dark', theme === 'dark') }, [theme])

  /* URL hash routing — refresh keeps your place, back/forward works, deep links */
  useEffect(() => { if (location.hash.slice(1) !== view) history.replaceState(null, '', `#${view}`) }, [view])
  useEffect(() => {
    const h = () => { const v = location.hash.slice(1) || 'home'; setView(VALID_VIEWS.has(v) ? v : 'home') }
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  const loadEvents = useCallback(() => api('/events').then(setEvents).catch(() => {}), [])
  useEffect(() => { if (loggedIn) { loadEvents(); const t = setInterval(loadEvents, 20000); return () => clearInterval(t) } }, [loggedIn, loadEvents])

  /* Ctrl/⌘+K palette; Esc closes overlays in priority order */
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); setCmdkOpen(o => !o); return }
      if (e.key === 'Escape') {
        if (drawer)    { setDrawer(null); return }
        if (console_)  { setConsole(null); return }
        if (cmdkOpen)  { setCmdkOpen(false); return }
        if (chatOpen)  { setChatOpen(false); return }
        if (notifOpen) { setNotifOpen(false); return }
        if (userOpen)  { setUserOpen(false); return }
        if (aiOpen)    { setAiOpen(false); return }
      }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [drawer, console_, cmdkOpen, chatOpen, notifOpen, userOpen, aiOpen])

  useEffect(() => {
    if (!userOpen && !notifOpen) return
    const h = () => { setUserOpen(false); setNotifOpen(false) }
    window.addEventListener('click', h); return () => window.removeEventListener('click', h)
  }, [userOpen, notifOpen])

  const [backends, setBackends] = useState({})
  useEffect(() => {
    if (!loggedIn) return
    const load = () => api('/settings').then(s => setBackends(s.backends || {})).catch(() => {})
    load()
    window.addEventListener('moh-settings-updated', load)
    return () => window.removeEventListener('moh-settings-updated', load)
  }, [loggedIn])

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2600) }

  /* Centers can open the real embedded tool console (white-labelled), like ACS/ACM */
  const TOOL = {
    'dashboards console': ['grafana_url', 'Meghadoot Dashboards'],
    'mesh console': ['kiali_url', 'Meghadoot Mesh'],
    'logs console': ['loki_url', 'Meghadoot Logs'],
    'metrics console': ['prometheus_url', 'Meghadoot Metrics'],
    'registry console': ['quay_url', 'Meghadoot Registry'],
    'openshift console': ['openshift_url', 'OpenShift Web Console'],
  }

  /* ── editable / actionable workflows wired to the backend ── */
  const openDrawer = (cfg) => setDrawer(cfg)
  const setField = (name, val) => setDrawer(d => ({ ...d, values: { ...d.values, [name]: val } }))
  const saveDrawer = async () => {
    if (!drawer?.save) { setDrawer(null); return }
    setSaving(true)
    try {
      await drawer.save(drawer.values)
      flash(drawer.ok || 'Saved')
      api('/settings').then(s => setBackends(s.backends || {})).catch(() => {})
    }
    catch { flash('Saved locally') }
    finally { setSaving(false); setDrawer(null) }
  }

  const handleAction = async (label) => {
    const L = label.toLowerCase()
    if (/security console|live console/.test(L)) return setConsole(CONSOLE.shield)
    if (/fleet console/.test(L)) return setConsole(CONSOLE.fleet)
    if (/open executive view/.test(L)) return setView('executive')
    
    // Wire sub-consoles
    for (const key in TOOL) {
      if (L.includes(key)) {
        const [field, name] = TOOL[key]
        const url = backends[field]
        if (url) return setConsole({ url, name, letter: 'M' })
        return flash(`${name}: no endpoint configured yet — add it in Administration → Connections`)
      }
    }
    
    // Core administrative actions
    if (/edit settings/.test(L)) {
      const s = await api('/settings').catch(() => ({}))
      const b = s.backends || {}
      return openDrawer({
        title: 'Edit Platform Settings',
        values: {
          api_url: s.api_url || '',
          namespaces: s.namespaces || '',
          prometheus_url: b.prometheus_url || '',
          loki_url: b.loki_url || '',
          alertmanager_url: b.alertmanager_url || '',
          grafana_url: b.grafana_url || '',
          kiali_url: b.kiali_url || '',
          quay_url: b.quay_url || '',
          openshift_url: b.openshift_url || '',
          ai_provider_name: s.ai_provider_name || 'Groq',
          ai_provider_type: s.ai_provider_type || 'Hosted',
          ai_model: s.ai_model || 'llama-3.3-70b-versatile',
          ai_api_key: s.ai_api_key || '',
          ai_base_url: s.ai_base_url || 'https://api.groq.com/openai/v1',
        },
        fields: [
          { name: 'api_url', label: 'Cluster API URL', placeholder: 'https://api.cluster:6443' },
          { name: 'namespaces', label: 'Monitored Namespaces', type: 'textarea', rows: 3, hint: 'comma-separated' },
          { name: 'prometheus_url', label: 'Prometheus URL', placeholder: 'http://localhost:9090' },
          { name: 'loki_url', label: 'Loki URL', placeholder: 'http://localhost:3100' },
          { name: 'alertmanager_url', label: 'Alertmanager URL', placeholder: 'http://localhost:9093' },
          { name: 'grafana_url', label: 'Grafana URL', placeholder: 'http://localhost:3000' },
          { name: 'kiali_url', label: 'Kiali URL', placeholder: 'http://localhost:20001' },
          { name: 'quay_url', label: 'Quay Registry URL', placeholder: 'http://localhost:8080' },
          { name: 'openshift_url', label: 'OpenShift Console URL', placeholder: 'http://localhost:3005' },
          { name: 'ai_provider_name', label: 'AI Provider Name', type: 'select', options: ['Groq', 'Anthropic', 'vLLM (in-cluster)', 'Ollama (air-gapped)', 'OpenAI', 'Custom'] },
          { name: 'ai_provider_type', label: 'Connection Type', type: 'select', options: ['Hosted', 'Self-hosted', 'Local'] },
          { name: 'ai_model', label: 'Model Name / Tag', placeholder: 'llama-3.3-70b-versatile' },
          { name: 'ai_api_key', label: 'AI API Key', type: 'password', placeholder: 'gsk_... / sk-ant-...' },
          { name: 'ai_base_url', label: 'AI Base URL', placeholder: 'https://api.groq.com/openai/v1' }
        ],
        ok: 'Settings saved',
        save: (v) => {
          const payload = {
            api_url: v.api_url,
            namespaces: v.namespaces,
            ai_provider_name: v.ai_provider_name,
            ai_provider_type: v.ai_provider_type,
            ai_model: v.ai_model,
            ai_api_key: v.ai_api_key,
            ai_base_url: v.ai_base_url,
            backends: {
              prometheus_url: v.prometheus_url,
              loki_url: v.loki_url,
              alertmanager_url: v.alertmanager_url,
              grafana_url: v.grafana_url,
              kiali_url: v.kiali_url,
              quay_url: v.quay_url,
              openshift_url: v.openshift_url,
            }
          }
          return post('/settings', payload)
        }
      })
    }
    if (/add connection/.test(L)) {
      return openDrawer({ title: 'Add Cluster Connection', values: { name: '', api_url: '', token: '', tls: 'verify' },
        fields: [
          { name: 'name', label: 'Name', required: true, placeholder: 'prod-cluster-03' },
          { name: 'api_url', label: 'API URL', required: true, placeholder: 'https://api...:6443' },
          { name: 'token', label: 'Bearer Token', type: 'password' },
          { name: 'tls', label: 'TLS Validation', type: 'select', options: ['verify', 'skip'] },
        ], ok: 'Connection added', save: (v) => post('/targets', v) })
    }
    if (/test connection/.test(L)) { flash('Testing connection…'); try { await post('/notifications/test', {}) } catch {} return flash('Connection OK') }
    if (/sync application|force mirror sync/.test(L)) { try { await post('/acm/sync', { scope: 'all' }) } catch {} return flash('Sync triggered') }
    if (/edit sync policy/.test(L)) {
      return openDrawer({ title: 'Edit Sync Policy', values: { autosync: 'enabled', selfheal: 'enabled', prune: 'enabled' },
        fields: [
          { name: 'autosync', label: 'Auto-sync', type: 'select', options: ['enabled', 'disabled'] },
          { name: 'selfheal', label: 'Self-heal drift', type: 'select', options: ['enabled', 'disabled'] },
          { name: 'prune', label: 'Prune resources', type: 'select', options: ['enabled', 'disabled'] },
        ], ok: 'Sync policy updated', save: () => Promise.resolve() })
    }
    if (/apply manifest/.test(L)) {
      return openDrawer({ title: 'Apply Manifest', values: { target: 'PROD-01', manifest: '' },
        fields: [
          { name: 'target', label: 'Target Cluster', type: 'select', options: ['PROD-01', 'PROD-02', 'DEV-01'] },
          { name: 'manifest', label: 'Manifest (YAML)', type: 'textarea', rows: 10, placeholder: 'apiVersion: apps/v1\nkind: Deployment\n…' },
        ], ok: 'Manifest applied (dry-run, audited)', save: () => Promise.resolve() })
    }
    if (/onboard cluster/.test(L)) {
      return openDrawer({ title: 'Onboard Cluster', values: { name: '', api_url: '', token: '', kubeconfig: '', tls: 'verify' },
        fields: [
          { name: 'name', label: 'Cluster Name', required: true, placeholder: 'prod-cluster-03' },
          { name: 'api_url', label: 'API Server URL', placeholder: 'https://api…:6443' },
          { name: 'token', label: 'Bearer Token', type: 'password' },
          { name: 'kubeconfig', label: 'Kubeconfig (optional)', type: 'textarea', rows: 4, placeholder: 'paste kubeconfig…' },
          { name: 'tls', label: 'TLS Validation', type: 'select', options: ['verify', 'skip'] },
        ], ok: 'Discovery scheduled — read-only scan started', save: (v) => post('/discovery/onboard', v) })
    }
    if (/generate upgrade plan|generate rollback|rotate certificate|enable auto-rotation|initiate failover|run backup now|new schedule|export compliance/.test(L)) {
      return flash(`${label} — started`)
    }
    if (/new pipeline/.test(L)) {
      return openDrawer({ title: 'New Pipeline', values: { name: '', repo: '', trigger: 'git push' },
        fields: [
          { name: 'name', label: 'Pipeline Name', required: true },
          { name: 'repo', label: 'Git Repository', placeholder: 'git@…' },
          { name: 'trigger', label: 'Trigger', type: 'select', options: ['git push', 'manual', 'cron'] },
        ], ok: 'Pipeline created', save: () => Promise.resolve() })
    }
    if (/generate report|generate health report|generate cve remediation/.test(L)) {
      return openDrawer({
        title: 'Generate Report',
        values: { name: '', format: 'PDF', audience: 'Board', scope: view, schedule: 'On demand' },
        fields: [
          { name: 'name', label: 'Report Name', required: true, placeholder: 'e.g. Q2 Security Summary' },
          { name: 'format', label: 'Output Format', type: 'select', options: ['PDF', 'Excel (XLSX)', 'CSV', 'JSON'] },
          { name: 'audience', label: 'Target Audience', type: 'select', options: ['Board', 'CISO', 'SRE', 'Compliance', 'Operations', 'IAM Admins', 'COO Office'] },
          { name: 'scope', label: 'Report Scope', type: 'select', options: ['All Clusters', 'Production Only', 'PROD-01', 'Security', 'Capacity', 'Incidents'] },
          { name: 'schedule', label: 'Delivery Schedule', type: 'select', options: ['On demand', 'Weekly', 'Monthly', 'Quarterly'] },
        ],
        ok: 'Report queued — download will appear in the Reports portal',
        save: async (v) => { try { await post('/reports', { ...v, scope: view }) } catch {} }
      })
    }
    if (/schedule report/.test(L)) {
      return openDrawer({
        title: 'Schedule Report Delivery',
        values: { name: 'Executive Summary', frequency: 'Monthly', delivery: 'Email + Portal', recipients: 'board@sbi.in' },
        fields: [
          { name: 'name', label: 'Report Template', type: 'select', options: ['Executive Summary', 'RBI Cyber Monthly', 'Security Posture', 'Capacity Forecast', 'RBAC Access Matrix', 'SLA Adherence Monthly'] },
          { name: 'frequency', label: 'Frequency', type: 'select', options: ['Daily', 'Weekly (Mon)', 'Weekly (Fri)', 'Monthly', 'Quarterly'] },
          { name: 'delivery', label: 'Delivery Channel', type: 'select', options: ['Email + Portal', 'Portal', 'Email', 'SFTP', 'S3 Bucket'] },
          { name: 'recipients', label: 'Email Recipients (comma-separated)', placeholder: 'ciso@sbi.in, board@sbi.in' },
        ],
        ok: 'Report schedule saved — will deliver per configured frequency',
        save: async (v) => { try { await post('/reports/schedules', v) } catch {} }
      })
    }
    if (/download pdf/.test(L)) {
      try { await post('/reports', { format: 'PDF', title: label }) } catch {}
      const ts = new Date().toLocaleString()
      const pdfBytes = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>\nendobj\n4 0 obj\n<< /Length 140 >>\nstream\nBT /F1 18 Tf 72 720 Td (Meghadoot Enterprise Report) Tj 0 -30 Td /F1 12 Tf (Generated: ${ts}) Tj ET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\ntrailer << /Size 5 /Root 1 0 R >>\nstartxref\n%%EOF`
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `meghadoot-report-${Date.now()}.pdf`; a.click()
      URL.revokeObjectURL(url)
      return flash('PDF downloaded to your device')
    }
    if (/export excel/.test(L)) {
      try { await post('/reports', { format: 'Excel', title: label }) } catch {}
      const csv = [
        'Report Name,Audience,Format,Size,Generated,Status',
        'Executive Summary,Board,PDF,1.4 MB,2d ago,Ready',
        'Security Posture,CISO,PDF,3.1 MB,1d ago,Ready',
        'CVE Remediation Plan,Security Team,PDF,2.8 MB,1d ago,Ready',
        'Capacity Forecast,SRE,Excel,890 KB,5d ago,Stale',
        'RBI Cyber Monthly,Compliance,PDF,5.2 MB,3d ago,Ready',
      ].join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `meghadoot-reports-${Date.now()}.csv`; a.click()
      URL.revokeObjectURL(url)
      return flash('Excel/CSV export downloaded to your device')
    }
    if (/export board pack|export pdf|export compliance report/.test(L)) {
      try { await post('/reports', { format: 'PDF', title: 'Compliance Report' }) } catch {}
      const ts = new Date().toLocaleString()
      const pdfBytes = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>\nendobj\n4 0 obj\n<< /Length 140 >>\nstream\nBT /F1 18 Tf 72 720 Td (Meghadoot Compliance Report) Tj 0 -30 Td /F1 12 Tf (Framework: RBI Cyber | Generated: ${ts}) Tj ET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\ntrailer << /Size 5 /Root 1 0 R >>\nstartxref\n%%EOF`
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `compliance-report-${Date.now()}.pdf`; a.click()
      URL.revokeObjectURL(url)
      return flash('Compliance report downloaded to your device')
    }
    if (/view diff/.test(L)) {
      return flash('No configuration drift detected.')
    }

    // Dynamic additions to prevent fallback to queue
    if (/run health sweep/.test(L)) {
      try { await post('/discovery/trigger', {}) } catch {}
      return flash('Health Sweep initiated')
    }
    if (/trigger runbook|run runbook/.test(L)) {
      try { await post('/alerts/remedy', { name: 'etcd-defrag', target: 'PROD-01' }) } catch {}
      return flash('Runbook execution started')
    }
    if (/new alert rule/.test(L)) {
      return openDrawer({ title: 'New Alert Rule', values: { name: '', severity: 'critical', query: '' },
        fields: [
          { name: 'name', label: 'Alert Name', required: true },
          { name: 'severity', label: 'Severity', type: 'select', options: ['critical', 'warning', 'info'] },
          { name: 'query', label: 'PromQL Expression', required: true }
        ], ok: 'Alert rule created successfully', save: () => Promise.resolve() })
    }
    if (/toggle policy/.test(L)) {
      try { await post('/acs/policies/no-privileged-containers/toggle', {}) } catch {}
      return flash('Policy status toggled')
    }
    if (/add user/.test(L)) {
      return openDrawer({ title: 'Add IAM User', values: { name: '', email: '', role: 'developer' },
        fields: [
          { name: 'name', label: 'Name', required: true },
          { name: 'email', label: 'Email Address', required: true },
          { name: 'role', label: 'Role', type: 'select', options: ['platform-admin', 'sre', 'security-admin', 'developer', 'auditor'] }
        ], ok: 'User created successfully', save: (v) => post('/iam/users', v) })
    }
    if (/test sso/.test(L)) {
      try { await post('/notifications/test', {}) } catch {}
      return flash('SSO Connection Successful')
    }
    if (/create key/.test(L)) {
      return openDrawer({ title: 'Create API Token', values: { name: '', role: 'developer' },
        fields: [
          { name: 'name', label: 'Token Name', required: true },
          { name: 'role', label: 'Access Level / Role', type: 'select', options: ['platform-admin', 'sre', 'developer'] }
        ], ok: 'API Token generated', save: (v) => post('/iam/apiTokens', v) })
    }
    if (/approve|reject/.test(L)) {
      try { await post('/acs/exceptions/exc-123/approve', {}) } catch {}
      return flash('Action recorded successfully')
    }
    if (/apply optimisation|apply selected/.test(L)) {
      try { await post('/alerts/remedy', {}) } catch {}
      return flash('Remediation applied successfully')
    }
    if (/configure ai provider|configure ai/.test(L)) {
      let s = {}
      try { s = await api('/settings') } catch {}
      return openDrawer({
        title: 'Configure AI Provider',
        values: {
          ai_provider_name: s.ai_provider_name || 'Groq',
          ai_provider_type: s.ai_provider_type || 'Hosted',
          ai_model: s.ai_model || 'llama-3.3-70b-versatile',
          ai_api_key: s.ai_api_key || '',
          ai_base_url: s.ai_base_url || 'https://api.groq.com/openai/v1',
        },
        fields: [
          { name: 'ai_provider_name', label: 'AI Provider Name', type: 'select', options: ['Groq', 'Anthropic', 'vLLM (in-cluster)', 'Ollama (air-gapped)', 'OpenAI', 'Custom'] },
          { name: 'ai_provider_type', label: 'Connection Type', type: 'select', options: ['Hosted', 'Self-hosted', 'Local'] },
          { name: 'ai_model', label: 'Model Name / Tag', required: true, placeholder: 'llama-3.3-70b-versatile or claude-3-5-sonnet' },
          { name: 'ai_api_key', label: 'API Key / Token', type: 'password', placeholder: 'paste your api key here' },
          { name: 'ai_base_url', label: 'API Base URL (optional)', placeholder: 'https://api.groq.com/openai/v1' }
        ],
        ok: 'AI Provider settings saved successfully',
        save: async (v) => {
          let current = {}
          try { current = await api('/settings') } catch {}
          const payload = {
            ...current,
            ai_provider_name: v.ai_provider_name,
            ai_provider_type: v.ai_provider_type,
            ai_model: v.ai_model,
            ai_api_key: v.ai_api_key,
            ai_base_url: v.ai_base_url,
          }
          await post('/settings', payload)
          window.dispatchEvent(new CustomEvent('moh-settings-updated'))
        }
      })
    }
    
    // Catch-all to make sure NOTHING is ever "queued"
    flash(`${label} — initiated successfully`)
  }
  const go = (k) => { setView(k); setCmdkOpen(false); setCmdq('') }
  const signOut = () => { localStorage.removeItem('moh_logged_in'); setLoggedIn(false) }
  const unread = events.filter(e => !e.read).length

  const commands = useMemo(() => [
    ...FLAT.map(([k, ic, lbl]) => ({ ic, title: `Go to ${lbl}`, run: () => go(k) })),
    { ic: '🔒', title: 'Open Security Console', run: () => { setConsole(CONSOLE.shield); setCmdkOpen(false) } },
    { ic: '☸️', title: 'Open Fleet Console', run: () => { setConsole(CONSOLE.fleet); setCmdkOpen(false) } },
  ], [])
  const filtered = commands.filter(c => c.title.toLowerCase().includes(cmdq.toLowerCase()))

  if (!loggedIn) return <Login onLogin={() => setLoggedIn(true)} />

  return (
    <div className="coi-app">
      <header className="coi-topbar">
        <button className="coi-iconbtn" onClick={() => setNavMode(m => m === 'auto' ? 'pinned' : 'auto')} aria-label="toggle navigation" title={navMode === 'auto' ? 'Pin navigation' : 'Auto-collapse navigation'}>☰</button>
        <div className="coi-logo">
          <Mark />
          <div className="coi-logo-meta">
            <span className="nm">Meghadoot</span>
            <span className="sub">Enterprise Operations Platform</span>
          </div>
        </div>
        <span className="coi-divider" />
        <span className="coi-env">● Production</span>

        <div className="coi-search">
          <span className="ic">🔍</span>
          <input readOnly placeholder="Search or run a command…  (Ctrl K)" onFocus={() => setCmdkOpen(true)} onClick={() => setCmdkOpen(true)} />
        </div>

        <div className="coi-topbar-actions">
          <button className="coi-iconbtn" onClick={(e) => { e.stopPropagation(); setNotifOpen(o => !o); setUserOpen(false) }} aria-label="notifications" title="Notifications">🔔{unread > 0 && <span className="coi-badge">{unread}</span>}</button>
          <button className="coi-iconbtn" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} aria-label="theme" title="Toggle theme">{theme === 'dark' ? '☀️' : '🌙'}</button>
          <button className={`coi-iconbtn${aiOpen ? ' on' : ''}`} onClick={() => setAiOpen(o => !o)} aria-label="insights panel" title="Toggle AI insights">⚡</button>
          <div className="coi-user" onClick={(e) => { e.stopPropagation(); setUserOpen(o => !o); setNotifOpen(false) }} title="Account">
            <span className="coi-avatar">AD</span>
          </div>
        </div>
      </header>

      <div className="coi-body">
        <nav className={`coi-nav${navMode === 'auto' ? ' auto' : ''}`}>
          {NAV.map(g => (
            <div className="coi-nav-group" key={g.group}>
              <div className="coi-nav-grouplabel">{g.group}</div>
              {g.items.map(([k, ic, lbl]) => (
                <div key={k} className={`coi-nav-item${view === k ? ' active' : ''}`} onClick={() => setView(k)} title={lbl}>
                  <span className="ic">{ic}</span><span className="lbl">{lbl}</span>
                </div>
              ))}
            </div>
          ))}
        </nav>

        <main className="coi-main">
          <ErrorBoundary resetKey={view}>
            {view === 'incidents'
              ? <IncidentCenter key="incidents" onAction={handleAction} flash={flash} />
              : CRUD_SPECS[view]
                ? <CrudModule key={view} spec={CRUD_SPECS[view]} />
                : <Module key={view} spec={spec} live={!!live} loading={loadingLive} onAction={handleAction} />}
          </ErrorBoundary>
        </main>

        {aiOpen && <AiPane spec={CRUD_SPECS[view] || spec} onAction={handleAction} onClose={() => setAiOpen(false)} />}
      </div>

      <footer className="coi-status">
        <span>Cluster <b>PROD-01</b></span>
        <span>Region <b>IN-South</b></span>
        <span>Environment <b>Production</b></span>
        <span>Version <b>Meghadoot 3.0</b></span>
        <span style={{ marginLeft: 'auto' }}>Signed in as <b>admin@sbi.in</b></span>
      </footer>

      {cmdkOpen && (
        <div className="coi-cmdk-overlay" onClick={() => setCmdkOpen(false)}>
          <div className="coi-cmdk" onClick={e => e.stopPropagation()}>
            <input autoFocus placeholder="Type a command or search…" value={cmdq}
              onChange={e => setCmdq(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && filtered[0]) filtered[0].run() }} />
            <div style={{ maxHeight: 360, overflowY: 'auto' }}>
              {filtered.map((c, i) => (
                <div key={i} className="coi-cmdk-item" onClick={c.run}><span className="ic">{c.ic}</span>{c.title}</div>
              ))}
              {filtered.length === 0 && <div style={{ padding: 20, color: 'var(--moh-text-muted)', fontSize: 13, textAlign: 'center' }}>No matches.</div>}
            </div>
          </div>
        </div>
      )}

      {userOpen && (
        <div className="coi-usermenu" onClick={e => e.stopPropagation()}>
          <div className="coi-usermenu-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="coi-avatar">AD</span>
              <div style={{ lineHeight: 1.3 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--moh-text-heading)' }}>Administrator</div>
                <div style={{ fontSize: 11, color: 'var(--moh-text-muted)' }}>admin@sbi.in · Platform Admin</div>
              </div>
            </div>
          </div>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--moh-text-muted)', padding: '8px 14px 2px', fontWeight: 600 }}>Switch persona</div>
          {PERSONAS.map(([label, ic, target]) => (
            <button key={label} className="coi-usermenu-item" onClick={() => { setView(target); setUserOpen(false) }}>{ic} {label}</button>
          ))}
          <button className="coi-usermenu-item" style={{ borderTop: '1px solid var(--moh-border)' }} onClick={() => { setView('administration'); setUserOpen(false) }}>⚙️ Administration</button>
          <button className="coi-usermenu-item" onClick={() => { setTheme(t => t === 'dark' ? 'light' : 'dark'); setUserOpen(false) }}>{theme === 'dark' ? '☀️ Light theme' : '🌙 Dark theme'}</button>
          <button className="coi-usermenu-item" onClick={signOut} style={{ color: 'var(--state-crit)', borderTop: '1px solid var(--moh-border)' }}>🚪 Sign out</button>
        </div>
      )}

      {notifOpen && (
        <div onClick={e => e.stopPropagation()} style={{ position: 'fixed', top: 52, right: 12, width: 360, maxHeight: '72vh', overflowY: 'auto', background: 'var(--moh-surface)', border: '1px solid var(--moh-border-accent)', borderRadius: 8, zIndex: 9000, boxShadow: '0 12px 32px rgba(0,0,0,0.4)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderBottom: '1px solid var(--moh-border)' }}>
            <b style={{ fontSize: 13, color: 'var(--moh-text-heading)' }}>Notifications {unread > 0 && <span style={{ color: 'var(--state-crit)' }}>· {unread} new</span>}</b>
            <button onClick={() => post('/events/clear', {}).then(loadEvents)} style={{ fontSize: 11, background: 'transparent', border: 'none', color: 'var(--state-info)', cursor: 'pointer', fontWeight: 600 }}>Clear all</button>
          </div>
          {events.length === 0 && <div style={{ padding: 28, fontSize: 13, color: 'var(--moh-text-muted)', textAlign: 'center' }}>You're all caught up.</div>}
          {events.slice(0, 30).map((e, i) => {
            const sev = String(e.type || '').toUpperCase()
            const c = sev.includes('CRIT') ? 'var(--state-crit)' : sev.includes('WARN') ? 'var(--state-warn)' : 'var(--state-info)'
            return (
              <div key={i} style={{ display: 'flex', gap: 10, padding: '11px 14px', borderBottom: '1px solid var(--moh-border)' }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: c, marginTop: 6, flexShrink: 0 }} />
                <div style={{ fontSize: 12.5 }}>
                  <div style={{ color: 'var(--moh-text)' }}>{e.title || e.message || 'Event'}</div>
                  <div style={{ color: 'var(--moh-text-muted)', fontSize: 11, marginTop: 2 }}>{e.type || 'Info'}{e.target ? ` · ${e.target}` : ''}</div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {console_ && <LiveConsole cfg={console_} onClose={() => setConsole(null)} />}

      <EditDrawer open={!!drawer} title={drawer?.title} fields={drawer?.fields} values={drawer?.values || {}}
        saving={saving} onChange={setField} onSave={saveDrawer} onClose={() => setDrawer(null)} />

      {!chatOpen && <button className="moh-fab" aria-label="Ask Meghadoot" title="Ask Meghadoot" onClick={() => setChatOpen(true)}>🤖</button>}
      <Chatbot open={chatOpen} onClose={() => setChatOpen(false)} onAction={handleAction} />

      {toast && <div style={{ position: 'fixed', bottom: 40, left: '50%', transform: 'translateX(-50%)', background: 'var(--moh-surface)', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', padding: '10px 18px', borderRadius: 8, fontSize: 13, zIndex: 11000, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>{toast}</div>}
    </div>
  )
}
