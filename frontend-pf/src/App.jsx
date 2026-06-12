import { useState, useEffect, useMemo, useCallback } from 'react'
import { Module } from './coi.jsx'
import { getSpecs } from './moduleSpecs.jsx'
import Chatbot from './Chatbot.jsx'
import { api, post } from './api.js'

/* ── Business-function navigation (gui.md information architecture) ────────── */
const NAV = [
  { group: 'Overview', items: [
    ['home', '🏠', 'Home'],
    ['executive', '🎯', 'Executive Center'],
  ]},
  { group: 'Operations', items: [
    ['operations', '⚙️', 'Platform Operations'],
    ['kubernetes', '☸️', 'Kubernetes & OpenShift'],
    ['applications', '📦', 'Applications'],
  ]},
  { group: 'Intelligence', items: [
    ['observability', '📊', 'Observability'],
    ['security', '🔒', 'Security'],
    ['virtualization', '🖥️', 'Virtualization'],
    ['ai-platform', '🤖', 'AI Platform'],
    ['registry', '📥', 'Registry'],
  ]},
  { group: 'Govern & Manage', items: [
    ['automation', '🔄', 'Automation'],
    ['capacity', '📈', 'Capacity & FinOps'],
    ['governance', '🛡️', 'Governance'],
    ['reports', '📑', 'Reports'],
    ['administration', '⚙️', 'Administration'],
  ]},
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

/* ── Login gate ───────────────────────────────────────────────────────────── */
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

/* ── AI context pane (fully collapsible) ──────────────────────────────────── */
function AiPane({ spec, onAction, onClose }) {
  const ins = spec.insights || []
  const acts = spec.actions || []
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

/* ── Embedded live console overlay ────────────────────────────────────────── */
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

/* ── App ──────────────────────────────────────────────────────────────────── */
export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => localStorage.getItem('moh_logged_in') === 'true')
  const [view, setView] = useState('home')
  const [theme, setTheme] = useState('dark')
  const [navCollapsed, setNavCollapsed] = useState(false)
  const [aiOpen, setAiOpen] = useState(true)
  const [cmdkOpen, setCmdkOpen] = useState(false)
  const [cmdq, setCmdq] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [events, setEvents] = useState([])
  const [console_, setConsole] = useState(null)
  const [toast, setToast] = useState('')

  const specs = useMemo(() => getSpecs(), [])
  const spec = specs[view] || specs.home

  useEffect(() => { document.documentElement.classList.toggle('pf-v6-theme-dark', theme === 'dark') }, [theme])
  const loadEvents = useCallback(() => api('/events').then(setEvents).catch(() => {}), [])
  useEffect(() => { if (loggedIn) { loadEvents(); const t = setInterval(loadEvents, 20000); return () => clearInterval(t) } }, [loggedIn, loadEvents])

  /* Global keyboard: Ctrl/⌘+K opens palette; Esc closes whatever is open (in priority order) */
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); setCmdkOpen(o => !o); return }
      if (e.key === 'Escape') {
        if (console_) { setConsole(null); return }
        if (cmdkOpen)  { setCmdkOpen(false); return }
        if (chatOpen)  { setChatOpen(false); return }
        if (notifOpen) { setNotifOpen(false); return }
        if (userOpen)  { setUserOpen(false); return }
        if (aiOpen)    { setAiOpen(false); return }
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [console_, cmdkOpen, chatOpen, notifOpen, userOpen, aiOpen])

  /* close transient menus on outside click */
  useEffect(() => {
    if (!userOpen && !notifOpen) return
    const h = () => { setUserOpen(false); setNotifOpen(false) }
    window.addEventListener('click', h)
    return () => window.removeEventListener('click', h)
  }, [userOpen, notifOpen])

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2600) }
  const handleAction = (label) => {
    if (/security console|live console/i.test(label)) setConsole(CONSOLE.shield)
    else if (/fleet console/i.test(label)) setConsole(CONSOLE.fleet)
    else flash(`${label} — queued`)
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
      {/* Top bar */}
      <header className="coi-topbar">
        <button className="coi-iconbtn" onClick={() => setNavCollapsed(c => !c)} aria-label="toggle navigation" title="Toggle navigation">☰</button>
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

      {/* Body */}
      <div className="coi-body">
        <nav className={`coi-nav${navCollapsed ? ' collapsed' : ''}`}>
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
          <Module spec={spec} onAction={handleAction} />
        </main>

        {aiOpen && <AiPane spec={spec} onAction={handleAction} onClose={() => setAiOpen(false)} />}
      </div>

      {/* Status bar */}
      <footer className="coi-status">
        <span>Cluster <b>PROD-01</b></span>
        <span>Region <b>IN-South</b></span>
        <span>Environment <b>Production</b></span>
        <span>Version <b>Meghadoot 3.0</b></span>
        <span style={{ marginLeft: 'auto' }}>Signed in as <b>admin@sbi.in</b></span>
      </footer>

      {/* Command palette */}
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

      {/* User menu */}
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
          <button className="coi-usermenu-item" onClick={() => { setView('administration'); setUserOpen(false) }}>⚙️ Administration</button>
          <button className="coi-usermenu-item" onClick={() => { setTheme(t => t === 'dark' ? 'light' : 'dark'); setUserOpen(false) }}>{theme === 'dark' ? '☀️ Light theme' : '🌙 Dark theme'}</button>
          <button className="coi-usermenu-item" onClick={signOut} style={{ color: 'var(--state-crit)', borderTop: '1px solid var(--moh-border)' }}>🚪 Sign out</button>
        </div>
      )}

      {/* Notifications */}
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

      {/* Live console overlay */}
      {console_ && <LiveConsole cfg={console_} onClose={() => setConsole(null)} />}

      {/* Copilot (floating — “Ask Meghadoot”) */}
      {!chatOpen && <button className="moh-fab" aria-label="Ask Meghadoot" title="Ask Meghadoot" onClick={() => setChatOpen(true)}>🤖</button>}
      <Chatbot open={chatOpen} onClose={() => setChatOpen(false)} />

      {/* Toast */}
      {toast && <div style={{ position: 'fixed', bottom: 40, left: '50%', transform: 'translateX(-50%)', background: 'var(--moh-surface)', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', padding: '10px 18px', borderRadius: 8, fontSize: 13, zIndex: 9999, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>{toast}</div>}
    </div>
  )
}
