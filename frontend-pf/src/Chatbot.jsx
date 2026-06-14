import React, { useState, useRef, useEffect } from 'react'
import { Button, TextInput, Spinner, Label } from '@patternfly/react-core'
import RobotIcon from '@patternfly/react-icons/dist/esm/icons/robot-icon'
import PaperPlaneIcon from '@patternfly/react-icons/dist/esm/icons/paper-plane-icon'
import TimesIcon from '@patternfly/react-icons/dist/esm/icons/times-icon'
import { post, sevColor } from './api.js'

// Renders a typed chatbot response (backend returns text | cluster_health |
// registry_status | diagnostic_alert | logs_console).
function BotBody({ r }) {
  if (!r) return null
  if (r.type === 'diagnostic_alert') {
    return (
      <div>
        <b>{r.target}</b> — alerts:
        {r.alerts.map((a, i) => (
          <div key={i} style={{ marginTop: 6 }}>
            <Label color={sevColor(a.severity)} isCompact>{a.severity}</Label>{' '}
            <b>{a.name}</b><div>{a.message}</div>
            <div className="moh-remedy">{a.remedy}</div>
          </div>
        ))}
      </div>
    )
  }
  if (r.type === 'cluster_health') {
    return (
      <div>
        <b>{r.target}</b> · <Label color={r.verdict === 'HEALTHY' ? 'green' : 'gold'} isCompact>{r.verdict}</Label>
        <div className="moh-mono">degraded ops: {r.degraded_operators} · cpu {r.cpu_load} · mem {r.mem_load}</div>
        <div style={{ marginTop: 4 }}>{r.recommendation}</div>
      </div>
    )
  }
  if (r.type === 'registry_status') {
    return <div><b>{r.target}</b> registry · score {r.score} · cpu {r.cpu} · mem {r.mem} · {r.storage}<div>{r.details}</div></div>
  }
  if (r.type === 'logs_console') {
    return <div className="moh-remedy">{r.logs.map((l, i) => <div key={i}>[{l.time}] {l.level} {l.text}</div>)}</div>
  }
  return <div>{r.message}</div>
}

export default function Chatbot({ open, onClose, onAction }) {
  const [msgs, setMsgs] = useState([
    { from: 'bot', r: { type: 'text', message: 'Hi — I am the MOH Co-Pilot. Ask about cluster health, alerts, registries, GPU/AI, virtualization, or logs.' } },
  ])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, open])

  const send = () => {
    const query = q.trim()
    if (!query || busy) return
    setMsgs((m) => [...m, { from: 'user', r: { type: 'text', message: query } }])
    setQ(''); setBusy(true)
    post('/ai/chat', { prompt: query })
      .then((r) => setMsgs((m) => [...m, { from: 'bot', r: { type: 'text', message: r.reply, provider: r.provider } }]))
      .catch(() => setMsgs((m) => [...m, { from: 'bot', r: { type: 'text', message: 'Meghadoot AI is unavailable.' } }]))
      .finally(() => setBusy(false))
  }

  if (!open) return null
  return (
    <div className="moh-chat" role="dialog" aria-label="MOH Co-Pilot">
      <div className="moh-chat-head">
        <span><RobotIcon /> &nbsp;Ask Meghadoot</span>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <Button variant="plain" aria-label="Configure AI" onClick={() => onAction?.('Configure AI Provider')} title="Configure AI Provider" style={{ padding: '0 4px', fontSize: 16 }}>⚙️</Button>
          <Button variant="plain" aria-label="close chat" onClick={onClose}><TimesIcon /></Button>
        </div>
      </div>
      <div className="moh-chat-body">
        {msgs.map((m, i) => (
          <div key={i} className={`moh-msg ${m.from}`}>
            <div className="moh-bubble"><BotBody r={m.r} /></div>
          </div>
        ))}
        {busy && <div className="moh-msg bot"><div className="moh-bubble"><Spinner size="md" /></div></div>}
        <div ref={endRef} />
      </div>
      <div className="moh-chat-input">
        <TextInput value={q} onChange={(_e, v) => setQ(v)} aria-label="ask"
          placeholder="Ask: is mumbai cluster healthy?"
          onKeyDown={(e) => e.key === 'Enter' && send()} />
        <Button variant="primary" aria-label="send" onClick={send}><PaperPlaneIcon /></Button>
      </div>
    </div>
  )
}
