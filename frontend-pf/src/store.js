/* ===========================================================================
   Meghadoot operable store — persistent CRUD for entities the backend does
   not yet manage (IAM, identity providers, connections, pipelines, runbooks,
   tenants…). localStorage-backed, audit-logged, with a change-event so the UI
   re-renders live. Backend-backed entities are written through api separately.
   =========================================================================== */
const KEY = 'moh_db_v2'
const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}`
const now = () => new Date().toISOString().slice(0, 16).replace('T', ' ')

function seed() {
  return {
    users: [
      { id: uid('u'), name: 'Aarav Mehta', email: 'admin@sbi.in', role: 'platform-admin', group: 'Platform Admins', status: 'Active', mfa: 'On', lastLogin: '2026-06-13 09:02' },
      { id: uid('u'), name: 'Priya Nair', email: 'sre@sbi.in', role: 'sre', group: 'SRE', status: 'Active', mfa: 'On', lastLogin: '2026-06-13 08:40' },
      { id: uid('u'), name: 'Rohan Das', email: 'security@sbi.in', role: 'security-analyst', group: 'Security', status: 'Active', mfa: 'On', lastLogin: '2026-06-12 21:15' },
      { id: uid('u'), name: 'Isha Verma', email: 'auditor@sbi.in', role: 'auditor', group: 'Auditors', status: 'Active', mfa: 'On', lastLogin: '2026-06-11 17:30' },
      { id: uid('u'), name: 'Karan Shah', email: 'dev@sbi.in', role: 'developer', group: 'Developers', status: 'Suspended', mfa: 'Off', lastLogin: '2026-05-30 11:10' },
    ],
    groups: [
      { id: uid('g'), name: 'Platform Admins', source: 'Entra ID', members: 4, role: 'platform-admin' },
      { id: uid('g'), name: 'SRE', source: 'Entra ID', members: 11, role: 'sre' },
      { id: uid('g'), name: 'Security', source: 'Entra ID', members: 6, role: 'security-analyst' },
      { id: uid('g'), name: 'Auditors', source: 'LDAP', members: 5, role: 'auditor' },
      { id: uid('g'), name: 'Developers', source: 'Entra ID', members: 22, role: 'developer' },
    ],
    roles: [
      { id: uid('r'), name: 'platform-admin', scope: 'Global', permissions: '*', builtin: 'Yes' },
      { id: uid('r'), name: 'sre', scope: 'Fleet', permissions: 'clusters:*, workloads:*, observability:read, automation:execute', builtin: 'Yes' },
      { id: uid('r'), name: 'security-analyst', scope: 'Security', permissions: 'security:*, registry:read, reports:read', builtin: 'Yes' },
      { id: uid('r'), name: 'developer', scope: 'Namespace', permissions: 'applications:*, observability:read', builtin: 'No' },
      { id: uid('r'), name: 'auditor', scope: 'Global', permissions: '*:read, audit:read', builtin: 'Yes' },
      { id: uid('r'), name: 'viewer', scope: 'Global', permissions: '*:read', builtin: 'Yes' },
    ],
    permissions: [
      { id: uid('p'), resource: 'Clusters', verbs: 'get, list, upgrade, drain', category: 'Platform' },
      { id: uid('p'), resource: 'Workloads', verbs: 'get, list, scale, restart, delete', category: 'Applications' },
      { id: uid('p'), resource: 'Security', verbs: 'get, list, policy:edit, exception:approve', category: 'Security' },
      { id: uid('p'), resource: 'Registry', verbs: 'get, list, sync, retention:edit', category: 'Registry' },
      { id: uid('p'), resource: 'Automation', verbs: 'get, list, execute, approve', category: 'Automation' },
      { id: uid('p'), resource: 'Identity', verbs: 'user:*, role:*, policy:*', category: 'Governance' },
      { id: uid('p'), resource: 'Settings', verbs: 'get, edit', category: 'Administration' },
    ],
    policies: [
      { id: uid('ap'), name: 'admins-full-access', effect: 'Allow', subjects: 'group:Platform Admins', resources: '*', condition: 'mfa=true' },
      { id: uid('ap'), name: 'sre-fleet-ops', effect: 'Allow', subjects: 'group:SRE', resources: 'clusters/*, workloads/*', condition: 'network=corp' },
      { id: uid('ap'), name: 'deny-prod-delete-dev', effect: 'Deny', subjects: 'group:Developers', resources: 'prod/*:delete', condition: '-' },
      { id: uid('ap'), name: 'auditor-readonly', effect: 'Allow', subjects: 'group:Auditors', resources: '*:read', condition: '-' },
    ],
    idps: [
      { id: uid('idp'), name: 'Microsoft Entra ID', type: 'OIDC', tenant: 'sbi.onmicrosoft.com', status: 'Connected', users: 48, default: 'Yes' },
      { id: uid('idp'), name: 'Microsoft Entra ID (SAML)', type: 'SAML', tenant: 'sbi.onmicrosoft.com', status: 'Connected', users: 48, default: 'No' },
      { id: uid('idp'), name: 'Keycloak', type: 'OIDC', tenant: 'sso.sbi.bank.in', status: 'Connected', users: 12, default: 'No' },
      { id: uid('idp'), name: 'Corporate LDAP', type: 'LDAP', tenant: 'dc=sbi,dc=bank,dc=in', status: 'Connected', users: 46, default: 'No' },
      { id: uid('idp'), name: 'Okta', type: 'SAML', tenant: 'sbi.okta.com', status: 'Disabled', users: 0, default: 'No' },
    ],
    conditionalAccess: [
      { id: uid('ca'), name: 'Require MFA for admins', condition: 'role=platform-admin', control: 'Require MFA', status: 'Enabled' },
      { id: uid('ca'), name: 'Block legacy authentication', condition: 'protocol=legacy', control: 'Block', status: 'Enabled' },
      { id: uid('ca'), name: 'Geo-restrict to India', condition: 'country!=IN', control: 'Block', status: 'Enabled' },
      { id: uid('ca'), name: 'Compliant devices only', condition: 'device=unmanaged', control: 'Require compliant device', status: 'Report-only' },
    ],
    apiTokens: [
      { id: uid('tok'), name: 'ci-pipeline', scope: 'read-only', created: '2026-03-15', expires: '2026-09-15', lastUsed: '2026-06-13 07:55' },
      { id: uid('tok'), name: 'terraform', scope: 'clusters:write', created: '2026-06-01', expires: '2026-12-01', lastUsed: '2026-06-12 22:10' },
      { id: uid('tok'), name: 'metrics-exporter', scope: 'observability:read', created: '2026-06-10', expires: '2027-06-10', lastUsed: '2026-06-13 09:00' },
    ],
    sessions: [
      { id: uid('s'), user: 'admin@sbi.in', ip: '10.12.4.21', device: 'Chrome · Windows', started: '2026-06-13 09:02' },
      { id: uid('s'), user: 'sre@sbi.in', ip: '10.12.5.88', device: 'Firefox · RHEL', started: '2026-06-13 08:41' },
    ],
    connections: [
      { id: uid('cn'), name: 'PROD-01 API', type: 'Cluster', endpoint: 'https://api.prod-01:6443', health: 'OK', status: 'Connected' },
      { id: uid('cn'), name: 'DR Mirror Registry', type: 'Registry', endpoint: 'registry.dr.sbi:8443', health: 'OK', status: 'Connected' },
      { id: uid('cn'), name: 'ServiceNow', type: 'Ticketing', endpoint: 'sbi.service-now.com', health: 'OK', status: 'Connected' },
    ],
    integrations: [
      { id: uid('in'), name: 'Slack', category: 'Chat', target: '#sbi-sre-alerts', status: 'Enabled' },
      { id: uid('in'), name: 'Microsoft Teams', category: 'Chat', target: 'Platform Ops', status: 'Enabled' },
      { id: uid('in'), name: 'Jira', category: 'Ticketing', target: 'OPS project', status: 'Enabled' },
      { id: uid('in'), name: 'SMTP', category: 'Email', target: 'smtp.sbi.bank.in', status: 'Enabled' },
      { id: uid('in'), name: 'Twilio', category: 'SMS/WhatsApp', target: '+91…', status: 'Disabled' },
    ],
    pipelines: [
      { id: uid('pl'), name: 'build-banking-core', repo: 'git@sbi:banking-core', trigger: 'git push', lastRun: '12m ago', status: 'Succeeded' },
      { id: uid('pl'), name: 'deploy-card-gateway', repo: 'git@sbi:card-gateway', trigger: 'manual', lastRun: '1h ago', status: 'Succeeded' },
      { id: uid('pl'), name: 'nightly-image-scan', repo: 'git@sbi:platform', trigger: 'cron', lastRun: '6h ago', status: 'Unstable' },
    ],
    runbooks: [
      { id: uid('rb'), name: 'etcd-defrag', category: 'Maintenance', approval: 'CAB', status: 'Ready' },
      { id: uid('rb'), name: 'rotate-certificates', category: 'Security', approval: '2-level', status: 'Ready' },
      { id: uid('rb'), name: 'scale-deployment', category: 'Operations', approval: '1-level', status: 'Ready' },
    ],
    tenants: [
      { id: uid('tn'), name: 'banking-prod', owner: 'core-bank', quotaCpu: '120/160', quotaMem: '480/600Gi', status: 'Healthy' },
      { id: uid('tn'), name: 'card-gateway', owner: 'cards', quotaCpu: '40/80', quotaMem: '160/300Gi', status: 'Healthy' },
      { id: uid('tn'), name: 'stage', owner: 'qa', quotaCpu: '20/60', quotaMem: '80/240Gi', status: 'Log gap' },
    ],
    gitopsApps: [
      { id: uid('ga'), name: 'banking-core', namespace: 'sbi-banking-prod', cluster: 'PROD-01,PROD-02', sync: 'Synced', health: 'Healthy' },
      { id: uid('ga'), name: 'card-gateway', namespace: 'sbi-card', cluster: 'PROD-02', sync: 'Synced', health: 'Healthy' },
      { id: uid('ga'), name: 'retail-web', namespace: 'sbi-retail', cluster: 'PROD-01', sync: 'OutOfSync', health: 'Progressing' },
    ],
    audit: [],
  }
}

function read() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) return v } catch { /* ignore */ }
  const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s
}
function write(db) { localStorage.setItem(KEY, JSON.stringify(db)); window.dispatchEvent(new CustomEvent('moh-store')) }

function audit(db, action, coll, name) {
  db.audit = db.audit || []
  db.audit.unshift({ id: uid('a'), time: now(), actor: 'admin@sbi.in', action, target: `${coll}/${name}`, result: 'Success' })
  db.audit = db.audit.slice(0, 200)
}

export const store = {
  list(coll) { return read()[coll] || [] },
  create(coll, obj) {
    const db = read(); const row = { id: uid(coll), ...obj }
    db[coll] = [row, ...(db[coll] || [])]; audit(db, 'Create', coll, obj.name || obj.email || row.id); write(db); return row
  },
  update(coll, id, patch) {
    const db = read(); db[coll] = (db[coll] || []).map(r => r.id === id ? { ...r, ...patch } : r)
    audit(db, 'Update', coll, patch.name || patch.email || id); write(db)
  },
  remove(coll, id) {
    const db = read(); const row = (db[coll] || []).find(r => r.id === id)
    db[coll] = (db[coll] || []).filter(r => r.id !== id); audit(db, 'Delete', coll, row?.name || row?.email || id); write(db)
  },
  reset() { localStorage.removeItem(KEY); window.dispatchEvent(new CustomEvent('moh-store')) },
}
