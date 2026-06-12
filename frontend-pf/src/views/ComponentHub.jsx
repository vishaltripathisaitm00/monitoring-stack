import { useEffect, useState, useCallback } from 'react'
import { PageSection, Title, Content, Label, Grid, GridItem, Badge } from '@patternfly/react-core'
import { api, post } from '../api.js'
import { Loading } from '../components.jsx'

/* ── palette helpers ─────────────────────────────────────────────────── */
const CAT_COLOR = {
  'Control Plane': '#7c3aed', Networking: '#0891b2', Storage: '#d97706',
  Runtime: '#059669',  'Node Mgmt': '#db2777', Monitoring: '#2563eb',
  Auth: '#7c3aed', Image: '#6d28d9', Console: '#0d9488',
  'CI/CD': '#b45309', Security: '#dc2626', 'Service Mesh': '#4f46e5',
  etcd: '#f43f5e',
}
const statCol = (s) => s === 'Running' ? '#22d3ee' : s === 'Warning' ? '#f59e0b' : '#f43f5e'

function MiniBar({ pct, color = '#7c3aed' }) {
  return (
    <div style={{ height: 5, background: 'rgba(139,92,246,0.15)', borderRadius: 3, overflow: 'hidden', minWidth: 60 }}>
      <div style={{ height: '100%', width: `${Math.min(pct, 100)}%`, background: color, borderRadius: 3, transition: 'width 0.4s' }} />
    </div>
  )
}

function GlassBtn({ children, onClick, primary, danger, sm }) {
  const bg = primary ? 'linear-gradient(135deg,#7c3aed,#2563eb)' : danger ? 'rgba(244,63,94,0.18)' : 'rgba(139,92,246,0.12)'
  const border = danger ? '1px solid rgba(244,63,94,0.4)' : '1px solid var(--moh-border)'
  const color = primary ? '#fff' : danger ? '#f43f5e' : 'var(--moh-text)'
  return (
    <button onClick={onClick} style={{ padding: sm ? '4px 10px' : '6px 14px', borderRadius: 8, border, background: bg, color, fontSize: sm ? '0.77em' : '0.84em', cursor: 'pointer', fontWeight: 600 }}>
      {children}
    </button>
  )
}

function Gauge({ value, max = 100, label, color, warn = 65, crit = 85 }) {
  const [hovered, setHovered] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const pct = Math.min((value / max) * 100, 100)
  const r = 38, cx = 48, cy = 48
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  const col = color || (pct > crit ? '#f43f5e' : pct > warn ? '#f59e0b' : '#22d3ee')
  const status = pct > crit ? 'Critical' : pct > warn ? 'Warning' : 'Normal'
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, position: 'relative', cursor: 'default' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={e => setPos({ x: e.clientX, y: e.clientY })}
    >
      <svg width="96" height="96" viewBox="0 0 96 96">
        <title>{`${label}: ${Math.round(pct)}% (${status})`}</title>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(139,92,246,0.15)" strokeWidth="8" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={col} strokeWidth="8"
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dasharray 0.6s ease', filter: `drop-shadow(0 0 5px ${col}88)` }} />
        <text x={cx} y={cy + 5} textAnchor="middle" fill={col} fontSize="14" fontWeight="800">{Math.round(pct)}%</text>
      </svg>
      <span style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
      {hovered && (
        <div style={{
          position: 'fixed', left: pos.x + 12, top: pos.y - 44, zIndex: 8000, pointerEvents: 'none',
          background: 'rgba(22,10,58,0.96)', border: `1px solid ${col}55`,
          color: '#ede9fe', fontSize: '0.78em', padding: '7px 13px', borderRadius: 9,
          boxShadow: '0 4px 18px rgba(0,0,0,0.45)', backdropFilter: 'blur(16px)',
          whiteSpace: 'nowrap', fontWeight: 500
        }}>
          <span style={{ color: col, fontWeight: 700 }}>{label}</span>
          <span style={{ margin: '0 8px', opacity: 0.4 }}>|</span>
          <span style={{ color: col }}>{Math.round(pct)}%</span>
          <span style={{ margin: '0 8px', opacity: 0.4 }}>|</span>
          <span style={{ color: pct > crit ? '#fb7185' : pct > warn ? '#fcd34d' : '#6ee7b7' }}>{status}</span>
        </div>
      )}
    </div>
  )
}

