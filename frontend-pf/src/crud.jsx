/* ===========================================================================
   CRUD layer — makes operable Centers fully Create / Edit / Delete capable.
   Two backends:
     • tab.api  → server-authoritative (Identity Center → /api/v1/iam/*)
     • tab.collection → local persistent store (other operable centers)
   Every change is audited (backend events log or store audit).
   =========================================================================== */
import { useState, useEffect, useCallback } from 'react'
import { ContextBar, ModuleTabs, DataTable, StatusPill, EditDrawer, Section, KpiRow } from './coi.jsx'
import { store } from './store.js'
import { api, post, put, del } from './api.js'

const sev = (s) => {
  s = String(s).toLowerCase()
  if (s.includes('crit') || s.includes('fail') || s.includes('deny') || s.includes('suspend') || s.includes('outofsync') || s.includes('disabled')) return 'crit'
  if (s.includes('warn') || s.includes('pending') || s.includes('report') || s.includes('gap') || s.includes('unstable') || s.includes('progress')) return 'warn'
  if (s.includes('active') || s.includes('connected') || s.includes('enabled') || s.includes('ok') || s.includes('healthy') || s.includes('synced') || s.includes('ready') || s.includes('success') || s.includes('allow') || s === 'on') return 'ok'
  return 'info'
}

/* unified data hook — backend (tab.api) or local store (tab.collection) */
function useRows(tab) {
  const arr = (d) => (Array.isArray(d) ? d : [])
  const [rows, setRows] = useState(() => tab.api ? [] : arr(store.list(tab.collection)))
  const refresh = useCallback(() => {
    if (tab.api) api(`/${tab.api}`).then(d => setRows(arr(d))).catch(() => setRows([]))
    else setRows(arr(store.list(tab.collection)))
  }, [tab.api, tab.collection])
  useEffect(() => {
    refresh()
    const ev = tab.api ? 'moh-iam' : 'moh-store'
    window.addEventListener(ev, refresh)
    return () => window.removeEventListener(ev, refresh)
  }, [refresh, tab.api])
  return [rows, refresh]
}

async function mutate(tab, op) {
  if (tab.api) {
    if (op.type === 'create') await post(`/${tab.api}`, op.values)
    else if (op.type === 'update') await put(`/${tab.api}/${op.id}`, op.values)
    else if (op.type === 'delete') await del(`/${tab.api}/${op.id}`)
    window.dispatchEvent(new CustomEvent('moh-iam'))
  } else {
    if (op.type === 'create') store.create(tab.collection, op.values)
    else if (op.type === 'update') store.update(tab.collection, op.id, op.values)
    else if (op.type === 'delete') store.remove(tab.collection, op.id)
  }
}

function cell(col, row) {
  const v = row[col.key]
  if (col.render) return col.render(v, row)
  if (col.badge) return <StatusPill state={sev(v)}>{v}</StatusPill>
  return v ?? '—'
}

