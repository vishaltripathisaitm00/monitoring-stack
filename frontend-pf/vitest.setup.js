import '@testing-library/jest-dom'
import { vi } from 'vitest'

// jsdom polyfills PatternFly expects
global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollIntoView = () => {}
if (!window.matchMedia) {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
}

// Mock the MOH API so views render with realistic shapes (no network).
const RESP = (path) => {
  if (path.startsWith('/health')) return { provider: { mode: 'mock', live_backends: {} } }
  if (path.startsWith('/fleet')) return { summary: { total: 1, healthy: 1, degraded: 0, operators_degraded: 0 },
    clusters: [{ cluster: 'c1', verdict: 'HEALTHY', version: '4.16', nodes_ready: 3, nodes_total: 3, etcd_members_healthy: 3, etcd_members_total: 3, operators_degraded: 0 }] }
  if (path.startsWith('/targets')) return { clusters: [{ name: 'c1', url: 'u', token: 't' }], bastions: [{ name: 'b', ip: '1', user: 'a', key: 'k' }], registries: [{ name: 'r', url: 'u', port: '8443' }] }
  if (path.startsWith('/settings')) return { api_url: 'https://api', token: 't', namespaces: 'ns', backends: { prometheus_url: '', grafana_url: '', kiali_url: '' } }
  if (path.startsWith('/telemetry')) return [{ time: '10:00', cpu: 40, mem: 60, disk: 45, verdict: 'HEALTHY' }, { time: '10:01', cpu: 42, mem: 61, disk: 46, verdict: 'HEALTHY' }]
  if (path.startsWith('/operators')) return [{ name: 'etcd', version: '4.16', available: true, progressing: false, degraded: false, since: '', message: 'ok' }]
  if (path.startsWith('/etcd')) return { members: [{ id: 'a', name: 'm0', is_leader: true, db_size_mb: 900, raft_term: 5, health: 'healthy' }], db_size_total_gb: 80, wal_fsync_p99_ms: 3, peer_rtt_ms: 1, verdict: 'HEALTHY', alarms: [], last_defrag: '2026-06-01', slow_apply_alerts_24h: 0 }
  if (path.startsWith('/certificates')) return [{ name: 'kube-apiserver', source: 's', expires: '2027', days_to_expiry: 280, light: 'green', auto_rotation: 'manual' }]
  if (path.startsWith('/disconnected')) return { oc_mirror: { last_sync: 'now', channels: ['stable-4.16'], images_synced: 2000, errors: 0, command: 'oc mirror' }, registries: [{ name: 'r', host: 'h', pods: [{ name: 'quay-app', status: 'Running' }], storage_used_pct: 40, tls_days_to_expiry: 100, sync_status: 'GREEN' }], idms: [{ source: 'a', mirror: 'b', applied: true }], pull_secret: { registries: ['x'], auth_valid: true } }
  if (path.startsWith('/binaries')) return { bastion: 'b', binaries: [{ tool: 'oc', version: '4.16', path: '/usr/bin', sha256_verified: true, last_updated: '2026' }], rhcos_images: [{ version: '416', arch: 'x86_64', type: 'ISO', size_mb: 1024 }], http_server: { status: 'ONLINE', note: 'pxe' } }
  if (path.startsWith('/scheduling')) return { cluster: 'c1', node_taints: [{ node: 'm0', taints: [{ key: 'k', value: 'v', effect: 'NoSchedule' }] }, { node: 'w0', taints: [] }], workloads: [{ name: 'app', namespace: 'ns', kind: 'Deployment', replicas: 3, ready: 3, readiness_probe: true, liveness_probe: true, pdb: true, anti_affinity: true, node_affinity: true, tolerations: 1, resilience: 100, risk: 'LOW' }], network_policies: [{ namespace: 'ns', name: 'deny', ingress: 'deny', egress: 'allow' }], summary: { workloads: 1, without_readiness: 0, without_pdb: 0, without_anti_affinity: 0, high_risk: 0, tainted_nodes: 1, namespaces_without_netpol: 0 } }
  if (path.startsWith('/alerts')) return [{ id: '1', name: 'EtcdMemberDown', severity: 'CRITICAL', target: 'c1', since: '1h', status: 'Firing' }]
  if (path.startsWith('/events')) return [{ id: 'e1', title: 'Test event', type: 'Info', target: 'c1', message: 'hello', timestamp: 't', read: false }]
  if (path.startsWith('/chatbot')) return { type: 'text', message: 'ok' }
  if (path.startsWith('/notifications/status')) return { channels: { email: false, sms: false, whatsapp: false, chat: false } }
  if (path.startsWith('/remediation/status')) return { aap: false, eda: false, mapped_alerts: [] }
  if (path.startsWith('/reports')) return [{ id: 'r1', title: 'Report', scope: 'All', format: 'HTML', size: '2 KB', summary: 's', creator: 'V', timestamp: 't', content: '#x' }]
  return {}
}

global.fetch = vi.fn((url) => {
  const path = String(url).replace('/api/v1', '')
  return Promise.resolve({ ok: true, json: () => Promise.resolve(RESP(path)) })
})
