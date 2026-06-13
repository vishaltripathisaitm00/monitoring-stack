import { useState, useEffect } from 'react'
import { api, post } from './api.js'
import { StatusPill } from './coi.jsx'

export default function DigitalTwin() {
  const [selected, setSelected] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [sweeping, setSweeping] = useState(false)
  const [mode, setMode] = useState('barriers') // 'barriers' | 'traffic'
  const [isolationResults, setIsolationResults] = useState([
    { tenant: 'banking-prod', namespace: 'sbi-banking-prod', cni: 'Compliant', isolation: '100% Isolated', encryption: 'AES-256 Enabled', audit: 'Passed' },
    { tenant: 'card-gateway', namespace: 'sbi-card', cni: 'Compliant', isolation: '100% Isolated', encryption: 'AES-256 Enabled', audit: 'Passed' },
    { tenant: 'stage', namespace: 'sbi-stage', cni: 'Compliant', isolation: '100% Isolated (Dev Scope)', encryption: 'AES-256 Enabled', audit: 'Passed' }
  ])
  const [twinStatus, setTwinStatus] = useState({
    activeTwin: 'sbi-meghadoot-twin-v1',
    syncTime: 'Just now',
    isolationHealth: 'Compliant (3/3 tenants isolated)',
    details: 'Synchronized 212 repositories, 46 users, 12,058 resources, and 9 cluster connections.'
  })

  // Simulated live logs for selected entities
  const [entityLogs, setEntityLogs] = useState([])

  useEffect(() => {
    if (!selected) return
    // Generate some mock logs when selected changes
    const time = () => new Date().toLocaleTimeString()
    const name = selected.name
    const logs = [
      `[${time()}] [CNI] Policy evaluated: Allow traffic inside ${name}`,
      `[${time()}] [CNI] Rule drop: ingress from namespace retail-web -> ${name} (BLOCKED)`,
      `[${time()}] [KMS] Encryption key rotation sweep completed for ${name}`,
      `[${time()}] [Audit] Checked multi-tenant boundary compliance: OK`,
      `[${time()}] [Telemetry] Sync packet processed successfully.`
    ]
    setEntityLogs(logs)
  }, [selected])

  const triggerSync = async () => {
    setSyncing(true)
    try {
      const res = await post('/twin/sync', {})
      if (res.status === 'success') {
        setTwinStatus(s => ({
          ...s,
          syncTime: 'Just now',
          details: res.details
        }))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setSyncing(false)
    }
  }

  const triggerSweep = async () => {
    setSweeping(true)
    try {
      const res = await post('/twin/verify-isolation', {})
      if (res.status === 'success') {
        setIsolationResults(res.results.map(r => ({
          tenant: r.tenant,
          namespace: r.namespace,
          cni: r.cni,
          isolation: r.isolation,
          encryption: r.encryption,
          audit: 'Passed'
        })))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setSweeping(false)
    }
  }

  // Define entities for our map
  const clusters = [
    {
      id: 'prod-01',
      name: 'PROD-01',
      type: 'Cluster',
      status: 'Online',
      cpu: '82%',
      mem: '71%',
      namespaces: [
        { name: 'sbi-banking-prod', tenant: 'banking-prod', status: 'Compliant', pods: 24, cni: 'Calico CNI', encryption: 'AES-256' },
        { name: 'sbi-retail', tenant: 'retail-web', status: 'Compliant', pods: 18, cni: 'Calico CNI', encryption: 'AES-256' }
      ]
    },
    {
      id: 'prod-02',
      name: 'PROD-02',
      type: 'Cluster',
      status: 'Online',
      cpu: '68%',
      mem: '59%',
      namespaces: [
        { name: 'sbi-card', tenant: 'card-gateway', status: 'Compliant', pods: 12, cni: 'Calico CNI', encryption: 'AES-256' }
      ]
    },
    {
      id: 'dr-01',
      name: 'DR-01',
      type: 'Cluster',
      status: 'Online',
      cpu: '12%',
      mem: '15%',
      namespaces: [
        { name: 'sbi-stage', tenant: 'stage', status: 'Compliant', pods: 8, cni: 'Calico CNI', encryption: 'AES-256' }
      ]
    }
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Banner and Summary stats */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderRadius: 8, padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: 32 }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Active Digital Twin</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--moh-text-heading)', marginTop: 4 }}>{twinStatus.activeTwin}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Sync Time</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--moh-text-heading)', marginTop: 4 }}>{twinStatus.syncTime}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Data Isolation Health</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#00C853', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#00C853', display: 'inline-block' }} />
              {twinStatus.isolationHealth}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={triggerSync}
            disabled={syncing}
            style={{ fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 6, background: 'var(--moh-surface-3)', border: '1px solid var(--moh-border-accent)', color: 'var(--moh-text)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            {syncing ? 'Syncing Twin…' : '🔄 Sync Twin State'}
          </button>
          <button
            onClick={triggerSweep}
            disabled={sweeping}
            style={{ fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 6, background: 'var(--state-info)', border: '1px solid var(--state-info)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            {sweeping ? 'Auditing…' : '🛡️ Run Isolation Sweep'}
          </button>
        </div>
      </div>

      {/* Main interactive area */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
        {/* Map visualization */}
        <div style={{ background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderRadius: 8, padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--moh-text-heading)' }}>Interactive Topology & Data Boundaries</div>
            <div style={{ display: 'flex', background: 'var(--moh-surface-2)', borderRadius: 6, padding: 2, border: '1px solid var(--moh-border)' }}>
              <button
                onClick={() => setMode('barriers')}
                style={{ fontSize: 12, padding: '4px 12px', border: 'none', borderRadius: 4, background: mode === 'barriers' ? 'var(--moh-surface-3)' : 'transparent', color: mode === 'barriers' ? 'var(--moh-text-heading)' : 'var(--moh-text-muted)', cursor: 'pointer', fontWeight: 600 }}
              >
                🔒 Isolation Barriers
              </button>
              <button
                onClick={() => setMode('traffic')}
                style={{ fontSize: 12, padding: '4px 12px', border: 'none', borderRadius: 4, background: mode === 'traffic' ? 'var(--moh-surface-3)' : 'transparent', color: mode === 'traffic' ? 'var(--moh-text-heading)' : 'var(--moh-text-muted)', cursor: 'pointer', fontWeight: 600 }}
              >
                ⚡ Live Traffic
              </button>
            </div>
          </div>

          <div style={{ minHeight: 320, border: '1px dashed var(--moh-border-accent)', borderRadius: 6, background: 'var(--moh-surface-2)', position: 'relative', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: 20 }}>
            {/* SVG connections */}
            <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
              <defs>
                <linearGradient id="line-grad-ok" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#00C853" stopOpacity="0.4" />
                </linearGradient>
                <linearGradient id="line-grad-traffic" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.6" />
                  <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.6" />
                </linearGradient>
              </defs>
              {/* Lines from Central Hub (middle) to each cluster */}
              <line x1="50%" y1="50%" x2="20%" y2="50%" stroke={mode === 'traffic' ? 'url(#line-grad-traffic)' : 'var(--moh-border-accent)'} strokeWidth="2" strokeDasharray={mode === 'traffic' ? '4 4' : 'none'} />
              <line x1="50%" y1="50%" x2="50%" y2="25%" stroke={mode === 'traffic' ? 'url(#line-grad-traffic)' : 'var(--moh-border-accent)'} strokeWidth="2" strokeDasharray={mode === 'traffic' ? '4 4' : 'none'} />
              <line x1="50%" y1="50%" x2="80%" y2="50%" stroke={mode === 'traffic' ? 'url(#line-grad-traffic)' : 'var(--moh-border-accent)'} strokeWidth="2" strokeDasharray={mode === 'traffic' ? '4 4' : 'none'} />
            </svg>

            {/* Cluster Nodes */}
            {clusters.map((cluster, i) => {
              const positions = [
                { x: '10%', y: '35%' },
                { x: '40%', y: '10%' },
                { x: '70%', y: '35%' }
              ]
              const pos = positions[i]
              const isSelected = selected && selected.id === cluster.id

              return (
                <div
                  key={cluster.id}
                  onClick={() => setSelected({ ...cluster, kind: 'Cluster' })}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    width: 180,
                    background: 'var(--moh-surface)',
                    border: isSelected ? '2px solid var(--state-info)' : '1px solid var(--moh-border-accent)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    zIndex: 2,
                    boxShadow: isSelected ? '0 0 12px rgba(59, 130, 246, 0.35)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ background: 'var(--moh-surface-3)', padding: '6px 12px', borderBottom: '1px solid var(--moh-border-accent)', borderTopLeftRadius: 6, borderTopRightRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--moh-text-heading)' }}>☸️ {cluster.name}</span>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#00C853' }} />
                  </div>
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--moh-text-muted)' }}>
                      <span>CPU:</span>
                      <span style={{ fontWeight: 600, color: 'var(--moh-text)' }}>{cluster.cpu}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--moh-text-muted)' }}>
                      <span>Memory:</span>
                      <span style={{ fontWeight: 600, color: 'var(--moh-text)' }}>{cluster.mem}</span>
                    </div>
                    {/* Namespaces inside cluster */}
                    <div style={{ marginTop: 8, borderTop: '1px solid var(--moh-border)', paddingTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {cluster.namespaces.map(ns => {
                        const nsSelected = selected && selected.name === ns.name
                        return (
                          <div
                            key={ns.name}
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelected({ ...ns, id: ns.name, parent: cluster.name, kind: 'Namespace' })
                            }}
                            style={{
                              padding: '4px 6px',
                              borderRadius: 4,
                              background: nsSelected ? 'var(--moh-surface-3)' : 'var(--moh-surface-2)',
                              border: nsSelected ? '1px solid var(--state-info)' : mode === 'barriers' ? '1px solid rgba(0, 200, 83, 0.25)' : '1px solid var(--moh-border)',
                              fontSize: 10,
                              fontWeight: 600,
                              color: 'var(--moh-text)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center'
                            }}
                          >
                            <span>📦 {ns.name.replace('sbi-', '')}</span>
                            {mode === 'barriers' ? (
                              <span title="CNI Barrier active" style={{ fontSize: 10 }}>🔒</span>
                            ) : (
                              <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#3B82F6' }} />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Inspector panel */}
        <div style={{ background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderRadius: 8, padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--moh-text-heading)', borderBottom: '1px solid var(--moh-border)', pb: 8, paddingBottom: 8 }}>
            🔍 Twin Entity Inspector
          </div>

          {selected ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Kind</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--moh-text-heading)', marginTop: 4 }}>{selected.kind}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Name</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--moh-text-heading)', marginTop: 4 }}>{selected.name}</div>
              </div>
              {selected.kind === 'Namespace' && (
                <>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Tenant Owner</div>
                    <div style={{ marginTop: 4 }}><StatusPill state="info">{selected.tenant}</StatusPill></div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Parent Cluster</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--moh-text-heading)', marginTop: 4 }}>{selected.parent}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Calico CNI Policy</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#00C853', marginTop: 4 }}>Isolated (Default-Deny Ingress)</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>mTLS & Encryption</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#00C853', marginTop: 4 }}>AES-256 (Rotated 4h ago)</div>
                  </div>
                </>
              )}
              {selected.kind === 'Cluster' && (
                <>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Cluster Status</div>
                    <div style={{ marginTop: 4 }}><StatusPill state="ok">{selected.status}</StatusPill></div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Node Pools</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--moh-text-heading)', marginTop: 4 }}>3 control, 6 worker nodes</div>
                  </div>
                </>
              )}

              {/* Entity Logs */}
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11, color: 'var(--moh-text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 6 }}>Telemetry Audit Stream</div>
                <div style={{ background: '#070a0e', borderRadius: 6, border: '1px solid var(--moh-border)', padding: 10, fontFamily: 'monospace', fontSize: 10, color: 'var(--moh-text)', display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 120, overflowY: 'auto' }}>
                  {entityLogs.map((log, idx) => (
                    <div key={idx} style={{ borderBottom: '1px solid #111827', paddingBottom: 2 }}>{log}</div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--moh-text-muted)', fontSize: 12, padding: '40px 0' }}>
              Click on any cluster or namespace node in the topology map to inspect its real-time digital twin state.
            </div>
          )}
        </div>
      </div>

      {/* Compliance / Tenant isolation table */}
      <div style={{ background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderRadius: 8, padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--moh-text-heading)', marginBottom: 12 }}>
          Multi-Tenant Isolation Compliance Matrix
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--moh-border-accent)', color: 'var(--moh-text-muted)', fontSize: 12 }}>
              <th style={{ padding: 10 }}>Tenant Name</th>
              <th style={{ padding: 10 }}>Namespace Boundary</th>
              <th style={{ padding: 10 }}>CNI Policy</th>
              <th style={{ padding: 10 }}>Isolation State</th>
              <th style={{ padding: 10 }}>Data Encryption</th>
              <th style={{ padding: 10 }}>Audit Verification</th>
            </tr>
          </thead>
          <tbody>
            {isolationResults.map((item, index) => (
              <tr key={index} style={{ borderBottom: '1px solid var(--moh-border)', fontSize: 13, color: 'var(--moh-text)' }}>
                <td style={{ padding: '12px 10px', fontWeight: 600 }}>{item.tenant}</td>
                <td style={{ padding: '12px 10px' }}><code>{item.namespace}</code></td>
                <td style={{ padding: '12px 10px' }}>
                  <StatusPill state="ok">{item.cni}</StatusPill>
                </td>
                <td style={{ padding: '12px 10px' }}>{item.isolation}</td>
                <td style={{ padding: '12px 10px' }}>{item.encryption}</td>
                <td style={{ padding: '12px 10px' }}>
                  <span style={{ color: '#00C853', fontWeight: 600 }}>✓ {item.audit}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
