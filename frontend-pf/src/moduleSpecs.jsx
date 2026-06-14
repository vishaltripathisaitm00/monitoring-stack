/* ===========================================================================
   Business-function module specs (gui.md information architecture).
   Backend tools (ACS/ACM/Prometheus/Loki/Quay/AAP) are never named — users
   see Health, Security, Applications, Capacity, Automation, Governance, etc.
   =========================================================================== */
import { StatusPill } from './coi.jsx'

const P = (s, label) => <StatusPill state={s}>{label}</StatusPill>

/* shared module sub-tab template (gui.md: every module is operable, not a dummy) */
const T = ['Overview', 'Inventory', 'Configuration', 'Operations', 'Analytics', 'Audit', 'Settings']

export function getSpecs() {
  return {
    /* 1 ─────────────────────────────── HOME (mission control) */
    home: {
      title: 'Home', subtitle: 'Mission control — fleet posture at a glance',
      meta: [{ k: 'Clusters', v: '6' }, { k: 'Regions', v: '3' }],
      tabs: ['Overview', 'Activity', 'Tasks'],
      kpis: [
        { label: 'Platform Health', value: '98%', state: 'ok' },
        { label: 'Security Score', value: '94', state: 'ok' },
        { label: 'Compliance', value: '91%', state: 'warn' },
        { label: 'Availability', value: '99.98%', state: 'ok' },
      ],
      insights: [
        { level: 'crit', text: 'PROD-01 etcd fsync latency rising — projected quorum risk in 6 days. Recommended: defrag etcd.' },
        { level: 'warn', text: '2 ingress certificates expire within 30 days across DR region.' },
        { level: 'info', text: 'Consolidating 4 idle dev nodes saves an estimated ₹1.02L/month.' },
      ],
      views: {
        Overview: {
          title: 'Fleet Summary',
          table: {
            cols: ['Resource', 'Total', 'Healthy', 'Attention', 'Status'],
            rows: [
              ['Clusters', '6', '5', '1', P('warn', '1 degraded')],
              ['Nodes', '48', '47', '1', P('ok', 'Nominal')],
              ['Virtual Machines', '138', '134', '4', P('warn', '4 stopped')],
              ['AI Workloads', '12', '12', '0', P('ok', 'Serving')],
              ['Applications', '64', '61', '3', P('warn', '3 progressing')],
            ],
          },
          actions: ['Open Executive View', 'Generate Health Report'],
        },
        Activity: { title: 'Recent Activity', table: { cols: ['Time', 'Event', 'Source', 'Severity'], rows: [
          ['10m ago', 'Backup schedule failed (dev)', 'Automation', P('crit', 'Critical')],
          ['32m ago', 'Node cordoned for maintenance', 'Platform', P('info', 'Info')],
          ['1h ago', 'Policy violation auto-remediated', 'Security', P('ok', 'Resolved')],
        ] } },
        Tasks: { title: 'My Tasks', table: { cols: ['Task', 'Owner', 'Due', 'Status'], rows: [
          ['Approve PROD upgrade to 4.16.8', 'SRE', 'Today', P('warn', 'Pending')],
          ['Review CVE exception request', 'Security', 'Tomorrow', P('info', 'Open')],
        ] } },
      },
    },

    /* 2 ─────────────────────────────── EXECUTIVE CENTER (KPIs only) */
    executive: {
      title: 'Executive Center', subtitle: 'Business outcomes — no technical detail',
      meta: [{ k: 'Period', v: 'Q2 FY26' }],
      tabs: ['Overview', 'Risk', 'Cost', 'Compliance'],
      kpis: [
        { label: 'Business Availability', value: '99.98%', state: 'ok', delta: { v: '▲ 0.02%', state: 'ok' } },
        { label: 'Fleet Health', value: 'A+', state: 'ok' },
        { label: 'Compliance', value: '91%', state: 'warn' },
        { label: 'Monthly Cost', value: '₹48.2L', state: 'info', delta: { v: '▼ 4%', state: 'ok' } },
        { label: 'Risk Index', value: 'Low', state: 'ok' },
      ],
      insights: [
        { level: 'info', text: 'SLA target met for 184 consecutive days across sovereign banking workloads.' },
        { level: 'warn', text: 'Compliance dip driven by 3 open PCI-DSS controls in the card-gateway tenant.' },
      ],
      views: {
        Overview: { title: 'Service Lines', table: { cols: ['Service Line', 'Availability', 'Risk', 'Trend'], rows: [
          ['Core Banking', '99.99%', P('ok', 'Low'), '▲ stable'],
          ['Card Gateway', '99.95%', P('warn', 'Medium'), '▼ watch'],
          ['Digital / UPI', '99.98%', P('ok', 'Low'), '▲ stable'],
        ] } },
        Risk: { title: 'Risk Trends', table: { cols: ['Domain', 'Score', 'Direction'], rows: [
          ['Security', '94', '▲ improving'], ['Operational', '88', '▬ flat'], ['Compliance', '91', '▼ watch'],
        ] } },
        Cost: { title: 'Cost Trends', table: { cols: ['Category', 'This Month', 'Forecast', 'Trend'], rows: [
          ['Compute', '₹26.4L', '₹25.9L', '▼ 2%'], ['Storage', '₹12.1L', '₹12.8L', '▲ 6%'], ['GPU / AI', '₹9.7L', '₹10.4L', '▲ 7%'],
        ] }, actions: ['Export Board Pack (PDF)'] },
        Compliance: { title: 'Framework Posture', table: { cols: ['Framework', 'Score', 'Open Controls', 'Status'], rows: [
          ['RBI Cyber', '96%', '2', P('ok', 'On track')], ['PCI-DSS', '88%', '3', P('warn', 'Action needed')], ['ISO 27001', '93%', '1', P('ok', 'On track')],
        ] } },
      },
    },

    /* 3 ─────────────────────────────── PLATFORM OPERATIONS */
    operations: {
      title: 'Platform Operations', subtitle: 'Fleet, incidents, lifecycle and capacity',
      meta: [{ k: 'Open Incidents', v: '1' }],
      tabs: ['Overview', 'Incidents', 'Lifecycle', 'Storage', 'Capacity', 'Audit'],
      kpis: [
        { label: 'Fleet Health', value: '92%', state: 'warn' },
        { label: 'Open Incidents', value: '1', state: 'crit' },
        { label: 'Upgrades Ready', value: '3', state: 'info' },
        { label: 'Backups OK', value: '5/6', state: 'warn' },
      ],
      insights: [
        { level: 'crit', text: 'Incident INC-204: etcd latency on PROD-01 master-0. Root cause: WAL fsync > 80ms. Runbook available.' },
        { level: 'warn', text: 'Storage class thin-encrypted projected full in 14 days on PROD-01.' },
      ],
      views: {
        Overview: { title: 'Cluster Fleet', table: { cols: ['Cluster', 'Region', 'Version', 'Nodes', 'Health'], rows: [
          ['PROD-01', 'IN-South', '4.16.8', '7', P('warn', 'Degraded')],
          ['PROD-02 (DR)', 'IN-West', '4.16.8', '7', P('ok', 'Healthy')],
          ['DEV-01', 'IN-South', '4.17.3', '4', P('ok', 'Healthy')],
        ] }, actions: ['Open Fleet Console', 'Run Health Sweep'] },
        Incidents: { title: 'Incidents', table: { cols: ['ID', 'Summary', 'Cluster', 'Severity', 'Status'], rows: [
          ['INC-204', 'etcd fsync latency', 'PROD-01', P('crit', 'Critical'), P('warn', 'Investigating')],
        ] }, actions: ['Open Incident', 'Trigger Runbook'] },
        Lifecycle: { title: 'Upgrades & Patches', table: { cols: ['Cluster', 'Current', 'Target', 'Readiness'], rows: [
          ['PROD-01', '4.16.8', '4.16.11', P('warn', 'Review')], ['DEV-01', '4.17.3', '4.17.6', P('ok', 'Ready')],
        ] }, actions: ['Plan Upgrade'] },
        Storage: { title: 'Storage Classes', table: { cols: ['Class', 'Used', 'Capacity', 'Projection'], rows: [
          ['thin-encrypted', '86%', '40 TiB', P('crit', 'Full in 14d')], ['standard', '54%', '120 TiB', P('ok', 'Healthy')],
        ] } },
        Capacity: { title: 'Headroom', table: { cols: ['Resource', 'Used', 'Headroom', 'Status'], rows: [
          ['CPU', '62%', '38%', P('ok', 'Healthy')], ['Memory', '71%', '29%', P('warn', 'Watch')], ['GPU', '48%', '52%', P('ok', 'Healthy')],
        ] } },
        Audit: { title: 'Operations Audit', table: { cols: ['Time', 'Actor', 'Action', 'Result'], rows: [
          ['09:14', 'sre@sbi.in', 'Cordon master-0', P('ok', 'Success')], ['08:02', 'system', 'Auto-remediate pod', P('ok', 'Success')],
        ] } },
      },
    },

    /* 4 ─────────────────────────────── KUBERNETES & OPENSHIFT */
    kubernetes: {
      title: 'Kubernetes & OpenShift', subtitle: 'Cluster inventory, operators and nodes',
      meta: [{ k: 'Nodes', v: '48' }],
      tabs: ['Overview', 'Clusters', 'Nodes', 'Operators', 'Networking', 'Storage'],
      kpis: [
        { label: 'Clusters', value: '6', state: 'info' },
        { label: 'Nodes Ready', value: '47/48', state: 'warn' },
        { label: 'Operators Healthy', value: '32/33', state: 'warn' },
        { label: 'MCP Updating', value: '1', state: 'info' },
      ],
      insights: [
        { level: 'warn', text: 'MachineConfigPool "master" is rolling — 1 of 3 nodes updating on PROD-01.' },
        { level: 'info', text: 'Operator "logging" reports degraded condition; collector pods restarting.' },
      ],
      views: {
        Overview: { title: 'Clusters', table: { cols: ['Cluster', 'Version', 'Nodes', 'Operators', 'Status'], rows: [
          ['PROD-01', '4.16.8', '7', '33', P('warn', 'MCP updating')], ['PROD-02', '4.16.8', '7', '33', P('ok', 'Healthy')],
        ] }, actions: ['Open Fleet Console'] },
        Clusters: { title: 'Cluster Inventory', table: { cols: ['Name', 'Platform', 'Region', 'Env', 'Status'], rows: [
          ['PROD-01', 'vSphere', 'IN-South', 'Production', P('warn', 'Degraded')],
          ['PROD-02', 'vSphere', 'IN-West', 'DR', P('ok', 'Online')],
          ['DEV-01', 'AWS', 'IN-South', 'Development', P('ok', 'Online')],
        ] } },
        Nodes: { title: 'Nodes', table: { cols: ['Node', 'Role', 'CPU', 'Memory', 'Status'], rows: [
          ['master-0', 'control-plane', '54%', '61%', P('warn', 'Pressure')], ['worker-3', 'worker', '38%', '44%', P('ok', 'Ready')],
        ] } },
        Operators: { title: 'Cluster Operators', table: { cols: ['Operator', 'Version', 'Available', 'Status'], rows: [
          ['etcd', '4.16.8', '✓', P('ok', 'Healthy')], ['logging', '4.16.8', '✓', P('warn', 'Degraded')], ['ingress', '4.16.8', '✓', P('ok', 'Healthy')],
        ] } },
        Networking: { title: 'Networking', table: { cols: ['Component', 'Type', 'Status'], rows: [
          ['Ingress Controller', 'HAProxy', P('ok', 'Healthy')], ['CNI', 'OVN-Kubernetes', P('ok', 'Healthy')],
        ] } },
        Storage: { title: 'Cluster Storage', table: { cols: ['Class', 'Provisioner', 'Status'], rows: [
          ['thin-encrypted', 'csi.vsphere', P('warn', 'Filling')], ['standard', 'csi.vsphere', P('ok', 'Healthy')],
        ] } },
      },
    },

    /* 5 ─────────────────────────────── APPLICATIONS */
    applications: {
      title: 'Applications', subtitle: 'Workloads with health, performance and dependencies',
      meta: [{ k: 'Apps', v: '64' }],
      tabs: ['Overview', 'Inventory', 'Health', 'Dependencies', 'Security'],
      kpis: [
        { label: 'Applications', value: '64', state: 'info' },
        { label: 'Healthy', value: '61', state: 'ok' },
        { label: 'Progressing', value: '3', state: 'warn' },
        { label: 'p99 Latency', value: '142ms', state: 'ok' },
      ],
      insights: [
        { level: 'warn', text: 'Latency spike on routes matching /api/v1/checkout in sbi-retail — 1.8× baseline.' },
        { level: 'info', text: 'Dependency map healthy: 0 broken service links across the mesh.' },
      ],
      views: {
        Overview: { title: 'Applications', table: { cols: ['Application', 'Namespace', 'Replicas', 'Health'], rows: [
          ['banking-core', 'sbi-banking-prod', '6/6', P('ok', 'Healthy')], ['card-gateway', 'sbi-card', '4/4', P('ok', 'Healthy')], ['retail-web', 'sbi-retail', '3/4', P('warn', 'Progressing')],
        ] } },
        Inventory: { title: 'Workload Inventory', table: { cols: ['Name', 'Kind', 'Namespace', 'Status'], rows: [
          ['banking-core', 'Deployment', 'sbi-banking-prod', P('ok', 'Running')], ['ledger-batch', 'CronJob', 'sbi-banking-prod', P('ok', 'Scheduled')],
        ] } },
        Health: { title: 'Service Health', table: { cols: ['Service', 'Success Rate', 'p99', 'Status'], rows: [
          ['checkout', '99.2%', '210ms', P('warn', 'Watch')], ['auth', '99.99%', '38ms', P('ok', 'Healthy')],
        ] } },
        Dependencies: { title: 'Dependencies', table: { cols: ['From', 'To', 'Protocol', 'Status'], rows: [
          ['retail-web', 'checkout', 'HTTP', P('warn', 'Latency')], ['checkout', 'postgres', 'TCP', P('ok', 'Healthy')],
        ] } },
        Security: { title: 'Application Risk', table: { cols: ['Application', 'Critical CVEs', 'Policy', 'Status'], rows: [
          ['banking-core', '0', 'Enforced', P('ok', 'Compliant')], ['retail-web', '2', 'Inform', P('warn', 'Review')],
        ] }, actions: ['Open Security Console'] },
      },
    },

    /* 6 ─────────────────────────────── OBSERVABILITY (tools hidden) */
    observability: {
      title: 'Observability', subtitle: 'Metrics, logs, traces and SLOs — unified',
      meta: [{ k: 'Targets', v: '99.9%' }],
      tabs: ['Overview', 'Metrics', 'Logs', 'Traces', 'SLOs', 'Alert Rules', 'Settings'],
      kpis: [
        { label: 'Scrape Health', value: '99.9%', state: 'ok' },
        { label: 'Log Ingest', value: '2.4 GB/h', state: 'info' },
        { label: 'Active Alerts', value: '4', state: 'warn' },
        { label: 'SLOs Met', value: '11/12', state: 'warn' },
      ],
      insights: [
        { level: 'warn', text: 'Log ingestion up 20% — driven by retail-web error logs after the latest deploy.' },
        { level: 'info', text: 'All metric collection targets reporting; 0 scrape gaps in the last 6h.' },
      ],
      views: {
        Overview: { title: 'Signal Summary', table: { cols: ['Signal', 'Coverage', 'Status'], rows: [
          ['Metrics', '100%', P('ok', 'Healthy')], ['Logs', '100%', P('ok', 'Healthy')], ['Traces', '94%', P('warn', 'Partial')],
        ] }, actions: ['Open Dashboards Console', 'Open Metrics Console', 'Open Logs Console'] },
        Metrics: { title: 'Metrics', table: { cols: ['Metric', 'Value', 'Status'], rows: [
          ['API p99', '142ms', P('ok', 'Healthy')], ['etcd fsync', '82ms', P('crit', 'High')],
        ] } },
        Logs: { title: 'Logs', table: { cols: ['Stream', 'Rate', 'Errors', 'Status'], rows: [
          ['retail-web', '420/s', '18/s', P('warn', 'Elevated')], ['banking-core', '210/s', '0/s', P('ok', 'Healthy')],
        ] } },
        Traces: { title: 'Traces', table: { cols: ['Service', 'Spans/s', 'Error %', 'Status'], rows: [
          ['checkout', '180', '0.8%', P('warn', 'Watch')], ['auth', '240', '0.01%', P('ok', 'Healthy')],
        ] } },
        SLOs: { title: 'Service Level Objectives', table: { cols: ['SLO', 'Target', 'Actual', 'Status'], rows: [
          ['Checkout availability', '99.9%', '99.85%', P('warn', 'At risk')], ['Auth latency', '<50ms', '38ms', P('ok', 'Met')],
        ] } },
        'Alert Rules': { title: 'Alert Rules', table: { cols: ['Rule', 'Severity', 'State'], rows: [
          ['etcd fsync high', P('crit', 'Critical'), P('warn', 'Firing')], ['cert expiry 30d', P('warn', 'Warning'), P('warn', 'Firing')],
        ] }, actions: ['New Alert Rule'] },
        Settings: { title: 'Data Retention', table: { cols: ['Signal', 'Retention', 'Storage'], rows: [
          ['Metrics', '30d', '180 GiB'], ['Logs', '14d', '420 GiB'],
        ] } },
      },
    },

    /* 7 ─────────────────────────────── SECURITY (powered by Shield) */
    security: {
      title: 'Security', subtitle: 'Risk, vulnerabilities, compliance and runtime threats',
      meta: [{ k: 'Score', v: '94/100' }],
      tabs: ['Overview', 'Risk Center', 'Vulnerabilities', 'Compliance', 'Policies', 'Runtime', 'Audit'],
      kpis: [
        { label: 'Security Score', value: '94', state: 'ok' },
        { label: 'Critical CVEs', value: '3', state: 'crit' },
        { label: 'Policy Violations', value: '2', state: 'warn' },
        { label: 'Compliance', value: '91%', state: 'warn' },
      ],
      insights: [
        { level: 'crit', text: 'CVE-2024-34064 (critical) present in 4 base images — fix available in patched tags.' },
        { level: 'warn', text: 'Namespace sbi-dev violates privilege-escalation policy on 1 workload.' },
      ],
      views: {
        Overview: { title: 'Posture', table: { cols: ['Domain', 'Findings', 'Status'], rows: [
          ['Vulnerabilities', '3 critical / 11 high', P('crit', 'Action needed')], ['Compliance', '6 failing controls', P('warn', 'Review')], ['Runtime', '0 active threats', P('ok', 'Clear')],
        ] }, actions: ['Open Security Console', 'Generate CVE Remediation'] },
        'Risk Center': { title: 'Top Risks', table: { cols: ['Asset', 'Risk Score', 'Drivers', 'Priority'], rows: [
          ['payment-service', '8.6', 'privileged + CVE', P('crit', 'Critical')], ['auth-service', '6.1', 'exposed secret', P('warn', 'High')],
        ] } },
        Vulnerabilities: { title: 'Vulnerabilities', table: { cols: ['CVE', 'CVSS', 'Component', 'Fixable', 'Severity'], rows: [
          ['CVE-2024-34064', '9.8', 'jinja2', P('ok', 'Yes'), P('crit', 'Critical')], ['CVE-2023-44487', '7.5', 'http2', P('ok', 'Yes'), P('warn', 'High')],
        ] } },
        Compliance: { title: 'Compliance Frameworks', table: { cols: ['Framework', 'Score', 'Failing', 'Status'], rows: [
          ['PCI-DSS', '88%', '3', P('warn', 'Review')], ['CIS Benchmark', '92%', '5', P('warn', 'Review')],
        ] } },
        Policies: { title: 'Security Policies', table: { cols: ['Policy', 'Category', 'Mode', 'Violations'], rows: [
          ['No privileged containers', 'Hardening', P('crit', 'Enforce'), '1'], ['No exposed secrets', 'Secrets', P('warn', 'Inform'), '1'],
        ] } },
        Runtime: { title: 'Runtime Threats', table: { cols: ['Time', 'Deployment', 'Behaviour', 'Status'], rows: [
          ['—', '—', 'No anomalous process activity', P('ok', 'Clear')],
        ] } },
        Audit: { title: 'Security Audit', table: { cols: ['Time', 'Actor', 'Action', 'Result'], rows: [
          ['10:02', 'sec@sbi.in', 'Approve CVE exception', P('ok', 'Recorded')],
        ] } },
      },
    },

    /* 8 ─────────────────────────────── VIRTUALIZATION */
    virtualization: {
      title: 'Virtualization', subtitle: 'Virtual machines, migration and snapshots',
      meta: [{ k: 'VMs', v: '138' }],
      tabs: ['Overview', 'VM Inventory', 'Performance', 'Migration', 'Snapshots', 'Backups'],
      kpis: [
        { label: 'Total VMs', value: '138', state: 'info' },
        { label: 'Running', value: '134', state: 'ok' },
        { label: 'Stopped', value: '4', state: 'warn' },
        { label: 'Storage Used', value: '64%', state: 'warn' },
      ],
      insights: [
        { level: 'warn', text: 'Live-migration throughput limited by storage IOPS on PROD-01 datastore.' },
        { level: 'info', text: '3 stopped VMs are scheduled dev environments — no action required.' },
      ],
      views: {
        Overview: { title: 'Virtual Machines', table: { cols: ['VM', 'Namespace', 'vCPU', 'Status'], rows: [
          ['core-db-01', 'sbi-banking-prod', '8', P('ok', 'Running')], ['legacy-app', 'sbi-legacy', '4', P('warn', 'Stopped')],
        ] } },
        'VM Inventory': { title: 'Inventory', table: { cols: ['VM', 'OS', 'Node', 'Status'], rows: [
          ['core-db-01', 'RHEL 9', 'worker-1', P('ok', 'Running')], ['win-ad-01', 'Windows 2022', 'worker-4', P('ok', 'Running')],
        ] } },
        Performance: { title: 'Performance', table: { cols: ['VM', 'CPU', 'Memory', 'Status'], rows: [
          ['core-db-01', '72%', '68%', P('warn', 'Busy')], ['win-ad-01', '21%', '40%', P('ok', 'Healthy')],
        ] } },
        Migration: { title: 'Live Migration', table: { cols: ['VM', 'From', 'To', 'Status'], rows: [
          ['app-tier-2', 'worker-2', 'worker-5', P('info', 'Migrating')],
        ] } },
        Snapshots: { title: 'Snapshots', table: { cols: ['VM', 'Snapshot', 'Age', 'Status'], rows: [
          ['core-db-01', 'pre-patch', '2d', P('ok', 'Valid')],
        ] } },
        Backups: { title: 'Backups', table: { cols: ['VM', 'Last Backup', 'Status'], rows: [
          ['core-db-01', '6h ago', P('ok', 'Success')], ['legacy-app', '3d ago', P('warn', 'Stale')],
        ] }, actions: ['Run Backup Now'] },
      },
    },

    /* 9 ─────────────────────────────── AI PLATFORM */
    'ai-platform': {
      title: 'AI Platform', subtitle: 'Models, serving, GPUs and inference',
      meta: [{ k: 'GPUs', v: '8' }],
      tabs: ['Overview', 'Models', 'Serving', 'GPUs', 'Providers', 'Guardrails', 'Settings'],
      kpis: [
        { label: 'Served Models', value: '12', state: 'ok' },
        { label: 'GPU Utilisation', value: '84%', state: 'warn' },
        { label: 'Inference Rate', value: '1.2k/s', state: 'info' },
        { label: 'Avg GPU Temp', value: '62°C', state: 'ok' },
      ],
      insights: [
        { level: 'info', text: 'vLLM replica auto-scaled to meet checkout-assist demand; latency within target.' },
        { level: 'warn', text: 'GPU node gpu-2 at 88% sustained — consider rebalancing inference pods.' },
      ],
      views: {
        Overview: { title: 'Model Serving', table: { cols: ['Model', 'Runtime', 'Replicas', 'Status'], rows: [
          ['llama-3-8b', 'vLLM', '3', P('ok', 'Serving')], ['embeddings-v2', 'TGI', '2', P('ok', 'Serving')],
        ] } },
        Models: { title: 'Model Registry', table: { cols: ['Model', 'Version', 'Stage', 'Status'], rows: [
          ['llama-3-8b', 'v1.4', 'Production', P('ok', 'Active')], ['fraud-detect', 'v0.9', 'Staging', P('info', 'Canary')],
        ] } },
        Serving: { title: 'Endpoints', table: { cols: ['Endpoint', 'Model', 'p99', 'Status'], rows: [
          ['/v1/chat', 'llama-3-8b', '420ms', P('ok', 'Healthy')],
        ] } },
        GPUs: { title: 'GPU Fleet', table: { cols: ['GPU', 'Type', 'Util', 'Temp', 'Status'], rows: [
          ['gpu-0', 'A100', '76%', '60°C', P('ok', 'Healthy')], ['gpu-2', 'A100', '88%', '68°C', P('warn', 'Hot')],
        ] } },
        Providers: { title: 'AI Providers', table: { cols: ['Provider', 'Type', 'Status'], rows: [
          ['Anthropic', 'Hosted', P('ok', 'Connected')], ['vLLM (in-cluster)', 'Self-hosted', P('ok', 'Connected')],
        ] }, actions: ['Add Provider', 'Test Connection'] },
        Guardrails: { title: 'Guardrails', table: { cols: ['Policy', 'Scope', 'Status'], rows: [
          ['PII redaction', 'All endpoints', P('ok', 'Enforced')], ['Prompt-injection filter', 'All endpoints', P('ok', 'Enforced')],
        ] } },
        Settings: { title: 'Cost & Usage', table: { cols: ['Metric', 'This Month'], rows: [
          ['Tokens', '184M'], ['Est. Cost', '₹9.7L'],
        ] } },
      },
    },

    /* 10 ────────────────────────────── REGISTRY */
    registry: {
      title: 'Registry', subtitle: 'Images, replication and air-gapped mirrors',
      meta: [{ k: 'Repos', v: '212' }],
      tabs: ['Overview', 'Repositories', 'Images', 'Replication', 'Vulnerabilities', 'Storage', 'Settings'],
      kpis: [
        { label: 'Repositories', value: '212', state: 'info' },
        { label: 'Images', value: '4.8k', state: 'info' },
        { label: 'Mirror Sync', value: '99%', state: 'ok' },
        { label: 'Replication Lag', value: '14m', state: 'warn' },
      ],
      insights: [
        { level: 'warn', text: 'Air-gapped replication lag at 14m — within tolerance but trending up.' },
        { level: 'info', text: 'Local mirror catalog matches upstream index; 0 missing layers.' },
      ],
      views: {
        Overview: { title: 'Top Repositories', table: { cols: ['Repository', 'Tags', 'Pulls/24h', 'Status'], rows: [
          ['sbi/banking-core', '48', '1.2k', P('ok', 'Healthy')], ['sbi/card-gateway', '31', '880', P('ok', 'Healthy')],
        ] }, actions: ['Force Mirror Sync', 'Open Registry Console'] },
        Repositories: { title: 'Repositories', table: { cols: ['Name', 'Visibility', 'Tags', 'Status'], rows: [
          ['sbi/banking-core', 'Private', '48', P('ok', 'Active')], ['sbi/retail-web', 'Private', '22', P('ok', 'Active')],
        ] } },
        Images: { title: 'Images', table: { cols: ['Image', 'Size', 'Signed', 'Status'], rows: [
          ['banking-core:v3.2.1', '412 MB', '✓', P('ok', 'Verified')], ['retail-web:v1.8', '288 MB', '✗', P('warn', 'Unsigned')],
        ] } },
        Replication: { title: 'Replication Rules', table: { cols: ['Rule', 'Target', 'Lag', 'Status'], rows: [
          ['prod→dr', 'DR mirror', '14m', P('warn', 'Lagging')], ['upstream→local', 'Air-gap', '2m', P('ok', 'Synced')],
        ] } },
        Vulnerabilities: { title: 'Image Vulnerabilities', table: { cols: ['Image', 'Critical', 'High', 'Status'], rows: [
          ['banking-core:v3.2.1', '0', '2', P('ok', 'Acceptable')], ['retail-web:v1.8', '2', '6', P('crit', 'Block')],
        ] } },
        Storage: { title: 'Storage', table: { cols: ['Backend', 'Used', 'Status'], rows: [
          ['object-store', '6.2 TiB', P('ok', 'Healthy')],
        ] } },
        Settings: { title: 'Retention', table: { cols: ['Policy', 'Rule'], rows: [
          ['Untagged', 'Delete after 14d'], ['Tags kept', 'Latest 20'],
        ] } },
      },
    },

    /* 11 ────────────────────────────── AUTOMATION */
    automation: {
      title: 'Automation', subtitle: 'Runbooks, approvals and remediation workflows',
      meta: [{ k: 'Active', v: '3' }],
      tabs: ['Overview', 'Runbooks', 'Approvals', 'Workflows', 'Jobs', 'Audit'],
      kpis: [
        { label: 'Runbooks', value: '24', state: 'info' },
        { label: 'Pending Approvals', value: '2', state: 'warn' },
        { label: 'Jobs (24h)', value: '46', state: 'info' },
        { label: 'Success Rate', value: '98%', state: 'ok' },
      ],
      insights: [
        { level: 'info', text: 'Auto-remediation resolved 12 pod-restart events in the last 24h with no human action.' },
        { level: 'warn', text: '2 remediations await approval: etcd defrag (PROD-01) and storage expansion.' },
      ],
      views: {
        Overview: { title: 'Recent Runs', table: { cols: ['Workflow', 'Trigger', 'Result', 'When'], rows: [
          ['etcd-defrag', 'Alert INC-204', P('warn', 'Awaiting approval'), '8m ago'], ['restart-collector', 'Auto', P('ok', 'Success'), '1h ago'],
        ] }, actions: ['Run Runbook'] },
        Runbooks: { title: 'Runbooks', table: { cols: ['Name', 'Category', 'Status'], rows: [
          ['etcd-defrag', 'Maintenance', P('ok', 'Ready')], ['rotate-certs', 'Security', P('ok', 'Ready')],
        ] } },
        Approvals: { title: 'Approvals', table: { cols: ['Request', 'Requestor', 'Level', 'Status'], rows: [
          ['Defrag etcd PROD-01', 'auto', 'CAB', P('warn', 'Pending')], ['Expand storage', 'sre@sbi.in', '2-level', P('warn', 'Pending')],
        ] }, actions: ['Approve', 'Reject'] },
        Workflows: { title: 'Workflows', table: { cols: ['Workflow', 'Steps', 'Status'], rows: [
          ['Alert→Analysis→Approval→Execute→Validate', '5', P('ok', 'Enabled')],
        ] } },
        Jobs: { title: 'Job History', table: { cols: ['Job', 'Result', 'Duration'], rows: [
          ['restart-collector', P('ok', 'Success'), '12s'], ['cert-rotate', P('ok', 'Success'), '48s'],
        ] } },
        Audit: { title: 'Automation Audit', table: { cols: ['Time', 'Actor', 'Action', 'Result'], rows: [
          ['08:02', 'system', 'Auto-remediate', P('ok', 'Success')],
        ] } },
      },
    },

    /* 12 ────────────────────────────── CAPACITY & FINOPS */
    capacity: {
      title: 'Capacity & FinOps', subtitle: 'Growth, forecasting and cost optimisation',
      meta: [{ k: 'Forecast', v: '90d' }],
      tabs: ['Overview', 'Compute', 'Storage', 'GPU', 'Forecast', 'Optimisation'],
      kpis: [
        { label: 'CPU Headroom', value: '38%', state: 'ok' },
        { label: 'Storage Risk', value: '14d', state: 'crit' },
        { label: 'Monthly Cost', value: '₹48.2L', state: 'info' },
        { label: 'Savings Found', value: '₹1.02L', state: 'ok' },
      ],
      insights: [
        { level: 'crit', text: 'AI forecast: storage class thin-encrypted exhausts in 14 days at current growth.' },
        { level: 'info', text: 'Consolidating 4 idle dev nodes recovers ₹1.02L/month with no SLA impact.' },
      ],
      views: {
        Overview: { title: 'Resource Growth', table: { cols: ['Resource', 'Used', 'Growth/wk', 'Projection'], rows: [
          ['Storage', '86%', '+3.1%', P('crit', 'Full in 14d')], ['Compute', '62%', '+0.8%', P('ok', 'Healthy')], ['GPU', '48%', '+2.0%', P('warn', 'Watch')],
        ] }, actions: ['Apply Optimisation'] },
        Compute: { title: 'Compute', table: { cols: ['Cluster', 'CPU', 'Memory', 'Status'], rows: [
          ['PROD-01', '62%', '71%', P('warn', 'Watch')], ['DEV-01', '24%', '30%', P('ok', 'Idle')],
        ] } },
        Storage: { title: 'Storage', table: { cols: ['Class', 'Used', 'Projection'], rows: [
          ['thin-encrypted', '86%', P('crit', 'Full 14d')], ['standard', '54%', P('ok', 'Healthy')],
        ] } },
        GPU: { title: 'GPU', table: { cols: ['Pool', 'Util', 'Status'], rows: [
          ['a100-pool', '84%', P('warn', 'High')],
        ] } },
        Forecast: { title: 'AI Forecast', table: { cols: ['Resource', 'Exhaustion', 'Confidence'], rows: [
          ['Storage', '14 days', '92%'], ['GPU', '40 days', '78%'],
        ] } },
        Optimisation: { title: 'Recommendations', table: { cols: ['Action', 'Saving', 'Risk'], rows: [
          ['Consolidate idle dev nodes', '₹1.02L/mo', P('ok', 'Low')], ['Right-size over-provisioned VMs', '₹0.6L/mo', P('ok', 'Low')],
        ] }, actions: ['Apply Selected'] },
      },
    },

    /* 13 ────────────────────────────── GOVERNANCE */
    governance: {
      title: 'Governance', subtitle: 'RBAC, tenants, compliance and approvals',
      meta: [{ k: 'Tenants', v: '8' }],
      tabs: ['Overview', 'RBAC', 'Tenants', 'Compliance', 'Approvals', 'Audit'],
      kpis: [
        { label: 'Tenants', value: '8', state: 'info' },
        { label: 'RBAC Bindings', value: '142', state: 'ok' },
        { label: 'Open Approvals', value: '2', state: 'warn' },
        { label: 'Compliance', value: '91%', state: 'warn' },
      ],
      insights: [
        { level: 'warn', text: 'Tenant "stage" shows an audit-log gap of 4h — investigate log forwarder.' },
        { level: 'info', text: 'All auditor roles verified against the SBI access matrix.' },
      ],
      views: {
        Overview: { title: 'Tenants', table: { cols: ['Tenant', 'Owner', 'Quota Used', 'Status'], rows: [
          ['banking-prod', 'core-bank', '74%', P('ok', 'Healthy')], ['stage', 'qa', '41%', P('warn', 'Log gap')],
        ] } },
        RBAC: { title: 'Roles & Bindings', table: { cols: ['Role', 'Subjects', 'Scope', 'Status'], rows: [
          ['platform-admin', '4', 'Cluster', P('ok', 'Verified')], ['auditor', '6', 'Read-only', P('ok', 'Verified')],
        ] } },
        Tenants: { title: 'Tenant Quotas', table: { cols: ['Tenant', 'CPU', 'Memory', 'Status'], rows: [
          ['banking-prod', '120/160', '480/600Gi', P('ok', 'Within')],
        ] } },
        Compliance: { title: 'Governance Controls', table: { cols: ['Control', 'Status'], rows: [
          ['Separation of duties', P('ok', 'Pass')], ['Quarterly access review', P('warn', 'Due')],
        ] } },
        Approvals: { title: 'Approvals', table: { cols: ['Request', 'Level', 'Status'], rows: [
          ['Grant prod admin', 'CAB', P('warn', 'Pending')],
        ] }, actions: ['Approve', 'Reject'] },
        Audit: { title: 'Audit Logs', table: { cols: ['Time', 'Actor', 'Action', 'Result'], rows: [
          ['09:40', 'admin@sbi.in', 'Bind auditor role', P('ok', 'Recorded')],
        ] } },
      },
    },

    /* 14 ────────────────────────────── REPORTS */
    reports: {
      title: 'Reports', subtitle: 'Executive, security, operations and compliance exports',
      meta: [{ k: 'Saved', v: '14' }],
      tabs: ['Overview', 'Executive', 'Security', 'Operations', 'Compliance', 'Capacity', 'Scheduled'],
      kpis: [
        { label: 'Report Templates', value: '14', state: 'info' },
        { label: 'Scheduled', value: '6', state: 'ok' },
        { label: 'Generated (30d)', value: '38', state: 'info' },
        { label: 'Evidence Items', value: '12', state: 'info' },
      ],
      insights: [
        { level: 'info', text: 'Monthly RBI compliance report is ready for review and board sign-off.' },
        { level: 'warn', text: 'Capacity Forecast report is 5 days stale — recommend regenerating before the weekly SRE review.' },
      ],
      views: {
        Overview: { title: 'Report Library', table: { cols: ['Report Name', 'Audience', 'Format', 'Size', 'Last Generated', 'Status'], rows: [
          ['Executive Summary', 'Board', 'PDF', '1.4 MB', '2d ago', P('ok', 'Ready')],
          ['Security Posture', 'CISO', 'PDF', '3.1 MB', '1d ago', P('ok', 'Ready')],
          ['CVE Remediation Plan', 'Security Team', 'PDF', '2.8 MB', '1d ago', P('ok', 'Ready')],
          ['Capacity Forecast', 'SRE', 'Excel', '890 KB', '5d ago', P('warn', 'Stale')],
          ['RBI Cyber Monthly', 'Compliance', 'PDF', '5.2 MB', '3d ago', P('ok', 'Ready')],
          ['Incident Review INC-204', 'Operations', 'PDF', '1.1 MB', '4h ago', P('ok', 'Ready')],
          ['Q2 Board Pack', 'Board', 'PDF', '6.4 MB', '7d ago', P('ok', 'Ready')],
        ] }, actions: ['Generate Report', 'Download PDF', 'Export Excel', 'Export Compliance Report', 'Schedule Report'] },
        Executive: { title: 'Executive Reports', table: { cols: ['Report Name', 'Audience', 'Format', 'Size', 'Last Generated', 'Status'], rows: [
          ['Q2 Board Pack', 'Board', 'PDF', '6.4 MB', '7d ago', P('ok', 'Ready')],
          ['Q1 Executive Summary', 'Board', 'PDF', '5.1 MB', '37d ago', P('ok', 'Ready')],
          ['Annual Operations Digest', 'C-Suite', 'PDF', '12.8 MB', '95d ago', P('ok', 'Ready')],
          ['Monthly KPI Dashboard Export', 'COO Office', 'Excel', '2.1 MB', '2d ago', P('ok', 'Ready')],
        ] }, actions: ['Download PDF', 'Export Excel', 'Generate Report', 'Schedule Report'] },
        Security: { title: 'Security Reports', table: { cols: ['Report Name', 'Scope', 'Format', 'Size', 'Last Generated', 'Status'], rows: [
          ['CVE Remediation Plan', 'All Clusters', 'PDF', '2.8 MB', '1d ago', P('ok', 'Ready')],
          ['ACS Policy Violations', 'Production', 'PDF', '1.9 MB', '6h ago', P('ok', 'Ready')],
          ['Container Vulnerability Summary', 'Registry', 'PDF', '3.4 MB', '1d ago', P('ok', 'Ready')],
          ['RBAC Access Matrix', 'IAM', 'Excel', '780 KB', '3d ago', P('ok', 'Ready')],
          ['Secrets Rotation Audit', 'Platform', 'PDF', '440 KB', '5d ago', P('warn', 'Stale')],
        ] }, actions: ['Download PDF', 'Export Excel', 'Generate Report', 'Schedule Report'] },
        Operations: { title: 'Operations Reports', table: { cols: ['Report Name', 'Incident', 'Format', 'Size', 'Last Generated', 'Status'], rows: [
          ['Incident Review INC-204', 'INC-204', 'PDF', '1.1 MB', '4h ago', P('ok', 'Ready')],
          ['Runbook Execution Log', 'All', 'PDF', '640 KB', '1d ago', P('ok', 'Ready')],
          ['Change Management Report', 'All', 'PDF', '1.4 MB', '3d ago', P('ok', 'Ready')],
          ['SLA Adherence Monthly', 'SLO Tracker', 'Excel', '1.2 MB', '2d ago', P('ok', 'Ready')],
          ['Node Failure Post-Mortem', 'PROD-01', 'PDF', '880 KB', '8d ago', P('ok', 'Ready')],
        ] }, actions: ['Download PDF', 'Export Excel', 'Generate Report', 'Schedule Report'] },
        Compliance: { title: 'Compliance Reports', table: { cols: ['Report Name', 'Framework', 'Format', 'Size', 'Last Generated', 'Status'], rows: [
          ['RBI Cyber Monthly', 'RBI', 'PDF', '5.2 MB', '3d ago', P('ok', 'Ready')],
          ['CIS Kubernetes Benchmark', 'CIS', 'PDF', '4.1 MB', '7d ago', P('ok', 'Ready')],
          ['ISO 27001 Evidence Pack', 'ISO', 'PDF', '8.6 MB', '30d ago', P('ok', 'Ready')],
          ['PCI-DSS Controls Attestation', 'PCI-DSS 3.2', 'PDF', '6.8 MB', '14d ago', P('ok', 'Ready')],
          ['SEBI CSCRF Quarterly', 'SEBI', 'PDF', '3.9 MB', '15d ago', P('ok', 'Ready')],
        ] }, actions: ['Download PDF', 'Export Compliance Report', 'Generate Report', 'Export Excel', 'Schedule Report'] },
        Capacity: { title: 'Capacity & FinOps Reports', table: { cols: ['Report Name', 'Horizon', 'Format', 'Size', 'Last Generated', 'Status'], rows: [
          ['90-day Capacity Forecast', '90d', 'Excel', '890 KB', '5d ago', P('warn', 'Stale')],
          ['Storage Exhaustion Analysis', '30d', 'PDF', '1.1 MB', '2d ago', P('ok', 'Ready')],
          ['GPU Utilisation Report', '60d', 'Excel', '740 KB', '1d ago', P('ok', 'Ready')],
          ['Cost Savings Opportunities', '—', 'PDF', '1.8 MB', '4d ago', P('ok', 'Ready')],
          ['Node Right-Sizing Summary', '—', 'Excel', '620 KB', '3d ago', P('ok', 'Ready')],
        ] }, actions: ['Download PDF', 'Export Excel', 'Generate Report', 'Schedule Report'] },
        Scheduled: { title: 'Scheduled Report Jobs', table: { cols: ['Report Name', 'Audience', 'Frequency', 'Next Run', 'Delivery', 'Status'], rows: [
          ['Executive Summary', 'Board', 'Monthly', 'Jul 01 09:00', 'Email + Portal', P('ok', 'Active')],
          ['RBI Cyber Monthly', 'Compliance', 'Monthly', 'Jul 01 06:00', 'Portal', P('ok', 'Active')],
          ['Security Posture', 'CISO', 'Weekly (Mon)', 'Jun 16 07:00', 'Email + Portal', P('ok', 'Active')],
          ['Capacity Forecast', 'SRE', 'Weekly (Fri)', 'Jun 13 18:00', 'Portal', P('warn', 'Overdue')],
          ['RBAC Access Matrix', 'IAM Admins', 'Monthly', 'Jul 01 08:00', 'Email', P('ok', 'Active')],
          ['SLA Adherence Monthly', 'Ops', 'Monthly', 'Jul 01 10:00', 'Portal', P('ok', 'Active')],
        ] }, actions: ['Schedule Report', 'Download PDF', 'Export Excel'] },
      },
    },

    /* 15 ────────────────────────────── ADMINISTRATION */
    administration: {
      title: 'Administration', subtitle: 'Identity, integrations, connections and settings',
      meta: [{ k: 'SSO', v: 'OIDC' }],
      tabs: ['Overview', 'Users', 'SSO', 'Connections', 'Integrations', 'API Keys', 'Settings'],
      kpis: [
        { label: 'Users', value: '46', state: 'info' },
        { label: 'SSO', value: 'Active', state: 'ok' },
        { label: 'Connections', value: '9', state: 'ok' },
        { label: 'API Keys', value: '7', state: 'info' },
      ],
      insights: [
        { level: 'info', text: 'OIDC realm validated; SAML and LDAP fallbacks configured for break-glass access.' },
        { level: 'warn', text: 'One API key is 89 days old — rotation policy triggers at 90 days.' },
      ],
      views: {
        Overview: { title: 'Identity Sources', table: { cols: ['Source', 'Type', 'Users', 'Status'], rows: [
          ['Keycloak', 'OIDC', '46', P('ok', 'Active')], ['Active Directory', 'LDAP', '46', P('ok', 'Synced')],
        ] } },
        Users: { title: 'Users', table: { cols: ['User', 'Role', 'MFA', 'Status'], rows: [
          ['admin@sbi.in', 'Platform Admin', '✓', P('ok', 'Active')], ['sre@sbi.in', 'SRE', '✓', P('ok', 'Active')],
        ] }, actions: ['Add User'] },
        SSO: { title: 'SSO Providers', table: { cols: ['Provider', 'Protocol', 'Status'], rows: [
          ['Keycloak', 'OIDC', P('ok', 'Connected')], ['Azure AD', 'SAML', P('ok', 'Connected')],
        ] }, actions: ['Test SSO'] },
        Connections: { title: 'Cluster & Service Connections', table: { cols: ['Connection', 'Type', 'Health', 'Status'], rows: [
          ['PROD-01 API', 'Cluster', 'OK', P('ok', 'Connected')], ['ServiceNow', 'Ticketing', 'OK', P('ok', 'Connected')],
        ] }, actions: ['Add Connection', 'Test Connection'] },
        Integrations: { title: 'Integrations', table: { cols: ['Integration', 'Category', 'Status'], rows: [
          ['Slack', 'Chat', P('ok', 'Enabled')], ['Jira', 'Ticketing', P('ok', 'Enabled')], ['SMTP', 'Email', P('ok', 'Enabled')],
        ] } },
        'API Keys': { title: 'API Keys', table: { cols: ['Name', 'Scope', 'Age', 'Status'], rows: [
          ['ci-pipeline', 'read-only', '89d', P('warn', 'Rotate soon')], ['exporter', 'read-only', '12d', P('ok', 'Active')],
        ] }, actions: ['Create Key'] },
        Settings: { title: 'Platform Settings', table: { cols: ['Setting', 'Value'], rows: [
          ['Theme', 'Dark (default)'], ['Secret redaction', 'On'], ['Audit retention', '365d'],
        ] } },
      },
    },

    /* 16 ────────────────────────────── GITOPS (declarative delivery) */
    gitops: {
      title: 'GitOps', subtitle: 'Declarative delivery — desired state, sync and drift control',
      meta: [{ k: 'Apps', v: 'live' }],
      tabs: ['Overview', 'Delivery', 'Sync', 'Drift', 'Audit'],
      kpis: [
        { label: 'Applications', value: '—', state: 'info' },
        { label: 'Synced', value: '—', state: 'ok' },
        { label: 'Healthy', value: '—', state: 'ok' },
        { label: 'Delivery Sets', value: '—', state: 'info' },
      ],
      insights: [{ level: 'info', text: 'Applications are delivered declaratively to managed clusters; drift is auto-healed against the desired state in Git.' }],
      views: {
        Overview: { title: 'GitOps Applications', table: { cols: ['Application', 'Namespace', 'Clusters', 'Health', 'Sync'], rows: [] }, actions: ['Sync Application', 'View Diff'] },
        Drift: { title: 'Drift', table: { cols: ['Resource', 'Cluster', 'Status'], rows: [['—', '—', 'No drift detected']] } },
        Audit: { title: 'Sync History', table: { cols: ['Time', 'Application', 'Result'], rows: [['—', '—', 'Synced']] } },
      },
    },

    /* 17 ────────────────────────────── DEVOPS (cluster tasks) */
    devops: {
      title: 'DevOps', subtitle: 'Pipelines, manifests and day-2 cluster operations',
      meta: [{ k: 'Pipelines', v: '6' }],
      tabs: ['Overview', 'Toolchain', 'Tasks', 'Manifests', 'Audit'],
      kpis: [
        { label: 'Pipelines', value: '6', state: 'info' },
        { label: 'Workloads', value: '—', state: 'info' },
        { label: 'Toolchain', value: '—', state: 'ok' },
        { label: 'Bastion', value: '—', state: 'ok' },
      ],
      insights: [{ level: 'info', text: 'Run CI/CD pipelines, apply manifests and execute day-2 operations through audited, read-scoped automation — no direct cluster write access required.' }],
      views: {
        Overview: { title: 'Pipelines', table: { cols: ['Pipeline', 'Trigger', 'Last Run', 'Status'], rows: [] }, actions: ['Run Pipeline', 'Apply Manifest', 'New Pipeline'] },
        Manifests: { title: 'Apply Manifest', table: { cols: ['Manifest', 'Target', 'Status'], rows: [['—', '—', 'Idle']] }, actions: ['Apply Manifest'] },
        Audit: { title: 'Execution Audit', table: { cols: ['Time', 'Task', 'Actor', 'Result'], rows: [['—', '—', '—', '—']] } },
      },
    },

    /* ─── INFRASTRUCTURE CENTER */
    infrastructure: {
      title: 'Infrastructure Center', subtitle: 'Nodes, storage, network and bare-metal across the fleet',
      meta: [{ k: 'Nodes', v: 'live' }], tabs: ['Overview', 'Nodes', 'Storage', 'Network'],
      kpis: [{ label: 'Nodes', value: '—', state: 'info' }, { label: 'Ready', value: '—', state: 'ok' }, { label: 'Storage Used', value: '—', state: 'warn' }, { label: 'Network', value: 'OK', state: 'ok' }],
      insights: [{ level: 'info', text: 'Physical and virtual infrastructure inventory federated from the cluster API — read-only and non-intrusive.' }],
      views: { Overview: { title: 'Nodes', table: { cols: ['Node', 'Role', 'CPU', 'Memory', 'Status'], rows: [] }, actions: ['Open OpenShift Console'] } },
    },

    /* ─── CLUSTER CENTER */
    cluster: {
      title: 'Cluster Center', subtitle: 'Cluster lifecycle, claims, placements and fleet health',
      meta: [{ k: 'Clusters', v: 'live' }], tabs: ['Overview', 'Clusters', 'Cluster Sets', 'Placements'],
      kpis: [{ label: 'Clusters', value: '—', state: 'info' }, { label: 'Healthy', value: '—', state: 'ok' }, { label: 'Cluster Sets', value: '—', state: 'info' }, { label: 'Placements', value: '—', state: 'info' }],
      insights: [{ level: 'info', text: 'Onboard a cluster with only its API URL, token or kubeconfig — the platform discovers everything automatically.' }],
      views: { Overview: { title: 'Fleet', table: { cols: ['Cluster', 'Version', 'Nodes', 'Health'], rows: [] }, actions: ['Open Fleet Console', 'Onboard Cluster'] } },
    },

    /* ─── UPGRADE CENTER */
    upgrade: {
      title: 'Upgrade Center', subtitle: 'Release discovery, readiness, plans, rollback and risk scoring',
      meta: [{ k: 'Channel', v: 'stable-4.16' }], tabs: ['Overview', 'Readiness', 'Operators', 'Risk'],
      kpis: [{ label: 'Available Updates', value: '3', state: 'info' }, { label: 'Operators OK', value: '—', state: 'ok' }, { label: 'Deprecated APIs', value: '2', state: 'warn' }, { label: 'Risk', value: 'Low', state: 'ok' }],
      insights: [{ level: 'warn', text: '2 deprecated APIs are still in use on PROD-01 — remediate before upgrading to 4.17.' }],
      views: {
        Overview: { title: 'Available Releases', table: { cols: ['Cluster', 'Current', 'Target', 'Readiness'], rows: [
          ['PROD-01', '4.16.8', '4.16.11', P('warn', 'Review')], ['DEV-01', '4.17.3', '4.17.6', P('ok', 'Ready')] ] }, actions: ['Generate Upgrade Plan', 'Generate Rollback Plan'] },
      },
    },

    /* ─── SERVICE MESH CENTER */
    servicemesh: {
      title: 'Service Mesh Center', subtitle: 'Traffic, request rates, latency and service dependencies',
      meta: [{ k: 'Services', v: 'live' }], tabs: ['Overview', 'Topology', 'Services', 'Workloads', 'Traffic'],
      kpis: [{ label: 'Services', value: '—', state: 'info' }, { label: 'Virtual Services', value: '—', state: 'ok' }, { label: 'Workloads', value: '—', state: 'info' }, { label: 'Error Rate', value: '0.8%', state: 'warn' }],
      insights: [{ level: 'warn', text: 'Latency spike on routes matching /api/v1/checkout — 1.8× baseline; inspect the reviews→ratings hop.' }],
      views: { Overview: { title: 'Mesh Services', table: { cols: ['Service', 'Port', 'Endpoints', 'VirtualService'], rows: [] }, actions: ['Open Mesh Console'] } },
    },

    /* ─── LOGGING CENTER */
    logging: {
      title: 'Logging Center', subtitle: 'Centralized search, AI log analysis and anomaly detection',
      meta: [{ k: 'Streams', v: 'live' }], tabs: ['Overview', 'Streams', 'Search', 'Anomalies'],
      kpis: [{ label: 'Active Streams', value: '—', state: 'info' }, { label: 'Ingest Rate', value: '—', state: 'info' }, { label: 'Retention', value: '—', state: 'ok' }, { label: 'Anomalies', value: '2', state: 'warn' }],
      insights: [{ level: 'warn', text: 'Error-log pattern detected in retail-web after the latest deploy — 18 errors/s, 3.2× baseline.' }],
      views: { Overview: { title: 'Top Log Streams', table: { cols: ['Namespace', 'Streams'], rows: [] }, actions: ['Open Logs Console'] } },
    },

    /* ─── TRACING CENTER */
    tracing: {
      title: 'Tracing Center', subtitle: 'Distributed traces, latency breakdown and dependency spans',
      meta: [{ k: 'Backend', v: 'Tempo' }], tabs: ['Overview', 'Traces', 'Latency'],
      kpis: [{ label: 'Spans/s', value: '420', state: 'info' }, { label: 'p99 Latency', value: '142ms', state: 'ok' }, { label: 'Error Spans', value: '0.8%', state: 'warn' }, { label: 'Services Traced', value: '12', state: 'ok' }],
      insights: [{ level: 'info', text: 'Trace correlation links checkout latency to a slow database span in the postgres dependency.' }],
      views: { Overview: { title: 'Slowest Traces', table: { cols: ['Trace', 'Service', 'Duration', 'Status'], rows: [
        ['checkout-7f2a', 'checkout', '1.2s', P('warn', 'Slow')], ['auth-22b1', 'auth', '38ms', P('ok', 'OK')] ] } } },
    },

    /* ─── COMPLIANCE CENTER */
    compliance: {
      title: 'Compliance Center', subtitle: 'CIS, NIST, PCI-DSS and RBI controls with audit evidence',
      meta: [{ k: 'Score', v: 'live' }], tabs: ['Overview', 'Frameworks', 'Controls', 'Evidence'],
      kpis: [{ label: 'Overall', value: '—', state: 'warn' }, { label: 'Frameworks', value: '—', state: 'info' }, { label: 'Failing Controls', value: '—', state: 'warn' }, { label: 'Evidence Items', value: '5', state: 'info' }],
      insights: [{ level: 'warn', text: 'PCI-DSS dip driven by 3 open controls in the card-gateway tenant; remediation runbooks available.' }],
      views: { Overview: { title: 'Frameworks', table: { cols: ['Standard', 'Score', 'Passing', 'Status'], rows: [] }, actions: ['Open Security Console', 'Export Compliance Report'] } },
    },

    /* ─── BACKUP CENTER */
    backup: {
      title: 'Backup Center', subtitle: 'Velero / OADP backup schedules, restores and visibility',
      meta: [{ k: 'Engine', v: 'OADP' }], tabs: ['Overview', 'Schedules', 'Backups', 'Restores'],
      kpis: [{ label: 'Schedules', value: '6', state: 'info' }, { label: 'Last 24h OK', value: '5/6', state: 'warn' }, { label: 'Restore Points', value: '142', state: 'ok' }, { label: 'Failed', value: '1', state: 'crit' }],
      insights: [{ level: 'crit', text: 'Backup schedule "dev-nightly" failed its last run — target object store returned 403; check the mirror credentials.' }],
      views: { Overview: { title: 'Backup Schedules', table: { cols: ['Schedule', 'Scope', 'Last Run', 'Status'], rows: [
        ['prod-hourly', 'sbi-banking-prod', '12m ago', P('ok', 'Success')], ['dev-nightly', 'sbi-dev', '6h ago', P('crit', 'Failed')] ] }, actions: ['Run Backup Now', 'New Schedule'] } },
    },

    /* ─── DISASTER RECOVERY CENTER */
    dr: {
      title: 'Disaster Recovery Center', subtitle: 'DR readiness, replication and failover orchestration',
      meta: [{ k: 'RPO', v: '15m' }], tabs: ['Overview', 'Replication', 'Failover', 'Drills'],
      kpis: [{ label: 'DR Readiness', value: '98%', state: 'ok' }, { label: 'RPO', value: '15m', state: 'ok' }, { label: 'RTO', value: '32m', state: 'warn' }, { label: 'Last Drill', value: '14d ago', state: 'ok' }],
      insights: [{ level: 'info', text: 'PROD-01 → PROD-02 replication healthy; last failover drill met RTO target. Next drill scheduled in 16 days.' }],
      views: { Overview: { title: 'Replication Status', table: { cols: ['Pair', 'Direction', 'Lag', 'Status'], rows: [
        ['PROD-01 → PROD-02', 'Active/Passive', '15m', P('ok', 'Healthy')] ] }, actions: ['Initiate Failover Drill'] } },
    },

    /* ─── LIFECYCLE MANAGER */
    lifecycle: {
      title: 'Lifecycle Manager', subtitle: 'Versions, CVEs, support status and EOL forecasting per component',
      meta: [{ k: 'Components', v: 'live' }], tabs: ['Overview'],
      kpis: [{ label: 'Components', value: '—', state: 'info' }, { label: 'Updates', value: '—', state: 'warn' }, { label: 'CVEs', value: '—', state: 'warn' }, { label: 'EOL < 6mo', value: '—', state: 'warn' }],
      insights: [{ level: 'info', text: 'Every integrated component is tracked for version, CVEs and end-of-life — with controlled upgrade workflows.' }],
      views: { Overview: { title: 'Component Lifecycle', table: { cols: ['Component', 'Current', 'Available', 'Support', 'CVEs', 'EOL', 'Status'], rows: [] }, actions: ['Generate Upgrade Plan'] } },
    },

    /* ─── CERTIFICATE CENTER */
    certificates: {
      title: 'Certificate Center', subtitle: 'Traffic-light lifecycle, expiry tracking and auto-renewal',
      meta: [{ k: 'Certs', v: 'live' }], tabs: ['Overview'],
      kpis: [{ label: 'Certificates', value: '—', state: 'info' }, { label: 'Expiring < 30d', value: '—', state: 'crit' }, { label: 'Expiring < 60d', value: '—', state: 'warn' }, { label: 'Auto-Rotation', value: '—', state: 'ok' }],
      insights: [{ level: 'warn', text: 'Certificates inside 30 days are flagged red with copy-to-clipboard renewal commands.' }],
      views: { Overview: { title: 'Certificate Lifecycle', table: { cols: ['Certificate', 'Source', 'Expires', 'Days', 'Rotation', 'Status'], rows: [] }, actions: ['Rotate Certificate', 'Enable Auto-Rotation'] } },
    },

    /* ─── INCIDENT CORRELATION (rendered by IncidentCenter, spec is for the AI pane) */
    incidents: {
      title: 'Incident Correlation',
      tabs: ['Overview'],
      insights: [
        { level: 'crit', text: 'INC-204: etcd fsync latency on PROD-01 master-0 — root cause WAL fsync > 80ms. Runbook etcd-defrag is mapped.' },
        { level: 'info', text: 'Blast radius is contained to PROD-01; DR pair PROD-02 is unaffected.' },
      ],
      views: {
        Overview: { title: 'Incident Overview', table: { cols: ['ID', 'Incident', 'Severity'], rows: [['INC-204', 'etcd fsync latency', P('crit', 'Critical')]] } }
      },
      actions: ['Open Security Console'],
    },

    /* ─── DISCOVERY & ONBOARDING */
    discovery: {
      title: 'Discovery & Onboarding', subtitle: 'Onboard clusters with API URL / token / kubeconfig — read-only auto-discovery',
      meta: [{ k: 'Scan', v: 'live' }], tabs: ['Overview'],
      kpis: [{ label: 'Clusters', value: '—', state: 'info' }, { label: 'Resource Kinds', value: '—', state: 'info' }, { label: 'Resources', value: '—', state: 'ok' }, { label: 'Last Scan', value: '—', state: 'ok' }],
      insights: [{ level: 'info', text: 'The universal discovery engine maps ClusterVersion, Operators, Nodes, MCPs, workloads, storage, registries, mesh, RBAC and more — no agents required.' }],
      views: { Overview: { title: 'Discovered Inventory', table: { cols: ['Kind', 'API Group', 'Count', 'Discovered'], rows: [] }, actions: ['Onboard Cluster'] } },
    },
  }
}
