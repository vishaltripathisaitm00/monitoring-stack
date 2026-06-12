import { useEffect, useState, useCallback, useRef } from 'react'
import { PageSection, Title, Content, Label, Grid, GridItem, Badge } from '@patternfly/react-core'
import { api } from '../api.js'
import { Loading } from '../components.jsx'
import ClusterSelect from './ClusterSelect.jsx'

/* ── Gauge ───────────────────────────────────────────────────────────── */
function Gauge({ value, max = 100, label, unit = '%', size = 110, warn = 65, crit = 85 }) {
  const [hovered, setHovered] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const pct = Math.min((value / max) * 100, 100)
  const r = size * 0.38, cx = size / 2, cy = size / 2
  const circ = 2 * Math.PI * r
  const dash  = (pct / 100) * circ
  const col   = pct > crit ? '#f43f5e' : pct > warn ? '#f59e0b' : '#22d3ee'
  const status = pct > crit ? 'Critical' : pct > warn ? 'Warning' : 'Normal'
  const display = unit === '%' ? `${Math.round(pct)}%` : `${value}${unit}`

  const onMove = e => { setPos({ x: e.clientX, y: e.clientY }) }

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, position: 'relative', cursor: 'default' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={onMove}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <title>{`${label}: ${display} (${status})`}</title>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(139,92,246,0.12)" strokeWidth={size * 0.07} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={col} strokeWidth={size * 0.07}
          strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dasharray 0.8s ease', filter: `drop-shadow(0 0 6px ${col}88)` }} />
        <text x={cx} y={cy - 4} textAnchor="middle" fill={col} fontSize={size * 0.14} fontWeight="800">{display}</text>
        <text x={cx} y={cy + size * 0.13} textAnchor="middle" fill="var(--moh-text-muted)" fontSize={size * 0.09}>{label}</text>
      </svg>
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
          <span style={{ color: col }}>{display}</span>
          <span style={{ margin: '0 8px', opacity: 0.4 }}>|</span>
          <span style={{ color: pct > crit ? '#fb7185' : pct > warn ? '#fcd34d' : '#6ee7b7' }}>{status}</span>
          {unit === '%' && (
            <>
              <span style={{ margin: '0 8px', opacity: 0.4 }}>|</span>
              <span style={{ opacity: 0.7 }}>warn &gt;{warn}%  crit &gt;{crit}%</span>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/* ── Mini Sparkline ──────────────────────────────────────────────────── */
function Spark({ pts, color = '#7c3aed', height = 40, width = 120 }) {
  if (!pts || pts.length < 2) return null
  const min = Math.min(...pts), max = Math.max(...pts) || 1
  const points = pts.map((v, i) => `${(i / (pts.length - 1)) * width},${height - ((v - min) / (max - min)) * height}`).join(' ')
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <polyline fill="none" stroke={color} strokeWidth="2" points={points} strokeLinecap="round" />
      <circle cx={(pts.length - 1) / (pts.length - 1) * width} cy={height - ((pts[pts.length - 1] - min) / (max - min)) * height} r="3" fill={color} />
    </svg>
  )
}

/* ── MiniBar ─────────────────────────────────────────────────────────── */
function MiniBar({ pct, color }) {
  const c = color || (pct > 85 ? '#f43f5e' : pct > 65 ? '#f59e0b' : '#22d3ee')
  return (
    <div style={{ flex: 1, height: 6, background: 'rgba(139,92,246,0.12)', borderRadius: 3, overflow: 'hidden' }}>
      <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: c, borderRadius: 3, transition: 'width 0.5s' }} />
    </div>
  )
}

/* ── Panel ───────────────────────────────────────────────────────────── */
function Panel({ title, children, style }) {
  return (
    <div className="moh-engine-card" style={{ padding: 18, ...style }}>
      {title && <div className="moh-engine-heading" style={{ marginBottom: 14, fontSize: '0.9em', letterSpacing: '-0.01em' }}>{title}</div>}
      {children}
    </div>
  )
}