/* ── editable collection table ────────────────────────────────────────────── */
function CrudTable({ tab }) {
  const [rows] = useRows(tab)
  const [drawer, setDrawer] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [saving, setSaving] = useState(false)

  const openNew = () => setDrawer({ mode: 'create', values: tab.defaults || {} })
  const openEdit = (row) => setDrawer({ mode: 'edit', id: row.id, values: { ...row } })
  const setField = (n, val) => setDrawer(d => ({ ...d, values: { ...d.values, [n]: val } }))
  const save = async () => {
    setSaving(true)
    try {
      if (drawer.mode === 'create') await mutate(tab, { type: 'create', values: drawer.values })
      else await mutate(tab, { type: 'update', id: drawer.id, values: drawer.values })
    } finally { setSaving(false); setDrawer(null) }
  }
  const doDelete = async () => { await mutate(tab, { type: 'delete', id: confirm.id }); setConfirm(null) }

  const cols = [...tab.columns.map(c => c.label), ...(tab.readOnly ? [] : ['Actions'])]

  return (
    <Section title={tab.title || tab.name} hint={tab.hint}
      action={!tab.readOnly && tab.create !== false && (
        <button onClick={openNew} style={{ fontSize: 13, fontWeight: 700, padding: '7px 14px', borderRadius: 6, background: 'var(--state-info)', border: '1px solid var(--state-info)', color: '#fff', cursor: 'pointer' }}>
          ＋ New {tab.singular || tab.name.replace(/s$/, '')}
        </button>
      )}>
      <DataTable cols={cols} rows={rows.map(row => [
        ...tab.columns.map(c => cell(c, row)),
        ...(tab.readOnly ? [] : [(
          <div key="a" style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => openEdit(row)} title="Edit" style={{ fontSize: 12, padding: '4px 9px', borderRadius: 5, background: 'transparent', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', cursor: 'pointer' }}>✎ Edit</button>
            <button onClick={() => setConfirm(row)} title="Delete" style={{ fontSize: 12, padding: '4px 9px', borderRadius: 5, background: 'transparent', border: '1px solid rgba(255,82,82,0.4)', color: 'var(--state-crit)', cursor: 'pointer' }}>🗑</button>
          </div>
        )]),
      ])} />

      <EditDrawer open={!!drawer} title={`${drawer?.mode === 'create' ? 'New' : 'Edit'} ${tab.singular || tab.name.replace(/s$/, '')}`}
        fields={tab.fields} values={drawer?.values || {}} saving={saving}
        onChange={setField} onSave={save} onClose={() => setDrawer(null)} />

      {confirm && (
        <>
          <div className="coi-drawer-scrim" onClick={() => setConfirm(null)} />
          <div style={{ position: 'fixed', top: '40%', left: '50%', transform: 'translate(-50%,-50%)', width: 380, background: 'var(--moh-surface)', border: '1px solid var(--moh-border-accent)', borderRadius: 8, zIndex: 10600, padding: 22, boxShadow: '0 16px 48px rgba(0,0,0,0.45)' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--moh-text-heading)', marginBottom: 8 }}>Delete {confirm.name || confirm.email || 'item'}?</div>
            <p style={{ fontSize: 13, color: 'var(--moh-text-muted)', margin: '0 0 18px' }}>This action is recorded in the audit log and cannot be undone.</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirm(null)} style={{ fontSize: 13, padding: '8px 16px', borderRadius: 6, background: 'transparent', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', cursor: 'pointer' }}>Cancel</button>
              <button onClick={doDelete} style={{ fontSize: 13, fontWeight: 700, padding: '8px 18px', borderRadius: 6, background: 'var(--state-crit)', border: '1px solid var(--state-crit)', color: '#fff', cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        </>
      )}
    </Section>
  )
}

function ReadTable({ tab }) {
  const [rows] = useRows(tab)
  return (
    <Section title={tab.title || tab.name} hint={tab.hint}>
      <DataTable cols={tab.columns.map(c => c.label)} rows={rows.map(row => tab.columns.map(c => cell(c, row)))} />
    </Section>
  )
}

/* ── CrudModule — a Center made of editable / read tabs ───────────────────── */
export function CrudModule({ spec }) {
  const tabs = spec.tabs
  const [tabName, setTabName] = useState(tabs[0].name)
  const [kpis, setKpis] = useState(() => typeof spec.kpis === 'function' ? spec.kpis() : spec.kpis)
  const tab = tabs.find(t => t.name === tabName) || tabs[0]

  useEffect(() => {
    const recompute = () => {
      if (spec.kpisLoad) spec.kpisLoad().then(setKpis).catch(() => {})
      else if (typeof spec.kpis === 'function') setKpis(spec.kpis())
    }
    recompute()
    window.addEventListener('moh-store', recompute)
    window.addEventListener('moh-iam', recompute)
    return () => { window.removeEventListener('moh-store', recompute); window.removeEventListener('moh-iam', recompute) }
  }, [spec])

  return (
    <div>
      <ContextBar title={spec.title} subtitle={spec.subtitle} meta={spec.meta} />
      <div style={{ marginTop: -16, marginBottom: 16, height: 16 }}>
        <span className="coi-live"><span className="pulse" /> {spec.backend ? 'Live · server-backed & audited' : 'Operable · changes are persisted & audited'}</span>
      </div>
      <ModuleTabs tabs={tabs.map(t => t.name)} active={tabName} onChange={setTabName} />
      {tab.name === tabs[0].name && kpis && <KpiRow items={kpis} />}
      {tab.render ? tab.render() : tab.readOnly ? <ReadTable tab={tab} /> : <CrudTable tab={tab} />}
    </div>
  )
}
