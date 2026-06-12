import { useEffect, useState, useCallback, useRef } from 'react'
import {
  PageSection, Title, Content, Label,
  Grid, GridItem, Badge, Alert as PfAlert,
} from '@patternfly/react-core'
import PlayIcon   from '@patternfly/react-icons/dist/esm/icons/play-icon'
import PauseIcon  from '@patternfly/react-icons/dist/esm/icons/pause-icon'
import SyncIcon   from '@patternfly/react-icons/dist/esm/icons/sync-icon'
import LockIcon   from '@patternfly/react-icons/dist/esm/icons/lock-icon'
import TrashIcon  from '@patternfly/react-icons/dist/esm/icons/trash-icon'
import CheckIcon  from '@patternfly/react-icons/dist/esm/icons/check-icon'
import { api, post } from '../api.js'
import { Loading, Kpi } from '../components.jsx'

/* ── Live Engine Viewer — seamless in-page embed (Meghadoot chrome) ───────── */
function LiveEngineViewer({ url, engineName, accentColor = '#7c3aed', logoLetter, onClose }) {
  const col = accentColor
  const [loaded, setLoaded] = useState(false)
  const frameRef = useRef(null)

  // lock body scroll while the engine fills the screen
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [onClose])

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'flex', flexDirection: 'column', background: '#0e062a' }}>
      {/* Meghadoot chrome bar — makes the embedded engine feel native to the product */}
      <div style={{ height: 46, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px',
        background: 'linear-gradient(90deg,#0e062a,#1a0545)', borderBottom: `1px solid ${col}44` }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: `linear-gradient(135deg,${col},#22d3ee)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8em', fontWeight: 900, color: '#fff' }}>{logoLetter}</div>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
          <span style={{ fontWeight: 800, fontSize: '0.9em', color: '#ede9fe', letterSpacing: '-0.3px' }}>{engineName}</span>
          <span style={{ fontSize: '0.62em', color: '#a78bfa' }}>Meghadoot Observability Hub</span>
        </div>
        <span style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.72em', color: loaded ? '#22d3ee' : '#f59e0b' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: loaded ? '#22d3ee' : '#f59e0b', boxShadow: `0 0 6px ${loaded ? '#22d3ee' : '#f59e0b'}` }} />
          {loaded ? 'Connected' : 'Connecting…'}
        </span>
        <div style={{ flex: 1 }} />
        <button onClick={() => { setLoaded(false); if (frameRef.current) frameRef.current.src = url }}
          style={{ padding: '5px 12px', borderRadius: 6, background: 'rgba(167,139,250,0.12)', border: '1px solid rgba(167,139,250,0.3)', color: '#c4b5fd', cursor: 'pointer', fontSize: '0.76em', fontWeight: 600 }}>⟳ Reload</button>
        <button onClick={onClose}
          style={{ padding: '5px 14px', borderRadius: 6, background: 'rgba(244,63,94,0.14)', border: '1px solid rgba(244,63,94,0.3)', color: '#fb7185', cursor: 'pointer', fontSize: '0.8em', fontWeight: 700 }}>✕ Close</button>
      </div>

      {/* Loading veil */}
      {!loaded && (
        <div style={{ position: 'absolute', top: 46, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, background: '#0e062a', zIndex: 2 }}>
          <div style={{ width: 42, height: 42, borderRadius: '50%', border: `3px solid ${col}`, borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
          <span style={{ color: '#a78bfa', fontSize: '0.9em' }}>Loading {engineName}…</span>
        </div>
      )}

      {/* The engine, embedded — browser address bar keeps showing the Meghadoot URL */}
      <iframe
        ref={frameRef}
        src={url}
        title={engineName}
        onLoad={() => setLoaded(true)}
        style={{ flex: 1, border: 'none', width: '100%', background: '#0e062a' }}
      />
    </div>
  )
}

/* ── shared helpers ──────────────────────────────────────────────────────── */
function EngineHeader({ title, blurb, liveUrl, liveName, liveColor, liveLetterIcon, compact, onCompact }) {
  const [liveOpen, setLiveOpen] = useState(false)
  return (
    <>
      {liveOpen && (
        <LiveEngineViewer
          url={liveUrl} engineName={liveName} accentColor={liveColor || '#7c3aed'}
          logoLetter={liveLetterIcon || (liveName ? liveName[0] : 'E')}
          onClose={() => setLiveOpen(false)}
        />
      )}
      <div style={{ padding: '18px 24px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title headingLevel="h1" size="2xl" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {title}
            <Label color="blue" isCompact>Meghadoot Core Engine</Label>
          </Title>
          <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)', fontSize: '0.88em' }}>{blurb}</Content>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {liveUrl && (
            <button onClick={() => setLiveOpen(true)} style={{
              padding: '6px 14px', borderRadius: 7, cursor: 'pointer', fontWeight: 700, fontSize: '0.8em',
              background: `linear-gradient(135deg,${liveColor || '#7c3aed'},#2563eb)`,
              border: 'none', color: '#fff',
              boxShadow: `0 2px 12px ${liveColor || '#7c3aed'}44`,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span>▶</span> Open {liveName} Panel
            </button>
          )}
          {onCompact && (
            <button onClick={onCompact} title={compact ? 'Expand view' : 'Compact view'} style={{
              padding: '5px 10px', borderRadius: 6, cursor: 'pointer', fontSize: '0.82em', fontWeight: 600,
              background: compact ? 'rgba(124,58,237,0.22)' : 'rgba(139,92,246,0.10)',
              border: '1px solid var(--moh-border)', color: 'var(--moh-text-muted)',
            }}>{compact ? '⊞ Expand' : '⊟ Compact'}</button>
          )}
          <Label color="green" isCompact>v2.4.1-SBI</Label>
        </div>
      </div>
    </>
  )
}

function TabBar({ tabs, active, onChange }) {
  return (
    <div className="moh-tab-bar">
      {tabs.map(([key, label, count]) => (
        <button key={key} className={`moh-tab-btn${active === key ? ' active' : ''}`} onClick={() => onChange(key)}>
          {label}
          {count !== undefined && <Badge isRead style={{ marginLeft: 6 }}>{count}</Badge>}
        </button>
      ))}
    </div>
  )
}

function EngineCard({ children, style, deep, terminal }) {
  const cls = terminal ? 'moh-engine-card-terminal' : deep ? 'moh-engine-card-deep' : 'moh-engine-card'
  return <div className={cls} style={{ padding: 20, marginBottom: 0, ...style }}>{children}</div>
}

const SEV_COLOR = { Critical: '#f43f5e', High: '#f97316', Medium: '#f59e0b', Low: '#38bdf8', Info: '#a78bfa' }
const HEALTH_COLOR = { Healthy: '#22d3ee', Warning: '#f59e0b', Error: '#f43f5e', Degraded: '#f97316', Available: '#22d3ee' }
const STATUS_COLOR = { up: '#22d3ee', down: '#f43f5e', Ready: '#22d3ee', NotReady: '#f43f5e', Normal: '#22d3ee', Alerting: '#f43f5e', Pending: '#f59e0b' }

function SeverityBadge({ sev }) {
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: '0.72em', fontWeight: 700, background: SEV_COLOR[sev] + '22', color: SEV_COLOR[sev], border: `1px solid ${SEV_COLOR[sev]}44` }}>{sev}</span>
}

function StatusDot({ status, label }) {
  const col = STATUS_COLOR[status] || HEALTH_COLOR[status] || '#a78bfa'
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: col, display: 'inline-block' }} /><span style={{ color: col, fontSize: '0.85em' }}>{label || status}</span></span>
}

function Table({ cols, rows, emptyMsg = 'No data' }) {
  if (!rows || rows.length === 0) return <p style={{ color: 'var(--moh-text-muted)', textAlign: 'center', padding: 20 }}>{emptyMsg}</p>
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
        <thead>
          <tr>{cols.map(c => <th key={c} style={{ textAlign: 'left', padding: '8px 12px', color: 'var(--moh-text-muted)', borderBottom: '1px solid var(--moh-border)', whiteSpace: 'nowrap' }}>{c}</th>)}</tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  )
}

function TR({ cells, actions }) {
  return (
    <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
      {cells.map((c, i) => <td key={i} style={{ padding: '9px 12px', color: 'var(--moh-text)', verticalAlign: 'middle' }}>{c}</td>)}
      {actions && <td style={{ padding: '9px 12px' }}>{actions}</td>}
    </tr>
  )
}

function Btn({ children, onClick, variant = 'secondary', sm, danger, disabled }) {
  const bg = danger ? 'rgba(244,63,94,0.18)' : variant === 'primary' ? 'linear-gradient(135deg,#7c3aed,#2563eb)' : 'rgba(139,92,246,0.12)'
  const border = danger ? '1px solid rgba(244,63,94,0.4)' : '1px solid var(--moh-border)'
  const color = danger ? '#f43f5e' : 'var(--moh-text)'
  return (
    <button onClick={onClick} disabled={disabled} style={{ padding: sm ? '4px 10px' : '6px 14px', borderRadius: 6, border, background: bg, color, fontSize: sm ? '0.78em' : '0.85em', cursor: disabled ? 'not-allowed' : 'pointer', fontWeight: 500, opacity: disabled ? 0.5 : 1 }}>
      {children}
    </button>
  )
}