/* ── Categories ──────────────────────────────────────────────────────── */
const ALL_CATS = ['All', 'Control Plane', 'Networking', 'Storage', 'Runtime', 'Node Mgmt', 'Monitoring', 'Auth', 'Image', 'Console', 'CI/CD', 'Security', 'Service Mesh', 'etcd']

/* ── Component Card ─────────────────────────────────────────────────── */
function CompCard({ comp, selected, onClick }) {
  const cc = CAT_COLOR[comp.category] || '#7c3aed'
  const isSelected = selected?.id === comp.id
  return (
    <div onClick={onClick} style={{
      padding: '14px 16px', borderRadius: 12, cursor: 'pointer',
      background: isSelected ? `rgba(${cc === '#f43f5e' ? '244,63,94' : '124,58,237'},0.18)` : 'var(--moh-surface)',
      border: `1px solid ${isSelected ? cc : 'var(--moh-border)'}`,
      transition: 'border-color 0.15s, background 0.15s, transform 0.15s',
      transform: isSelected ? 'translateY(-2px)' : 'none',
      boxShadow: isSelected ? `0 4px 20px ${cc}33` : 'none',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: '0.87em', color: 'var(--moh-text-heading)', lineHeight: 1.3 }}>{comp.display}</span>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: statCol(comp.status), flexShrink: 0, marginTop: 4, boxShadow: `0 0 6px ${statCol(comp.status)}` }} />
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        <Label isCompact style={{ fontSize: '0.65em', background: cc + '22', color: cc, border: `1px solid ${cc}44`, borderRadius: 10, padding: '1px 7px', fontWeight: 700 }}>{comp.category}</Label>
        <Label isCompact color="blue" style={{ fontSize: '0.65em' }}>{comp.replicas}</Label>
      </div>
      <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)' }}>{comp.namespace}</div>
      <div style={{ fontSize: '0.72em', color: 'var(--moh-text-code)', marginTop: 2 }}>v{comp.version}</div>
    </div>
  )
}

