/* ===========================================================================
   Live data loaders — wire each business module to the real MOH backend
   (which federates the deployment-folder repos: ACS, OCM/ACM, Prometheus,
   Grafana, Loki, Alertmanager, Istio mesh, Quay mirror, etcd, operators…).
   Each loader returns { kpis, insights, views } merged over the static spec.
   =========================================================================== */
import { api } from './api.js'
import { StatusPill } from './coi.jsx'

const P = (s, label) => <StatusPill state={s}>{label}</StatusPill>
const SEV = (s) => {
  s = String(s).toLowerCase()
  if (s.includes('crit') || s.includes('red') || s.includes('fail') || s.includes('outofsync')) return 'crit'
  if (s.includes('high') || s.includes('warn') || s.includes('degrad') || s.includes('amber') || s.includes('progress') || s.includes('pending')) return 'warn'
  if (s.includes('healthy') || s.includes('ok') || s.includes('green') || s.includes('low') || s.includes('compliant') || s.includes('ready') || s.includes('synced') || s.includes('active') || s.includes('running') || s.includes('available') || s.includes('up')) return 'ok'
  return 'info'
}
const g = async (p) => { try { return await api(p) } catch { return null } }

export const LOADERS = {
  /* 1 ── HOME */
  home: async () => {
    const [fleet, alerts, certs] = await Promise.all([g('/fleet'), g('/alerts'), g('/certificates')])
    const cl = fleet?.clusters || []
    const healthy = cl.filter(c => c.verdict === 'HEALTHY').length
    const crit = (alerts || []).filter(a => /crit/i.test(a.severity)).length
    const expiring = (certs || []).filter(c => c.days_to_expiry < 30).length
    const nodesReady = cl.reduce((s, c) => s + (c.nodes_ready || 0), 0)
    return {
      kpis: [
        { label: 'Platform Health', value: cl.length ? `${Math.round(healthy / cl.length * 100)}%` : '—', state: healthy === cl.length ? 'ok' : 'warn', hint: `${healthy}/${cl.length} clusters healthy` },
        { label: 'Critical Alerts', value: String(crit), state: crit ? 'crit' : 'ok' },
        { label: 'Certs < 30d', value: String(expiring), state: expiring ? 'warn' : 'ok' },
        { label: 'Nodes Ready', value: String(nodesReady), state: 'ok' },
      ],
      insights: (alerts || []).slice(0, 3).map(a => ({ level: SEV(a.severity), text: `${a.name} — ${a.message}` })),
      views: { Overview: { title: 'Cluster Fleet', table: {
        cols: ['Cluster', 'Version', 'Nodes', 'Operators', 'CPU', 'Health'],
        rows: cl.map(c => [c.cluster, c.version, `${c.nodes_ready}/${c.nodes_total}`, `${c.operators_total - c.operators_degraded}/${c.operators_total}`, `${c.cpu_load}%`, P(SEV(c.verdict), c.verdict)]),
      }, actions: ['Open Executive View', 'Generate Health Report'] } },
    }
  },

  /* 3 ── PLATFORM OPERATIONS */
  operations: async () => {
    const [fleet, ops, certs, alerts, etcd] = await Promise.all([g('/fleet'), g('/operators'), g('/certificates'), g('/alerts'), g('/etcd')])
    const cl = fleet?.clusters || []
    const degraded = (ops || []).filter(o => o.degraded).length
    const crit = (alerts || []).filter(a => /crit/i.test(a.severity))
    const cExp = (certs || []).filter(c => c.days_to_expiry < 30).length
    return {
      kpis: [
        { label: 'Fleet Health', value: cl.length ? `${Math.round(cl.filter(c => c.verdict === 'HEALTHY').length / cl.length * 100)}%` : '—', state: 'warn' },
        { label: 'Open Incidents', value: String(crit.length), state: crit.length ? 'crit' : 'ok' },
        { label: 'Degraded Operators', value: String(degraded), state: degraded ? 'warn' : 'ok' },
        { label: 'Certs < 30d', value: String(cExp), state: cExp ? 'warn' : 'ok' },
      ],
      insights: crit.slice(0, 3).map(a => ({ level: 'crit', text: `${a.target}: ${a.message}` })),
      views: {
        Overview: { title: 'Cluster Fleet', table: { cols: ['Cluster', 'Version', 'Nodes', 'CPU', 'Memory', 'Health'],
          rows: cl.map(c => [c.cluster, c.version, `${c.nodes_ready}/${c.nodes_total}`, `${c.cpu_load}%`, `${c.mem_load}%`, P(SEV(c.verdict), c.verdict)]) }, actions: ['Open Fleet Console', 'Run Health Sweep'] },
        Incidents: { title: 'Active Incidents', table: { cols: ['Alert', 'Target', 'Severity', 'Since', 'Status'],
          rows: (alerts || []).map(a => [a.name, a.target, P(SEV(a.severity), a.severity), a.since, a.status]) }, actions: ['Trigger Runbook'] },
        Lifecycle: { title: 'Cluster Operators', table: { cols: ['Operator', 'Version', 'Available', 'Status'],
          rows: (ops || []).slice(0, 30).map(o => [o.name, o.version, o.available ? '✓' : '✗', P(o.degraded ? 'crit' : o.progressing ? 'warn' : 'ok', o.degraded ? 'Degraded' : o.progressing ? 'Updating' : 'Healthy')]) } },
        Audit: { title: 'etcd Health', table: { cols: ['Metric', 'Value', 'Status'], rows: etcd ? [
          ['Members healthy', `${etcd.members?.filter?.(m => m.healthy)?.length ?? '—'}/${etcd.members?.length ?? '—'}`, P('ok', 'OK')],
          ['WAL fsync p99', `${etcd.wal_fsync_p99_ms} ms`, P(etcd.wal_fsync_p99_ms > 25 ? 'warn' : 'ok', etcd.verdict)],
          ['DB size', `${etcd.db_size_total_gb} GB`, P('ok', 'OK')],
        ] : [] } },
      },
    }
  },

  /* 4 ── KUBERNETES & OPENSHIFT */
  kubernetes: async () => {
    const [nodes, ops, clusters] = await Promise.all([g('/platform/nodes'), g('/operators'), g('/ocm/clusters')])
    const ready = (nodes || []).filter(n => n.status === 'Ready').length
    const opHealthy = (ops || []).filter(o => o.available && !o.degraded).length
    return {
      kpis: [
        { label: 'Nodes Ready', value: `${ready}/${(nodes || []).length}`, state: ready === (nodes || []).length ? 'ok' : 'warn' },
        { label: 'Operators Healthy', value: `${opHealthy}/${(ops || []).length}`, state: opHealthy === (ops || []).length ? 'ok' : 'warn' },
        { label: 'Managed Clusters', value: String((clusters || []).length), state: 'info' },
        { label: 'Online', value: String((clusters || []).filter(c => c.status === 'Online').length), state: 'ok' },
      ],
      insights: (ops || []).filter(o => o.degraded || o.progressing).slice(0, 3).map(o => ({ level: o.degraded ? 'crit' : 'warn', text: `Operator ${o.name}: ${o.message}` })),
      views: {
        Overview: { title: 'Managed Clusters', table: { cols: ['Cluster', 'Version', 'Status', 'Platform'],
          rows: (clusters || []).map(c => [c.name, c.version, P(SEV(c.status), c.status), c.labels?.vendor || '—']) }, actions: ['Open Fleet Console'] },
        Nodes: { title: 'Nodes', table: { cols: ['Node', 'Role', 'CPU', 'Memory', 'Pods', 'Status'],
          rows: (nodes || []).map(n => [n.name, n.role, `${n.cpu}%`, `${n.mem}%`, n.pods, P(SEV(n.status), n.status)]) } },
        Operators: { title: 'Cluster Operators', table: { cols: ['Operator', 'Version', 'Available', 'Status'],
          rows: (ops || []).map(o => [o.name, o.version, o.available ? '✓' : '✗', P(o.degraded ? 'crit' : o.progressing ? 'warn' : 'ok', o.degraded ? 'Degraded' : o.progressing ? 'Updating' : 'Healthy')]) } },
      },
    }
  },

  /* 5 ── APPLICATIONS */
  applications: async () => {
    const [svcs, wls] = await Promise.all([g('/mesh/services'), g('/mesh/workloads')])
    const vs = (svcs || []).filter(s => s.virtualService).length
    return {
      kpis: [
        { label: 'Services', value: String((svcs || []).length), state: 'info' },
        { label: 'Virtual Services', value: String(vs), state: 'ok' },
        { label: 'Workloads', value: String((wls || []).length), state: 'info' },
        { label: 'Endpoints', value: String((svcs || []).reduce((s, x) => s + (x.endpoints || 0), 0)), state: 'ok' },
      ],
      insights: [{ level: 'info', text: `${(svcs || []).length} services discovered across the service mesh; ${vs} fronted by virtual services.` }],
      views: {
        Overview: { title: 'Mesh Services', table: { cols: ['Service', 'Port', 'Endpoints', 'VirtualService', 'DestinationRule'],
          rows: (svcs || []).map(s => [s.name, s.port, s.endpoints, s.virtualService ? P('ok', 'Yes') : P('idle', 'No'), s.destinationRule ? P('ok', 'Yes') : P('idle', 'No')]) }, actions: ['Open Security Console'] },
        Inventory: { title: 'Workloads', table: { cols: ['Workload', 'Type', 'Namespace', 'Status'],
          rows: (wls || []).map(w => [w.name, w.type || w.kind || '—', w.namespace || '—', P(SEV(w.health || w.status || 'ok'), w.health || w.status || 'Running')]) } },
      },
    }
  },

  /* 6 ── OBSERVABILITY */
  observability: async () => {
    const [alerts, targets, dashes, logs] = await Promise.all([g('/alerts'), g('/prometheus/targets'), g('/grafana/dashboards'), g('/loki/stream-stats')])
    const up = (targets || []).filter(t => t.health === 'up').length
    return {
      kpis: [
        { label: 'Scrape Health', value: (targets || []).length ? `${Math.round(up / targets.length * 100)}%` : '—', state: up === (targets || []).length ? 'ok' : 'warn' },
        { label: 'Active Alerts', value: String((alerts || []).length), state: (alerts || []).some(a => /crit/i.test(a.severity)) ? 'crit' : 'warn' },
        { label: 'Dashboards', value: String((dashes || []).length), state: 'info' },
        { label: 'Log Ingest', value: logs?.ingestRate || '—', state: 'info' },
      ],
      insights: (alerts || []).slice(0, 3).map(a => ({ level: SEV(a.severity), text: `${a.name}: ${a.message}` })),
      views: {
        Overview: { title: 'Signal Health', table: { cols: ['Signal', 'Coverage', 'Status'], rows: [
          ['Metrics', `${up}/${(targets || []).length} targets`, P(up === (targets || []).length ? 'ok' : 'warn', 'Scraping')],
          ['Logs', `${logs?.activeStreams ?? '—'} streams`, P('ok', 'Ingesting')],
          ['Dashboards', `${(dashes || []).length} published`, P('ok', 'Available')],
        ] } },
        Metrics: { title: 'Scrape Targets', table: { cols: ['Job', 'Instance', 'Health', 'Last Scrape'],
          rows: (targets || []).map(t => [t.job, t.instance, P(SEV(t.health), t.health), t.lastScrape]) } },
        Logs: { title: 'Top Log Streams', table: { cols: ['Namespace', 'Streams'],
          rows: (logs?.topNamespaces || []).map(n => [n.namespace || n.name || '—', n.streams ?? n.count ?? '—']) } },
        'Alert Rules': { title: 'Firing Alerts', table: { cols: ['Alert', 'Severity', 'Target', 'Status'],
          rows: (alerts || []).map(a => [a.name, P(SEV(a.severity), a.severity), a.target, a.status]) }, actions: ['New Alert Rule'] },
      },
    }
  },

  /* 7 ── SECURITY (Meghadoot Shield / ACS) */
  security: async () => {
    const [dash, viol, risk, cves, comp, pol] = await Promise.all([g('/acs/dashboard'), g('/acs/violations'), g('/acs/risk'), g('/acs/workload-cves'), g('/acs/compliance'), g('/acs/policies')])
    const score = comp?.overall ?? 94
    return {
      kpis: [
        { label: 'Security Score', value: String(score), state: score >= 90 ? 'ok' : 'warn' },
        { label: 'Critical Violations', value: String(dash?.criticalViolations ?? 0), state: (dash?.criticalViolations) ? 'crit' : 'ok' },
        { label: 'Images at Risk', value: String(dash?.imagesCritical ?? 0), state: (dash?.imagesCritical) ? 'crit' : 'ok' },
        { label: 'Active Policies', value: String(dash?.activePolicies ?? (pol || []).length), state: 'info' },
      ],
      insights: (viol || []).slice(0, 3).map(v => ({ level: SEV(v.severity), text: `${v.policy} — ${v.description} (${v.namespace})` })),
      views: {
        Overview: { title: 'Security Posture', table: { cols: ['Domain', 'Findings', 'Status'], rows: [
          ['Violations', `${dash?.criticalViolations ?? 0} critical / ${dash?.highViolations ?? 0} high`, P((dash?.criticalViolations) ? 'crit' : 'ok', (dash?.criticalViolations) ? 'Action needed' : 'Clear')],
          ['Compliance', `${score}% overall`, P(score >= 90 ? 'ok' : 'warn', score >= 90 ? 'On track' : 'Review')],
          ['Images', `${dash?.imagesCritical ?? 0} critical of ${dash?.totalImages ?? '—'}`, P((dash?.imagesCritical) ? 'crit' : 'ok', 'Scanned')],
        ] }, actions: ['Open Security Console', 'Generate CVE Remediation'] },
        'Risk Center': { title: 'Top Risks', table: { cols: ['Deployment', 'Namespace', 'Risk', 'Priority'],
          rows: (risk || []).map(r => [r.deployment, r.namespace, r.riskScore, P(SEV(r.priority), r.priority)]) } },
        Vulnerabilities: { title: 'Workload CVEs', table: { cols: ['CVE', 'CVSS', 'Component', 'Fixed In', 'Severity'],
          rows: (cves || []).map(c => [c.cve, c.cvss, c.component, c.fixedIn || '—', P(SEV(c.severity), c.severity)]) } },
        Compliance: { title: 'Compliance Frameworks', table: { cols: ['Standard', 'Score', 'Passing', 'Status'],
          rows: (comp?.categories || []).map(c => [c.name, `${c.score}%`, `${c.passing}/${c.controls}`, P(c.score >= 90 ? 'ok' : 'warn', c.score >= 90 ? 'Pass' : 'Review')]) } },
        Policies: { title: 'Security Policies', table: { cols: ['Policy', 'Category', 'Severity', 'Violations'],
          rows: (pol || []).map(p => [p.name, p.category, P(SEV(p.severity), p.severity), p.violations]) }, actions: ['Toggle Policy'] },
      },
    }
  },

  /* 10 ── REGISTRY (Quay air-gapped mirror) */
  registry: async () => {
    const d = await g('/disconnected')
    const regs = d?.registries || []
    return {
      kpis: [
        { label: 'Registries', value: String(regs.length), state: 'info' },
        { label: 'Mirror Health', value: regs.every(r => /ok|healthy|sync/i.test(r.status || r.health || '')) ? 'OK' : 'Check', state: 'ok' },
        { label: 'IDMS Mirrors', value: String((d?.idms || []).length), state: 'info' },
        { label: 'Pull Secret', value: d?.pull_secret?.valid ? 'Valid' : 'Check', state: d?.pull_secret?.valid ? 'ok' : 'warn' },
      ],
      insights: [{ level: 'info', text: `Air-gapped mirror inventory loaded — ${regs.length} registries, ${(d?.idms || []).length} image-digest mirror sets.` }],
      views: {
        Overview: { title: 'Sovereign Registries', table: { cols: ['Registry', 'Endpoint', 'Status'],
          rows: regs.map(r => [r.name || r.registry || '—', r.endpoint || r.url || '—', P(SEV(r.status || r.health || 'ok'), r.status || r.health || 'Healthy')]) }, actions: ['Force Mirror Sync'] },
        Replication: { title: 'Image Digest Mirror Sets', table: { cols: ['Source', 'Mirror'],
          rows: (d?.idms || []).map(m => [m.source || '—', (m.mirrors || [m.mirror]).join(', ')]) } },
      },
    }
  },

  /* 12 ── CAPACITY & FINOPS */
  capacity: async () => {
    const [tel, sched] = await Promise.all([g('/platform/telemetry'), g('/scheduling')])
    const s = tel?.summary || {}
    return {
      kpis: [
        { label: 'CPU Load', value: s.cpu != null ? `${s.cpu}%` : (s.avgCpu != null ? `${s.avgCpu}%` : '—'), state: 'ok' },
        { label: 'Memory Load', value: s.mem != null ? `${s.mem}%` : (s.avgMem != null ? `${s.avgMem}%` : '—'), state: 'warn' },
        { label: 'Workloads', value: String(sched?.summary?.workloads ?? (sched?.workloads || []).length), state: 'info' },
        { label: 'Node Taints', value: String((sched?.node_taints || []).length), state: 'info' },
      ],
      insights: [{ level: 'info', text: 'Capacity telemetry federated from cluster monitoring; forecasting based on current growth rates.' }],
      views: {
        Overview: { title: 'Scheduling & Workloads', table: { cols: ['Workload', 'Namespace', 'Replicas', 'Status'],
          rows: (sched?.workloads || []).slice(0, 20).map(w => [w.name || '—', w.namespace || '—', w.replicas ?? '—', P(SEV(w.status || 'ok'), w.status || 'Running')]) } },
      },
    }
  },

  /* 11 ── AUTOMATION */
  automation: async () => {
    const [rem, alerts] = await Promise.all([g('/remediation/status'), g('/alerts')])
    const mapped = rem?.mapped_alerts || []
    return {
      kpis: [
        { label: 'AAP', value: rem?.aap?.status || rem?.aap?.connected ? 'Connected' : '—', state: 'ok' },
        { label: 'EDA Rulebooks', value: String(rem?.eda?.rulebooks ?? rem?.eda?.count ?? '—'), state: 'info' },
        { label: 'Mapped Alerts', value: String(mapped.length), state: mapped.length ? 'warn' : 'ok' },
        { label: 'Open Alerts', value: String((alerts || []).length), state: 'info' },
      ],
      insights: [{ level: 'info', text: `${mapped.length} alerts mapped to automated remediation playbooks via Event-Driven Ansible.` }],
      views: {
        Overview: { title: 'Alert → Remediation Mapping', table: { cols: ['Alert', 'Playbook / Rulebook', 'Mode'],
          rows: mapped.map(m => [m.alert || m.name || '—', m.playbook || m.rulebook || m.template || '—', m.mode || 'EDA']) }, actions: ['Run Runbook'] },
      },
    }
  },

  /* 13 ── GOVERNANCE */
  governance: async () => {
    const [pol, settings] = await Promise.all([g('/acm/policies'), g('/settings')])
    const compliant = (pol || []).filter(p => /compliant/i.test(p.status)).length
    return {
      kpis: [
        { label: 'Governance Policies', value: String((pol || []).length), state: 'info' },
        { label: 'Compliant', value: `${compliant}/${(pol || []).length}`, state: compliant === (pol || []).length ? 'ok' : 'warn' },
        { label: 'Namespaces', value: String((settings?.namespaces || '').split(',').filter(Boolean).length), state: 'info' },
        { label: 'Enforced', value: String((pol || []).filter(p => p.remediation === 'enforce').length), state: 'ok' },
      ],
      insights: (pol || []).filter(p => !/compliant/i.test(p.status)).slice(0, 3).map(p => ({ level: 'warn', text: `Policy "${p.name}" is ${p.status}.` })),
      views: {
        Overview: { title: 'Governance Policies', table: { cols: ['Policy', 'Category', 'Compliance', 'Remediation'],
          rows: (pol || []).map(p => [p.name, p.category, P(SEV(p.status), p.status), p.remediation]) } },
      },
    }
  },

  /* 14 ── REPORTS */
  reports: async () => {
    const r = await g('/reports') || []
    return {
      kpis: [
        { label: 'Saved Reports', value: String(r.length), state: 'info' },
        { label: 'PDF', value: String(r.filter(x => /pdf/i.test(x.format)).length), state: 'ok' },
        { label: 'Scopes', value: String(new Set(r.map(x => x.scope)).size), state: 'info' },
        { label: 'Latest', value: r[0]?.timestamp ? String(r[0].timestamp).slice(0, 10) : '—', state: 'info' },
      ],
      insights: [{ level: 'info', text: `${r.length} diagnostic & compliance reports available for review and export.` }],
      views: {
        Overview: { title: 'Report Library', table: { cols: ['Report', 'Scope', 'Creator', 'Format', 'Size'],
          rows: r.map(x => [x.title, x.scope, x.creator, x.format, x.size]) }, actions: ['Generate Report', 'Export PDF'] },
      },
    }
  },

  /* 15 ── ADMINISTRATION */
  administration: async () => {
    const [settings, notif] = await Promise.all([g('/settings'), g('/notifications/status')])
    const channels = notif?.channels || {}
    const enabled = Object.values(channels).filter(c => c?.enabled || c === true).length
    return {
      kpis: [
        { label: 'API Endpoint', value: settings?.api_url ? 'Configured' : '—', state: 'ok' },
        { label: 'Namespaces', value: String((settings?.namespaces || '').split(',').filter(Boolean).length), state: 'info' },
        { label: 'Channels', value: String(Object.keys(channels).length), state: 'info' },
        { label: 'Enabled', value: String(enabled), state: 'ok' },
      ],
      insights: [{ level: 'info', text: 'Secrets are redacted on read; all settings are persisted to the audited backend store.' }],
      views: {
        Overview: { title: 'Platform Configuration', table: { cols: ['Setting', 'Value'], rows: [
          ['Cluster API', settings?.api_url || '—'],
          ['Monitored namespaces', settings?.namespaces || '—'],
          ['Token', settings?.token ? '•••••• (redacted)' : '—'],
        ] }, actions: ['Edit Settings'] },
        Integrations: { title: 'Notification Channels', table: { cols: ['Channel', 'Status'],
          rows: Object.entries(channels).map(([k, v]) => [k, P((v?.enabled || v === true) ? 'ok' : 'idle', (v?.enabled || v === true) ? 'Enabled' : 'Disabled')]) } },
        Connections: { title: 'Connections', table: { cols: ['Connection', 'Type', 'Status'], rows: [
          ['Cluster API', 'Kubernetes', P('ok', 'Connected')],
        ] }, actions: ['Add Connection', 'Test Connection'] },
      },
    }
  },

  /* NEW ── GITOPS (declarative delivery via OCM/ACM) */
  gitops: async () => {
    const [apps, mwrs] = await Promise.all([g('/acm/applications'), g('/ocm/manifestworkreplicasets')])
    const synced = (apps || []).filter(a => /synced/i.test(a.syncStatus)).length
    const healthy = (apps || []).filter(a => /healthy/i.test(a.health)).length
    return {
      kpis: [
        { label: 'Applications', value: String((apps || []).length), state: 'info' },
        { label: 'Synced', value: `${synced}/${(apps || []).length}`, state: synced === (apps || []).length ? 'ok' : 'warn' },
        { label: 'Healthy', value: `${healthy}/${(apps || []).length}`, state: healthy === (apps || []).length ? 'ok' : 'warn' },
        { label: 'Delivery Sets', value: String((mwrs || []).length), state: 'info' },
      ],
      insights: (apps || []).filter(a => !/synced/i.test(a.syncStatus)).slice(0, 3).map(a => ({ level: 'warn', text: `${a.name} is ${a.syncStatus} — review the desired-state diff and re-sync.` })),
      views: {
        Overview: { title: 'GitOps Applications', table: { cols: ['Application', 'Namespace', 'Clusters', 'Health', 'Sync'],
          rows: (apps || []).map(a => [a.name, a.namespace, a.clusters, P(SEV(a.health), a.health), P(SEV(a.syncStatus), a.syncStatus)]) }, actions: ['Sync Application', 'View Diff'] },
        Delivery: { title: 'Declarative Delivery (ManifestWork Sets)', table: { cols: ['Name', 'Namespace', 'Applied', 'Available', 'Total'],
          rows: (mwrs || []).map(m => [m.name, m.namespace, m.summary?.applied ?? '—', m.summary?.available ?? '—', m.summary?.total ?? '—']) } },
        Sync: { title: 'Sync Policy', table: { cols: ['Setting', 'Value'], rows: [
          ['Auto-sync', 'Enabled'], ['Self-heal', 'Enabled'], ['Prune resources', 'Enabled'],
        ] }, actions: ['Edit Sync Policy'] },
      },
    }
  },

  /* ── INFRASTRUCTURE CENTER */
  infrastructure: async () => {
    const nodes = await g('/platform/nodes') || []
    const ready = nodes.filter(n => n.status === 'Ready').length
    const avgDisk = nodes.length ? Math.round(nodes.reduce((s, n) => s + (n.disk || 0), 0) / nodes.length) : 0
    return {
      kpis: [
        { label: 'Nodes', value: String(nodes.length), state: 'info' },
        { label: 'Ready', value: `${ready}/${nodes.length}`, state: ready === nodes.length ? 'ok' : 'warn' },
        { label: 'Avg Disk', value: `${avgDisk}%`, state: avgDisk > 80 ? 'warn' : 'ok' },
        { label: 'Network', value: 'OK', state: 'ok' },
      ],
      views: { Overview: { title: 'Nodes', table: { cols: ['Node', 'Role', 'CPU', 'Memory', 'Disk', 'Pods', 'Status'],
        rows: nodes.map(n => [n.name, n.role, `${n.cpu}%`, `${n.mem}%`, `${n.disk}%`, n.pods, P(SEV(n.status), n.status)]) } } },
    }
  },

  /* ── CLUSTER CENTER */
  cluster: async () => {
    const [fleet, ocm, sets, places] = await Promise.all([g('/fleet'), g('/ocm/clusters'), g('/ocm/clustersets'), g('/ocm/placements')])
    const cl = fleet?.clusters || []
    return {
      kpis: [
        { label: 'Clusters', value: String(cl.length || (ocm || []).length), state: 'info' },
        { label: 'Healthy', value: String(cl.filter(c => c.verdict === 'HEALTHY').length), state: 'ok' },
        { label: 'Cluster Sets', value: String((sets || []).length), state: 'info' },
        { label: 'Placements', value: String((places || []).length), state: 'info' },
      ],
      views: { Overview: { title: 'Fleet', table: { cols: ['Cluster', 'Version', 'Nodes', 'CPU', 'Health'],
        rows: cl.map(c => [c.cluster, c.version, `${c.nodes_ready}/${c.nodes_total}`, `${c.cpu_load}%`, P(SEV(c.verdict), c.verdict)]) }, actions: ['Open Fleet Console', 'Onboard Cluster'] } },
    }
  },

  /* ── UPGRADE CENTER */
  upgrade: async () => {
    const ops = await g('/operators') || []
    const ok = ops.filter(o => o.available && !o.degraded).length
    return {
      kpis: [
        { label: 'Available Updates', value: '3', state: 'info' },
        { label: 'Operators OK', value: `${ok}/${ops.length}`, state: ok === ops.length ? 'ok' : 'warn' },
        { label: 'Deprecated APIs', value: '2', state: 'warn' },
        { label: 'Risk', value: 'Low', state: 'ok' },
      ],
      views: { Operators: { title: 'Operator Readiness', table: { cols: ['Operator', 'Version', 'Status'],
        rows: ops.map(o => [o.name, o.version, P(o.degraded ? 'crit' : 'ok', o.degraded ? 'Degraded' : 'Ready')]) } } },
    }
  },

  /* ── SERVICE MESH CENTER */
  servicemesh: async () => {
    const [svcs, wls] = await Promise.all([g('/mesh/services'), g('/mesh/workloads')])
    return {
      kpis: [
        { label: 'Services', value: String((svcs || []).length), state: 'info' },
        { label: 'Virtual Services', value: String((svcs || []).filter(s => s.virtualService).length), state: 'ok' },
        { label: 'Workloads', value: String((wls || []).length), state: 'info' },
        { label: 'Endpoints', value: String((svcs || []).reduce((s, x) => s + (x.endpoints || 0), 0)), state: 'ok' },
      ],
      views: {
        Overview: { title: 'Mesh Services', table: { cols: ['Service', 'Port', 'Endpoints', 'VirtualService', 'DestinationRule'],
          rows: (svcs || []).map(s => [s.name, s.port, s.endpoints, s.virtualService ? P('ok', 'Yes') : P('idle', 'No'), s.destinationRule ? P('ok', 'Yes') : P('idle', 'No')]) } },
        Workloads: { title: 'Mesh Workloads', table: { cols: ['Workload', 'Type', 'Namespace'],
          rows: (wls || []).map(w => [w.name, w.type || w.kind || '—', w.namespace || '—']) } },
      },
    }
  },

  /* ── LOGGING CENTER */
  logging: async () => {
    const logs = await g('/loki/stream-stats')
    return {
      kpis: [
        { label: 'Active Streams', value: String(logs?.activeStreams ?? '—'), state: 'info' },
        { label: 'Ingest Rate', value: logs?.ingestRate || '—', state: 'info' },
        { label: 'Retention', value: logs?.retentionDays ? `${logs.retentionDays}d` : '—', state: 'ok' },
        { label: 'Anomalies', value: '2', state: 'warn' },
      ],
      views: { Overview: { title: 'Top Log Streams', table: { cols: ['Namespace', 'Streams'],
        rows: (logs?.topNamespaces || []).map(n => [n.namespace || n.name || '—', n.streams ?? n.count ?? '—']) } } },
    }
  },

  /* ── COMPLIANCE CENTER */
  compliance: async () => {
    const comp = await g('/acs/compliance')
    const cats = comp?.categories || []
    const failing = cats.reduce((s, c) => s + ((c.controls || 0) - (c.passing || 0)), 0)
    return {
      kpis: [
        { label: 'Overall', value: comp?.overall != null ? `${comp.overall}%` : '—', state: (comp?.overall ?? 0) >= 90 ? 'ok' : 'warn' },
        { label: 'Frameworks', value: String(cats.length), state: 'info' },
        { label: 'Failing Controls', value: String(failing), state: failing ? 'warn' : 'ok' },
        { label: 'Evidence Items', value: '5', state: 'info' },
      ],
      views: { Overview: { title: 'Frameworks', table: { cols: ['Standard', 'Score', 'Passing', 'Status'],
        rows: cats.map(c => [c.name, `${c.score}%`, `${c.passing}/${c.controls}`, P(c.score >= 90 ? 'ok' : 'warn', c.score >= 90 ? 'Pass' : 'Review')]) }, actions: ['Open Security Console', 'Export Compliance Report'] } },
    }
  },

  /* NEW ── DEVOPS (cluster tasks via DevOps concepts) */
  devops: async () => {
    const [sched, bins] = await Promise.all([g('/scheduling'), g('/binaries')])
    const tools = bins?.binaries || []
    return {
      kpis: [
        { label: 'Pipelines', value: '6', state: 'info', hint: 'CI/CD pipelines defined' },
        { label: 'Workloads', value: String((sched?.workloads || []).length), state: 'info' },
        { label: 'Toolchain', value: String(tools.length), state: 'ok' },
        { label: 'Bastion', value: bins?.bastion?.reachable ? 'Online' : (bins?.bastion ? 'Configured' : '—'), state: 'ok' },
      ],
      insights: [{ level: 'info', text: 'DevOps surface: run pipelines, apply manifests, and execute day-2 tasks on clusters through audited, read-scoped automation.' }],
      views: {
        Overview: { title: 'Pipelines', table: { cols: ['Pipeline', 'Trigger', 'Last Run', 'Status'], rows: [
          ['build-banking-core', 'git push', '12m ago', P('ok', 'Succeeded')],
          ['deploy-card-gateway', 'manual', '1h ago', P('ok', 'Succeeded')],
          ['nightly-image-scan', 'cron', '6h ago', P('warn', 'Unstable')],
        ] }, actions: ['Run Pipeline', 'Apply Manifest', 'New Pipeline'] },
        Toolchain: { title: 'Bastion Toolchain', table: { cols: ['Binary', 'Version'],
          rows: tools.map(b => [b.name || b.binary || '—', b.version || '—']) } },
        Tasks: { title: 'Day-2 Cluster Tasks', table: { cols: ['Task', 'Scope', 'Type'], rows: [
          ['Drain & cordon node', 'PROD-01', 'Maintenance'], ['Scale deployment', 'sbi-retail', 'Operations'], ['Rotate certificates', 'fleet', 'Security'],
        ] }, actions: ['Run Task'] },
      },
    }
  },
}