/* ── Section Header ──────────────────────────────────────────────────── */
function SectionHead({ children }) {
  return <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.7px', fontWeight: 700, marginBottom: 10, marginTop: 4, paddingLeft: 2 }}>{children}</div>
}

/* ── KPI tile ────────────────────────────────────────────────────────── */
function Tile({ value, label, accent, sub, spark }) {
  return (
    <div className="moh-engine-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ fontSize: '0.68em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{label}</div>
      <div style={{ fontSize: '1.7em', fontWeight: 800, color: accent || '#22d3ee', lineHeight: 1 }}>{value}</div>
      {sub   && <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)' }}>{sub}</div>}
      {spark && <div style={{ marginTop: 4 }}><Spark pts={spark} color={accent || '#22d3ee'} /></div>}
    </div>
  )
}

/* ── Area Chart (SVG) ────────────────────────────────────────────────── */
function AreaChart({ series, height = 220, yMax = 100, labels }) {
  if (!series || series.length === 0) return null
  const W = 600, H = height
  const pts = (key, data) => data.map((p, i) => `${(i / (data.length - 1)) * W},${H - ((p[key] / yMax) * (H - 20)) - 10}`)
  const path = (key, data) => {
    const arr = pts(key, data)
    return `M${arr.join('L')} L${W},${H} L0,${H} Z`
  }
  const KEYS = [
    { key: 'cpu',  color: '#7c3aed', label: 'CPU %' },
    { key: 'mem',  color: '#2563eb', label: 'Mem %' },
    { key: 'disk', color: '#0891b2', label: 'Disk %' },
  ]
  const timeLabels = series.filter((_, i) => i % 6 === 0).map(p => p.time)
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxHeight: H }}>
        {[20, 40, 60, 80, 100].map(v => (
          <g key={v}>
            <line x1="0" y1={H - (v / yMax) * (H - 20) - 10} x2={W} y2={H - (v / yMax) * (H - 20) - 10} stroke="rgba(139,92,246,0.12)" strokeDasharray="3,4" />
            <text x="2" y={H - (v / yMax) * (H - 20) - 13} fill="var(--moh-text-muted)" fontSize="9">{v}%</text>
          </g>
        ))}
        {KEYS.map(({ key, color }) => (
          <g key={key}>
            <path d={path(key, series)} fill={color + '18'} stroke={color} strokeWidth="2" />
          </g>
        ))}
        {series.filter((_, i) => i % 6 === 0).map((p, i) => (
          <text key={i} x={(series.indexOf(p) / (series.length - 1)) * W} y={H - 1} fill="var(--moh-text-muted)" fontSize="8" textAnchor="middle">{p.time}</text>
        ))}
      </svg>
      <div style={{ display: 'flex', gap: 20, marginTop: 8, flexWrap: 'wrap' }}>
        {KEYS.map(({ key, color, label }) => (
          <span key={key} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>
            <span style={{ width: 12, height: 3, background: color, borderRadius: 2, display: 'inline-block' }} />{label}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ── API Verb Donut ──────────────────────────────────────────────────── */
function VerbDonut({ data }) {
  const colors = ['#7c3aed', '#2563eb', '#0891b2', '#059669', '#d97706']
  let start = -Math.PI / 2
  const r = 38, cx = 50, cy = 50
  const slices = data.map((d, i) => {
    const angle = (d.pct / 100) * 2 * Math.PI
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start)
    start += angle
    const x2 = cx + r * Math.cos(start), y2 = cy + r * Math.sin(start)
    const large = angle > Math.PI ? 1 : 0
    return { path: `M${cx},${cy} L${x1},${y1} A${r},${r},0,${large},1,${x2},${y2} Z`, color: colors[i], label: d.verb, pct: d.pct }
  })
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <svg width="100" height="100" viewBox="0 0 100 100">
        {slices.map((s, i) => <path key={i} d={s.path} fill={s.color} opacity="0.85" />)}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {slices.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78em' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
            <span style={{ color: 'var(--moh-text)', minWidth: 44 }}>{s.label}</span>
            <span style={{ color: s.color, fontWeight: 700 }}>{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Main Telemetry ──────────────────────────────────────────────────── */
export default function Telemetry() {
  const [cluster,     setCluster]     = useState('')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [platform,    setPlatform]    = useState(null)
  const [nodes,       setNodes]       = useState(null)
  const [namespaces,  setNamespaces]  = useState(null)
  const [storage,     setStorage]     = useState(null)
  const [network,     setNetwork]     = useState(null)
  const [apiSrv,      setApiSrv]      = useState(null)

  const fetchAll = useCallback(() => {
    if (!cluster) return
    const q = `?cluster=${encodeURIComponent(cluster)}`
    api(`/platform/telemetry${q}`).then(setPlatform).catch(() => {})
    api(`/platform/nodes${q}`).then(setNodes).catch(() => {})
    api(`/platform/namespaces${q}`).then(setNamespaces).catch(() => {})
    api(`/platform/storage${q}`).then(setStorage).catch(() => {})
    api(`/platform/network${q}`).then(setNetwork).catch(() => {})
    api(`/platform/apiserver${q}`).then(setApiSrv).catch(() => {})
  }, [cluster])

  useEffect(() => { fetchAll() }, [fetchAll])
  useEffect(() => {
    if (!autoRefresh) return
    const t = setInterval(fetchAll, 15000)
    return () => clearInterval(t)
  }, [autoRefresh, fetchAll])

  const s      = platform?.summary || {}
  const pts    = platform?.dataPoints || []
  const cpuSpark = pts.map(p => p.cpu)
  const memSpark = pts.map(p => p.mem)

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <Title headingLevel="h1" size="2xl" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              Platform Telemetry
              <Label color="green" isCompact>Enterprise Dashboard</Label>
            </Title>
            <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
              Real-time metrics across every OCP component — nodes, namespaces, storage, networking, API server, and etcd.
            </Content>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {autoRefresh && <span className="moh-live-dot" />}
            <button onClick={() => setAutoRefresh(a => !a)} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid var(--moh-border)', background: autoRefresh ? 'rgba(34,211,238,0.12)' : 'var(--moh-surface)', color: autoRefresh ? '#22d3ee' : 'var(--moh-text-muted)', cursor: 'pointer', fontSize: '0.82em', fontWeight: 600 }}>
              {autoRefresh ? 'Auto-refresh ON (15s)' : 'Auto-refresh OFF'}
            </button>
            <button onClick={fetchAll} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid var(--moh-border)', background: 'rgba(124,58,237,0.12)', color: '#a78bfa', cursor: 'pointer', fontSize: '0.82em', fontWeight: 600 }}>↻ Refresh</button>
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <ClusterSelect value={cluster} onChange={setCluster} />
        </div>
      </div>

      {!cluster ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--moh-text-muted)' }}>Select a cluster to view platform telemetry.</div>
      ) : !platform ? <div style={{ padding: 40 }}><Loading /></div> : (
        <div style={{ padding: '16px 24px', overflowY: 'auto', height: 'calc(100vh - 220px)' }}>

          {/* ── Row 1: KPI tiles ── */}
          <SectionHead>Platform Summary</SectionHead>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
            <Tile value={`${s.cpu}%`}         label="CPU Usage"       accent={s.cpu > 80 ? '#f43f5e' : s.cpu > 60 ? '#f59e0b' : '#22d3ee'} spark={cpuSpark} />
            <Tile value={`${s.mem}%`}         label="Memory"         accent={s.mem > 85 ? '#f43f5e' : s.mem > 70 ? '#f59e0b' : '#38bdf8'} spark={memSpark} />
            <Tile value={`${s.disk}%`}        label="Disk"           accent={s.disk > 90 ? '#f43f5e' : '#a78bfa'} />
            <Tile value={`${s.net_in} MB/s`}  label="Net In"         accent="#22d3ee" />
            <Tile value={`${s.net_out} MB/s`} label="Net Out"        accent="#0891b2" />
            <Tile value={String(s.pods)}       label="Running Pods"   accent="#7c3aed" />
            <Tile value={`${s.api_rps}/s`}     label="API Req/s"      accent="#f59e0b" />
            <Tile value={`${s.nodes_ready}/${s.nodes_total}`} label="Nodes Ready" accent={s.nodes_ready === s.nodes_total ? '#22d3ee' : '#f43f5e'} />
          </div>

          {/* ── Row 2: Gauges ── */}
          <SectionHead>Resource Utilization Gauges</SectionHead>
          <Panel style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 20, padding: '8px 0' }}>
              <Gauge value={s.cpu}  label="CPU"    size={120} />
              <Gauge value={s.mem}  label="Memory" size={120} />
              <Gauge value={s.disk} label="Disk"   size={120} />
              <Gauge value={(s.pvc_bound / s.pvc_total) * 100} label="PVC Bound" size={120} />
              <Gauge value={(s.etcd_db_gb / 8192) * 100} label="etcd DB" max={100} size={120} unit="%" />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <div style={{ fontSize: '2em', fontWeight: 800, color: '#22d3ee' }}>{s.uptime_days}d</div>
                <div style={{ fontSize: '0.72em', color: 'var(--moh-text-muted)', textTransform: 'uppercase' }}>Uptime</div>
                <div style={{ fontSize: '0.8em', color: '#22d3ee' }}>etcd {s.etcd_latency_ms}ms</div>
              </div>
            </div>
          </Panel>

          {/* ── Row 3: Time-series charts ── */}
          <SectionHead>Historical Utilization (Last 30 Min)</SectionHead>
          <Grid hasGutter style={{ marginBottom: 20 }}>
            <GridItem md={8}>
              <Panel title="CPU / Memory / Disk Over Time">
                <AreaChart series={pts} height={200} yMax={100} />
              </Panel>
            </GridItem>
            <GridItem md={4}>
              <Panel title="Network I/O">
                <svg viewBox="0 0 300 180" width="100%" style={{ maxHeight: 180 }}>
                  {[0, 40, 80, 120, 160].map(y => <line key={y} x1="0" y1={y} x2="300" y2={y} stroke="rgba(139,92,246,0.1)" strokeDasharray="3,4" />)}
                  <polyline fill="rgba(34,211,238,0.15)" stroke="#22d3ee" strokeWidth="2"
                    points={pts.map((p, i) => `${(i / (pts.length - 1)) * 300},${160 - (p.net_in / 400) * 140}`).join(' ')} />
                  <polyline fill="rgba(8,145,178,0.12)" stroke="#0891b2" strokeWidth="2"
                    points={pts.map((p, i) => `${(i / (pts.length - 1)) * 300},${160 - (p.net_out / 400) * 140}`).join(' ')} />
                </svg>
                <div style={{ display: 'flex', gap: 16, marginTop: 6, fontSize: '0.75em', color: 'var(--moh-text-muted)' }}>
                  <span style={{ color: '#22d3ee' }}>── Net In</span>
                  <span style={{ color: '#0891b2' }}>── Net Out</span>
                </div>
              </Panel>
            </GridItem>
          </Grid>

          {/* ── Row 4: Per-Node ── */}
          <SectionHead>Node-Level Breakdown</SectionHead>
          <Panel title="Node Resource Utilization" style={{ marginBottom: 20 }}>
            {!nodes ? <Loading /> : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84em' }}>
                  <thead>
                    <tr>{['Node', 'Role', 'CPU', '', 'Memory', '', 'Disk', '', 'Pods', 'Net In', 'Net Out', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', color: 'var(--moh-text-muted)', borderBottom: '1px solid var(--moh-border)', textAlign: 'left', fontSize: '0.72em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {nodes.map(n => (
                      <tr key={n.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                        <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--moh-text-heading)', whiteSpace: 'nowrap' }}>{n.name}</td>
                        <td style={{ padding: '8px 10px' }}><Label isCompact color={n.role === 'master' ? 'purple' : 'blue'}>{n.role}</Label></td>
                        <td style={{ padding: '8px 10px', color: n.cpu > 80 ? '#f43f5e' : n.cpu > 60 ? '#f59e0b' : '#22d3ee', fontWeight: 600, whiteSpace: 'nowrap' }}>{n.cpu}%</td>
                        <td style={{ padding: '4px 8px', minWidth: 80 }}><MiniBar pct={n.cpu} /></td>
                        <td style={{ padding: '8px 10px', color: n.mem > 85 ? '#f43f5e' : n.mem > 70 ? '#f59e0b' : '#38bdf8', fontWeight: 600, whiteSpace: 'nowrap' }}>{n.mem}%</td>
                        <td style={{ padding: '4px 8px', minWidth: 80 }}><MiniBar pct={n.mem} color="#38bdf8" /></td>
                        <td style={{ padding: '8px 10px', color: '#a78bfa', fontWeight: 600 }}>{n.disk}%</td>
                        <td style={{ padding: '4px 8px', minWidth: 80 }}><MiniBar pct={n.disk} color="#a78bfa" /></td>
                        <td style={{ padding: '8px 10px', color: 'var(--moh-text)' }}>{n.pods}</td>
                        <td style={{ padding: '8px 10px', color: '#22d3ee', whiteSpace: 'nowrap' }}>{n.net_in} MB/s</td>
                        <td style={{ padding: '8px 10px', color: '#0891b2', whiteSpace: 'nowrap' }}>{n.net_out} MB/s</td>
                        <td style={{ padding: '8px 10px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: n.status === 'Ready' ? '#22d3ee' : '#f43f5e', fontSize: '0.82em', fontWeight: 700 }}>
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: n.status === 'Ready' ? '#22d3ee' : '#f43f5e' }} />
                            {n.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* ── Row 5: Namespace metrics + Storage ── */}
          <Grid hasGutter style={{ marginBottom: 20 }}>
            <GridItem md={7}>
              <SectionHead>Namespace Resource Consumption</SectionHead>
              <Panel>
                {!namespaces ? <Loading /> : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83em' }}>
                    <thead>
                      <tr>{['Namespace', 'CPU', 'Memory', 'Pods', 'PVCs', 'Network'].map(h => (
                        <th key={h} style={{ padding: '7px 10px', color: 'var(--moh-text-muted)', borderBottom: '1px solid var(--moh-border)', textAlign: 'left', fontSize: '0.7em', textTransform: 'uppercase' }}>{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody>
                      {namespaces.map(ns => (
                        <tr key={ns.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                          <td style={{ padding: '7px 10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: ns.status === 'warn' ? '#f59e0b' : '#22d3ee' }} />
                              <code style={{ fontSize: '0.88em', color: 'var(--moh-text-code)' }}>{ns.name}</code>
                            </div>
                          </td>
                          <td style={{ padding: '7px 10px', color: '#22d3ee', fontWeight: 600 }}>{ns.cpu}</td>
                          <td style={{ padding: '7px 10px', color: '#38bdf8' }}>{ns.mem}</td>
                          <td style={{ padding: '7px 10px', color: 'var(--moh-text)' }}>{ns.pods}</td>
                          <td style={{ padding: '7px 10px', color: 'var(--moh-text-muted)' }}>{ns.pvcs}</td>
                          <td style={{ padding: '7px 10px', color: '#a78bfa' }}>{ns.net}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Panel>
            </GridItem>
            <GridItem md={5}>
              <SectionHead>Storage Overview</SectionHead>
              <Panel>
                {!storage ? <Loading /> : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                      {[
                        ['PVs Total', storage.totalPV, '#7c3aed'],
                        ['PVs Bound', storage.boundPV, '#22d3ee'],
                        ['Capacity', `${(storage.totalCapacityGb / 1024).toFixed(1)} TB`, '#38bdf8'],
                        ['Used', `${(storage.usedCapacityGb / 1024).toFixed(1)} TB`, '#f59e0b'],
                      ].map(([l, v, c]) => (
                        <div key={l} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                          <div style={{ fontSize: '0.68em', color: 'var(--moh-text-muted)', textTransform: 'uppercase' }}>{l}</div>
                          <div style={{ fontSize: '1.3em', fontWeight: 800, color: c, marginTop: 2 }}>{v}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginBottom: 10, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>Storage Classes</div>
                    {storage.storageClasses.map(sc => (
                      <div key={sc.name} style={{ marginBottom: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.8em' }}>
                          <code style={{ color: 'var(--moh-text-code)' }}>{sc.name}</code>
                          <span style={{ color: 'var(--moh-text-muted)' }}>{sc.usedGb}/{sc.totalGb} GB</span>
                        </div>
                        <MiniBar pct={(sc.usedGb / sc.totalGb) * 100} color="#a78bfa" />
                      </div>
                    ))}
                    <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid rgba(244,63,94,0.2)', fontSize: '0.8em' }}>
                      <div style={{ color: '#f43f5e', fontWeight: 700, marginBottom: 4 }}>etcd Storage</div>
                      <div style={{ color: 'var(--moh-text-muted)' }}>DB: <b style={{ color: '#22d3ee' }}>{storage.etcd.db_gb} GB</b> / {storage.etcd.quota_gb} GB · Fragmentation: <b style={{ color: '#f59e0b' }}>{storage.etcd.fragmentation_pct}%</b></div>
                    </div>
                  </>
                )}
              </Panel>
            </GridItem>
          </Grid>

          {/* ── Row 6: Network + API Server ── */}
          <Grid hasGutter style={{ marginBottom: 20 }}>
            <GridItem md={6}>
              <SectionHead>Network Layer (OVN-Kubernetes)</SectionHead>
              <Panel>
                {!network ? <Loading /> : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                      {[
                        ['Ingress RPS', network.ingressRps, '#22d3ee'],
                        ['Latency', `${network.ingressLatencyMs}ms`, '#f59e0b'],
                        ['DNS QPS', network.dnsQps, '#a78bfa'],
                        ['Active Policies', network.activePolicies, '#0891b2'],
                      ].map(([l, v, c]) => (
                        <div key={l} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                          <div style={{ fontSize: '0.68em', color: 'var(--moh-text-muted)', textTransform: 'uppercase' }}>{l}</div>
                          <div style={{ fontSize: '1.25em', fontWeight: 800, color: c, marginTop: 2 }}>{v}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
                      {[['OVN Northbound', network.ovnNorthbound], ['OVN Southbound', network.ovnSouthbound]].map(([name, d]) => (
                        <div key={name} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', flex: 1 }}>
                          <div style={{ fontSize: '0.75em', color: 'var(--moh-text-muted)', marginBottom: 4 }}>{name}</div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22d3ee' }} />
                            <span style={{ color: '#22d3ee', fontSize: '0.82em' }}>{d.status}</span>
                            <span style={{ color: 'var(--moh-text-muted)', fontSize: '0.75em' }}>{d.entries} entries</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)', marginBottom: 8 }}>Interface Statistics</div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8em' }}>
                      <thead><tr>{['Node','Iface','RX','TX','Drops'].map(h => <th key={h} style={{ padding: '5px 8px', color: 'var(--moh-text-muted)', textAlign: 'left', borderBottom: '1px solid var(--moh-border)', fontSize: '0.72em' }}>{h}</th>)}</tr></thead>
                      <tbody>
                        {network.interfaces.map((ifc, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                            <td style={{ padding: '5px 8px', color: 'var(--moh-text)' }}>{ifc.node}</td>
                            <td style={{ padding: '5px 8px' }}><code style={{ color: 'var(--moh-text-code)', fontSize: '0.9em' }}>{ifc.iface}</code></td>
                            <td style={{ padding: '5px 8px', color: '#22d3ee' }}>{ifc.rx_mbps}</td>
                            <td style={{ padding: '5px 8px', color: '#0891b2' }}>{ifc.tx_mbps}</td>
                            <td style={{ padding: '5px 8px', color: ifc.drops > 0 ? '#f59e0b' : 'var(--moh-text-muted)' }}>{ifc.drops}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </Panel>
            </GridItem>
            <GridItem md={6}>
              <SectionHead>API Server Metrics</SectionHead>
              <Panel>
                {!apiSrv ? <Loading /> : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                      {[
                        ['Req/s', apiSrv.requestsPerSecond, '#22d3ee'],
                        ['P50 Latency', `${apiSrv.latencyP50Ms}ms`, '#38bdf8'],
                        ['P99 Latency', `${apiSrv.latencyP99Ms}ms`, apiSrv.latencyP99Ms > 200 ? '#f43f5e' : '#f59e0b'],
                        ['Active Sessions', apiSrv.activeSessions, '#a78bfa'],
                        ['4xx Rate', `${apiSrv.errorRate4xx}%`, '#f59e0b'],
                        ['5xx Rate', `${apiSrv.errorRate5xx}%`, apiSrv.errorRate5xx > 1 ? '#f43f5e' : '#22d3ee'],
                      ].map(([l, v, c]) => (
                        <div key={l} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                          <div style={{ fontSize: '0.68em', color: 'var(--moh-text-muted)', textTransform: 'uppercase' }}>{l}</div>
                          <div style={{ fontSize: '1.1em', fontWeight: 800, color: c, marginTop: 2 }}>{v}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ fontSize: '0.78em', color: 'var(--moh-text-muted)', marginBottom: 8 }}>Request Verb Distribution</div>
                    <VerbDonut data={apiSrv.topVerbs} />
                    <div style={{ marginTop: 12, fontSize: '0.78em', color: 'var(--moh-text-muted)' }}>
                      Total requests: <b style={{ color: '#22d3ee' }}>{apiSrv.requestsTotal.toLocaleString()}</b> · Audit events: <b style={{ color: '#a78bfa' }}>{apiSrv.auditEvents.toLocaleString()}</b>
                    </div>
                  </>
                )}
              </Panel>
            </GridItem>
          </Grid>

          {/* ── Row 7: etcd deep panel ── */}
          <SectionHead>etcd Deep Health</SectionHead>
          <Panel style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
              <Gauge value={(s.etcd_db_gb / 8192) * 100} label="DB Used" size={100} />
              {[
                ['DB Size', `${s.etcd_db_gb} GB`, '#22d3ee'],
                ['Quota', '8192 GB', '#a78bfa'],
                ['WAL Latency', `${s.etcd_latency_ms}ms`, s.etcd_latency_ms > 500 ? '#f43f5e' : s.etcd_latency_ms > 100 ? '#f59e0b' : '#22d3ee'],
                ['Members', '3/3', '#22d3ee'],
                ['Health', 'Quorum OK', '#22d3ee'],
              ].map(([l, v, c]) => (
                <div key={l} style={{ padding: '10px 16px', borderRadius: 10, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', minWidth: 110 }}>
                  <div style={{ fontSize: '0.68em', color: 'var(--moh-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{l}</div>
                  <div style={{ fontSize: '1.2em', fontWeight: 800, color: c, marginTop: 4 }}>{v}</div>
                </div>
              ))}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {['oc rsh -n openshift-etcd etcd-master-0 etcdctl endpoint health --cluster', 'oc rsh -n openshift-etcd etcd-master-0 etcdctl endpoint status --cluster -w table'].map((cmd, i) => (
                  <div key={i} style={{ padding: '6px 12px', borderRadius: 6, background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border)', fontFamily: 'monospace', fontSize: '0.75em', color: 'var(--moh-text-code)' }}>{cmd}</div>
                ))}
              </div>
            </div>
          </Panel>

        </div>
      )}
    </PageSection>
  )
}