/* ── Detail Panel ───────────────────────────────────────────────────── */
function DetailPanel({ comp, onClose }) {
  const [tab,    setTab]    = useState('overview')
  const [detail, setDetail] = useState(null)
  const [events, setEvents] = useState(null)
  const [config, setConfig] = useState(null)
  const [editYaml, setEditYaml] = useState('')
  const [saveMsg, setSaveMsg]   = useState('')
  const [restarting, setRestarting] = useState(false)
  const [restartMsg, setRestartMsg] = useState('')

  useEffect(() => {
    setDetail(null); setEvents(null); setConfig(null); setSaveMsg(''); setRestartMsg('')
    setTab('overview')
  }, [comp.id])

  useEffect(() => {
    if (tab === 'overview' && !detail) api(`/components/${comp.id}`).then(setDetail).catch(() => {})
    if (tab === 'events'   && !events) api(`/components/${comp.id}/events`).then(setEvents).catch(() => {})
    if (tab === 'config'   && !config) api(`/components/${comp.id}/config`).then(r => { setConfig(r); setEditYaml(r.yaml) }).catch(() => {})
  }, [tab, comp.id, detail, events, config])

  const saveConfig = async () => {
    await post(`/components/${comp.id}/config`, { yaml: editYaml })
    setSaveMsg('Configuration saved successfully')
    setTimeout(() => setSaveMsg(''), 3000)
  }

  const restartComp = async () => {
    setRestarting(true)
    await post(`/components/${comp.id}/restart`, {})
    setRestartMsg(`${comp.display} restart initiated`)
    setRestarting(false)
    setTimeout(() => setRestartMsg(''), 4000)
  }

  const CMDS = {
    'kube-apiserver':     ['oc get co kube-apiserver', 'oc logs -n openshift-kube-apiserver kube-apiserver-master-0 --tail=50', 'oc describe co kube-apiserver'],
    'ovn-kubernetes':     ['oc get co network', 'oc get pod -n openshift-ovn-kubernetes', 'oc logs -n openshift-ovn-kubernetes -l app=ovnkube-node --tail=30', 'oc exec -n openshift-ovn-kubernetes ovnkube-node-xxx -- ovn-nbctl show'],
    'crio':               ['systemctl status crio', 'journalctl -u crio --since "1h ago" | tail -50', 'crictl ps', 'crictl info'],
    'kubelet':            ['systemctl status kubelet', 'journalctl -u kubelet --since "30m ago" | tail -50', 'oc get node -o wide'],
    'machine-config-operator': ['oc get co machine-config', 'oc get mcp', 'oc get mc | head -30', 'oc describe mcp worker'],
    'etcd':               ['oc rsh -n openshift-etcd etcd-master-0 etcdctl endpoint health --cluster', 'oc rsh -n openshift-etcd etcd-master-0 etcdctl member list -w table', 'oc rsh -n openshift-etcd etcd-master-0 etcdctl endpoint status --cluster -w table'],
    'prometheus':         ['oc get pod -n openshift-monitoring -l app.kubernetes.io/name=prometheus', 'oc exec -n openshift-monitoring prometheus-k8s-0 -- promtool check rules /etc/prometheus/rules/*.yaml'],
    'ingress-operator':   ['oc get co ingress', 'oc get ingresscontroller -n openshift-ingress-operator -o wide', 'oc get pod -n openshift-ingress', 'oc logs -n openshift-ingress-operator deploy/ingress-operator --tail=30'],
  }
  const cmds = CMDS[comp.id] || [
    `oc get co ${comp.id}`,
    `oc describe co ${comp.id}`,
    `oc get pod -n ${comp.namespace} | head -20`,
    `oc logs -n ${comp.namespace} deploy/${comp.id}-controller --tail=30`,
  ]

  const condColor = (c) => c.status === 'True' ? (c.type === 'Degraded' ? '#f43f5e' : '#22d3ee') : (c.type === 'Available' ? '#f43f5e' : '#22d3ee')

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', borderRadius: 14, overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid var(--moh-border)', background: 'var(--moh-surface-3)', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05em', color: 'var(--moh-text-heading)' }}>{comp.display}</div>
            <div style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)', marginTop: 2 }}>{comp.namespace}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--moh-text-muted)', cursor: 'pointer', fontSize: '1.2em', lineHeight: 1 }}>✕</button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <GlassBtn sm primary onClick={restartComp}>{restarting ? 'Restarting…' : 'Restart'}</GlassBtn>
          <GlassBtn sm onClick={() => setTab('config')}>Edit Config</GlassBtn>
          {restartMsg && <span style={{ color: '#22d3ee', fontSize: '0.78em', alignSelf: 'center' }}>{restartMsg}</span>}
        </div>
      </div>
      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--moh-border)', flexShrink: 0 }}>
        {['overview','events','config','commands'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 16px', background: 'none', border: 'none', borderBottom: `2px solid ${tab === t ? '#7c3aed' : 'transparent'}`, color: tab === t ? 'var(--moh-tab-active)' : 'var(--moh-tab-inactive)', cursor: 'pointer', fontSize: '0.82em', fontWeight: 600, textTransform: 'capitalize' }}>{t}</button>
        ))}
      </div>
      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {/* ── Overview ── */}
        {tab === 'overview' && (!detail ? <Loading /> : (
          <>
            <p style={{ fontSize: '0.84em', color: 'var(--moh-text-muted)', marginBottom: 16, lineHeight: 1.6 }}>{detail.description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[['CPU', detail.metrics?.cpu + ' cores'], ['Memory', detail.metrics?.memory + ' Mi'], ['Uptime', detail.metrics?.uptime], ['Restarts', detail.metrics?.restarts]].map(([k, v]) => (
                <div key={k} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border)' }}>
                  <div style={{ fontSize: '0.68em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{k}</div>
                  <div style={{ fontSize: '1.0em', fontWeight: 700, color: 'var(--moh-text-heading)', marginTop: 2 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Conditions</div>
              {(detail.conditions || []).map(c => (
                <div key={c.type} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', marginBottom: 4, borderRadius: 6, background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border)', fontSize: '0.82em' }}>
                  <span style={{ color: 'var(--moh-text)' }}>{c.type}</span>
                  <span style={{ color: condColor(c), fontWeight: 700 }}>{c.status}</span>
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Related Resources</div>
              {(detail.relatedResources || []).map(r => (
                <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', marginBottom: 3, borderRadius: 6, background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border)', fontSize: '0.8em' }}>
                  <span><Label isCompact color="blue" style={{ fontSize: '0.65em', marginRight: 6 }}>{r.kind}</Label><span style={{ color: 'var(--moh-text-code)' }}>{r.name}</span></span>
                  <span style={{ color: 'var(--moh-text-muted)' }}>{r.replicas}</span>
                </div>
              ))}
            </div>
          </>
        ))}
        {/* ── Events ── */}
        {tab === 'events' && (!events ? <Loading /> : events.map((e, i) => (
          <div key={i} style={{ padding: '8px 12px', marginBottom: 6, borderRadius: 8, background: 'var(--moh-surface-3)', border: `1px solid ${e.type === 'Warning' ? 'rgba(245,158,11,0.35)' : 'var(--moh-border)'}`, borderLeft: `3px solid ${e.type === 'Warning' ? '#f59e0b' : '#22d3ee'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: '0.8em', fontWeight: 700, color: e.type === 'Warning' ? '#f59e0b' : '#22d3ee' }}>{e.reason}</span>
              <div style={{ display: 'flex', gap: 8, fontSize: '0.72em', color: 'var(--moh-text-muted)' }}>
                <span>{e.age}</span>
                {e.count > 1 && <Badge isRead style={{ fontSize: '0.7em' }}>{e.count}×</Badge>}
              </div>
            </div>
            <div style={{ fontSize: '0.8em', color: 'var(--moh-text-muted)' }}>{e.message}</div>
          </div>
        )))}
        {/* ── Config ── */}
        {tab === 'config' && (!config ? <Loading /> : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)' }}>Edit and save configuration YAML</span>
              <GlassBtn sm primary onClick={saveConfig}>Save</GlassBtn>
            </div>
            {saveMsg && <div style={{ padding: '6px 12px', borderRadius: 6, background: 'rgba(34,211,238,0.12)', border: '1px solid rgba(34,211,238,0.3)', color: '#22d3ee', fontSize: '0.82em', marginBottom: 10 }}>{saveMsg}</div>}
            <textarea
              value={editYaml}
              onChange={e => setEditYaml(e.target.value)}
              style={{
                width: '100%', minHeight: 320, padding: '12px 14px',
                background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border)',
                borderRadius: 10, color: 'var(--moh-text-code)', fontFamily: 'monospace', fontSize: '0.82em',
                lineHeight: 1.6, resize: 'vertical', outline: 'none',
              }}
              onFocus={e => { e.target.style.borderColor = '#7c3aed'; e.target.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.18)' }}
              onBlur={e => { e.target.style.borderColor = 'var(--moh-border)'; e.target.style.boxShadow = 'none' }}
            />
          </>
        ))}
        {/* ── Commands ── */}
        {tab === 'commands' && (
          <>
            <div style={{ fontSize: '0.82em', color: 'var(--moh-text-muted)', marginBottom: 12 }}>Diagnostic commands for <b style={{ color: 'var(--moh-text)' }}>{comp.display}</b></div>
            {cmds.map((c, i) => (
              <div key={i} style={{ marginBottom: 8, padding: '10px 14px', borderRadius: 8, background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border)', fontFamily: 'monospace', fontSize: '0.82em', color: 'var(--moh-text-code)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span style={{ flex: 1, wordBreak: 'break-all' }}>{c}</span>
                <button onClick={() => navigator.clipboard?.writeText(c).catch(() => {})} style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid var(--moh-border)', borderRadius: 5, color: 'var(--moh-text-muted)', cursor: 'pointer', padding: '3px 8px', fontSize: '0.78em', flexShrink: 0 }}>Copy</button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}

/* ── Main ComponentHub ───────────────────────────────────────────────── */
export default function ComponentHub() {
  const [components, setComponents] = useState(null)
  const [cat,        setCat]        = useState('All')
  const [search,     setSearch]     = useState('')
  const [selected,   setSelected]   = useState(null)

  useEffect(() => {
    api('/components').then(setComponents).catch(() => setComponents([]))
  }, [])

  const filtered = (components || []).filter(c =>
    (cat === 'All' || c.category === cat) &&
    (search === '' || c.display.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase()))
  )

  const byCategory = ALL_CATS.slice(1).reduce((acc, c) => {
    acc[c] = (components || []).filter(x => x.category === c).length
    return acc
  }, {})

  const healthy     = (components || []).filter(c => c.available && !c.degraded).length
  const degraded    = (components || []).filter(c => c.degraded).length
  const progressing = (components || []).filter(c => c.progressing).length

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid var(--moh-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <Title headingLevel="h1" size="2xl" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              OCP Platform Components
              <Label color="blue" isCompact>60+ Components</Label>
            </Title>
            <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
              All Red Hat OpenShift platform components — click any card for detail, events, config editor, and diagnostic commands.
            </Content>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.8em', fontWeight: 800, color: '#22d3ee' }}>{healthy}</div>
              <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', textTransform: 'uppercase' }}>Healthy</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.8em', fontWeight: 800, color: '#f59e0b' }}>{progressing}</div>
              <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', textTransform: 'uppercase' }}>Progressing</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.8em', fontWeight: 800, color: '#f43f5e' }}>{degraded}</div>
              <div style={{ fontSize: '0.7em', color: 'var(--moh-text-muted)', textTransform: 'uppercase' }}>Degraded</div>
            </div>
          </div>
        </div>
        {/* Search */}
        <div style={{ marginTop: 14 }}>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search components..."
            className="moh-engine-input"
            style={{ maxWidth: 340, display: 'block' }}
          />
        </div>
      </div>

      {/* Body: sidebar + grid + detail */}
      <div style={{ display: 'flex', height: 'calc(100vh - 200px)', overflow: 'hidden' }}>
        {/* ── Category sidebar ── */}
        <div style={{ width: 180, flexShrink: 0, borderRight: '1px solid var(--moh-border)', overflowY: 'auto', padding: '12px 0', background: 'var(--moh-surface-3)' }}>
          {ALL_CATS.map(c => {
            const active = cat === c
            const count = c === 'All' ? (components || []).length : (byCategory[c] || 0)
            const cc = CAT_COLOR[c] || '#7c3aed'
            return (
              <button key={c} onClick={() => { setCat(c); setSelected(null) }} style={{
                width: '100%', padding: '8px 14px', background: active ? `${cc}18` : 'none',
                border: 'none', borderLeft: `3px solid ${active ? cc : 'transparent'}`,
                color: active ? cc : 'var(--moh-text-muted)', cursor: 'pointer',
                fontSize: '0.82em', fontWeight: active ? 700 : 500, textAlign: 'left',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <span>{c}</span>
                <Badge isRead style={{ fontSize: '0.68em', background: active ? cc + '22' : 'rgba(139,92,246,0.08)', color: active ? cc : 'var(--moh-text-muted)', border: 'none' }}>{count}</Badge>
              </button>
            )
          })}
        </div>

        {/* ── Component grid ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {!components ? <Loading /> : (
            <>
              {filtered.length === 0 ? (
                <p style={{ color: 'var(--moh-text-muted)', padding: 20 }}>No components match your filter.</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
                  {filtered.map(c => (
                    <CompCard key={c.id} comp={c} selected={selected}
                      onClick={() => setSelected(selected?.id === c.id ? null : c)} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Detail panel ── */}
        {selected && (
          <div style={{ width: 400, flexShrink: 0, borderLeft: '1px solid var(--moh-border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <DetailPanel comp={selected} onClose={() => setSelected(null)} />
          </div>
        )}
      </div>
    </PageSection>
  )
}
