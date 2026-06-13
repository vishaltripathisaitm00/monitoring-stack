/* ===========================================================================
   Cognitive Operations Interface (COI) — component kit
   Flat · sharp · dark-first · semantic colour only · 8px radius · 90% signal.
   Every module renders: Context Bar → KPI → Insights → Data → Actions.
   =========================================================================== */
import { useState } from 'react'

export const STATE = {
  ok:   { c: 'var(--state-ok)',   t: 'Healthy'  },
  warn: { c: 'var(--state-warn)', t: 'Warning'  },
  crit: { c: 'var(--state-crit)', t: 'Critical' },
  info: { c: 'var(--state-info)', t: 'Info'     },
  ai:   { c: 'var(--moh-ai)',     t: 'AI'       },
  idle: { c: 'var(--moh-text-muted)', t: '—'    },
}
const sc = (s) => (STATE[s] || STATE.idle).c

/* ── Context Bar — page identity + live meta ──────────────────────────────── */
export function ContextBar({ title, subtitle, meta = [] }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--moh-text-heading)', margin: 0 }}>{title}</h1>
        {subtitle && <p style={{ fontSize: 13, color: 'var(--moh-text-muted)', margin: '4px 0 0' }}>{subtitle}</p>}
      </div>
      {meta.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {meta.map((m, i) => (
            <span key={i} style={{ fontSize: 12, color: 'var(--moh-text-muted)', border: '1px solid var(--moh-border)', borderRadius: 6, padding: '4px 10px' }}>
              <span style={{ opacity: 0.7 }}>{m.k}</span> <b style={{ color: 'var(--moh-text)' }}>{m.v}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── KPI tile — flat, semantic accent bar, hover detail ───────────────────── */
export function Kpi({ label, value, state = 'info', delta, hint }) {
  const tip = hint || `${label}: ${value} — ${(STATE[state] || STATE.idle).t}${delta ? ` (${delta.v})` : ''}`
  return (
    <div className="coi-kpi" title={tip}
      style={{ background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderRadius: 8, padding: '16px 18px', position: 'relative', overflow: 'hidden', cursor: 'help' }}>
      <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: sc(state) }} />
      <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--moh-text-muted)', marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 28, fontWeight: 800, lineHeight: 1, color: 'var(--moh-text-heading)' }}>{value}</span>
        {delta && <span style={{ fontSize: 12, fontWeight: 600, color: sc(delta.state || 'idle') }}>{delta.v}</span>}
      </div>
    </div>
  )
}

export function KpiRow({ items }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(180px, 1fr))`, gap: 12, marginBottom: 24 }}>
      {items.map((k, i) => <Kpi key={i} {...k} />)}
    </div>
  )
}

/* ── Status pill ──────────────────────────────────────────────────────────── */
export function StatusPill({ state = 'idle', children }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: sc(state) }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: sc(state) }} />
      {children || (STATE[state] || STATE.idle).t}
    </span>
  )
}

/* ── Section block ────────────────────────────────────────────────────────── */
export function Section({ title, hint, action, children }) {
  return (
    <section style={{ marginBottom: 24 }}>
      {(title || action) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--moh-text-heading)', margin: 0 }}>{title}</h2>
            {hint && <p style={{ fontSize: 12, color: 'var(--moh-text-muted)', margin: '2px 0 0' }}>{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/* ── AI Insight line ──────────────────────────────────────────────────────── */
export function Insight({ level = 'info', text }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderLeft: `3px solid ${sc(level)}`, borderRadius: 8, padding: '10px 12px' }}>
      <span style={{ fontSize: 13, color: sc(level), fontWeight: 700, lineHeight: 1.5 }}>•</span>
      <span style={{ fontSize: 13, color: 'var(--moh-text)', lineHeight: 1.5 }}>{text}</span>
    </div>
  )
}

/* extract searchable text from a cell (string/number/React element) */
function cellText(c) {
  if (c == null || c === false) return ''
  if (typeof c === 'string' || typeof c === 'number') return String(c)
  if (Array.isArray(c)) return c.map(cellText).join(' ')
  if (c.props) return cellText(c.props.children)
  return ''
}

/* ── Data table — clean, dense, semantic cells + filter ───────────────────── */
export function DataTable({ cols, rows, search }) {
  rows = Array.isArray(rows) ? rows : []
  cols = cols || []
  const showSearch = search ?? rows.length > 8
  const [q, setQ] = useState('')
  const filtered = q ? rows.filter(r => r.some(c => cellText(c).toLowerCase().includes(q.toLowerCase()))) : rows
  return (
    <div>
      {showSearch && (
        <div style={{ position: 'relative', marginBottom: 10, maxWidth: 300 }}>
          <span style={{ position: 'absolute', left: 10, top: 7, color: 'var(--moh-text-muted)', fontSize: 12 }}>🔍</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={`Filter ${rows.length} rows…`}
            style={{ width: '100%', height: 30, padding: '0 10px 0 30px', borderRadius: 6, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', color: 'var(--moh-text)', fontSize: 12.5, outline: 'none' }} />
        </div>
      )}
    <div style={{ border: '1px solid var(--moh-border)', borderRadius: 8, overflow: 'hidden', background: 'var(--moh-surface)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: 'var(--moh-surface-2)' }}>
            {cols.map((c, i) => (
              <th key={i} style={{ textAlign: 'left', padding: '10px 14px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--moh-text-muted)', fontWeight: 600, borderBottom: '1px solid var(--moh-border)' }}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map((r, ri) => (
            <tr key={ri} className="coi-row" style={{ borderBottom: ri < filtered.length - 1 ? '1px solid var(--moh-border)' : 'none' }}>
              {r.map((cell, ci) => (
                <td key={ci} style={{ padding: '10px 14px', color: 'var(--moh-text)', verticalAlign: 'middle' }}>{cell}</td>
              ))}
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr><td colSpan={cols.length} style={{ padding: 24, textAlign: 'center', color: 'var(--moh-text-muted)', fontSize: 13 }}>{q ? 'No rows match your filter.' : 'No records.'}</td></tr>
          )}
        </tbody>
      </table>
    </div>
    </div>
  )
}

/* ── Service-mesh topology graph (SVG) ────────────────────────────────────── */
export function MeshTopology({ nodes = [], edges = [], namespace }) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]))
  const col = (n) => (n.err > 1 ? 'var(--state-crit)' : n.lat > 50 ? 'var(--state-warn)' : 'var(--state-ok)')
  return (
    <div style={{ border: '1px solid var(--moh-border)', borderRadius: 8, background: 'var(--moh-surface)', padding: 16 }}>
      <div style={{ fontSize: 12, color: 'var(--moh-text-muted)', marginBottom: 8 }}>Namespace <b style={{ color: 'var(--moh-text)' }}>{namespace || '—'}</b> · 🔒 = mTLS</div>
      <svg viewBox="0 0 540 320" style={{ width: '100%', maxHeight: 380 }}>
        {edges.map((e, i) => {
          const a = byId[e.from], b = byId[e.to]
          if (!a || !b) return null
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--moh-border-accent)" strokeWidth="1.5" markerEnd="url(#arrow)" />
              {e.mtls && <text x={mx} y={my - 4} fontSize="11" textAnchor="middle">🔒</text>}
            </g>
          )
        })}
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="20" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="var(--moh-text-muted)" />
          </marker>
        </defs>
        {nodes.map((n) => (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r="22" fill="var(--moh-surface-2)" stroke={col(n)} strokeWidth="2" />
            <text x={n.x} y={n.y + 4} fontSize="10" textAnchor="middle" fill="var(--moh-text)" fontWeight="600">{n.label?.slice(0, 8)}</text>
            <text x={n.x} y={n.y + 38} fontSize="9" textAnchor="middle" fill="var(--moh-text-muted)">{n.rps != null ? `${n.rps} rps` : ''}{n.lat != null ? ` · ${n.lat}ms` : ''}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

/* ── Action bar ───────────────────────────────────────────────────────────── */
export function ActionBar({ actions, onAction }) {
  actions = Array.isArray(actions) ? actions : []
  if (!actions.length) return null
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 20 }}>
      {actions.map((a, i) => (
        <button key={i} onClick={() => onAction && onAction(a)}
          style={{ fontSize: 13, fontWeight: 600, padding: '7px 14px', borderRadius: 6, cursor: 'pointer',
            background: i === 0 ? 'var(--state-info)' : 'transparent',
            border: `1px solid ${i === 0 ? 'var(--state-info)' : 'var(--moh-border-accent)'}`,
            color: i === 0 ? '#fff' : 'var(--moh-text)' }}>
          {a}
        </button>
      ))}
    </div>
  )
}

/* ── Module sub-tabs (Overview / Inventory / Configuration / …) ───────────── */
export function ModuleTabs({ tabs, active, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--moh-border)', marginBottom: 24, overflowX: 'auto' }}>
      {tabs.map((t) => {
        const on = t === active
        return (
          <button key={t} onClick={() => onChange(t)}
            style={{ fontSize: 13, fontWeight: 600, padding: '10px 14px', cursor: 'pointer', whiteSpace: 'nowrap',
              background: 'transparent', border: 'none',
              color: on ? 'var(--moh-text-heading)' : 'var(--moh-text-muted)',
              boxShadow: on ? 'inset 0 -2px 0 var(--state-info)' : 'none' }}>
            {t}
          </button>
        )
      })}
    </div>
  )
}

/* ── Module scaffold — drives every business module from a spec ───────────── */
export function Module({ spec, onAction, live, loading }) {
  const tabs = spec.tabs || ['Overview']
  const [tab, setTab] = useState(tabs[0])
  const view = (spec.views && spec.views[tab]) || {}
  const isOverview = tab === 'Overview'

  return (
    <div>
      <ContextBar title={spec.title} subtitle={spec.subtitle}
        meta={[
          ...(spec.meta || []),
          ...(loading ? [] : live ? [{ k: '', v: 'live' }] : []),
        ]} />
      {/* live indicator */}
      <div style={{ marginTop: -16, marginBottom: 16, height: 16 }}>
        {loading
          ? <span className="coi-live" style={{ color: 'var(--moh-text-muted)' }}><span className="coi-skel" style={{ width: 70, height: 12, display: 'inline-block' }} /></span>
          : live && <span className="coi-live"><span className="pulse" /> Live data · backend connected</span>}
      </div>

      <ModuleTabs tabs={tabs} active={tab} onChange={setTab} />

      {isOverview && spec.kpis && <KpiRow items={spec.kpis} />}

      {isOverview && spec.insights && spec.insights.length > 0 && (
        <Section title="Insights" hint="Generated by Meghadoot AI from correlated signals">
          <div style={{ display: 'grid', gap: 8 }}>
            {spec.insights.map((it, i) => <Insight key={i} {...it} />)}
          </div>
        </Section>
      )}

      {view.table && (
        <Section title={view.title || tab} hint={view.hint} action={view.action}>
          <DataTable cols={view.table.cols} rows={view.table.rows} />
        </Section>
      )}
      {view.custom}

      <ActionBar actions={view.actions || (isOverview ? spec.actions : null)} onAction={onAction} />
    </div>
  )
}

/* ── Edit drawer — reusable editable form for CRUD / configuration ────────── */
export function EditDrawer({ open, title, fields = [], values = {}, onChange, onSave, onClose, saving }) {
  if (!open) return null
  return (
    <>
      <div className="coi-drawer-scrim" onClick={onClose} />
      <div className="coi-drawer" role="dialog" aria-label={title}>
        <div className="coi-drawer-head">
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--moh-text-heading)' }}>{title}</div>
          <button onClick={onClose} aria-label="close" style={{ background: 'transparent', border: 'none', color: 'var(--moh-text-muted)', cursor: 'pointer', fontSize: 16 }}>✕</button>
        </div>
        <div className="coi-drawer-body">
          {fields.map((f) => (
            <div className="coi-field" key={f.name}>
              <label>{f.label}{f.required && <span style={{ color: 'var(--state-crit)' }}> *</span>}</label>
              {f.type === 'select' ? (
                <select value={values[f.name] ?? ''} onChange={e => onChange(f.name, e.target.value)}>
                  {(f.options || []).map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea rows={f.rows || 3} value={values[f.name] ?? ''} placeholder={f.placeholder} onChange={e => onChange(f.name, e.target.value)} />
              ) : (
                <input type={f.type || 'text'} value={values[f.name] ?? ''} placeholder={f.placeholder} onChange={e => onChange(f.name, e.target.value)} />
              )}
              {f.hint && <span style={{ fontSize: 11, color: 'var(--moh-text-muted)' }}>{f.hint}</span>}
            </div>
          ))}
        </div>
        <div className="coi-drawer-foot">
          <button onClick={onClose} style={{ fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 6, background: 'transparent', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', cursor: 'pointer' }}>Cancel</button>
          <button onClick={onSave} disabled={saving} style={{ fontSize: 13, fontWeight: 700, padding: '8px 18px', borderRadius: 6, background: 'var(--state-info)', border: '1px solid var(--state-info)', color: '#fff', cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </>
  )
}