function Toasts({ items }) {
  if (!items || items.length === 0) return null
  const ICONS = { success: '✓', error: '✕', warn: '⚠', info: 'ℹ' }
  return (
    <div className="moh-toast-container">
      {items.map(t => (
        <div key={t.id} className={`moh-toast moh-toast-${t.type}`}>
          <span>{ICONS[t.type] || 'ℹ'}</span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  )
}

function ScoreBar({ score, max = 100 }) {
  const pct = Math.min((score / max) * 100, 100)
  const col = score >= 90 ? '#22d3ee' : score >= 75 ? '#f59e0b' : '#f43f5e'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, background: 'rgba(139,92,246,0.15)', borderRadius: 3 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: col, borderRadius: 3 }} />
      </div>
      <span style={{ fontSize: '0.8em', color: col, minWidth: 32 }}>{score}%</span>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   1. GRAFANA — Metrics & Analytics Engine
   ───────────────────────────────────────────────────────────────────────────── */
/* ── Embedded Dashboard Viewer ───────────────────────────────────────────── */
function EmbeddedDashboard({ dashboard, onClose }) {
  const [panelMetrics, setPanelMetrics] = useState(null)
  const [refreshing,   setRefreshing]   = useState(false)
  const [timeRange,    setTimeRange]    = useState('last 15 minutes')

  const reload = useCallback(() => {
    setRefreshing(true)
    api('/grafana/metrics?node=etcd-master-0&range=15m')
      .then(d => { setPanelMetrics(d); setRefreshing(false) })
      .catch(() => setRefreshing(false))
  }, [])

  useEffect(() => { reload() }, [reload])

  const pts    = panelMetrics?.dataPoints || []
  const latest = pts[pts.length - 1] || {}
  const prev   = pts[0] || {}

  const LINE_COLORS = ['#7c3aed', '#38bdf8', '#f59e0b', '#22d3ee', '#f43f5e']
  const RANGES = ['Last 5 minutes','Last 15 minutes','Last 1 hour','Last 6 hours','Last 24 hours']

  const Sparkline = ({ key_, color = '#7c3aed', label }) => {
    if (pts.length < 2) return null
    const vals = pts.map(p => p[key_] || 0)
    const mn = Math.min(...vals), mx = Math.max(...vals) || 1
    const W = 200, H = 60
    const points = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${H - ((v - mn) / (mx - mn)) * (H - 6) - 3}`).join(' ')
    return (
      <div style={{ flex: 1, padding: '14px 18px', borderRadius: 10, background: 'rgba(139,92,246,0.08)', border: '1px solid var(--moh-border)', minWidth: 160 }}>
        <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 4 }}>{label}</div>
        <div style={{ fontSize: '1.7em', fontWeight: 800, color }}>
          {(vals[vals.length - 1] || 0).toFixed(1)}{key_ === 'net' ? ' MB/s' : '%'}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ marginTop: 6 }}>
          <polyline fill="none" stroke={color} strokeWidth="2" points={points} />
          <circle cx={(vals.length - 1) / (vals.length - 1) * W} cy={H - ((vals[vals.length - 1] - mn) / (mx - mn)) * (H - 6) - 3} r="3" fill={color} />
        </svg>
      </div>
    )
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(6,4,22,0.97)', display: 'flex', flexDirection: 'column' }}>
      {/* Grafana-style header */}
      <div style={{ height: 48, background: 'rgba(22,10,58,0.95)', borderBottom: '1px solid rgba(139,92,246,0.25)', display: 'flex', alignItems: 'center', padding: '0 18px', gap: 14, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 26, height: 26, borderRadius: 6, background: 'linear-gradient(135deg,#f05a28,#e9510e)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8em', fontWeight: 800 }}>G</span>
          <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)', fontSize: '0.95em' }}>{dashboard.title}</span>
          <Label isCompact color="blue">MOH Embedded</Label>
        </div>
        <div style={{ flex: 1 }} />
        {/* Time range picker */}
        <select value={timeRange} onChange={e => setTimeRange(e.target.value)} className="moh-engine-select" style={{ fontSize: '0.8em' }}>
          {RANGES.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <button onClick={reload} style={{ padding: '5px 12px', borderRadius: 6, background: 'rgba(124,58,237,0.18)', border: '1px solid rgba(124,58,237,0.3)', color: '#a78bfa', cursor: 'pointer', fontSize: '0.8em' }}>
          {refreshing ? '⟳' : '↻'} Refresh
        </button>
        <button onClick={onClose} style={{ padding: '5px 14px', borderRadius: 6, background: 'rgba(244,63,94,0.15)', border: '1px solid rgba(244,63,94,0.3)', color: '#f43f5e', cursor: 'pointer', fontSize: '0.8em', fontWeight: 600 }}>
          ✕ Close
        </button>
      </div>

      {/* Dashboard body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!panelMetrics ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loading /></div>
        ) : (
          <>
            {/* Row 1: stat panels */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Sparkline key_="cpu" color="#7c3aed" label="CPU Utilization" />
              <Sparkline key_="mem" color="#38bdf8" label="Memory Usage" />
              <Sparkline key_="net" color="#22d3ee" label="Network I/O" />
            </div>

            {/* Row 2: main time-series panel */}
            <div style={{ background: 'rgba(22,10,58,0.72)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, padding: '14px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)', fontSize: '0.9em' }}>System Performance</span>
                <div style={{ display: 'flex', gap: 14, fontSize: '0.76em', color: 'var(--moh-text-muted)' }}>
                  {[['#7c3aed','CPU %'],['#38bdf8','Mem %'],['#22d3ee','Net MB/s']].map(([c,l]) =>
                    <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 10, height: 2, background: c, display: 'inline-block' }} />{l}
                    </span>
                  )}
                </div>
              </div>
              <svg viewBox="0 0 800 200" width="100%" style={{ maxHeight: 200 }}>
                {[20,60,100,140,180].map(y => <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="rgba(139,92,246,0.1)" strokeDasharray="3,4" />)}
                {pts.length > 1 && [
                  { key: 'cpu',  color: '#7c3aed', scale: 100 },
                  { key: 'mem',  color: '#38bdf8', scale: 100 },
                  { key: 'net',  color: '#22d3ee', scale: 400 },
                ].map(({ key, color, scale }) => (
                  <polyline key={key} fill="none" stroke={color} strokeWidth="2"
                    points={pts.map((p, i) => `${(i / (pts.length - 1)) * 800},${195 - ((p[key] || 0) / scale) * 175}`).join(' ')} />
                ))}
                {pts.filter((_, i) => i % 5 === 0).map((p, i) => (
                  <text key={i} x={(pts.indexOf(p) / (pts.length - 1)) * 800} y="199" fill="var(--moh-text-muted)" fontSize="8" textAnchor="middle">{p.time}</text>
                ))}
              </svg>
            </div>

            {/* Row 3: alert table + tag list */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div style={{ background: 'rgba(22,10,58,0.72)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, padding: '14px 18px' }}>
                <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)', fontSize: '0.88em', marginBottom: 12 }}>Firing Alerts</div>
                {['etcd leader change', 'High memory on worker-2', 'API latency P99 >200ms'].map((a, i) => (
                  <div key={i} style={{ padding: '8px 12px', marginBottom: 6, borderRadius: 6, background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)', fontSize: '0.82em' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#f43f5e', fontWeight: 600 }}>{a}</span>
                      <Label isCompact color="red">Firing</Label>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ background: 'rgba(22,10,58,0.72)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, padding: '14px 18px' }}>
                <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)', fontSize: '0.88em', marginBottom: 12 }}>Dashboard Tags</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(dashboard.tags || []).map(t => <Label key={t} color="blue" isCompact>{t}</Label>)}
                  <Label color="green" isCompact>MOH-Native</Label>
                </div>
                <div style={{ marginTop: 16, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>
                  <div>UID: <code style={{ color: 'var(--moh-text-code)' }}>{dashboard.uid}</code></div>
                  <div style={{ marginTop: 4 }}>Version: {dashboard.version || '12'} · Panels: {dashboard.panelCount || 8}</div>
                  <div style={{ marginTop: 4 }}>Last saved: {dashboard.lastSaved || '2026-06-12T06:00Z'}</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function Grafana() {
  const [tab,          setTab]          = useState('metrics')
  const [node,         setNode]         = useState('etcd-master-0')
  const [range,        setRange]        = useState('15m')
  const [metrics,      setMetrics]      = useState(null)
  const [streaming,    setStreaming]    = useState(true)
  const [dashboards,   setDashboards]   = useState(null)
  const [alertRules,   setAlertRules]   = useState(null)
  const [datasources,  setDatasources]  = useState(null)
  const [annotations,  setAnnotations]  = useState(null)
  const [openDash,     setOpenDash]     = useState(null)
  const [toasts,       setToasts]       = useState([])
  const [newDashOpen,  setNewDashOpen]  = useState(false)
  const [newDashTitle, setNewDashTitle] = useState('')
  const [newDsOpen,    setNewDsOpen]    = useState(false)
  const [newDsName,    setNewDsName]    = useState('')
  const [newDsUrl,     setNewDsUrl]     = useState('http://')
  const [newDsType,    setNewDsType]    = useState('prometheus')
  const [saving,       setSaving]       = useState(false)

  const toast = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  const fetchMetrics = useCallback(() => {
    api(`/grafana/metrics?node=${encodeURIComponent(node)}&range=${range}`).then(setMetrics).catch(() => {})
  }, [node, range])

  useEffect(() => { fetchMetrics() }, [fetchMetrics])
  useEffect(() => {
    if (!streaming || tab !== 'metrics') return
    const t = setInterval(fetchMetrics, 2500)
    return () => clearInterval(t)
  }, [streaming, fetchMetrics, tab])

  useEffect(() => {
    if (tab === 'dashboards' && !dashboards)  api('/grafana/dashboards').then(setDashboards).catch(() => {})
    if (tab === 'alerting'   && !alertRules)  api('/grafana/alert-rules').then(setAlertRules).catch(() => {})
    if (tab === 'datasources'&& !datasources) api('/grafana/datasources').then(setDatasources).catch(() => {})
    if (tab === 'annotations'&& !annotations) api('/grafana/annotations').then(setAnnotations).catch(() => {})
  }, [tab, dashboards, alertRules, datasources, annotations])

  const pts    = metrics?.dataPoints || []
  const latest = pts[pts.length - 1] || { cpu: 0, mem: 0, net: 0 }

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <EngineHeader title="Metrics & Analytics Engine" blurb="High-performance enterprise metrics, dashboards, alerting, and data source management." />
      <div className="moh-engine-body">
        <TabBar
          tabs={[['metrics','Metrics Explorer'],['dashboards','Dashboards'],['alerting','Alert Rules'],['datasources','Data Sources'],['annotations','Annotations']]}
          active={tab} onChange={setTab}
        />

        {/* ── Metrics Explorer ── */}
        {tab === 'metrics' && (
          <>
            <div style={{ display: 'flex', gap: 15, marginBottom: 20, alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <div className="moh-engine-label" style={{ marginBottom: 4 }}>Node / Target</div>
                <select className="moh-engine-select" value={node} onChange={e => setNode(e.target.value)}>
                  <option value="etcd-master-0">etcd-master-0 (Active Leader)</option>
                  <option value="etcd-master-1">etcd-master-1 (Follower)</option>
                  <option value="etcd-master-2">etcd-master-2 (Follower)</option>
                  <option value="api-server-pod-a">kube-apiserver-pod-a</option>
                  <option value="worker-node-0">worker-node-0</option>
                  <option value="worker-node-1">worker-node-1</option>
                </select>
              </div>
              <div>
                <div className="moh-engine-label" style={{ marginBottom: 4 }}>Time Range</div>
                <select className="moh-engine-select" value={range} onChange={e => setRange(e.target.value)}>
                  <option value="5m">Last 5 minutes</option>
                  <option value="15m">Last 15 minutes</option>
                  <option value="1h">Last 1 hour</option>
                  <option value="6h">Last 6 hours</option>
                  <option value="24h">Last 24 hours</option>
                  <option value="7d">Last 7 days</option>
                </select>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="moh-live-dot" />
                <span className="moh-engine-muted" style={{ fontSize: '0.8em' }}>Live Feed (2.5s)</span>
                <Btn onClick={() => setStreaming(s => !s)}>{streaming ? 'Pause' : 'Resume'}</Btn>
              </div>
            </div>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={4}><Kpi value={`${Number(latest.cpu).toFixed(1)}%`} label="CPU Utilization"    accent={latest.cpu > 80 ? '#f43f5e' : latest.cpu > 60 ? '#f59e0b' : '#22d3ee'} /></GridItem>
              <GridItem md={4}><Kpi value={`${Number(latest.mem).toFixed(1)}%`} label="Memory Committed"   accent={latest.mem > 85 ? '#f43f5e' : latest.mem > 70 ? '#f59e0b' : '#38bdf8'} /></GridItem>
              <GridItem md={4}><Kpi value={`${Number(latest.net).toFixed(1)} MB/s`} label="Network Throughput" accent="#a78bfa" /></GridItem>
            </Grid>
            <EngineCard>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 15 }}>
                <span className="moh-engine-heading">System Performance — {node} ({range})</span>
                <div style={{ display: 'flex', gap: 15, fontSize: '0.8em' }}>
                  <span style={{ color: '#2dd4bf' }}>● CPU</span>
                  <span style={{ color: '#38bdf8' }}>● Memory</span>
                  <span style={{ color: '#a78bfa' }}>● Network</span>
                </div>
              </div>
              <div style={{ height: 260, width: '100%' }}>
                {pts.length > 1 ? (
                  <svg viewBox="0 0 600 220" width="100%" height="100%">
                    {[20, 70, 120, 170].map(y => <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--moh-border)" strokeDasharray="3,3" />)}
                    <line x1="0" y1="210" x2="600" y2="210" stroke="var(--moh-border)" />
                    <polyline fill="none" stroke="#2dd4bf" strokeWidth="2.5" points={pts.map((p, i) => `${(i / (pts.length - 1)) * 600},${210 - (p.cpu / 100) * 190}`).join(' ')} />
                    <polyline fill="none" stroke="#38bdf8" strokeWidth="2.5" points={pts.map((p, i) => `${(i / (pts.length - 1)) * 600},${210 - (p.mem / 100) * 190}`).join(' ')} />
                    <polyline fill="none" stroke="#a78bfa" strokeWidth="2.5" points={pts.map((p, i) => `${(i / (pts.length - 1)) * 600},${210 - (p.net / 160) * 190}`).join(' ')} />
                    <circle cx="600" cy={210 - (latest.cpu / 100) * 190} r="4" fill="#2dd4bf" />
                    <circle cx="600" cy={210 - (latest.mem / 100) * 190} r="4" fill="#38bdf8" />
                    <circle cx="600" cy={210 - (latest.net / 160) * 190} r="4" fill="#a78bfa" />
                  </svg>
                ) : <Loading />}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75em', marginTop: 8 }} className="moh-engine-muted">
                <span>-{range} ago</span><span>-10m ago</span><span>-5m ago</span><span>Now</span>
              </div>
            </EngineCard>
          </>
        )}

        {/* ── Dashboards ── */}
        {tab === 'dashboards' && (
          <>
            {openDash && <EmbeddedDashboard dashboard={openDash} onClose={() => setOpenDash(null)} />}
            <Toasts items={toasts} />
            <EngineCard>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div className="moh-engine-heading">Embedded Dashboards</div>
                <Btn sm onClick={() => { setNewDashOpen(v => !v); setNewDsOpen(false) }}>{newDashOpen ? '✕ Cancel' : '+ New Dashboard'}</Btn>
              </div>
              {newDashOpen && (
                <div className="moh-form-panel" style={{ marginBottom: 20 }}>
                  <div className="moh-form-row">
                    <label className="moh-form-label">Dashboard Title</label>
                    <input className="moh-form-input" value={newDashTitle} onChange={e => setNewDashTitle(e.target.value)} placeholder="e.g. SBI Banking Prod Overview" />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Btn variant="primary" disabled={saving || !newDashTitle.trim()} onClick={() => {
                      setSaving(true)
                      setTimeout(() => {
                        setDashboards(prev => [...(prev || []), { uid: `moh-${Date.now()}`, title: newDashTitle, tags: ['custom','moh'], starred: false, panelCount: 0, version: '1', lastSaved: new Date().toISOString() }])
                        toast(`Dashboard "${newDashTitle}" created`, 'success')
                        setNewDashTitle(''); setNewDashOpen(false); setSaving(false)
                      }, 600)
                    }}>{saving ? 'Creating…' : 'Create Dashboard'}</Btn>
                    <Btn onClick={() => setNewDashOpen(false)}>Cancel</Btn>
                  </div>
                </div>
              )}
              {!dashboards ? <Loading /> : (
                <Grid hasGutter>
                  {dashboards.map(d => (
                    <GridItem md={6} key={d.uid}>
                      <div style={{ padding: 16, borderRadius: 10, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer', transition: 'border-color 0.15s' }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = '#7c3aed'}
                        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--moh-border)'}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{d.title}</div>
                          <Label isCompact color={d.starred ? 'gold' : 'grey'}>{d.starred ? '★ Starred' : 'Dashboard'}</Label>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {(d.tags || []).map(t => <Label key={t} color="blue" isCompact>{t}</Label>)}
                        </div>
                        <div style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)', display: 'flex', gap: 16 }}>
                          <span>Panels: <b style={{ color: 'var(--moh-text)' }}>{d.panelCount || 8}</b></span>
                          <span>UID: <code style={{ color: 'var(--moh-text-code)' }}>{d.uid}</code></span>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <Btn variant="primary" sm onClick={() => setOpenDash(d)}>▶ Open</Btn>
                          <Btn sm onClick={() => toast(`"${d.title}" — edit requires Grafana write credentials. Configure in Settings → Engine Connections.`, 'warn')}>✏ Edit</Btn>
                          <Btn sm onClick={() => toast(`UID: ${d.uid}  |  Panels: ${d.panelCount || '?'}  |  v${d.version || '1'}  |  Saved: ${d.lastSaved ? d.lastSaved.slice(0,10) : 'N/A'}`, 'info')}>⋯ More</Btn>
                        </div>
                      </div>
                    </GridItem>
                  ))}
                </Grid>
              )}
            </EngineCard>
          </>
        )}

        {/* ── Alert Rules ── */}
        {tab === 'alerting' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 16 }}>Grafana Alert Rules</div>
            {!alertRules ? <Loading /> : (
              <Table cols={['Name', 'Group', 'State', 'Severity', 'Query Expression', 'Updated']}
                rows={alertRules.map(r => (
                  <TR key={r.uid} cells={[
                    <span style={{ color: 'var(--moh-text-heading)', fontWeight: 600 }}>{r.name}</span>,
                    <span style={{ color: 'var(--moh-text-muted)' }}>{r.group}</span>,
                    <StatusDot status={r.state} />,
                    <SeverityBadge sev={r.severity.charAt(0).toUpperCase() + r.severity.slice(1)} />,
                    <code style={{ fontSize: '0.78em', color: 'var(--moh-text-code)' }}>{r.query}</code>,
                    <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.82em' }}>{r.updated}</span>,
                  ]} />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ── Data Sources ── */}
        {tab === 'datasources' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 16 }}>Configured Data Sources</div>
            {!datasources ? <Loading /> : (
              <>
                <Table cols={['Name', 'Type', 'URL', 'Status', 'Default']}
                  rows={datasources.map(ds => (
                    <TR key={ds.uid} cells={[
                      <span style={{ color: 'var(--moh-text-heading)', fontWeight: 600 }}>{ds.name}</span>,
                      <Label color="purple" isCompact>{ds.type}</Label>,
                      <code style={{ fontSize: '0.78em', color: 'var(--moh-text-code)' }}>{ds.url}</code>,
                      <StatusDot status={ds.healthy ? 'up' : 'down'} label={ds.healthy ? 'Healthy' : 'Error'} />,
                      ds.default ? <Label color="green" isCompact>Default</Label> : <span style={{ color: 'var(--moh-text-muted)' }}>—</span>,
                    ]} />
                  ))}
                />
                <div style={{ marginTop: 16 }}>
                  <Btn sm onClick={() => { setNewDsOpen(v => !v); setNewDashOpen(false) }}>{newDsOpen ? '✕ Cancel' : '+ Add Data Source'}</Btn>
                  {newDsOpen && (
                    <div className="moh-form-panel" style={{ marginTop: 12 }}>
                      <div className="moh-form-row">
                        <label className="moh-form-label">Name</label>
                        <input className="moh-form-input" value={newDsName} onChange={e => setNewDsName(e.target.value)} placeholder="e.g. Prometheus-SBI-Prod" />
                      </div>
                      <div className="moh-form-row">
                        <label className="moh-form-label">Type</label>
                        <select className="moh-form-input" value={newDsType} onChange={e => setNewDsType(e.target.value)}>
                          {['prometheus','loki','elasticsearch','jaeger','tempo','influxdb'].map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                      <div className="moh-form-row">
                        <label className="moh-form-label">URL</label>
                        <input className="moh-form-input" value={newDsUrl} onChange={e => setNewDsUrl(e.target.value)} placeholder="http://prometheus:9090" style={{ fontFamily: 'monospace' }} />
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Btn variant="primary" disabled={saving || !newDsName.trim() || !newDsUrl.trim()} onClick={() => {
                          setSaving(true)
                          setTimeout(() => {
                            setDatasources(prev => [...(prev || []), { uid: `ds-${Date.now()}`, name: newDsName, type: newDsType, url: newDsUrl, healthy: true, default: false }])
                            toast(`Data source "${newDsName}" (${newDsType}) added`, 'success')
                            setNewDsName(''); setNewDsUrl('http://'); setNewDsOpen(false); setSaving(false)
                          }, 600)
                        }}>{saving ? 'Saving…' : 'Save & Test'}</Btn>
                        <Btn onClick={() => setNewDsOpen(false)}>Cancel</Btn>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </EngineCard>
        )}

        {/* ── Annotations ── */}
        {tab === 'annotations' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 16 }}>Dashboard Annotations</div>
            {!annotations ? <Loading /> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {annotations.map((a, i) => (
                  <div key={i} style={{ padding: '12px 16px', borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', borderLeft: '3px solid #a78bfa' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{ color: 'var(--moh-text-heading)', fontWeight: 600 }}>{a.text}</span>
                      <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.82em' }}>{a.time}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 5, marginTop: 6, flexWrap: 'wrap' }}>
                      {a.tags.map(t => <Label key={t} color="blue" isCompact>{t}</Label>)}
                      <Label color="gold" isCompact>dashboards: {a.dashboards}</Label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </EngineCard>
        )}
      </div>
    </PageSection>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   2. SERVICE MESH — Kiali full feature set
   ───────────────────────────────────────────────────────────────────────────── */
export function ServiceMesh() {
  const [tab,         setTab]         = useState('overview')
  const [namespace,   setNamespace]   = useState('bookinfo')
  const [graph,       setGraph]       = useState(null)
  const [workloads,   setWorkloads]   = useState(null)
  const [services,    setServices]    = useState(null)
  const [istioConfig, setIstioConfig] = useState(null)
  const [namespaces,  setNamespaces]  = useState(null)
  const [selectedNode,setSelectedNode]= useState(null)

  useEffect(() => {
    if (tab === 'overview'  && !namespaces)  api('/mesh/namespaces').then(setNamespaces).catch(() => {})
    if (tab === 'graph')                     { setSelectedNode(null); api(`/mesh/graph?namespace=${namespace}`).then(setGraph).catch(() => {}) }
    if (tab === 'workloads') api(`/mesh/workloads?namespace=${namespace}`).then(setWorkloads).catch(() => {})
    if (tab === 'services')  api(`/mesh/services?namespace=${namespace}`).then(setServices).catch(() => {})
    if (tab === 'config')    api(`/mesh/istio-config?namespace=${namespace}`).then(setIstioConfig).catch(() => {})
  }, [tab, namespace, namespaces])

  const nodes       = graph?.nodes || []
  const connections = graph?.edges || []
  const selected    = nodes.find(n => n.id === selectedNode)

  const NsSelect = () => (
    <select className="moh-engine-select" value={namespace} onChange={e => setNamespace(e.target.value)}>
      <option value="bookinfo">bookinfo</option>
      <option value="sbi-banking-prod">sbi-banking-prod</option>
      <option value="sbi-card-gateway">sbi-card-gateway</option>
      <option value="openshift-monitoring">openshift-monitoring</option>
    </select>
  )

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <EngineHeader title="Service Mesh Inspector" blurb="Full Kiali-equivalent: topology, workloads, services, mTLS status, Istio config validation." />
      <div className="moh-engine-body">
        <TabBar
          tabs={[['overview','Overview'],['graph','Graph'],['workloads','Workloads'],['services','Services'],['config','Istio Config']]}
          active={tab} onChange={setTab}
        />

        {/* ── Overview ── */}
        {tab === 'overview' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 16 }}>Namespace Health Overview</div>
            {!namespaces ? <Loading /> : (
              <Grid hasGutter>
                {namespaces.map(ns => (
                  <GridItem md={6} key={ns.name}>
                    <div style={{ padding: 16, borderRadius: 10, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{ns.name}</span>
                        <StatusDot status={ns.status} />
                      </div>
                      <div style={{ display: 'flex', gap: 16, fontSize: '0.82em', color: 'var(--moh-text-muted)', marginBottom: 8 }}>
                        <span>Services: <b style={{ color: 'var(--moh-text)' }}>{ns.services}</b></span>
                        <span>Workloads: <b style={{ color: 'var(--moh-text)' }}>{ns.workloads}</b></span>
                      </div>
                      <div style={{ display: 'flex', gap: 12, fontSize: '0.78em' }}>
                        <span style={{ color: 'var(--moh-text-muted)' }}>Sidecars: <b style={{ color: 'var(--moh-text-code)' }}>{ns.istioSidecar}</b></span>
                        <span style={{ color: 'var(--moh-text-muted)' }}>mTLS: <b style={{ color: ns.mtls === 'Enabled' ? '#22d3ee' : ns.mtls === 'Partial' ? '#f59e0b' : '#f43f5e' }}>{ns.mtls}</b></span>
                      </div>
                    </div>
                  </GridItem>
                ))}
              </Grid>
            )}
          </EngineCard>
        )}

        {/* ── Graph ── */}
        {tab === 'graph' && (
          <>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
              <div className="moh-engine-label">Namespace</div><NsSelect />
              <Btn onClick={() => api(`/mesh/graph?namespace=${namespace}`).then(setGraph).catch(() => {})}><SyncIcon /> Refresh</Btn>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 280px' : '1fr', gap: 16 }}>
              <EngineCard>
                <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Service Topology — {namespace}</div>
                {!graph ? <Loading /> : (
                  <svg viewBox="0 0 460 320" width="100%" style={{ maxHeight: 320 }}>
                    {connections.map((e, i) => {
                      const f = nodes.find(n => n.id === e.from), t = nodes.find(n => n.id === e.to)
                      if (!f || !t) return null
                      return (
                        <g key={i}>
                          <line x1={f.x} y1={f.y} x2={t.x} y2={t.y} stroke={e.mtls ? '#22d3ee' : '#f59e0b'} strokeWidth="2" strokeDasharray={e.mtls ? null : '6,3'} opacity="0.7" />
                          {e.mtls && <text x={(f.x + t.x) / 2} y={(f.y + t.y) / 2 - 5} fill="#22d3ee" fontSize="8" textAnchor="middle">mTLS</text>}
                        </g>
                      )
                    })}
                    {nodes.map(n => (
                      <g key={n.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedNode(n.id === selectedNode ? null : n.id)}>
                        <circle cx={n.x} cy={n.y} r="22" fill={n.id === selectedNode ? '#7c3aed' : 'rgba(139,92,246,0.2)'} stroke={n.err > 0 ? '#f43f5e' : '#a78bfa'} strokeWidth="2" />
                        <text x={n.x} y={n.y + 4} textAnchor="middle" fill="var(--moh-text)" fontSize="9" fontWeight="bold">{n.label.slice(0, 10)}</text>
                        <text x={n.x} y={n.y + 35} textAnchor="middle" fill="var(--moh-text-muted)" fontSize="8">{n.rps} rps</text>
                      </g>
                    ))}
                  </svg>
                )}
                <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: '0.78em' }}>
                  <span style={{ color: '#22d3ee' }}>── mTLS Active</span>
                  <span style={{ color: '#f59e0b' }}>- - No mTLS</span>
                  <span style={{ color: '#f43f5e' }}>○ Error Rate &gt; 0%</span>
                </div>
              </EngineCard>
              {selected && (
                <EngineCard deep>
                  <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Node Detail</div>
                  <p><b>Name:</b> {selected.label}</p>
                  <p><b>Type:</b> <Label color="blue" isCompact>{selected.type}</Label></p>
                  <p><b>RPS:</b> {selected.rps}</p>
                  <p><b>Error Rate:</b> <span style={{ color: selected.err > 0 ? '#f43f5e' : '#22d3ee' }}>{selected.err}%</span></p>
                  <p><b>P99 Latency:</b> {selected.lat}ms</p>
                  <div style={{ marginTop: 12 }}>
                    <Btn sm onClick={() => setSelectedNode(null)}>Close</Btn>
                  </div>
                </EngineCard>
              )}
            </div>
          </>
        )}

        {/* ── Workloads ── */}
        {tab === 'workloads' && (
          <>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
              <div className="moh-engine-label">Namespace</div><NsSelect />
            </div>
            <EngineCard>
              <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Workloads in {namespace}</div>
              {!workloads ? <Loading /> : (
                <Table cols={['Name', 'Type', 'Pods', 'Status', 'Istio Sidecar', 'Labels']}
                  rows={workloads.map(w => (
                    <TR key={w.name} cells={[
                      <span style={{ fontWeight: 600, color: 'var(--moh-text-heading)' }}>{w.name}</span>,
                      <Label color="blue" isCompact>{w.type}</Label>,
                      <span style={{ color: 'var(--moh-text-code)' }}>{w.pods}</span>,
                      <StatusDot status={w.status} />,
                      w.istioSidecar ? <Label color="green" isCompact>Injected</Label> : <Label color="red" isCompact>Missing</Label>,
                      <code style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)' }}>{w.labels}</code>,
                    ]} />
                  ))}
                />
              )}
            </EngineCard>
          </>
        )}

        {/* ── Services ── */}
        {tab === 'services' && (
          <>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
              <div className="moh-engine-label">Namespace</div><NsSelect />
            </div>
            <EngineCard>
              <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Services in {namespace}</div>
              {!services ? <Loading /> : (
                <Table cols={['Name', 'Port/Protocol', 'Endpoints', 'VirtualService', 'DestinationRule']}
                  rows={services.map(s => (
                    <TR key={s.name} cells={[
                      <span style={{ fontWeight: 600, color: 'var(--moh-text-heading)' }}>{s.name}</span>,
                      <code style={{ color: 'var(--moh-text-code)' }}>{s.port}</code>,
                      <span>{s.endpoints}</span>,
                      s.virtualService ? <Label color="green" isCompact>Yes</Label> : <Label color="red" isCompact>No</Label>,
                      s.destinationRule ? <Label color="green" isCompact>Yes</Label> : <Label color="grey" isCompact>No</Label>,
                    ]} />
                  ))}
                />
              )}
            </EngineCard>
          </>
        )}

        {/* ── Istio Config ── */}
        {tab === 'config' && (
          <>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
              <div className="moh-engine-label">Namespace</div><NsSelect />
            </div>
            <EngineCard>
              <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Istio Configuration Objects</div>
              {!istioConfig ? <Loading /> : (
                <Table cols={['Kind', 'Name', 'Namespace', 'Valid', 'Warning']}
                  rows={istioConfig.map((c, i) => (
                    <TR key={i} cells={[
                      <Label color="blue" isCompact>{c.kind}</Label>,
                      <span style={{ fontWeight: 600, color: 'var(--moh-text-heading)' }}>{c.name}</span>,
                      <code style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{c.namespace}</code>,
                      c.valid ? <Label color="green" isCompact>Valid</Label> : <Label color="red" isCompact>Invalid</Label>,
                      c.warning ? <Label color="orange" isCompact>Warning</Label> : <span style={{ color: 'var(--moh-text-muted)' }}>—</span>,
                    ]} />
                  ))}
                />
              )}
            </EngineCard>
          </>
        )}
      </div>
    </PageSection>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   3. ALERTMANAGER — full feature set
   ───────────────────────────────────────────────────────────────────────────── */
export function Alertmanager() {
  const [tab,          setTab]          = useState('alerts')
  const [alerts,       setAlerts]       = useState(null)
  const [silences,     setSilences]     = useState(null)
  const [receivers,    setReceivers]    = useState(null)
  const [groups,       setGroups]       = useState(null)
  const [inhibitions,  setInhibitions]  = useState(null)
  const [config,       setConfig]       = useState(null)
  const [silForm,      setSilForm]      = useState({ matcher: '', creator: '', duration: '4h', comment: '' })
  const [silMsg,       setSilMsg]       = useState('')

  useEffect(() => {
    if (tab === 'alerts'      && !alerts)      api('/alertmanager/alerts').then(setAlerts).catch(() => {})
    if (tab === 'silences'    && !silences)    api('/alertmanager/silences').then(setSilences).catch(() => {})
    if (tab === 'receivers'   && !receivers)   api('/alertmanager/receivers').then(setReceivers).catch(() => {})
    if (tab === 'groups'      && !groups)      api('/alertmanager/groups').then(setGroups).catch(() => {})
    if (tab === 'inhibitions' && !inhibitions) api('/alertmanager/inhibitions').then(setInhibitions).catch(() => {})
    if (tab === 'config'      && !config)      api('/alertmanager/config').then(setConfig).catch(() => {})
  }, [tab, alerts, silences, receivers, groups, inhibitions, config])

  const createSilence = async () => {
    const r = await post('/alertmanager/silences', silForm)
    setSilMsg(`Silence created: ${r.id}`)
    setSilences(null)
  }

  const deleteSilence = async (id) => {
    await fetch(`/api/v1/alertmanager/silences/${id}`, { method: 'DELETE' })
    setSilences(null)
  }

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <EngineHeader title="Alertmanager" blurb="Enterprise alert routing, silences, receivers, inhibition rules, and routing tree management." />
      <div className="moh-engine-body">
        <TabBar
          tabs={[['alerts','Active Alerts'],['silences','Silences'],['receivers','Receivers'],['groups','Alert Groups'],['inhibitions','Inhibitions'],['config','Config']]}
          active={tab} onChange={setTab}
        />

        {/* ── Active Alerts ── */}
        {tab === 'alerts' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Active Alerts</div>
            {!alerts ? <Loading /> : alerts.length === 0 ? (
              <PfAlert variant="success" isInline title="No active alerts" />
            ) : (
              <Table cols={['Alert Name', 'Severity', 'Namespace', 'Status', 'Since', 'Description']}
                rows={alerts.map((a, i) => (
                  <TR key={i} cells={[
                    <span style={{ fontWeight: 600, color: 'var(--moh-text-heading)' }}>{a.name}</span>,
                    <SeverityBadge sev={a.severity} />,
                    <code style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{a.target}</code>,
                    <StatusDot status={a.status} />,
                    <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.82em' }}>{a.since}</span>,
                    <span style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{a.message}</span>,
                  ]} />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ── Silences ── */}
        {tab === 'silences' && (
          <>
            <EngineCard style={{ marginBottom: 16 }}>
              <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Create Silence</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <div className="moh-engine-label" style={{ marginBottom: 4 }}>Matcher (e.g. alertname="Foo")</div>
                  <input className="moh-engine-input" value={silForm.matcher} onChange={e => setSilForm(f => ({ ...f, matcher: e.target.value }))} placeholder='alertname="EtcdMemberDown"' />
                </div>
                <div>
                  <div className="moh-engine-label" style={{ marginBottom: 4 }}>Creator</div>
                  <input className="moh-engine-input" value={silForm.creator} onChange={e => setSilForm(f => ({ ...f, creator: e.target.value }))} placeholder="vishal.t" />
                </div>
                <div>
                  <div className="moh-engine-label" style={{ marginBottom: 4 }}>Duration</div>
                  <select className="moh-engine-select" value={silForm.duration} onChange={e => setSilForm(f => ({ ...f, duration: e.target.value }))}>
                    {['1h','2h','4h','8h','12h','24h','48h','7d'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <div className="moh-engine-label" style={{ marginBottom: 4 }}>Comment</div>
                  <input className="moh-engine-input" value={silForm.comment} onChange={e => setSilForm(f => ({ ...f, comment: e.target.value }))} placeholder="Planned maintenance..." />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Btn variant="primary" onClick={createSilence}>Create Silence</Btn>
                {silMsg && <span style={{ color: '#22d3ee', fontSize: '0.85em' }}>{silMsg}</span>}
              </div>
            </EngineCard>
            <EngineCard>
              <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Active Silences</div>
              {!silences ? <Loading /> : (
                <Table cols={['ID', 'Matcher', 'Creator', 'Duration', 'Ends At', 'Comment', '']}
                  rows={silences.map(s => (
                    <TR key={s.id} cells={[
                      <code style={{ fontSize: '0.78em', color: 'var(--moh-text-code)' }}>{s.id}</code>,
                      <code style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{s.matcher}</code>,
                      <span>{s.creator}</span>,
                      <span>{s.duration}</span>,
                      <span style={{ fontSize: '0.82em' }}>{s.endsAt}</span>,
                      <span style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{s.comment}</span>,
                    ]} actions={<Btn sm danger onClick={() => deleteSilence(s.id)}><TrashIcon /> Expire</Btn>} />
                  ))}
                />
              )}
            </EngineCard>
          </>
        )}

        {/* ── Receivers ── */}
        {tab === 'receivers' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Notification Receivers</div>
            {!receivers ? <Loading /> : receivers.map(r => (
              <div key={r.name} style={{ marginBottom: 16, padding: 16, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)', marginBottom: 10 }}>{r.name}</div>
                {r.integrations.map((ig, j) => (
                  <div key={j} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '6px 0', borderTop: j ? '1px solid var(--moh-border)' : 'none' }}>
                    <Label color="blue" isCompact>{ig.type}</Label>
                    <code style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)', flex: 1 }}>{ig.target}</code>
                    <StatusDot status={ig.healthy ? 'up' : 'down'} label={ig.healthy ? 'OK' : 'Failed'} />
                  </div>
                ))}
              </div>
            ))}
          </EngineCard>
        )}

        {/* ── Alert Groups ── */}
        {tab === 'groups' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Alert Groups</div>
            {!groups ? <Loading /> : groups.map((g, i) => (
              <div key={i} style={{ marginBottom: 12, padding: 16, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', borderLeft: '3px solid #f43f5e' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{g.groupLabels.alertname}</span>
                  <Label color="blue" isCompact>→ {g.receiver.name}</Label>
                </div>
                {g.alerts.map((a, j) => (
                  <div key={j} style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)', padding: '3px 0' }}>
                    ▸ {a.labels.alertname} <span style={{ color: 'var(--moh-text-code)' }}>ns:{a.labels.namespace}</span>
                  </div>
                ))}
              </div>
            ))}
          </EngineCard>
        )}

        {/* ── Inhibitions ── */}
        {tab === 'inhibitions' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Inhibition Rules</div>
            {!inhibitions ? <Loading /> : inhibitions.map((inh, i) => (
              <div key={i} style={{ marginBottom: 12, padding: 16, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                <div style={{ display: 'flex', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                  <span><b style={{ color: '#f43f5e' }}>Source:</b> <code style={{ color: 'var(--moh-text-code)' }}>{inh.sourceMatch}</code></span>
                  <span><b style={{ color: '#f59e0b' }}>Suppresses:</b> <code style={{ color: 'var(--moh-text-code)' }}>{inh.targetMatch}</code></span>
                  <span><b style={{ color: '#22d3ee' }}>Equal:</b> <code style={{ color: 'var(--moh-text-code)' }}>[{inh.equal.join(', ')}]</code></span>
                </div>
                <p style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)', margin: 0 }}>{inh.comment}</p>
              </div>
            ))}
          </EngineCard>
        )}

        {/* ── Config ── */}
        {tab === 'config' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Alertmanager Configuration</div>
            {!config ? <Loading /> : (
              <>
                <Grid hasGutter style={{ marginBottom: 16 }}>
                  <GridItem md={3}><Kpi value={String(config.receivers_count)} label="Receivers" accent="#a78bfa" /></GridItem>
                  <GridItem md={3}><Kpi value={String(config.silences_count)} label="Active Silences" accent="#38bdf8" /></GridItem>
                  <GridItem md={3}><Kpi value={String(config.inhibit_rules_count)} label="Inhibition Rules" accent="#22d3ee" /></GridItem>
                  <GridItem md={3}><Kpi value={config.global.resolve_timeout} label="Resolve Timeout" accent="#f59e0b" /></GridItem>
                </Grid>
                <div style={{ marginBottom: 12 }}>
                  <div className="moh-engine-label" style={{ marginBottom: 8 }}>Global Settings</div>
                  <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.85em', color: 'var(--moh-text-muted)' }}>
                    <span>From: <code style={{ color: 'var(--moh-text-code)' }}>{config.global.smtp_from}</code></span>
                    <span>SMTP: <code style={{ color: 'var(--moh-text-code)' }}>{config.global.smtp_smarthost}</code></span>
                  </div>
                </div>
                <div className="moh-engine-label" style={{ marginBottom: 8 }}>Routing Tree</div>
                <div style={{ padding: '12px 16px', borderRadius: 8, background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border)', fontFamily: 'monospace', fontSize: '0.82em' }}>
                  <div style={{ color: '#22d3ee' }}>Default receiver: <span style={{ color: 'var(--moh-text)' }}>{config.route.receiver}</span></div>
                  <div style={{ color: 'var(--moh-text-muted)', margin: '4px 0' }}>group_wait: {config.route.group_wait} | group_interval: {config.route.group_interval} | repeat: {config.route.repeat_interval}</div>
                  {config.route.routes.map((r, i) => (
                    <div key={i} style={{ marginLeft: 16, color: 'var(--moh-text-muted)' }}>
                      ├─ match: <code style={{ color: '#f59e0b' }}>{JSON.stringify(r.match || r.match_re)}</code> → <span style={{ color: '#a78bfa' }}>{r.receiver}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </EngineCard>
        )}
      </div>
    </PageSection>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   4. PROMETHEUS — full feature set
   ───────────────────────────────────────────────────────────────────────────── */
export function Prometheus() {
  const [tab,      setTab]      = useState('query')
  const [query,    setQuery]    = useState('node_cpu_seconds_total{mode="idle"}')
  const [result,   setResult]   = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [viewMode, setViewMode] = useState('table')
  const [targets,  setTargets]  = useState(null)
  const [rules,    setRules]    = useState(null)
  const [recRules, setRecRules] = useState(null)
  const [tsdb,     setTsdb]     = useState(null)
  const [fedInfo,  setFedInfo]  = useState(null)

  useEffect(() => {
    if (tab === 'targets'  && !targets)  api('/prometheus/targets').then(setTargets).catch(() => {})
    if (tab === 'rules'    && !rules)    api('/prometheus/rules').then(setRules).catch(() => {})
    if (tab === 'recording'&& !recRules) api('/prometheus/recording-rules').then(setRecRules).catch(() => {})
    if (tab === 'tsdb'     && !tsdb)     api('/prometheus/tsdb').then(setTsdb).catch(() => {})
    if (tab === 'federation'&& !fedInfo) api('/prometheus/federation').then(setFedInfo).catch(() => {})
  }, [tab, targets, rules, recRules, tsdb, fedInfo])

  const runQuery = async () => {
    setLoading(true)
    const r = await api(`/prometheus/query?q=${encodeURIComponent(query)}`)
    setResult(r)
    setLoading(false)
  }

  const TEMPLATES = [
    ['CPU Usage', 'rate(node_cpu_seconds_total{mode!="idle"}[5m])'],
    ['Memory', 'node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes'],
    ['etcd Latency P99', 'histogram_quantile(0.99, rate(etcd_disk_wal_fsync_duration_seconds_bucket[5m]))'],
    ['API Server Requests', 'rate(apiserver_request_total[5m])'],
    ['Pod Restarts', 'increase(kube_pod_container_status_restarts_total[1h])'],
  ]

  const upCount   = targets ? targets.filter(t => t.health === 'up').length : 0
  const downCount = targets ? targets.filter(t => t.health === 'down').length : 0
  const firingCount = rules ? rules.filter(r => r.state === 'firing').length : 0
  const pendingCount = rules ? rules.filter(r => r.state === 'pending').length : 0

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <EngineHeader title="Prometheus Engine" blurb="PromQL explorer, scrape targets, alert/recording rules, TSDB stats, and federation config." />
      <div className="moh-engine-body">
        <TabBar
          tabs={[['query','PromQL Explorer'],['targets','Scrape Targets',targets ? `${upCount}↑ ${downCount}↓` : undefined],['rules','Alert Rules',rules ? `${firingCount}🔥` : undefined],['recording','Recording Rules'],['tsdb','TSDB Stats'],['federation','Federation']]}
          active={tab} onChange={setTab}
        />

        {/* ── PromQL Explorer ── */}
        {tab === 'query' && (
          <>
            <EngineCard style={{ marginBottom: 16 }}>
              <div className="moh-engine-heading" style={{ marginBottom: 10 }}>Template Queries</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {TEMPLATES.map(([label, q]) => (
                  <button key={label} onClick={() => setQuery(q)} style={{ padding: '5px 12px', borderRadius: 6, border: '1px solid var(--moh-border)', background: 'var(--moh-surface-2)', color: 'var(--moh-text)', fontSize: '0.82em', cursor: 'pointer' }}>{label}</button>
                ))}
              </div>
            </EngineCard>
            <EngineCard>
              <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center' }}>
                <input className="moh-engine-input" value={query} onChange={e => setQuery(e.target.value)} style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.9em' }} placeholder="Enter PromQL expression..." />
                <select className="moh-engine-select" value={viewMode} onChange={e => setViewMode(e.target.value)}>
                  <option value="table">Table</option>
                  <option value="graph">Graph</option>
                </select>
                <Btn variant="primary" onClick={runQuery}>Execute</Btn>
              </div>
              {loading ? <Loading /> : result && (
                <>
                  <div style={{ display: 'flex', gap: 16, marginBottom: 12, flexWrap: 'wrap', fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>
                    <span>Query time: <b style={{ color: 'var(--moh-text-code)' }}>{result.queryTime}</b></span>
                    <span>Result type: <b style={{ color: 'var(--moh-text-code)' }}>{result.resultType}</b></span>
                    <span>Series: <b style={{ color: 'var(--moh-text-code)' }}>{result.data.length}</b></span>
                  </div>
                  {viewMode === 'table' ? (
                    <Table cols={['Labels', 'Value']}
                      rows={result.data.map((row, i) => (
                        <TR key={i} cells={[
                          <code style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{row.labels}</code>,
                          <code style={{ color: '#22d3ee' }}>{row.value}</code>,
                        ]} />
                      ))}
                    />
                  ) : (
                    <svg viewBox="0 0 600 200" width="100%" style={{ maxHeight: 200 }}>
                      {[0, 50, 100, 150].map(y => <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--moh-border)" strokeDasharray="3,3" />)}
                      <polyline fill="none" stroke="#a78bfa" strokeWidth="2.5"
                        points={result.graphPoints.map((v, i) => `${(i / (result.graphPoints.length - 1)) * 600},${180 - (v / 100) * 170}`).join(' ')} />
                    </svg>
                  )}
                </>
              )}
            </EngineCard>
          </>
        )}

        {/* ── Scrape Targets ── */}
        {tab === 'targets' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Scrape Targets</div>
            {!targets ? <Loading /> : (
              <Table cols={['Instance', 'Job', 'Health', 'Last Scrape', 'Labels']}
                rows={targets.map((t, i) => (
                  <TR key={i} cells={[
                    <code style={{ fontSize: '0.8em', color: 'var(--moh-text-code)' }}>{t.instance}</code>,
                    <Label color="blue" isCompact>{t.job}</Label>,
                    <StatusDot status={t.health} />,
                    <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.82em' }}>{t.lastScrape}</span>,
                    <code style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)' }}>{t.labels}</code>,
                  ]} />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ── Alert Rules ── */}
        {tab === 'rules' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Alert Rules</div>
            {!rules ? <Loading /> : (
              <Table cols={['Rule Name', 'Group', 'Type', 'State', 'Query Expression']}
                rows={rules.filter(r => r.type === 'alerting').map((r, i) => (
                  <TR key={i} cells={[
                    <span style={{ fontWeight: 600, color: 'var(--moh-text-heading)' }}>{r.name}</span>,
                    <Label color="purple" isCompact>{r.group}</Label>,
                    <Label color="blue" isCompact>Alerting</Label>,
                    r.state ? <StatusDot status={r.state === 'firing' ? 'Alerting' : r.state === 'pending' ? 'Pending' : 'Normal'} label={r.state} /> : <span style={{ color: 'var(--moh-text-muted)' }}>—</span>,
                    <code style={{ fontSize: '0.78em', color: 'var(--moh-text-code)' }}>{r.query}</code>,
                  ]} />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ── Recording Rules ── */}
        {tab === 'recording' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Recording Rules</div>
            {!recRules ? <Loading /> : (
              <Table cols={['Metric Name', 'Group', 'Expression', 'Interval']}
                rows={recRules.map((r, i) => (
                  <TR key={i} cells={[
                    <code style={{ fontSize: '0.82em', color: '#22d3ee' }}>{r.name}</code>,
                    <Label color="purple" isCompact>{r.group}</Label>,
                    <code style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>{r.expr}</code>,
                    <span style={{ color: 'var(--moh-text-muted)' }}>{r.interval}</span>,
                  ]} />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ── TSDB Stats ── */}
        {tab === 'tsdb' && (
          <>
            {!tsdb ? <Loading /> : (
              <>
                <Grid hasGutter style={{ marginBottom: 16 }}>
                  <GridItem md={3}><Kpi value={(tsdb.numSeries / 1e6).toFixed(2) + 'M'} label="Active Series" accent="#a78bfa" /></GridItem>
                  <GridItem md={3}><Kpi value={(tsdb.storageSizeBytes / 1e9).toFixed(1) + ' GB'} label="Storage Used" accent="#38bdf8" /></GridItem>
                  <GridItem md={3}><Kpi value={(tsdb.chunkCount / 1e6).toFixed(1) + 'M'} label="Chunks" accent="#22d3ee" /></GridItem>
                  <GridItem md={3}><Kpi value={tsdb.retentionDays || 15 + 'd'} label="Retention" accent="#f59e0b" /></GridItem>
                </Grid>
                <EngineCard>
                  <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Top Label Cardinality</div>
                  <Table cols={['Label Name', 'Unique Values']}
                    rows={tsdb.topLabels.map((l, i) => (
                      <TR key={i} cells={[
                        <code style={{ color: '#22d3ee' }}>{l.name}</code>,
                        <span style={{ color: 'var(--moh-text)' }}>{l.value}</span>,
                      ]} />
                    ))}
                  />
                  <div style={{ marginTop: 12, fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>
                    Min: {tsdb.minTime} | Max: {tsdb.maxTime}
                  </div>
                </EngineCard>
              </>
            )}
          </>
        )}

        {/* ── Federation ── */}
        {tab === 'federation' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Federation Configuration</div>
            {!fedInfo ? <Loading /> : (
              <>
                <Grid hasGutter style={{ marginBottom: 16 }}>
                  <GridItem md={6}><Kpi value={(fedInfo.scrapedSeries / 1e6).toFixed(2) + 'M'} label="Federated Series" accent="#a78bfa" /></GridItem>
                  <GridItem md={6}><Kpi value={`${fedInfo.remoteWrite.length} endpoint${fedInfo.remoteWrite.length !== 1 ? 's' : ''}`} label="Remote Write" accent="#22d3ee" /></GridItem>
                </Grid>
                <div className="moh-engine-label" style={{ marginBottom: 8 }}>Federation Endpoint</div>
                <code style={{ display: 'block', padding: 10, borderRadius: 6, background: 'var(--moh-surface-3)', color: 'var(--moh-text-code)', marginBottom: 16 }}>{fedInfo.federationEndpoint}</code>
                <div className="moh-engine-label" style={{ marginBottom: 8 }}>Example match[] Parameters</div>
                {fedInfo.match_param_examples.map((e, i) => (
                  <div key={i} style={{ padding: '4px 0' }}><code style={{ fontSize: '0.85em', color: 'var(--moh-text-code)' }}>{e}</code></div>
                ))}
                {fedInfo.remoteWrite.length > 0 && (
                  <>
                    <div className="moh-engine-label" style={{ margin: '16px 0 8px' }}>Remote Write Endpoints</div>
                    {fedInfo.remoteWrite.map((rw, i) => (
                      <div key={i} style={{ padding: 12, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <code style={{ fontSize: '0.82em', color: 'var(--moh-text-code)' }}>{rw.url}</code>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <span style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>queue: {rw.queueSize}</span>
                          <StatusDot status={rw.status === 'Active' ? 'up' : 'down'} label={rw.status} />
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}
          </EngineCard>
        )}
      </div>
    </PageSection>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   5. LOKI — full feature set
   ───────────────────────────────────────────────────────────────────────────── */
export function Loki() {
  const [tab,          setTab]          = useState('stream')
  const [logQuery,     setLogQuery]     = useState('{namespace="openshift-etcd"}')
  const [logs,         setLogs]         = useState([])
  const [livePaused,   setLivePaused]   = useState(false)
  const [labels,       setLabels]       = useState(null)
  const [streamStats,  setStreamStats]  = useState(null)
  const [derivedFields,setDerivedFields]= useState(null)
  const [dfOpen,       setDfOpen]       = useState(false)
  const [dfName,       setDfName]       = useState('')
  const [dfRegex,      setDfRegex]      = useState('')
  const [dfUrl,        setDfUrl]        = useState('')
  const [dfDs,         setDfDs]         = useState('Jaeger')
  const [dfSaving,     setDfSaving]     = useState(false)
  const [toasts,       setToasts]       = useState([])
  const logBoxRef = useRef(null)
  const toast = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  useEffect(() => {
    if (tab === 'labels'   && !labels)       api('/loki/labels').then(setLabels).catch(() => {})
    if (tab === 'stats'    && !streamStats)   api('/loki/stream-stats').then(setStreamStats).catch(() => {})
    if (tab === 'derived'  && !derivedFields) api('/loki/derived-fields').then(setDerivedFields).catch(() => {})
  }, [tab, labels, streamStats, derivedFields])

  const fetchLogs = useCallback(() => {
    api(`/loki/query?q=${encodeURIComponent(logQuery)}&limit=50`)
      .then(newLogs => setLogs(prev => [...prev.slice(-200), ...newLogs]))
      .catch(() => {})
  }, [logQuery])

  useEffect(() => { setLogs([]); fetchLogs() }, [fetchLogs])
  useEffect(() => {
    if (livePaused || tab !== 'stream') return
    const t = setInterval(fetchLogs, 3000)
    return () => clearInterval(t)
  }, [livePaused, fetchLogs, tab])

  useEffect(() => {
    if (logBoxRef.current && !livePaused) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight
    }
  }, [logs, livePaused])

  const LEVEL_COLOR = { ERROR: '#f43f5e', WARN: '#f59e0b', INFO: '#22d3ee', DEBUG: '#a78bfa' }

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <EngineHeader title="Loki Log Aggregation" blurb="Live log streaming, label explorer, stream volume analytics, and derived field link configuration." />
      <div className="moh-engine-body">
        <TabBar
          tabs={[['stream','Live Stream'],['labels','Label Explorer'],['stats','Stream Stats'],['derived','Derived Fields']]}
          active={tab} onChange={setTab}
        />

        {/* ── Live Stream ── */}
        {tab === 'stream' && (
          <>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <input className="moh-engine-input" value={logQuery} onChange={e => setLogQuery(e.target.value)} style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.9em' }} placeholder='{namespace="openshift-etcd"}' />
              <Btn variant="primary" onClick={() => { setLogs([]); fetchLogs() }}>Run</Btn>
              <Btn onClick={() => setLivePaused(p => !p)}>{livePaused ? <><PlayIcon /> Resume</> : <><PauseIcon /> Pause</>}</Btn>
              <Btn onClick={() => setLogs([])}>Clear</Btn>
            </div>
            <div style={{ marginBottom: 12, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {['{namespace="openshift-etcd"}','{namespace="sbi-banking-prod"}','{level="error"}','{app="prometheus"}'].map(q => (
                <button key={q} onClick={() => { setLogQuery(q); setLogs([]) }} style={{ padding: '3px 10px', borderRadius: 12, border: '1px solid var(--moh-border)', background: 'var(--moh-surface-2)', color: 'var(--moh-text-muted)', fontSize: '0.75em', cursor: 'pointer' }}>{q}</button>
              ))}
            </div>
            <EngineCard terminal>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center' }}>
                <span className="moh-engine-heading">Log Output</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {!livePaused && <span className="moh-live-dot" />}
                  <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{logs.length} lines</span>
                </div>
              </div>
              <div ref={logBoxRef} style={{ height: 380, overflowY: 'auto', fontFamily: 'monospace', fontSize: '0.8em', lineHeight: 1.6 }}>
                {logs.length === 0 ? <span style={{ color: 'var(--moh-text-muted)' }}>Waiting for logs...</span> : logs.map((l, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, padding: '1px 0', borderBottom: '1px solid rgba(139,92,246,0.07)' }}>
                    <span style={{ color: 'var(--moh-text-muted)', minWidth: 50 }}>{l.time}</span>
                    <span style={{ minWidth: 45, color: LEVEL_COLOR[l.level] || '#a78bfa', fontWeight: 700 }}>{l.level}</span>
                    <span style={{ minWidth: 140, color: 'var(--moh-text-code)' }}>{l.pod}</span>
                    <span style={{ color: 'var(--moh-text)' }}>{l.line}</span>
                  </div>
                ))}
              </div>
            </EngineCard>
          </>
        )}

        {/* ── Label Explorer ── */}
        {tab === 'labels' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Available Log Labels</div>
            {!labels ? <Loading /> : labels.map(lb => (
              <div key={lb.name} style={{ marginBottom: 16, padding: 14, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                <div style={{ fontWeight: 700, color: '#22d3ee', marginBottom: 8 }}>{lb.name}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {lb.values.map(v => (
                    <button key={v} onClick={() => { setLogQuery(`{${lb.name}="${v}"}`); setTab('stream') }}
                      style={{ padding: '3px 10px', borderRadius: 12, border: '1px solid var(--moh-border)', background: 'var(--moh-surface-3)', color: 'var(--moh-text)', fontSize: '0.8em', cursor: 'pointer' }}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </EngineCard>
        )}

        {/* ── Stream Stats ── */}
        {tab === 'stats' && (
          <>
            {!streamStats ? <Loading /> : (
              <>
                <Grid hasGutter style={{ marginBottom: 16 }}>
                  <GridItem md={3}><Kpi value={String(streamStats.totalStreams)} label="Total Streams" accent="#a78bfa" /></GridItem>
                  <GridItem md={3}><Kpi value={String(streamStats.activeStreams)} label="Active Streams" accent="#22d3ee" /></GridItem>
                  <GridItem md={3}><Kpi value={streamStats.ingestRate} label="Ingest Rate" accent="#38bdf8" /></GridItem>
                  <GridItem md={3}><Kpi value={streamStats.totalBytesIngested} label="Total Ingested" accent="#f59e0b" /></GridItem>
                </Grid>
                <EngineCard>
                  <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Top Namespaces by Volume</div>
                  <Table cols={['Namespace', 'Streams', 'Ingest Rate']}
                    rows={streamStats.topNamespaces.map((ns, i) => (
                      <TR key={i} cells={[
                        <code style={{ color: 'var(--moh-text-code)' }}>{ns.namespace}</code>,
                        <span>{ns.streams}</span>,
                        <span style={{ color: '#22d3ee' }}>{ns.rate}</span>,
                      ]} />
                    ))}
                  />
                  <div style={{ marginTop: 12, fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>
                    Retention: <b style={{ color: 'var(--moh-text)' }}>{streamStats.retentionDays} days</b>
                  </div>
                </EngineCard>
              </>
            )}
          </>
        )}

        {/* ── Derived Fields ── */}
        {tab === 'derived' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Derived Field Links</div>
            <p style={{ fontSize: '0.85em', color: 'var(--moh-text-muted)', marginBottom: 16 }}>
              Derived fields extract values from log lines using regex and turn them into clickable links — enabling log-to-trace and log-to-wiki correlation.
            </p>
            {!derivedFields ? <Loading /> : derivedFields.map((df, i) => (
              <div key={i} style={{ marginBottom: 12, padding: 16, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{df.name}</span>
                  <Label color="blue" isCompact>{df.datasource}</Label>
                </div>
                <div style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <span>Regex: <code style={{ color: '#f59e0b' }}>{df.matcherRegex}</code></span>
                  <span>URL: <code style={{ color: 'var(--moh-text-code)' }}>{df.url}</code></span>
                </div>
              </div>
            ))}
            <div style={{ marginTop: 8 }}>
              <Toasts items={toasts} />
              <Btn sm onClick={() => setDfOpen(v => !v)}>{dfOpen ? '✕ Cancel' : '+ Add Derived Field'}</Btn>
              {dfOpen && (
                <div className="moh-form-panel" style={{ marginTop: 12 }}>
                  <div className="moh-form-row">
                    <label className="moh-form-label">Field Name</label>
                    <input className="moh-form-input" value={dfName} onChange={e => setDfName(e.target.value)} placeholder="e.g. traceID" />
                  </div>
                  <div className="moh-form-row">
                    <label className="moh-form-label">Matcher Regex</label>
                    <input className="moh-form-input" value={dfRegex} onChange={e => setDfRegex(e.target.value)} placeholder="traceID=(\w+)" style={{ fontFamily: 'monospace' }} />
                  </div>
                  <div className="moh-form-row">
                    <label className="moh-form-label">Link URL Template</label>
                    <input className="moh-form-input" value={dfUrl} onChange={e => setDfUrl(e.target.value)} placeholder="http://jaeger/trace/${__value.raw}" style={{ fontFamily: 'monospace' }} />
                  </div>
                  <div className="moh-form-row">
                    <label className="moh-form-label">Data Source</label>
                    <select className="moh-form-input" value={dfDs} onChange={e => setDfDs(e.target.value)}>
                      {['Jaeger','Tempo','Zipkin','Elasticsearch','Custom'].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Btn variant="primary" disabled={dfSaving || !dfName.trim() || !dfRegex.trim()} onClick={() => {
                      setDfSaving(true)
                      setTimeout(() => {
                        setDerivedFields(prev => [...(prev || []), { name: dfName, matcherRegex: dfRegex, url: dfUrl, datasource: dfDs }])
                        toast(`Derived field "${dfName}" added`, 'success')
                        setDfName(''); setDfRegex(''); setDfUrl(''); setDfOpen(false); setDfSaving(false)
                      }, 500)
                    }}>{dfSaving ? 'Saving…' : 'Add Field'}</Btn>
                    <Btn onClick={() => setDfOpen(false)}>Cancel</Btn>
                  </div>
                </div>
              )}
            </div>
          </EngineCard>
        )}
      </div>
    </PageSection>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   6. FLEET MANAGER — OCM live data + MOH branding
   ───────────────────────────────────────────────────────────────────────────── */
const ACS_URL = 'http://localhost:8081'

export function MultiClusterManager() {
  const [tab,       setTab]       = useState('overview')
  const [compact,   setCompact]   = useState(false)
  const [clusters,  setClusters]  = useState(null)
  const [sets,      setSets]      = useState(null)
  const [places,    setPlaces]    = useState(null)
  const [works,     setWorks]     = useState(null)
  const [mwrs,      setMwrs]      = useState(null)
  const [selected,  setSelected]  = useState(null)
  const [toasts,    setToasts]    = useState([])

  const toast = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  /* All fleet data comes from MOH's own backend — no external dependency */
  useEffect(() => {
    api('/ocm/clusters').then(setClusters).catch(() => {})
  }, [])

  useEffect(() => {
    if (tab === 'sets'     && !sets)   api('/ocm/clustersets').then(setSets).catch(() => {})
    if (tab === 'places'   && !places) api('/ocm/placements').then(setPlaces).catch(() => {})
    if (tab === 'works'    && !works)  api('/ocm/manifestworks').then(setWorks).catch(() => {})
    if (tab === 'mwrs'     && !mwrs)   api('/ocm/manifestworkreplicasets').then(setMwrs).catch(() => {})
  }, [tab])

  const onlineClusters  = clusters ? clusters.filter(c => c.status === 'Online').length  : 0
  const offlineClusters = clusters ? clusters.filter(c => c.status !== 'Online').length  : 0

  /* Parse add-ons from cluster labels */
  const getAddons = (c) => Object.entries(c.labels || {})
    .filter(([k]) => k.startsWith('feature.open-cluster-management.io/addon-'))
    .map(([k, v]) => ({ name: k.replace('feature.open-cluster-management.io/addon-', ''), status: v }))

  /* Condition helper */
  const condStatus = (conditions = [], type) => {
    const c = conditions.find(x => x.type === type)
    return c?.status === 'True'
  }

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <EngineHeader
        title="Meghadoot Fleet"
        blurb="Multi-cluster management — cluster fleet, cluster sets, placement policies, manifest works, and workload distribution across all managed clusters."
        liveUrl="http://localhost:8082/overview"
        liveName="Meghadoot Fleet"
        liveColor="#009596"
        liveLetterIcon="M"
        compact={compact}
        onCompact={() => setCompact(v => !v)}
      />
      <Toasts items={toasts} />

      {/* ── Compact tile view ── */}
      {compact && (
        <div style={{ padding: '0 24px 20px', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {[
            { label: 'Clusters',   value: clusters?.length ?? '—', sub: `${onlineClusters} online`,  accent: '#009596' },
            { label: 'Online',     value: onlineClusters,           sub: 'available',                 accent: '#22d3ee' },
            { label: 'Offline',    value: offlineClusters,          sub: 'unreachable',               accent: offlineClusters > 0 ? '#f43f5e' : '#22d3ee' },
            { label: 'Cluster Sets', value: sets?.length ?? '—',   sub: 'defined',                   accent: '#a78bfa' },
          ].map(k => (
            <div key={k.label} className="moh-engine-card moh-metric-hover" style={{ padding: '12px 18px', minWidth: 120, flex: 1 }}>
              <div style={{ fontSize: '0.65em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{k.label}</div>
              <div style={{ fontSize: '1.8em', fontWeight: 800, color: k.accent, lineHeight: 1.1 }}>{k.value}</div>
              <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)' }}>{k.sub}</div>
            </div>
          ))}
        </div>
      )}

      {!compact && (
      <div className="moh-engine-body">
        <TabBar
          tabs={[
            ['overview', 'Overview'],
            ['clusters', 'Clusters', clusters ? `${onlineClusters}/${clusters.length}` : undefined],
            ['sets',     'Cluster Sets'],
            ['places',   'Placements'],
            ['works',    'Manifest Works'],
            ['mwrs',     'Work ReplicaSets'],
          ]}
          active={tab} onChange={setTab}
        />

        {/* ══════════ OVERVIEW ══════════ */}
        {tab === 'overview' && (
          <>
            {!clusters ? <Loading /> : (
              <>
                <Grid hasGutter style={{ marginBottom: 18 }}>
                  {[
                    { label: 'Total Clusters',  value: clusters.length,   accent: '#009596' },
                    { label: 'Online',          value: onlineClusters,    accent: '#22d3ee' },
                    { label: 'Offline',         value: offlineClusters,   accent: offlineClusters > 0 ? '#f43f5e' : '#22d3ee' },
                    { label: 'Hub Accepted',    value: clusters.filter(c => c.hubAccepted).length, accent: '#a78bfa' },
                  ].map(k => (
                    <GridItem md={3} key={k.label}>
                      <EngineCard>
                        <div style={{ fontSize: '0.65em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 4 }}>{k.label}</div>
                        <div style={{ fontSize: '2.2em', fontWeight: 800, color: k.accent, lineHeight: 1 }}>{k.value}</div>
                      </EngineCard>
                    </GridItem>
                  ))}
                </Grid>

                <Grid hasGutter>
                  <GridItem md={8}>
                    <EngineCard>
                      <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Managed Cluster Fleet</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {clusters.map(c => {
                          const online = c.status === 'Online'
                          const addons = getAddons(c)
                          return (
                            <div key={c.id} onClick={() => setSelected(selected?.id === c.id ? null : c)}
                              style={{ padding: '14px 18px', borderRadius: 12, background: 'var(--moh-surface-2)', border: `1px solid ${online ? 'rgba(0,149,150,0.30)' : 'rgba(244,63,94,0.30)'}`, cursor: 'pointer', transition: 'border-color 0.15s, background 0.15s' }}
                              onMouseEnter={e => e.currentTarget.style.background = 'var(--moh-surface)'}
                              onMouseLeave={e => e.currentTarget.style.background = 'var(--moh-surface-2)'}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                                <div>
                                  <div style={{ fontWeight: 800, color: 'var(--moh-text-heading)', fontSize: '0.95em', marginBottom: 3 }}>{c.name}</div>
                                  <div style={{ display: 'flex', gap: 10, fontSize: '0.78em', flexWrap: 'wrap' }}>
                                    <Label isCompact color={online ? 'cyan' : 'red'}>{c.status}</Label>
                                    <Label isCompact color="blue">OCP {c.version}</Label>
                                    <span style={{ color: 'var(--moh-text-muted)' }}>{c.labels?.vendor || 'OCP'} · {c.labels?.region || '—'} · {c.labels?.env || '—'}</span>
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: 14, fontSize: '0.78em', color: 'var(--moh-text-muted)', flexWrap: 'wrap' }}>
                                  <span>CPU: <b style={{ color: '#22d3ee' }}>{c.allocatable?.cpu || '—'}</b> / {c.capacity?.cpu || '—'}</span>
                                  <span>Mem: <b style={{ color: '#38bdf8' }}>{c.allocatable?.memory || '—'}</b> / {c.capacity?.memory || '—'}</span>
                                </div>
                              </div>
                              {addons.length > 0 && (
                                <div style={{ display: 'flex', gap: 5, marginTop: 10, flexWrap: 'wrap' }}>
                                  {addons.map(ad => (
                                    <span key={ad.name} style={{ padding: '1px 8px', borderRadius: 10, fontSize: '0.68em', fontWeight: 600, background: ad.status === 'available' ? 'rgba(0,149,150,0.15)' : 'rgba(244,63,94,0.12)', color: ad.status === 'available' ? '#22d3ee' : '#fb7185', border: `1px solid ${ad.status === 'available' ? '#22d3ee33' : '#f43f5e33'}` }}>{ad.name}</span>
                                  ))}
                                </div>
                              )}
                              {/* Cluster claims */}
                              {(c.clusterClaims || []).length > 0 && (
                                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                                  {c.clusterClaims.map(cc => (
                                    <span key={cc.name} style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)' }}>
                                      <span style={{ opacity: 0.6 }}>{cc.name.split('.').pop()}:</span> <code style={{ color: 'var(--moh-text-code)' }}>{cc.value}</code>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </EngineCard>
                  </GridItem>

                  {/* Cluster detail side panel */}
                  <GridItem md={4}>
                    {selected ? (
                      <EngineCard>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                          <div className="moh-engine-heading" style={{ marginBottom: 0 }}>{selected.name}</div>
                          <Btn sm onClick={() => setSelected(null)}>✕</Btn>
                        </div>
                        {/* Conditions */}
                        <div style={{ marginBottom: 14 }}>
                          <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Conditions</div>
                          {(selected.conditions || []).map((cond, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', borderRadius: 6, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', marginBottom: 6, fontSize: '0.78em' }}>
                              <span style={{ color: 'var(--moh-text)', fontWeight: 600 }}>{cond.type}</span>
                              <span style={{ color: cond.status === 'True' ? '#22d3ee' : '#f43f5e', fontWeight: 700 }}>{cond.status === 'True' ? '✓' : '✗'}</span>
                            </div>
                          ))}
                        </div>
                        {/* Client config */}
                        {(selected.managedClusterClientConfigs || []).length > 0 && (
                          <div style={{ marginBottom: 14 }}>
                            <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>API Server</div>
                            {selected.managedClusterClientConfigs.map((cfg, i) => (
                              <div key={i} style={{ padding: '6px 10px', borderRadius: 6, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                                <code style={{ fontSize: '0.75em', color: 'var(--moh-text-code)', wordBreak: 'break-all' }}>{cfg.url}</code>
                              </div>
                            ))}
                          </div>
                        )}
                        {/* Resources */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          {[
                            ['CPU Cap.', selected.capacity?.cpu],
                            ['CPU Alloc.', selected.allocatable?.cpu],
                            ['Mem Cap.', selected.capacity?.memory],
                            ['Mem Alloc.', selected.allocatable?.memory],
                          ].map(([lbl, val]) => (
                            <div key={lbl} style={{ padding: '8px 10px', borderRadius: 7, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', textAlign: 'center' }}>
                              <div style={{ fontSize: '0.65em', color: 'var(--moh-text-muted)', marginBottom: 2 }}>{lbl}</div>
                              <div style={{ fontWeight: 800, color: '#22d3ee' }}>{val || '—'}</div>
                            </div>
                          ))}
                        </div>
                        {/* Labels */}
                        <div style={{ marginTop: 14 }}>
                          <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Labels</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {Object.entries(selected.labels || {}).filter(([k]) => !k.startsWith('feature.')).map(([k, v]) => (
                              <span key={k} style={{ fontSize: '0.68em', padding: '2px 7px', borderRadius: 8, background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)', color: '#c4b5fd' }}>{k.split('/').pop()}={v}</span>
                            ))}
                          </div>
                        </div>
                      </EngineCard>
                    ) : (
                      <EngineCard>
                        <div className="moh-engine-heading" style={{ marginBottom: 10 }}>Fleet Overview</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.82em' }}>
                          <div style={{ padding: '8px 12px', borderRadius: 7, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                            <div style={{ color: 'var(--moh-text-muted)', fontSize: '0.7em', marginBottom: 2 }}>ENGINE</div>
                            <span style={{ color: '#009596', fontWeight: 700, fontSize: '0.9em' }}>Meghadoot Fleet</span>
                          </div>
                          <div style={{ padding: '8px 12px', borderRadius: 7, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                            <div style={{ color: 'var(--moh-text-muted)', fontSize: '0.7em', marginBottom: 2 }}>TOTAL MANAGED CLUSTERS</div>
                            <span style={{ fontWeight: 800, color: '#009596', fontSize: '1.4em' }}>{clusters?.length ?? '—'}</span>
                          </div>
                          <p style={{ color: 'var(--moh-text-muted)', fontSize: '0.8em', margin: '4px 0 0' }}>Click a cluster card to view its detail.</p>
                        </div>
                      </EngineCard>
                    )}
                  </GridItem>
                </Grid>
              </>
            )}
          </>
        )}

        {/* ══════════ CLUSTERS (full table) ══════════ */}
        {tab === 'clusters' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 14 }}>All Managed Clusters</div>
            {!clusters ? <Loading /> : (
              <Table cols={['Name', 'Status', 'Version', 'Hub Accepted', 'Platform', 'Region', 'CPU', 'Memory', 'Add-ons']}
                rows={clusters.map(c => {
                  const addons = getAddons(c)
                  const platform = c.clusterClaims?.find(cc => cc.name === 'platform.open-cluster-management.io')?.value || c.labels?.vendor || '—'
                  return (
                    <TR key={c.id} cells={[
                      <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{c.name}</span>,
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: c.status === 'Online' ? '#22d3ee' : '#f43f5e', display: 'inline-block', boxShadow: `0 0 6px ${c.status === 'Online' ? '#22d3ee' : '#f43f5e'}` }} />
                        <span style={{ color: c.status === 'Online' ? '#22d3ee' : '#f43f5e', fontWeight: 700 }}>{c.status}</span>
                      </span>,
                      <Label isCompact color="blue">{c.version}</Label>,
                      <span style={{ color: c.hubAccepted ? '#22d3ee' : '#f43f5e', fontWeight: 700 }}>{c.hubAccepted ? '✓' : '✗'}</span>,
                      <Label isCompact color="purple">{platform}</Label>,
                      <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.8em' }}>{c.labels?.region || '—'}</span>,
                      <span style={{ fontSize: '0.8em' }}><b style={{ color: '#22d3ee' }}>{c.allocatable?.cpu}</b>/{c.capacity?.cpu}</span>,
                      <span style={{ fontSize: '0.8em' }}><b style={{ color: '#38bdf8' }}>{c.allocatable?.memory}</b>/{c.capacity?.memory}</span>,
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {addons.map(ad => <Label key={ad.name} isCompact color={ad.status === 'available' ? 'cyan' : 'red'}>{ad.name}</Label>)}
                        {addons.length === 0 && <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.75em' }}>none</span>}
                      </div>,
                    ]} />
                  )
                })}
              />
            )}
          </EngineCard>
        )}

        {/* ══════════ CLUSTER SETS ══════════ */}
        {tab === 'sets' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Cluster Sets</div>
            {!sets ? <Loading /> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {sets.map(s => {
                  const cond = (s.status?.conditions || []).find(c => c.type === 'ClusterSetEmpty')
                  const empty = cond?.status === 'True'
                  return (
                    <div key={s.id} style={{ padding: '16px 20px', borderRadius: 12, background: 'var(--moh-surface-2)', border: `1px solid ${empty ? 'rgba(244,63,94,0.25)' : 'rgba(0,149,150,0.25)'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <span style={{ fontWeight: 800, color: 'var(--moh-text-heading)' }}>{s.name}</span>
                          <Label isCompact color={empty ? 'red' : 'cyan'}>{empty ? 'Empty' : 'Has Clusters'}</Label>
                          <Label isCompact color="blue">{s.spec?.clusterSelector?.selectorType || 'LabelSelector'}</Label>
                        </div>
                        <span style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>Created: {s.creationTimestamp?.slice(0, 10)}</span>
                      </div>
                      {cond && <p style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)', margin: 0 }}>{cond.message}</p>}
                      <div style={{ marginTop: 10 }}>
                        
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </EngineCard>
        )}

        {/* ══════════ PLACEMENTS ══════════ */}
        {tab === 'places' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Placement Policies</div>
            {!places ? <Loading /> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {places.map(p => (
                  <div key={p.id} style={{ padding: '16px 20px', borderRadius: 12, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                      <div>
                        <span style={{ fontWeight: 800, color: 'var(--moh-text-heading)' }}>{p.name}</span>
                        <span style={{ marginLeft: 10, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>ns: <code style={{ color: 'var(--moh-text-code)' }}>{p.namespace}</code></span>
                      </div>
                      <div style={{ display: 'flex', gap: 10, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>
                        <span>ClusterSets: <b style={{ color: '#22d3ee' }}>{(p.clusterSets || []).join(', ')}</b></span>
                        <span>Selected: <b style={{ color: '#009596' }}>{p.numberOfSelectedClusters}/{p.numberOfClusters}</b></span>
                      </div>
                    </div>
                    {/* Predicates */}
                    {(p.predicates || []).map((pred, i) => {
                      const cs = pred.requiredClusterSelector
                      const claims = cs?.claimSelector?.matchExpressions || []
                      const labels = cs?.labelSelector?.matchLabels || {}
                      return (
                        <div key={i} style={{ marginBottom: 8 }}>
                          {claims.map((cl, j) => (
                            <div key={j} style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)', marginBottom: 3 }}>
                              Claim: <code style={{ color: '#f59e0b' }}>{cl.key}</code> <code>{cl.operator}</code> <code style={{ color: '#22d3ee' }}>[{cl.values?.join(', ')}]</code>
                            </div>
                          ))}
                          {Object.entries(labels).map(([k, v]) => (
                            <div key={k} style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)', marginBottom: 3 }}>
                              Label: <code style={{ color: '#a78bfa' }}>{k}</code>=<code style={{ color: '#22d3ee' }}>{v}</code>
                            </div>
                          ))}
                        </div>
                      )
                    })}
                    {/* Decision groups */}
                    {(p.decisionGroups || []).map((dg, i) => (
                      <div key={i} style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                        {(dg.decisions || []).map(d => <Label key={d} isCompact color="cyan">{d}</Label>)}
                      </div>
                    ))}
                    <div style={{ marginTop: 10 }}>
                      
                    </div>
                  </div>
                ))}
              </div>
            )}
          </EngineCard>
        )}

        {/* ══════════ MANIFEST WORKS ══════════ */}
        {tab === 'works' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Manifest Works</div>
            {!works ? <Loading /> : (
              <Table cols={['Name', 'Namespace', 'Applied', 'Available', 'Resources', 'Created']}
                rows={works.map(w => {
                  const applied   = condStatus(w.conditions, 'Applied')
                  const available = condStatus(w.conditions, 'Available')
                  const manifests = w.resourceStatus?.manifests || []
                  return (
                    <TR key={w.id} cells={[
                      <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{w.name}</span>,
                      <code style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{w.namespace}</code>,
                      <span style={{ color: applied ? '#22d3ee' : '#f43f5e', fontWeight: 700 }}>{applied ? '✓ Applied' : '✗ Pending'}</span>,
                      <span style={{ color: available ? '#22d3ee' : '#f59e0b', fontWeight: 700 }}>{available ? '✓ Available' : '⏳ Progressing'}</span>,
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {manifests.map((m, i) => (
                          <span key={i} style={{ fontSize: '0.68em', padding: '1px 7px', borderRadius: 8, background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)', color: '#c4b5fd' }}>
                            {m.resourceMeta?.kind}/{m.resourceMeta?.name}
                          </span>
                        ))}
                      </div>,
                      <span style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>{w.creationTimestamp?.slice(0, 10)}</span>,
                    ]} />
                  )
                })}
              />
            )}
          </EngineCard>
        )}

        {/* ══════════ MANIFEST WORK REPLICA SETS ══════════ */}
        {tab === 'mwrs' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Manifest Work ReplicaSets</div>
            {!mwrs ? <Loading /> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {mwrs.map(m => {
                  const placed    = condStatus(m.conditions, 'PlacementVerified')
                  const applied   = condStatus(m.conditions, 'ManifestworkApplied')
                  const s         = m.summary || {}
                  return (
                    <div key={m.id} style={{ padding: '16px 20px', borderRadius: 12, background: 'var(--moh-surface-2)', border: `1px solid ${applied ? 'rgba(0,149,150,0.25)' : 'rgba(245,158,11,0.3)'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                        <div>
                          <span style={{ fontWeight: 800, color: 'var(--moh-text-heading)', fontSize: '0.95em' }}>{m.name}</span>
                          <span style={{ marginLeft: 8, fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>ns: <code>{m.namespace}</code></span>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <Label isCompact color={placed ? 'cyan' : 'orange'}>{placed ? '✓ Placement OK' : '⚠ Unplaced'}</Label>
                          <Label isCompact color={applied ? 'green' : 'gold'}>{applied ? '✓ All Applied' : '⏳ Pending'}</Label>
                        </div>
                      </div>
                      {/* Summary bars */}
                      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: '0.82em', marginBottom: 10 }}>
                        {[
                          ['Total', s.total, '#a78bfa'],
                          ['Applied', s.applied, '#22d3ee'],
                          ['Available', s.available, '#009596'],
                          ['Progressing', s.progressing, '#f59e0b'],
                          ['Degraded', s.degraded, '#f43f5e'],
                        ].map(([lbl, val, col]) => (
                          <div key={lbl} style={{ textAlign: 'center' }}>
                            <div style={{ fontWeight: 800, color: col, fontSize: '1.2em' }}>{val ?? 0}</div>
                            <div style={{ color: 'var(--moh-text-muted)', fontSize: '0.8em' }}>{lbl}</div>
                          </div>
                        ))}
                      </div>
                      {/* Placement refs */}
                      {(m.placementRefs || []).map((pr, i) => (
                        <div key={i} style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)', marginBottom: 4 }}>
                          Placement: <code style={{ color: '#009596' }}>{pr.name}</code> · Rollout: <code style={{ color: '#a78bfa' }}>{pr.rolloutStrategyType}</code>
                        </div>
                      ))}
                      <div style={{ marginTop: 10 }}>
                        
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </EngineCard>
        )}
      </div>
      )}
    </PageSection>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   7. CLUSTER SECURITY — Full ACS v4.11 feature parity
   ───────────────────────────────────────────────────────────────────────────── */

/* Shared sub-tab bar */
function SubTabBar({ tabs, active, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
      {tabs.map(([k, label]) => (
        <button key={k} onClick={() => onChange(k)} style={{
          padding: '4px 13px', borderRadius: 20, fontSize: '0.78em', fontWeight: 600, cursor: 'pointer',
          border: active === k ? '1px solid rgba(124,58,237,0.6)' : '1px solid var(--moh-border)',
          background: active === k ? 'rgba(124,58,237,0.20)' : 'transparent',
          color: active === k ? '#c4b5fd' : 'var(--moh-text-muted)',
        }}>{label}</button>
      ))}
    </div>
  )
}

/* Severity badge with CVSS colouring too */
const CVSS_COL = v => v >= 9 ? '#f43f5e' : v >= 7 ? '#f97316' : v >= 4 ? '#f59e0b' : '#22d3ee'
const RISK_COL = r => ({ Critical: '#f43f5e', High: '#f97316', Medium: '#f59e0b', Low: '#22d3ee' })[r] || '#a78bfa'

/* Risk score bar */
function RiskBar({ score, max = 10 }) {
  const pct = (score / max) * 100
  const col = score >= 7 ? '#f43f5e' : score >= 5 ? '#f59e0b' : '#22d3ee'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, background: 'rgba(139,92,246,0.12)', borderRadius: 3 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: col, borderRadius: 3, transition: 'width 0.5s' }} />
      </div>
      <span style={{ fontSize: '0.82em', color: col, minWidth: 28, fontWeight: 700 }}>{score.toFixed(1)}</span>
    </div>
  )
}

export function ClusterSecurity() {
  const [tab,         setTab]         = useState('dashboard')
  const [compact,     setCompact]     = useState(false)
  const [dashboard,   setDashboard]   = useState(null)
  const [violations,  setViolations]  = useState(null)
  const [policies,    setPolicies]    = useState(null)
  const [risk,        setRisk]        = useState(null)
  const [netpol,      setNetpol]      = useState(null)
  const [compliance,  setCompliance]  = useState(null)
  const [vulnTab,     setVulnTab]     = useState('workload')
  const [wCves,       setWCves]       = useState(null)
  const [pCves,       setPCves]       = useState(null)
  const [nCves,       setNCves]       = useState(null)
  const [images,      setImages]      = useState(null)
  const [exceptions,  setExceptions]  = useState(null)
  const [config,      setConfig]      = useState(null)
  const [configTab,   setConfigTab]   = useState('namespaces')
  const [rbac,        setRbac]        = useState(null)
  const [rbacTab,     setRbacTab]     = useState('roles')
  const [integrations,setIntegrations]= useState(null)
  const [collections, setCollections] = useState(null)
  const [health,      setHealth]      = useState(null)
  const [toasts,      setToasts]      = useState([])

  const toast = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  useEffect(() => {
    if (tab === 'dashboard'   && !dashboard)    api('/acs/dashboard').then(setDashboard).catch(() => {})
    if (tab === 'violations'  && !violations)   api('/acs/violations').then(setViolations).catch(() => {})
    if (tab === 'policies'    && !policies)     api('/acs/policies').then(setPolicies).catch(() => {})
    if (tab === 'risk'        && !risk)         api('/acs/risk').then(setRisk).catch(() => {})
    if (tab === 'network'     && !netpol)       api('/acs/network-policies').then(setNetpol).catch(() => {})
    if (tab === 'compliance'  && !compliance)   api('/acs/compliance').then(setCompliance).catch(() => {})
    if (tab === 'config'      && !config)       api('/acs/config').then(setConfig).catch(() => {})
    if (tab === 'rbac'        && !rbac)         api('/acs/rbac').then(setRbac).catch(() => {})
    if (tab === 'integrations'&& !integrations) api('/acs/integrations').then(setIntegrations).catch(() => {})
    if (tab === 'collections' && !collections)  api('/acs/collections').then(setCollections).catch(() => {})
    if (tab === 'health'      && !health)       api('/acs/system-health').then(setHealth).catch(() => {})
  }, [tab])

  useEffect(() => {
    if (tab === 'vulnmgmt') {
      if (vulnTab === 'workload'   && !wCves)      api('/acs/workload-cves').then(setWCves).catch(() => {})
      if (vulnTab === 'platform'   && !pCves)      api('/acs/platform-cves').then(setPCves).catch(() => {})
      if (vulnTab === 'node'       && !nCves)      api('/acs/node-cves').then(setNCves).catch(() => {})
      if (vulnTab === 'images'     && !images)     api('/acs/images').then(setImages).catch(() => {})
      if (vulnTab === 'exceptions' && !exceptions) api('/acs/exceptions').then(setExceptions).catch(() => {})
    }
  }, [tab, vulnTab])

  const resolveViolation = async (id) => {
    await post(`/acs/violations/${id}/resolve`, {})
    toast(`Violation ${id} resolved`, 'success')
    setViolations(null)
  }

  const togglePolicy = async (name, enabled) => {
    await post(`/acs/policies/${name}/toggle`, { enabled: !enabled })
    toast(`Policy "${name}" ${enabled ? 'disabled' : 'enabled'}`, 'success')
    setPolicies(null)
  }

  const approveException = async (id) => {
    await post(`/acs/exceptions/${id}/approve`, {})
    toast(`Exception ${id} approved`, 'success')
    setExceptions(null)
  }

  const denyException = async (id) => {
    await post(`/acs/exceptions/${id}/deny`, {})
    toast(`Exception ${id} denied`, 'warn')
    setExceptions(null)
  }

  const violCritical = violations ? violations.filter(v => v.severity === 'Critical').length : 0

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <EngineHeader
        title="Meghadoot Shield"
        blurb="Cluster security — violations, risk scoring, network graph, CVE management, compliance frameworks, RBAC, and integrations across your managed clusters."
        liveUrl="http://localhost:8081/main/dashboard"
        liveName="Meghadoot Shield"
        liveColor="#7c3aed"
        liveLetterIcon="M"
        compact={compact}
        onCompact={() => setCompact(v => !v)}
      />
      <Toasts items={toasts} />

      {/* ── Compact tile view ── */}
      {compact && dashboard && (
        <div style={{ padding: '0 24px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {[
              { label: 'Violations',      value: dashboard.totalViolations, sub: `${dashboard.criticalViolations} critical`, accent: '#f43f5e' },
              { label: 'Images Scanned',  value: dashboard.totalImages,     sub: `${dashboard.imagesCritical} w/ critical CVE`, accent: '#22d3ee' },
              { label: 'Active Policies', value: dashboard.activePolicies,  sub: 'enforced', accent: '#a78bfa' },
              { label: 'Clusters',        value: dashboard.clustersSecured, sub: 'secured',  accent: '#38bdf8' },
            ].map(k => (
              <div key={k.label} className="moh-engine-card moh-metric-hover" style={{ padding: '12px 18px', minWidth: 130, flex: 1 }}>
                <div style={{ fontSize: '0.65em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{k.label}</div>
                <div style={{ fontSize: '1.8em', fontWeight: 800, color: k.accent, lineHeight: 1.1 }}>{k.value}</div>
                <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)' }}>{k.sub}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {(dashboard.recentViolations || []).slice(0, 3).map((v, i) => (
              <div key={i} style={{ flex: 1, minWidth: 200, padding: '10px 14px', borderRadius: 9, background: 'var(--moh-surface)', border: `1px solid ${SEV_COLOR[v.severity]}33`, borderLeft: `3px solid ${SEV_COLOR[v.severity]}` }}>
                <div style={{ fontWeight: 700, fontSize: '0.8em', color: 'var(--moh-text-heading)' }}>{v.policy}</div>
                <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', marginTop: 3 }}>{v.namespace} · {v.time}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!compact && (
      <div className="moh-engine-body">
        <TabBar
          tabs={[
            ['dashboard',    'Dashboard'],
            ['violations',   'Violations', violations ? `${violCritical} crit` : undefined],
            ['risk',         'Risk'],
            ['network',      'Network'],
            ['vulnmgmt',     'Vuln Mgmt'],
            ['compliance',   'Compliance'],
            ['config',       'Config Mgmt'],
            ['rbac',         'Access Control'],
            ['integrations', 'Integrations'],
            ['collections',  'Collections'],
            ['health',       'System Health'],
          ]}
          active={tab} onChange={setTab}
        />

        {/* ══════════════════════ DASHBOARD ══════════════════════ */}
        {tab === 'dashboard' && (
          <>
            {!dashboard ? <Loading /> : (
              <>
                {/* KPI row */}
                <Grid hasGutter style={{ marginBottom: 18 }}>
                  {[
                    { label: 'Total Violations', value: dashboard.totalViolations, accent: '#f43f5e', sub: `${dashboard.criticalViolations} critical` },
                    { label: 'Images Scanned',   value: dashboard.totalImages,     accent: '#22d3ee', sub: `${dashboard.imagesCritical} with critical CVEs` },
                    { label: 'Active Policies',  value: dashboard.activePolicies,  accent: '#a78bfa', sub: 'enforcement enabled' },
                    { label: 'Clusters Secured', value: dashboard.clustersSecured, accent: '#38bdf8', sub: `${dashboard.deployments} deployments` },
                  ].map(k => (
                    <GridItem md={3} key={k.label}>
                      <EngineCard>
                        <div style={{ fontSize: '0.68em', textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--moh-text-muted)', marginBottom: 4 }}>{k.label}</div>
                        <div style={{ fontSize: '2em', fontWeight: 800, color: k.accent, lineHeight: 1 }}>{k.value}</div>
                        <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', marginTop: 3 }}>{k.sub}</div>
                      </EngineCard>
                    </GridItem>
                  ))}
                </Grid>

                <Grid hasGutter>
                  {/* Violations by group */}
                  <GridItem md={7}>
                    <EngineCard>
                      <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Violations by Policy Group</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {dashboard.byGroup.map((g, i) => {
                          const total = g.critical + g.high + g.medium + g.low
                          const maxW = Math.max(...dashboard.byGroup.map(x => x.critical + x.high + x.medium + x.low)) || 1
                          return (
                            <div key={i}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                <span style={{ fontSize: '0.82em', color: 'var(--moh-text)' }}>{g.group}</span>
                                <div style={{ display: 'flex', gap: 10, fontSize: '0.72em' }}>
                                  {g.critical > 0 && <span style={{ color: '#f43f5e', fontWeight: 700 }}>{g.critical} crit</span>}
                                  {g.high    > 0 && <span style={{ color: '#f97316' }}>{g.high} high</span>}
                                  {g.medium  > 0 && <span style={{ color: '#f59e0b' }}>{g.medium} med</span>}
                                  {g.low     > 0 && <span style={{ color: '#22d3ee' }}>{g.low} low</span>}
                                </div>
                              </div>
                              {/* stacked bar */}
                              <div style={{ height: 8, borderRadius: 4, overflow: 'hidden', display: 'flex', background: 'rgba(139,92,246,0.08)' }}>
                                {[['critical','#f43f5e'], ['high','#f97316'], ['medium','#f59e0b'], ['low','#22d3ee']].map(([k, col]) =>
                                  g[k] > 0 ? <div key={k} style={{ width: `${(g[k] / maxW) * 100}%`, background: col, transition: 'width 0.5s' }} /> : null
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </EngineCard>
                  </GridItem>

                  {/* Recent violations */}
                  <GridItem md={5}>
                    <EngineCard>
                      <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Recent Violations</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {dashboard.recentViolations.map((v, i) => (
                          <div key={i} style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--moh-surface-2)', border: `1px solid ${SEV_COLOR[v.severity]}33`, borderLeft: `3px solid ${SEV_COLOR[v.severity]}` }}>
                            <div style={{ fontWeight: 700, fontSize: '0.82em', color: 'var(--moh-text-heading)' }}>{v.policy}</div>
                            <div style={{ display: 'flex', gap: 10, marginTop: 4, fontSize: '0.72em', color: 'var(--moh-text-muted)', flexWrap: 'wrap' }}>
                              <SeverityBadge sev={v.severity} />
                              <code>{v.namespace}</code>
                              <span>{v.time}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </EngineCard>
                  </GridItem>
                </Grid>
              </>
            )}
          </>
        )}

        {/* ══════════════════════ VIOLATIONS ══════════════════════ */}
        {tab === 'violations' && (
          <EngineCard>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div className="moh-engine-heading">Active Policy Violations</div>
              <Btn sm onClick={() => { setViolations(null); api('/acs/violations').then(setViolations).catch(() => {}) }}>↻ Refresh</Btn>
            </div>
            {!violations ? <Loading /> : (
              <Table cols={['Policy', 'Severity', 'Deployment', 'Namespace', 'Cluster', 'Time', '']}
                rows={violations.map(v => (
                  <TR key={v.id} cells={[
                    <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{v.policy}</span>,
                    <SeverityBadge sev={v.severity} />,
                    <code style={{ fontSize: '0.8em', color: 'var(--moh-text-code)' }}>{v.description?.split(' ')[1] || '—'}</code>,
                    <code style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)' }}>{v.namespace}</code>,
                    <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>prod-cluster-delhi</span>,
                    <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{v.time}</span>,
                  ]} actions={
                    <Btn sm variant="primary" onClick={() => resolveViolation(v.id)}><CheckIcon /> Resolve</Btn>
                  } />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ══════════════════════ RISK ══════════════════════ */}
        {tab === 'risk' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Deployment Risk Ranking</div>
            {!risk ? <Loading /> : (
              <Table cols={['Priority', 'Deployment', 'Namespace', 'Cluster', 'Risk Score', 'Risk Indicators']}
                rows={risk.map((r, i) => (
                  <TR key={i} cells={[
                    <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: '0.72em', fontWeight: 700, background: RISK_COL(r.priority) + '22', color: RISK_COL(r.priority), border: `1px solid ${RISK_COL(r.priority)}44` }}>{r.priority}</span>,
                    <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{r.deployment}</span>,
                    <code style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)' }}>{r.namespace}</code>,
                    <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{r.cluster}</span>,
                    <div style={{ minWidth: 120 }}><RiskBar score={r.riskScore} /></div>,
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {r.indicators.map((ind, j) => (
                        <span key={j} style={{ padding: '1px 7px', borderRadius: 8, fontSize: '0.68em', background: 'rgba(244,63,94,0.10)', color: '#fb7185', border: '1px solid rgba(244,63,94,0.25)' }}>{ind}</span>
                      ))}
                      {r.indicators.length === 0 && <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.78em' }}>None</span>}
                    </div>,
                  ]} />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ══════════════════════ NETWORK ══════════════════════ */}
        {tab === 'network' && (
          <>
            {!netpol ? <Loading /> : (
              <>
                <EngineCard style={{ marginBottom: 16 }}>
                  <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Network Flow Graph</div>
                  <svg viewBox="0 0 460 240" width="100%" style={{ maxHeight: 240 }}>
                    {/* Grid lines */}
                    {[60, 120, 180].map(y => <line key={y} x1="0" y1={y} x2="460" y2={y} stroke="rgba(139,92,246,0.06)" strokeWidth="1" />)}
                    {netpol.edges.map((e, i) => {
                      const f = netpol.nodes.find(n => n.id === e.from)
                      const t = netpol.nodes.find(n => n.id === e.to)
                      if (!f || !t) return null
                      const col = e.policy === 'allowed' ? '#22d3ee' : '#f43f5e'
                      const mx = (f.x + t.x) / 2, my = (f.y + t.y) / 2
                      return (
                        <g key={i}>
                          <line x1={f.x} y1={f.y} x2={t.x} y2={t.y} stroke={col} strokeWidth="1.5"
                            strokeDasharray={e.policy === 'blocked' ? '6,4' : null} opacity="0.75" />
                          <circle cx={mx} cy={my} r="10" fill="rgba(6,4,22,0.85)" stroke={col + '55'} strokeWidth="1" />
                          <text x={mx} y={my + 4} textAnchor="middle" fill={col} fontSize="7" fontWeight="700">
                            {e.port}
                          </text>
                        </g>
                      )
                    })}
                    {netpol.nodes.map(n => {
                      const nsCol = { 'sbi-ingress': '#7c3aed', 'sbi-banking-prod': '#2563eb', 'sbi-payments': '#0891b2', 'sbi-data': '#059669', internet: '#6b7280' }[n.namespace] || '#a78bfa'
                      return (
                        <g key={n.id}>
                          <rect x={n.x - 40} y={n.y - 20} width="80" height="40" rx="8"
                            fill={nsCol + '22'} stroke={nsCol} strokeWidth="1.5" />
                          <text x={n.x} y={n.y - 4} textAnchor="middle" fill="var(--moh-text)" fontSize="9" fontWeight="700">{n.label}</text>
                          <text x={n.x} y={n.y + 10} textAnchor="middle" fill={nsCol} fontSize="7">{n.namespace}</text>
                        </g>
                      )
                    })}
                  </svg>
                  <div style={{ display: 'flex', gap: 20, marginTop: 10, fontSize: '0.78em', flexWrap: 'wrap' }}>
                    <span style={{ color: '#22d3ee' }}>─── Allowed flow</span>
                    <span style={{ color: '#f43f5e' }}>- - - Blocked flow</span>
                    <span style={{ color: 'var(--moh-text-muted)' }}>Port number shown on edge</span>
                  </div>
                </EngineCard>

                <Grid hasGutter>
                  <GridItem md={8}>
                    <EngineCard>
                      <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Network Policies</div>
                      <Table cols={['Name', 'Namespace', 'Pod Selector', 'Direction', 'Action']}
                        rows={netpol.networkPolicies.map((np, i) => (
                          <TR key={i} cells={[
                            <code style={{ fontSize: '0.82em', color: 'var(--moh-text-heading)' }}>{np.name}</code>,
                            <code style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{np.namespace}</code>,
                            <code style={{ fontSize: '0.75em', color: 'var(--moh-text-code)' }}>{np.podSelector}</code>,
                            <Label isCompact color={np.type === 'Ingress' ? 'blue' : 'purple'}>{np.type}</Label>,
                            <span style={{ color: np.action === 'Allow' ? '#22d3ee' : '#f43f5e', fontWeight: 700, fontSize: '0.82em' }}>{np.action}</span>,
                          ]} />
                        ))}
                      />
                    </EngineCard>
                  </GridItem>
                  <GridItem md={4}>
                    <EngineCard>
                      <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Listening Endpoints</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {netpol.listeningEndpoints.map((ep, i) => (
                          <div key={i} style={{ padding: '8px 12px', borderRadius: 7, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', fontSize: '0.78em' }}>
                            <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{ep.deployment}</div>
                            <div style={{ color: 'var(--moh-text-muted)', marginTop: 2 }}>
                              <code style={{ color: '#22d3ee' }}>{ep.protocol}:{ep.port}</code>
                              <span style={{ marginLeft: 8 }}>{ep.process}</span>
                              <span style={{ marginLeft: 8, opacity: 0.6 }}>{ep.namespace}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </EngineCard>
                  </GridItem>
                </Grid>
              </>
            )}
          </>
        )}

        {/* ══════════════════════ VULNERABILITY MANAGEMENT ══════════════════════ */}
        {tab === 'vulnmgmt' && (
          <>
            <SubTabBar
              tabs={[['workload','Workload CVEs'],['platform','Platform CVEs'],['node','Node CVEs'],['images','Image Scanner'],['exceptions','Exceptions']]}
              active={vulnTab} onChange={setVulnTab}
            />

            {/* Workload CVEs */}
            {vulnTab === 'workload' && (
              <EngineCard>
                <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Workload CVEs — Container Level</div>
                {!wCves ? <Loading /> : (
                  <Table cols={['CVE', 'CVSS', 'Component', 'Fixed In', 'Severity', 'Deployment', 'Namespace']}
                    rows={wCves.map((c, i) => (
                      <TR key={i} cells={[
                        <code style={{ fontSize: '0.8em', color: '#f59e0b', fontWeight: 700 }}>{c.cve}</code>,
                        <span style={{ color: CVSS_COL(c.cvss), fontWeight: 700 }}>{c.cvss}</span>,
                        <code style={{ fontSize: '0.75em', color: 'var(--moh-text-code)' }}>{c.component}</code>,
                        <code style={{ fontSize: '0.75em', color: '#22d3ee' }}>{c.fixedIn}</code>,
                        <SeverityBadge sev={c.severity} />,
                        <span style={{ fontSize: '0.8em', color: 'var(--moh-text)' }}>{c.deployment}</span>,
                        <code style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>{c.namespace}</code>,
                      ]} />
                    ))}
                  />
                )}
              </EngineCard>
            )}

            {/* Platform CVEs */}
            {vulnTab === 'platform' && (
              <EngineCard>
                <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Platform CVEs — OCP Components</div>
                {!pCves ? <Loading /> : (
                  <Table cols={['CVE', 'CVSS', 'Component', 'Fixed In', 'Severity', 'Clusters Affected', 'Description']}
                    rows={pCves.map((c, i) => (
                      <TR key={i} cells={[
                        <code style={{ fontSize: '0.8em', color: '#f59e0b', fontWeight: 700 }}>{c.cve}</code>,
                        <span style={{ color: CVSS_COL(c.cvss), fontWeight: 700 }}>{c.cvss}</span>,
                        <code style={{ fontSize: '0.75em', color: 'var(--moh-text-code)' }}>{c.component}</code>,
                        <code style={{ fontSize: '0.75em', color: '#22d3ee' }}>{c.fixedIn}</code>,
                        <SeverityBadge sev={c.severity} />,
                        <span style={{ color: '#f59e0b', fontWeight: 700 }}>{c.affectedClusters}</span>,
                        <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{c.description}</span>,
                      ]} />
                    ))}
                  />
                )}
              </EngineCard>
            )}

            {/* Node CVEs */}
            {vulnTab === 'node' && (
              <EngineCard>
                <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Node CVEs — RHCOS</div>
                {!nCves ? <Loading /> : (
                  <Table cols={['CVE', 'CVSS', 'Component', 'Fixed In', 'Severity', 'Nodes Affected', 'OS']}
                    rows={nCves.map((c, i) => (
                      <TR key={i} cells={[
                        <code style={{ fontSize: '0.8em', color: '#f59e0b', fontWeight: 700 }}>{c.cve}</code>,
                        <span style={{ color: CVSS_COL(c.cvss), fontWeight: 700 }}>{c.cvss}</span>,
                        <code style={{ fontSize: '0.75em', color: 'var(--moh-text-code)' }}>{c.component}</code>,
                        <code style={{ fontSize: '0.75em', color: '#22d3ee' }}>{c.fixedIn}</code>,
                        <SeverityBadge sev={c.severity} />,
                        <span style={{ color: '#f59e0b', fontWeight: 700 }}>{c.affectedNodes}</span>,
                        <Label isCompact color="blue">{c.operatingSystem}</Label>,
                      ]} />
                    ))}
                  />
                )}
              </EngineCard>
            )}

            {/* Image Scanner */}
            {vulnTab === 'images' && (
              <EngineCard>
                <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Image CVE Scanner</div>
                {!images ? <Loading /> : (
                  <Table cols={['Image', 'Max CVSS', 'Total CVEs', 'Fixable', 'Vulnerable Components']}
                    rows={images.map((img, i) => (
                      <TR key={i} cells={[
                        <code style={{ fontSize: '0.82em', color: 'var(--moh-text-heading)' }}>{img.name}</code>,
                        <span style={{ color: CVSS_COL(parseFloat(img.cvss)), fontWeight: 700 }}>{img.cvss}</span>,
                        <span>{img.totalCve}</span>,
                        <span style={{ color: img.fixable > 0 ? '#f59e0b' : '#22d3ee' }}>{img.fixable} fixable</span>,
                        <code style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{img.components}</code>,
                      ]} />
                    ))}
                  />
                )}
              </EngineCard>
            )}

            {/* Exception Management */}
            {vulnTab === 'exceptions' && (
              <EngineCard>
                <div className="moh-engine-heading" style={{ marginBottom: 12 }}>CVE Exception Requests</div>
                {!exceptions ? <Loading /> : (
                  <Table cols={['CVE', 'Type', 'Status', 'Scope', 'Requestor', 'Expires', 'Comment', '']}
                    rows={exceptions.map(e => {
                      const stCol = { Approved: '#22d3ee', Pending: '#f59e0b', Denied: '#f43f5e' }[e.status] || '#a78bfa'
                      return (
                        <TR key={e.id} cells={[
                          <code style={{ fontSize: '0.8em', color: '#f59e0b', fontWeight: 700 }}>{e.cve}</code>,
                          <Label isCompact color={e.type === 'Deferral' ? 'blue' : 'purple'}>{e.type}</Label>,
                          <span style={{ color: stCol, fontWeight: 700, fontSize: '0.82em' }}>{e.status}</span>,
                          <code style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>{e.scope}</code>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{e.requestor}</span>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{e.expires}</span>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)', maxWidth: 160, display: 'inline-block' }}>{e.comment}</span>,
                        ]} actions={e.status === 'Pending' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <Btn sm variant="primary" onClick={() => approveException(e.id)}>✓ Approve</Btn>
                            <Btn sm danger onClick={() => denyException(e.id)}>✕ Deny</Btn>
                          </div>
                        ) : null} />
                      )
                    })}
                  />
                )}
              </EngineCard>
            )}
          </>
        )}

        {/* ══════════════════════ COMPLIANCE ══════════════════════ */}
        {tab === 'compliance' && (
          <>
            {!compliance ? <Loading /> : (
              <>
                <Grid hasGutter style={{ marginBottom: 16 }}>
                  {[
                    { label: 'Overall Score', value: `${compliance.overall}%`, accent: compliance.overall >= 90 ? '#22d3ee' : '#f59e0b' },
                    { label: 'Frameworks',    value: compliance.categories.length, accent: '#a78bfa' },
                    { label: 'Controls Pass', value: compliance.categories.reduce((a, c) => a + c.passing, 0), accent: '#22d3ee' },
                    { label: 'Controls Fail', value: compliance.categories.reduce((a, c) => a + (c.controls - c.passing), 0), accent: '#f43f5e' },
                  ].map(k => (
                    <GridItem md={3} key={k.label}>
                      <EngineCard>
                        <div style={{ fontSize: '0.68em', textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--moh-text-muted)', marginBottom: 4 }}>{k.label}</div>
                        <div style={{ fontSize: '2em', fontWeight: 800, color: k.accent, lineHeight: 1 }}>{k.value}</div>
                      </EngineCard>
                    </GridItem>
                  ))}
                </Grid>
                <EngineCard>
                  <div className="moh-engine-heading" style={{ marginBottom: 14 }}>Compliance by Framework</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {compliance.categories.map((cat, i) => (
                      <div key={i} style={{ padding: '14px 18px', borderRadius: 10, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                          <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)', fontSize: '0.9em' }}>{cat.name}</span>
                          <div style={{ display: 'flex', gap: 14, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>
                            <span>Passing: <b style={{ color: '#22d3ee' }}>{cat.passing}/{cat.controls}</b></span>
                            <span>Failing: <b style={{ color: '#f43f5e' }}>{cat.controls - cat.passing}</b></span>
                            <span>Score: <b style={{ color: cat.score >= 90 ? '#22d3ee' : '#f59e0b' }}>{cat.score}%</b></span>
                          </div>
                        </div>
                        <ScoreBar score={cat.score} />
                      </div>
                    ))}
                  </div>
                </EngineCard>
              </>
            )}
          </>
        )}

        {/* ══════════════════════ CONFIG MANAGEMENT ══════════════════════ */}
        {tab === 'config' && (
          <>
            {!config ? <Loading /> : (
              <>
                <SubTabBar
                  tabs={[['namespaces','Namespaces'],['secrets','Secrets'],['serviceAccounts','Service Accounts'],['subjects','Subjects']]}
                  active={configTab} onChange={setConfigTab}
                />

                {configTab === 'namespaces' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Namespaces</div>
                    <Table cols={['Namespace', 'Cluster', 'Deployments', 'Secrets', 'Service Accounts', 'Network Policies']}
                      rows={config.namespaces.map((ns, i) => (
                        <TR key={i} cells={[
                          <code style={{ color: 'var(--moh-text-heading)', fontWeight: 700 }}>{ns.name}</code>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{ns.cluster}</span>,
                          <span>{ns.deployments}</span>,
                          <span style={{ color: ns.secrets > 10 ? '#f59e0b' : 'var(--moh-text)' }}>{ns.secrets}</span>,
                          <span>{ns.serviceAccounts}</span>,
                          <span>{ns.networkPolicies}</span>,
                        ]} />
                      ))}
                    />
                  </EngineCard>
                )}

                {configTab === 'secrets' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Secrets</div>
                    <Table cols={['Name', 'Namespace', 'Type', 'Age', 'Cluster', 'Risk']}
                      rows={config.secrets.map((s, i) => (
                        <TR key={i} cells={[
                          <code style={{ color: 'var(--moh-text-heading)', fontWeight: 700 }}>{s.name}</code>,
                          <code style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{s.namespace}</code>,
                          <Label isCompact color="blue">{s.type}</Label>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{s.age}</span>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{s.cluster}</span>,
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: '0.72em', fontWeight: 700, background: RISK_COL(s.risk) + '22', color: RISK_COL(s.risk), border: `1px solid ${RISK_COL(s.risk)}44` }}>{s.risk}</span>,
                        ]} />
                      ))}
                    />
                  </EngineCard>
                )}

                {configTab === 'serviceAccounts' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Service Accounts</div>
                    <Table cols={['Name', 'Namespace', 'Cluster', 'Roles', 'Cluster Roles', 'Automount Token', 'Risk']}
                      rows={config.serviceAccounts.map((sa, i) => (
                        <TR key={i} cells={[
                          <code style={{ color: 'var(--moh-text-heading)', fontWeight: 700 }}>{sa.name}</code>,
                          <code style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{sa.namespace}</code>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{sa.cluster}</span>,
                          <span>{sa.roles}</span>,
                          <span style={{ color: sa.clusterRoles > 0 ? '#f59e0b' : 'var(--moh-text)' }}>{sa.clusterRoles}</span>,
                          <span style={{ color: sa.automountToken ? '#f59e0b' : '#22d3ee', fontWeight: 700 }}>{sa.automountToken ? 'Yes' : 'No'}</span>,
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: '0.72em', fontWeight: 700, background: RISK_COL(sa.risk) + '22', color: RISK_COL(sa.risk), border: `1px solid ${RISK_COL(sa.risk)}44` }}>{sa.risk}</span>,
                        ]} />
                      ))}
                    />
                  </EngineCard>
                )}

                {configTab === 'subjects' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Subjects (Users & Groups)</div>
                    <Table cols={['Name', 'Type', 'Cluster', 'Cluster Admin', 'Namespace Access']}
                      rows={config.subjects.map((s, i) => (
                        <TR key={i} cells={[
                          <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{s.name}</span>,
                          <Label isCompact color={s.type === 'User' ? 'blue' : s.type === 'Group' ? 'purple' : 'cyan'}>{s.type}</Label>,
                          <span style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>{s.cluster}</span>,
                          <span style={{ color: s.clusterAdmin ? '#f43f5e' : '#22d3ee', fontWeight: 700 }}>{s.clusterAdmin ? '⚠ Yes' : 'No'}</span>,
                          <code style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>{s.namespaceAccess}</code>,
                        ]} />
                      ))}
                    />
                  </EngineCard>
                )}
              </>
            )}
          </>
        )}

        {/* ══════════════════════ ACCESS CONTROL (RBAC) ══════════════════════ */}
        {tab === 'rbac' && (
          <>
            {!rbac ? <Loading /> : (
              <>
                <SubTabBar
                  tabs={[['roles','Roles'],['permissionSets','Permission Sets'],['authProviders','Auth Providers'],['accessScopes','Access Scopes']]}
                  active={rbacTab} onChange={setRbacTab}
                />

                {rbacTab === 'roles' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Roles</div>
                    <Table cols={['Name', 'Type', 'Permission Set', 'Access Scope', 'Users']}
                      rows={rbac.roles.map((r, i) => (
                        <TR key={i} cells={[
                          <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{r.name}</span>,
                          <Label isCompact color={r.type === 'System' ? 'blue' : 'gold'}>{r.type}</Label>,
                          <span style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{r.permissionSet}</span>,
                          <code style={{ fontSize: '0.78em', color: 'var(--moh-text-code)' }}>{r.accessScope}</code>,
                          <span style={{ fontWeight: 700 }}>{r.users}</span>,
                        ]} />
                      ))}
                    />
                  </EngineCard>
                )}

                {rbacTab === 'permissionSets' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Permission Sets</div>
                    <Table cols={['Name', 'Description', 'Resources']}
                      rows={rbac.permissionSets.map((ps, i) => (
                        <TR key={i} cells={[
                          <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{ps.name}</span>,
                          <span style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{ps.description}</span>,
                          <Label isCompact color="blue">{ps.resources} resources</Label>,
                        ]} />
                      ))}
                    />
                  </EngineCard>
                )}

                {rbacTab === 'authProviders' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Authentication Providers</div>
                    <Table cols={['Name', 'Type', 'Status', 'Groups', '']}
                      rows={rbac.authProviders.map((ap, i) => (
                        <TR key={i} cells={[
                          <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{ap.name}</span>,
                          <Label isCompact color="purple">{ap.type}</Label>,
                          <StatusDot status={ap.enabled ? 'up' : 'down'} label={ap.enabled ? 'Active' : 'Disabled'} />,
                          <span style={{ fontSize: '0.82em' }}>{ap.groups}</span>,
                        ]} actions={
                          <Btn sm onClick={() => toast(`Auth provider "${ap.name}" configuration requires admin credentials — use Settings.`, 'info')}>Configure</Btn>
                        } />
                      ))}
                    />
                  </EngineCard>
                )}

                {rbacTab === 'accessScopes' && (
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Access Scopes</div>
                    <Table cols={['Name', 'Description', 'Clusters', 'Namespaces']}
                      rows={rbac.accessScopes.map((as, i) => (
                        <TR key={i} cells={[
                          <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{as.name}</span>,
                          <span style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>{as.description}</span>,
                          <Label isCompact color="blue">{as.clusters} clusters</Label>,
                          <code style={{ fontSize: '0.78em', color: 'var(--moh-text-code)' }}>{as.namespaces}</code>,
                        ]} />
                      ))}
                    />
                  </EngineCard>
                )}
              </>
            )}
          </>
        )}

        {/* ══════════════════════ INTEGRATIONS ══════════════════════ */}
        {tab === 'integrations' && (
          <>
            {!integrations ? <Loading /> : (
              <Grid hasGutter>
                <GridItem md={6}>
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Image Integrations</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {integrations.imageIntegrations.map((ig, i) => (
                        <div key={i} style={{ padding: '10px 14px', borderRadius: 9, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.85em', color: 'var(--moh-text-heading)' }}>{ig.name}</div>
                            <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', marginTop: 2 }}>
                              <Label isCompact color="purple">{ig.type}</Label>
                              <code style={{ marginLeft: 8, color: 'var(--moh-text-code)' }}>{ig.endpoint}</code>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {ig.autoscan && <Label isCompact color="green">auto-scan</Label>}
                            <StatusDot status={ig.status === 'Healthy' ? 'up' : 'down'} label={ig.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </EngineCard>
                </GridItem>

                <GridItem md={6}>
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Notifiers</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {integrations.notifiers.map((n, i) => (
                        <div key={i} style={{ padding: '10px 14px', borderRadius: 9, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.85em', color: 'var(--moh-text-heading)' }}>{n.name}</div>
                            <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', marginTop: 2 }}>
                              <Label isCompact color="blue">{n.type}</Label>
                              <code style={{ marginLeft: 8, color: 'var(--moh-text-code)' }}>{n.endpoint}</code>
                            </div>
                          </div>
                          <StatusDot status={n.status === 'Healthy' ? 'up' : 'down'} label={n.status} />
                        </div>
                      ))}
                    </div>
                  </EngineCard>
                </GridItem>

                <GridItem md={6}>
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Backup Integrations</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {integrations.backupIntegrations.map((b, i) => (
                        <div key={i} style={{ padding: '10px 14px', borderRadius: 9, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.85em', color: 'var(--moh-text-heading)' }}>{b.name}</div>
                            <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', marginTop: 2 }}>
                              <Label isCompact color="cyan">{b.type}</Label>
                              <span style={{ marginLeft: 8 }}>Last: {b.lastBackup?.slice(0, 16).replace('T', ' ')}</span>
                            </div>
                          </div>
                          <StatusDot status={b.status === 'Healthy' ? 'up' : 'down'} label={b.status} />
                        </div>
                      ))}
                    </div>
                  </EngineCard>
                </GridItem>

                <GridItem md={6}>
                  <EngineCard>
                    <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Signature Integrations</div>
                    {integrations.signatureIntegrations.map((sig, i) => (
                      <div key={i} style={{ padding: '10px 14px', borderRadius: 9, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.85em', color: 'var(--moh-text-heading)' }}>{sig.name}</div>
                          <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', marginTop: 2 }}>
                            {sig.cosign && <Label isCompact color="green">cosign</Label>}
                            <span style={{ marginLeft: 8 }}>{sig.keys} signing keys</span>
                          </div>
                        </div>
                        <StatusDot status={sig.status === 'Healthy' ? 'up' : 'down'} label={sig.status} />
                      </div>
                    ))}
                  </EngineCard>
                </GridItem>
              </Grid>
            )}
          </>
        )}

        {/* ══════════════════════ COLLECTIONS ══════════════════════ */}
        {tab === 'collections' && (
          <EngineCard>
            <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Resource Collections</div>
            {!collections ? <Loading /> : (
              <Grid hasGutter>
                {collections.map((col, i) => (
                  <GridItem md={6} key={i}>
                    <div style={{ padding: '16px 20px', borderRadius: 12, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', height: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ fontWeight: 700, color: 'var(--moh-text-heading)', fontSize: '0.92em' }}>{col.name}</div>
                        <Label isCompact color="blue">{col.inUse} rules using</Label>
                      </div>
                      <p style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)', margin: 0 }}>{col.description}</p>
                      <div style={{ display: 'flex', gap: 14, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>
                        <span>Deployments: <b style={{ color: 'var(--moh-text)' }}>{col.deployments}</b></span>
                      </div>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {col.namespaces.map(ns => <Label key={ns} isCompact color="cyan">{ns}</Label>)}
                      </div>
                    </div>
                  </GridItem>
                ))}
              </Grid>
            )}
          </EngineCard>
        )}

        {/* ══════════════════════ POLICY MANAGEMENT ══════════════════════ */}
        {tab === 'policies' && (
          <EngineCard>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div className="moh-engine-heading">Security Policies</div>
              <Btn sm onClick={() => toast('Policy import requires ACS write credentials — configure in Settings → Engine Connections.', 'info')}>+ Import Policy</Btn>
            </div>
            {!policies ? <Loading /> : (
              <Table cols={['Policy Name', 'Category', 'Severity', 'Deployments', 'Violations', 'Enabled', '']}
                rows={policies.map((p, i) => (
                  <TR key={i} cells={[
                    <span style={{ fontWeight: 700, color: 'var(--moh-text-heading)' }}>{p.name}</span>,
                    <Label color="purple" isCompact>{p.category}</Label>,
                    <SeverityBadge sev={p.severity} />,
                    <span>{p.deployments}</span>,
                    <span style={{ color: p.violations > 0 ? '#f43f5e' : '#22d3ee', fontWeight: p.violations > 0 ? 700 : 400 }}>{p.violations}</span>,
                    <span style={{ color: p.enabled ? '#22d3ee' : 'var(--moh-text-muted)' }}>{p.enabled ? '● Active' : '○ Off'}</span>,
                  ]} actions={
                    <Btn sm onClick={() => togglePolicy(p.name, p.enabled)}>{p.enabled ? 'Disable' : 'Enable'}</Btn>
                  } />
                ))}
              />
            )}
          </EngineCard>
        )}

        {/* ══════════════════════ SYSTEM HEALTH ══════════════════════ */}
        {tab === 'health' && (
          <>
            {!health ? <Loading /> : (
              <>
                <EngineCard style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div className="moh-engine-heading" style={{ marginBottom: 6 }}>ACS Central — {health.central.status}</div>
                      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.85em' }}>
                        <span>Version: <Label color="blue" isCompact>{health.central.version}</Label></span>
                        <span style={{ color: 'var(--moh-text-muted)' }}>DB: <b style={{ color: '#22d3ee' }}>{health.central.db}</b></span>
                        <span style={{ color: 'var(--moh-text-muted)' }}>Uptime: <b style={{ color: 'var(--moh-text)' }}>{health.central.uptime}</b></span>
                      </div>
                    </div>
                    <StatusDot status="up" label="Healthy" />
                  </div>
                </EngineCard>
                <Grid hasGutter>
                  <GridItem md={6}>
                    <EngineCard>
                      <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Secured Clusters</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {health.securedClusters.map((sc, i) => (
                          <div key={i} style={{ padding: '10px 14px', borderRadius: 9, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.85em', color: 'var(--moh-text)', fontWeight: 600 }}>{sc.name}</span>
                            <div style={{ display: 'flex', gap: 12, fontSize: '0.78em', color: 'var(--moh-text-muted)', alignItems: 'center' }}>
                              <span>sensors: <b style={{ color: 'var(--moh-text)' }}>{sc.sensors}</b></span>
                              <span>collectors: <b style={{ color: 'var(--moh-text)' }}>{sc.collectors}</b></span>
                              <StatusDot status={sc.status === 'Healthy' ? 'up' : 'down'} label={sc.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </EngineCard>
                  </GridItem>
                  <GridItem md={6}>
                    <EngineCard>
                      <div className="moh-engine-heading" style={{ marginBottom: 12 }}>Integration Health</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {health.integrations.map((ig, i) => (
                          <div key={i} style={{ padding: '10px 14px', borderRadius: 9, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <span style={{ fontSize: '0.85em', color: 'var(--moh-text)', fontWeight: 600 }}>{ig.name}</span>
                              <Label isCompact color="purple" style={{ marginLeft: 8 }}>{ig.type}</Label>
                            </div>
                            <StatusDot status={ig.status === 'Healthy' ? 'up' : 'down'} label={ig.status} />
                          </div>
                        ))}
                      </div>
                    </EngineCard>
                  </GridItem>
                </Grid>
              </>
            )}
          </>
        )}
      </div>
      )}
    </PageSection>
  )
}
