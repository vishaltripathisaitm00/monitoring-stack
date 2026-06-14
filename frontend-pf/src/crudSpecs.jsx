/* ===========================================================================
   Operable Center specs — fully Create / Edit / Delete (vision.md MEOP).
   Identity Center is Entra ID grade: providers, RBAC, conditional access, MFA.
   =========================================================================== */
import { store } from './store.js'
import { api } from './api.js'
import DigitalTwin from './DigitalTwin.jsx'
import SettingsForm from './SettingsForm.jsx'

const ROLES = ['super-admin', 'platform-admin', 'cluster-admin', 'security-admin', 'sre', 'developer', 'auditor', 'executive', 'viewer']
const GROUPS_OPT = ['Platform Admins', 'SRE', 'Security', 'Auditors', 'Developers']
const SCOPES = ['Global', 'Fleet', 'Cluster', 'Namespace', 'Security', 'Registry']
const IDP_TYPES = ['OIDC', 'SAML', 'LDAP', 'OAuth2', 'Certificate']
const cnt = (c) => store.list(c).length
const iget = (p) => api(`/${p}`).catch(() => [])
const ocounts = (...cs) => Promise.all(cs.map(c => iget(c).then(r => Array.isArray(r) ? r.length : 0)))

export const CRUD_SPECS = {
  /* ───────────────────────────── IDENTITY CENTER (RBAC / SSO / Entra) */
  identity: {
    title: 'Identity Center', subtitle: 'Enterprise IAM — providers, users, RBAC, conditional access & MFA',
    meta: [{ k: 'IdPs', v: 'Entra ID + 4' }], backend: true,
    kpisLoad: async () => {
      const [users, roles, idps] = await Promise.all([iget('iam/users'), iget('iam/roles'), iget('iam/idps')])
      const mfaOn = users.filter(u => u.mfa === 'On').length
      return [
        { label: 'Users', value: String(users.length), state: 'info' },
        { label: 'Roles', value: String(roles.length), state: 'info' },
        { label: 'Identity Providers', value: String(idps.filter(i => i.status === 'Connected').length), state: 'ok' },
        { label: 'MFA Coverage', value: users.length ? `${Math.round(mfaOn / users.length * 100)}%` : '—', state: 'ok' },
      ]
    },
    insights: [
      { level: 'ok', text: 'Microsoft Entra ID is the primary identity provider; SCIM group sync is active for Platform Admins, SRE and Security.' },
      { level: 'warn', text: '1 user (dev@sbi.in) is suspended with MFA disabled — review before reactivation.' },
    ],
    tabs: [
      { name: 'Users', api: 'iam/users', singular: 'User',
        columns: [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role' }, { key: 'group', label: 'Group' }, { key: 'status', label: 'Status', badge: true }, { key: 'mfa', label: 'MFA' }, { key: 'lastLogin', label: 'Last Login' }],
        defaults: { status: 'Active', mfa: 'On', role: 'viewer' },
        fields: [
          { name: 'name', label: 'Full Name', required: true },
          { name: 'email', label: 'Email', required: true, placeholder: 'user@sbi.in' },
          { name: 'role', label: 'Role', type: 'select', options: ROLES },
          { name: 'group', label: 'Group', type: 'select', options: GROUPS_OPT },
          { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Suspended'] },
          { name: 'mfa', label: 'MFA', type: 'select', options: ['On', 'Off'] },
        ] },
      { name: 'Groups', api: 'iam/groups', singular: 'Group',
        columns: [{ key: 'name', label: 'Group' }, { key: 'source', label: 'Source' }, { key: 'members', label: 'Members' }, { key: 'role', label: 'Mapped Role' }],
        fields: [
          { name: 'name', label: 'Group Name', required: true },
          { name: 'source', label: 'Source', type: 'select', options: ['Entra ID', 'LDAP', 'Keycloak', 'Local'] },
          { name: 'role', label: 'Mapped Role', type: 'select', options: ROLES },
          { name: 'members', label: 'Members', type: 'number' },
        ] },
      { name: 'Roles', api: 'iam/roles', singular: 'Role',
        columns: [{ key: 'name', label: 'Role' }, { key: 'scope', label: 'Scope' }, { key: 'permissions', label: 'Permissions' }, { key: 'builtin', label: 'Built-in' }],
        fields: [
          { name: 'name', label: 'Role Name', required: true },
          { name: 'scope', label: 'Scope', type: 'select', options: SCOPES },
          { name: 'permissions', label: 'Permissions', type: 'textarea', rows: 3, hint: 'e.g. clusters:*, workloads:read, security:policy:edit' },
        ] },
      { name: 'Permissions', api: 'iam/permissions', singular: 'Permission',
        columns: [{ key: 'resource', label: 'Resource' }, { key: 'verbs', label: 'Verbs' }, { key: 'category', label: 'Category' }],
        fields: [
          { name: 'resource', label: 'Resource', required: true },
          { name: 'verbs', label: 'Verbs', placeholder: 'get, list, create, delete' },
          { name: 'category', label: 'Category', type: 'select', options: ['Platform', 'Applications', 'Security', 'Registry', 'Automation', 'Governance', 'Administration'] },
        ] },
      { name: 'Access Policies', api: 'iam/policies', singular: 'Policy',
        columns: [{ key: 'name', label: 'Policy' }, { key: 'effect', label: 'Effect', badge: true }, { key: 'subjects', label: 'Subjects' }, { key: 'resources', label: 'Resources' }, { key: 'condition', label: 'Condition' }],
        defaults: { effect: 'Allow' },
        fields: [
          { name: 'name', label: 'Policy Name', required: true },
          { name: 'effect', label: 'Effect', type: 'select', options: ['Allow', 'Deny'] },
          { name: 'subjects', label: 'Subjects', placeholder: 'group:SRE, user:admin@sbi.in' },
          { name: 'resources', label: 'Resources', placeholder: 'clusters/*, workloads/*:read' },
          { name: 'condition', label: 'Condition', placeholder: 'mfa=true, network=corp' },
        ] },
      { name: 'Identity Providers', api: 'iam/idps', singular: 'Provider',
        columns: [{ key: 'name', label: 'Provider' }, { key: 'type', label: 'Protocol' }, { key: 'tenant', label: 'Tenant / Domain' }, { key: 'secretSet', label: 'Secret', render: (v, r) => (r.clientSecret ? '🔑 set' : '—') }, { key: 'status', label: 'Status', badge: true }, { key: 'default', label: 'Default' }],
        defaults: { type: 'OIDC', status: 'Connected', default: 'No' },
        fields: [
          { name: 'name', label: 'Display Name', required: true, placeholder: 'Microsoft Entra ID' },
          { name: 'type', label: 'Protocol', type: 'select', options: IDP_TYPES },
          { name: 'tenant', label: 'Tenant / Domain', placeholder: 'sbi.onmicrosoft.com' },
          { name: 'issuer', label: 'Issuer / Metadata URL', placeholder: 'https://login.microsoftonline.com/<tenant>/v2.0' },
          { name: 'clientId', label: 'Client ID', placeholder: 'application (client) id' },
          { name: 'clientSecret', label: 'Client Secret', type: 'password', placeholder: 'leave blank to keep current' },
          { name: 'status', label: 'Status', type: 'select', options: ['Connected', 'Disabled'] },
          { name: 'default', label: 'Default', type: 'select', options: ['Yes', 'No'] },
        ] },
      { name: 'Conditional Access', api: 'iam/conditionalAccess', singular: 'Rule',
        columns: [{ key: 'name', label: 'Rule' }, { key: 'condition', label: 'Condition' }, { key: 'control', label: 'Control' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { status: 'Enabled' },
        fields: [
          { name: 'name', label: 'Rule Name', required: true },
          { name: 'condition', label: 'Condition', placeholder: 'role=platform-admin' },
          { name: 'control', label: 'Control', type: 'select', options: ['Require MFA', 'Block', 'Require compliant device', 'Require trusted network'] },
          { name: 'status', label: 'Status', type: 'select', options: ['Enabled', 'Report-only', 'Disabled'] },
        ] },
      { name: 'API Tokens', api: 'iam/apiTokens', singular: 'Token',
        columns: [{ key: 'name', label: 'Name' }, { key: 'scope', label: 'Scope' }, { key: 'created', label: 'Created' }, { key: 'expires', label: 'Expires' }, { key: 'lastUsed', label: 'Last Used' }],
        defaults: { scope: 'read-only' },
        fields: [
          { name: 'name', label: 'Token Name', required: true },
          { name: 'scope', label: 'Scope', type: 'select', options: ['read-only', 'observability:read', 'clusters:write', 'security:read', 'full'] },
          { name: 'expires', label: 'Expires', type: 'date' },
        ] },
      { name: 'Sessions', api: 'iam/sessions', singular: 'Session', create: false,
        columns: [{ key: 'user', label: 'User' }, { key: 'ip', label: 'IP' }, { key: 'device', label: 'Device' }, { key: 'started', label: 'Started' }],
        fields: [{ name: 'user', label: 'User' }] },
      { name: 'Audit', api: 'iam/audit', readOnly: true,
        columns: [{ key: 'time', label: 'Time' }, { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action' }, { key: 'target', label: 'Target' }, { key: 'result', label: 'Result', badge: true }] },
    ],
  },

  /* ───────────────────────────── GOVERNANCE CENTER */
  governance: {
    title: 'Governance Center', subtitle: 'Tenants, access policies, regulatory controls & audit',
    meta: [{ k: 'Tenants', v: 'operable' }], backend: true,
    kpisLoad: async () => {
      const [t, p, r, a] = await ocounts('ops/tenants', 'ops/policies', 'iam/roles', 'ops/audit')
      return [
        { label: 'Tenants', value: String(t), state: 'info' },
        { label: 'Access Policies', value: String(p), state: 'ok' },
        { label: 'Roles', value: String(r), state: 'info' },
        { label: 'Audit Events', value: String(a), state: 'info' },
      ]
    },
    insights: [{ level: 'warn', text: 'Tenant "stage" reported an audit-log gap of 4h — verify the log forwarder before the next review.' }],
    tabs: [
      { name: 'Tenants', api: 'ops/tenants', singular: 'Tenant',
        columns: [{ key: 'name', label: 'Tenant' }, { key: 'owner', label: 'Owner' }, { key: 'quotaCpu', label: 'CPU Quota' }, { key: 'quotaMem', label: 'Memory Quota' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { status: 'Healthy' },
        fields: [
          { name: 'name', label: 'Tenant Name', required: true },
          { name: 'owner', label: 'Owner Team' },
          { name: 'quotaCpu', label: 'CPU Quota', placeholder: '40/80' },
          { name: 'quotaMem', label: 'Memory Quota', placeholder: '160/300Gi' },
          { name: 'status', label: 'Status', type: 'select', options: ['Healthy', 'Log gap', 'Suspended'] },
        ] },
      { name: 'Access Policies', api: 'ops/policies', singular: 'Policy',
        columns: [{ key: 'name', label: 'Policy' }, { key: 'effect', label: 'Effect', badge: true }, { key: 'subjects', label: 'Subjects' }, { key: 'resources', label: 'Resources' }],
        defaults: { effect: 'Allow' },
        fields: [
          { name: 'name', label: 'Policy Name', required: true },
          { name: 'effect', label: 'Effect', type: 'select', options: ['Allow', 'Deny'] },
          { name: 'subjects', label: 'Subjects' }, { name: 'resources', label: 'Resources' }, { name: 'condition', label: 'Condition' },
        ] },
      { name: 'Roles', api: 'iam/roles', readOnly: true,
        columns: [{ key: 'name', label: 'Role' }, { key: 'scope', label: 'Scope' }, { key: 'permissions', label: 'Permissions' }] },
      { name: 'Audit', api: 'ops/audit', readOnly: true,
        columns: [{ key: 'time', label: 'Time' }, { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action' }, { key: 'target', label: 'Target' }, { key: 'result', label: 'Result', badge: true }] },
    ],
  },

  /* ───────────────────────────── AUTOMATION CENTER */
  automation: {
    title: 'Automation Center', subtitle: 'Runbooks, approvals and self-healing — Observe → Approve → Execute → Validate',
    meta: [{ k: 'Runbooks', v: 'operable' }],
    backend: true, kpisLoad: async () => { const [r, p, t, a] = await ocounts('ops/runbooks', 'ops/pipelines', 'ops/tenants', 'ops/audit'); return [{ label: 'Runbooks', value: String(r), state: 'info' }, { label: 'Pipelines', value: String(p), state: 'info' }, { label: 'Tenants Scoped', value: String(t), state: 'info' }, { label: 'Audit Events', value: String(a), state: 'info' }] },
    insights: [{ level: 'info', text: 'Auto-remediation resolved 12 pod-restart events in the last 24h with no human action; 2 actions await CAB approval.' }],
    tabs: [
      { name: 'Runbooks', api: 'ops/runbooks', singular: 'Runbook',
        columns: [{ key: 'name', label: 'Runbook' }, { key: 'category', label: 'Category' }, { key: 'approval', label: 'Approval' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { status: 'Ready', approval: '1-level' },
        fields: [
          { name: 'name', label: 'Runbook Name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Maintenance', 'Security', 'Operations', 'Networking'] },
          { name: 'approval', label: 'Approval', type: 'select', options: ['none', '1-level', '2-level', 'CAB'] },
          { name: 'status', label: 'Status', type: 'select', options: ['Ready', 'Disabled'] },
        ] },
      { name: 'Audit', api: 'ops/audit', readOnly: true,
        columns: [{ key: 'time', label: 'Time' }, { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action' }, { key: 'target', label: 'Target' }, { key: 'result', label: 'Result', badge: true }] },
    ],
  },

  /* ───────────────────────────── GITOPS */
  gitops: {
    title: 'GitOps', subtitle: 'Declarative delivery — applications, sync state and drift control',
    meta: [{ k: 'Apps', v: 'operable' }],
    backend: true, kpisLoad: async () => { const apps = await iget('ops/gitopsApps'); const a = await iget('ops/audit'); const synced = apps.filter(x => x.sync === 'Synced').length; return [{ label: 'Applications', value: String(apps.length), state: 'info' }, { label: 'Synced', value: String(synced), state: 'ok' }, { label: 'Out of Sync', value: String(apps.length - synced), state: apps.length - synced ? 'warn' : 'ok' }, { label: 'Audit Events', value: String(a.length), state: 'info' }] },
    insights: [{ level: 'warn', text: 'retail-web is OutOfSync — review the desired-state diff in Git and re-sync.' }],
    tabs: [
      { name: 'Applications', api: 'ops/gitopsApps', singular: 'Application',
        columns: [{ key: 'name', label: 'Application' }, { key: 'namespace', label: 'Namespace' }, { key: 'cluster', label: 'Clusters' }, { key: 'sync', label: 'Sync', badge: true }, { key: 'health', label: 'Health', badge: true }],
        defaults: { sync: 'Synced', health: 'Healthy' },
        fields: [
          { name: 'name', label: 'Application', required: true },
          { name: 'namespace', label: 'Namespace', required: true },
          { name: 'cluster', label: 'Target Clusters', placeholder: 'PROD-01,PROD-02' },
          { name: 'sync', label: 'Sync', type: 'select', options: ['Synced', 'OutOfSync'] },
          { name: 'health', label: 'Health', type: 'select', options: ['Healthy', 'Progressing', 'Degraded'] },
        ] },
      { name: 'Audit', api: 'ops/audit', readOnly: true,
        columns: [{ key: 'time', label: 'Time' }, { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action' }, { key: 'target', label: 'Target' }, { key: 'result', label: 'Result', badge: true }] },
    ],
  },

  /* ───────────────────────────── DEVOPS / PIPELINES */
  devops: {
    title: 'DevOps', subtitle: 'Pipelines, manifests and day-2 cluster operations',
    meta: [{ k: 'Pipelines', v: 'operable' }],
    backend: true, kpisLoad: async () => { const pl = await iget('ops/pipelines'); const [rb, cn] = await ocounts('ops/runbooks', 'ops/connections'); const ok = pl.filter(p => p.status === 'Succeeded').length; return [{ label: 'Pipelines', value: String(pl.length), state: 'info' }, { label: 'Succeeded', value: String(ok), state: 'ok' }, { label: 'Runbooks', value: String(rb), state: 'info' }, { label: 'Connections', value: String(cn), state: 'info' }] },
    insights: [{ level: 'info', text: 'CI/CD and day-2 tasks run through audited, read-scoped automation — no direct cluster write credentials are exposed.' }],
    tabs: [
      { name: 'Pipelines', api: 'ops/pipelines', singular: 'Pipeline',
        columns: [{ key: 'name', label: 'Pipeline' }, { key: 'repo', label: 'Repository' }, { key: 'trigger', label: 'Trigger' }, { key: 'lastRun', label: 'Last Run' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { trigger: 'git push', status: 'Succeeded', lastRun: 'just now' },
        fields: [
          { name: 'name', label: 'Pipeline Name', required: true },
          { name: 'repo', label: 'Git Repository', placeholder: 'git@sbi:app' },
          { name: 'trigger', label: 'Trigger', type: 'select', options: ['git push', 'manual', 'cron', 'webhook'] },
          { name: 'status', label: 'Status', type: 'select', options: ['Succeeded', 'Unstable', 'Failed'] },
        ] },
      { name: 'Audit', api: 'ops/audit', readOnly: true,
        columns: [{ key: 'time', label: 'Time' }, { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action' }, { key: 'target', label: 'Target' }, { key: 'result', label: 'Result', badge: true }] },
    ],
  },

  /* ───────────────────────────── ADMINISTRATION CENTER */
  administration: {
    title: 'Administration', subtitle: 'Connections, integrations, tokens and platform configuration',
    meta: [{ k: 'Connections', v: 'operable' }],
    backend: true, kpisLoad: async () => { const intg = await iget('ops/integrations'); const [cn, tok, idp] = await ocounts('ops/connections', 'iam/apiTokens', 'iam/idps'); return [{ label: 'Connections', value: String(cn), state: 'ok' }, { label: 'Integrations', value: String(intg.filter(i => i.status === 'Enabled').length), state: 'ok' }, { label: 'API Tokens', value: String(tok), state: 'info' }, { label: 'Identity Providers', value: String(idp), state: 'info' }] },
    insights: [{ level: 'info', text: 'Secrets are redacted on read and all changes are written to the audited store. One API token is 89 days old — rotation due at 90.' }],
    tabs: [
      { name: 'Connections', api: 'ops/connections', singular: 'Connection',
        columns: [{ key: 'name', label: 'Connection' }, { key: 'type', label: 'Type' }, { key: 'endpoint', label: 'Endpoint' }, { key: 'auth', label: 'Credential', render: (v, r) => (r.token || r.kubeconfig ? '🔑 set' : '—') }, { key: 'status', label: 'Status', badge: true }],
        defaults: { type: 'Cluster', authMethod: 'token', tls: 'verify', health: 'OK', status: 'Connected' },
        fields: [
          { name: 'name', label: 'Name', required: true },
          { name: 'type', label: 'Type', type: 'select', options: ['Cluster', 'Registry', 'Ticketing', 'Cloud', 'AI Provider'] },
          { name: 'endpoint', label: 'Endpoint / API URL', required: true, placeholder: 'https://api…:6443' },
          { name: 'authMethod', label: 'Authentication', type: 'select', options: ['token', 'kubeconfig', 'basic', 'service-account'] },
          { name: 'token', label: 'Token / Secret', type: 'password', placeholder: 'sha256~… (leave blank to keep)' },
          { name: 'tls', label: 'TLS Validation', type: 'select', options: ['verify', 'skip'] },
          { name: 'status', label: 'Status', type: 'select', options: ['Connected', 'Disconnected'] },
        ] },
      { name: 'Integrations', api: 'ops/integrations', singular: 'Integration',
        columns: [{ key: 'name', label: 'Integration' }, { key: 'category', label: 'Category' }, { key: 'target', label: 'Target' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { status: 'Enabled', category: 'Chat' },
        fields: [
          { name: 'name', label: 'Name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Chat', 'Ticketing', 'Email', 'SMS/WhatsApp', 'Webhook', 'PagerDuty'] },
          { name: 'target', label: 'Target / Channel', placeholder: '#channel, project key, address…' },
          { name: 'webhookUrl', label: 'Webhook / API URL', placeholder: 'https://hooks.slack.com/…' },
          { name: 'token', label: 'Token / API Key', type: 'password', placeholder: 'leave blank to keep current' },
          { name: 'status', label: 'Status', type: 'select', options: ['Enabled', 'Disabled'] },
        ] },
      { name: 'API Tokens', api: 'iam/apiTokens', singular: 'Token',
        columns: [{ key: 'name', label: 'Name' }, { key: 'scope', label: 'Scope' }, { key: 'expires', label: 'Expires' }, { key: 'lastUsed', label: 'Last Used' }],
        defaults: { scope: 'read-only' },
        fields: [{ name: 'name', label: 'Name', required: true }, { name: 'scope', label: 'Scope', type: 'select', options: ['read-only', 'clusters:write', 'full'] }, { name: 'expires', label: 'Expires', type: 'date' }] },
      { name: 'Audit', api: 'ops/audit', readOnly: true,
        columns: [{ key: 'time', label: 'Time' }, { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action' }, { key: 'target', label: 'Target' }, { key: 'result', label: 'Result', badge: true }] },
      { name: 'Settings', readOnly: true, render: () => <SettingsForm /> },
    ],
  },

  /* ───────────────────────────── MARKETPLACE */
  marketplace: {
    title: 'Marketplace', subtitle: 'Operators, plugins and integrations — install, configure, remove',
    meta: [{ k: 'Catalog', v: 'operable' }],
    backend: true, kpisLoad: async () => { const [intg, cn, ai, idp] = await ocounts('ops/integrations', 'ops/connections', 'ops/aiProviders', 'iam/idps'); return [{ label: 'Integrations', value: String(intg), state: 'info' }, { label: 'Connections', value: String(cn), state: 'info' }, { label: 'AI Providers', value: String(ai), state: 'ok' }, { label: 'Identity Providers', value: String(idp), state: 'info' }] },
    insights: [{ level: 'info', text: 'Add operators, AI providers and enterprise integrations from the catalog. Installations are scoped and audited.' }],
    tabs: [
      { name: 'Integrations', api: 'ops/integrations', singular: 'Integration',
        columns: [{ key: 'name', label: 'Integration' }, { key: 'category', label: 'Category' }, { key: 'target', label: 'Target' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { status: 'Enabled', category: 'Chat' },
        fields: [
          { name: 'name', label: 'Name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Chat', 'Ticketing', 'Email', 'SMS/WhatsApp', 'Webhook', 'PagerDuty', 'SCM'] },
          { name: 'target', label: 'Target / Channel', placeholder: '#channel, project key, address…' },
          { name: 'webhookUrl', label: 'Webhook / API URL', placeholder: 'https://…' },
          { name: 'token', label: 'Token / API Key', type: 'password', placeholder: 'leave blank to keep current' },
          { name: 'status', label: 'Status', type: 'select', options: ['Enabled', 'Disabled'] },
        ] },
      { name: 'AI Providers', api: 'ops/aiProviders', singular: 'Provider',
        columns: [{ key: 'name', label: 'Provider' }, { key: 'type', label: 'Type' }, { key: 'model', label: 'Model' }, { key: 'keySet', label: 'API Key', render: (v, r) => (r.apiKey ? '🔑 set' : '—') }, { key: 'status', label: 'Status', badge: true }, { key: 'default', label: 'Default' }],
        defaults: { type: 'Hosted (OpenAI-compatible)', status: 'Connected', default: 'No' },
        fields: [
          { name: 'name', label: 'Provider Name', required: true, placeholder: 'Groq / Anthropic / OpenAI / Ollama / vLLM' },
          { name: 'type', label: 'Type', type: 'select', options: ['Hosted (OpenAI-compatible)', 'Hosted (Anthropic)', 'Self-hosted', 'Local'] },
          { name: 'baseUrl', label: 'Base URL / Endpoint', placeholder: 'https://api.groq.com/openai/v1' },
          { name: 'apiKey', label: 'API Key', type: 'password', placeholder: 'gsk_… / sk-ant-… (stored encrypted; leave blank to keep)' },
          { name: 'model', label: 'Model', placeholder: 'llama-3.3-70b-versatile', hint: 'The model id sent to the provider' },
          { name: 'status', label: 'Status', type: 'select', options: ['Primary', 'Connected', 'Disabled'] },
          { name: 'default', label: 'Default for AI features', type: 'select', options: ['Yes', 'No'] },
        ] },
    ],
  },

  /* ───────────────────────────── CMDB / ASSET INVENTORY */
  cmdb: {
    title: 'CMDB & Asset Inventory', subtitle: 'Configuration items and assets across the estate',
    meta: [{ k: 'Assets', v: 'operable' }], backend: true,
    kpisLoad: async () => {
      const assets = await iget('ops/assets')
      return [
        { label: 'Assets', value: String(assets.length), state: 'info' },
        { label: 'Critical', value: String(assets.filter(a => a.criticality === 'Critical').length), state: 'crit' },
        { label: 'Production', value: String(assets.filter(a => a.env === 'Production').length), state: 'ok' },
        { label: 'Kinds', value: String(new Set(assets.map(a => a.kind)).size), state: 'info' },
      ]
    },
    insights: [{ level: 'info', text: 'The CMDB is auto-populated from discovery and kept in sync; criticality drives incident routing and change approvals.' }],
    tabs: [
      { name: 'Assets', api: 'ops/assets', singular: 'Asset',
        columns: [{ key: 'name', label: 'Asset' }, { key: 'kind', label: 'Kind' }, { key: 'owner', label: 'Owner' }, { key: 'env', label: 'Environment' }, { key: 'criticality', label: 'Criticality', badge: true }],
        defaults: { env: 'Production', criticality: 'Medium' },
        fields: [
          { name: 'name', label: 'Asset Name', required: true },
          { name: 'kind', label: 'Kind', type: 'select', options: ['Cluster', 'Node', 'VirtualMachine', 'Registry', 'GPU Pool', 'Database', 'Application', 'Network'] },
          { name: 'owner', label: 'Owner Team' },
          { name: 'env', label: 'Environment', type: 'select', options: ['Production', 'DR', 'Staging', 'Development'] },
          { name: 'criticality', label: 'Criticality', type: 'select', options: ['Critical', 'High', 'Medium', 'Low'] },
        ] },
      { name: 'Digital Twin', readOnly: true, render: () => <DigitalTwin /> },
      { name: 'Audit', api: 'ops/audit', readOnly: true,
        columns: [{ key: 'time', label: 'Time' }, { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action' }, { key: 'target', label: 'Target' }, { key: 'result', label: 'Result', badge: true }] },
    ],
  },

  /* ───────────────────────────── KNOWLEDGE BASE */
  knowledge: {
    title: 'Knowledge Base', subtitle: 'Runbooks, articles and operational knowledge',
    meta: [{ k: 'Articles', v: 'operable' }], backend: true,
    kpisLoad: async () => {
      const kb = await iget('ops/knowledge')
      return [
        { label: 'Articles', value: String(kb.length), state: 'info' },
        { label: 'Categories', value: String(new Set(kb.map(k => k.category)).size), state: 'info' },
        { label: 'Runbooks', value: String((await iget('ops/runbooks')).length), state: 'ok' },
        { label: 'Updated', value: kb[0]?.updated ? String(kb[0].updated).slice(0, 10) : '—', state: 'info' },
      ]
    },
    insights: [{ level: 'info', text: 'Knowledge articles are linked to alerts and runbooks so the right fix surfaces during an incident.' }],
    tabs: [
      { name: 'Articles', api: 'ops/knowledge', singular: 'Article',
        columns: [{ key: 'title', label: 'Title' }, { key: 'category', label: 'Category' }, { key: 'author', label: 'Author' }, { key: 'updated', label: 'Updated' }],
        defaults: { category: 'Operations', author: 'admin@sbi.in' },
        fields: [
          { name: 'title', label: 'Title', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Operations', 'Security', 'Registry', 'Compliance', 'Networking', 'AI'] },
          { name: 'author', label: 'Author' },
          { name: 'body', label: 'Content', type: 'textarea', rows: 6, placeholder: 'Steps, context, references…' },
        ] },
    ],
  },

  /* ───────────────────────────── NOTIFICATION CENTER */
  'notification-center': {
    title: 'Notification Center', subtitle: 'Severity-based routing rules and channels',
    meta: [{ k: 'Rules', v: 'operable' }], backend: true,
    kpisLoad: async () => {
      const [rules, intg] = await Promise.all([iget('ops/notifRules'), iget('ops/integrations')])
      return [
        { label: 'Routing Rules', value: String(rules.length), state: 'info' },
        { label: 'Enabled', value: String(rules.filter(r => r.status === 'Enabled').length), state: 'ok' },
        { label: 'Channels', value: String(intg.length), state: 'info' },
        { label: 'Active Channels', value: String(intg.filter(i => i.status === 'Enabled').length), state: 'ok' },
      ]
    },
    insights: [{ level: 'info', text: 'Critical alerts fan out to WhatsApp, SMS and ServiceNow; warnings go to email and chat. Routing is fully editable.' }],
    tabs: [
      { name: 'Routing Rules', api: 'ops/notifRules', singular: 'Rule',
        columns: [{ key: 'name', label: 'Rule' }, { key: 'severity', label: 'Severity', badge: true }, { key: 'channels', label: 'Channels' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { severity: 'Warning', status: 'Enabled' },
        fields: [
          { name: 'name', label: 'Rule Name', required: true },
          { name: 'severity', label: 'Severity', type: 'select', options: ['Critical', 'Warning', 'Info'] },
          { name: 'channels', label: 'Channels', placeholder: 'WhatsApp, SMS, ServiceNow' },
          { name: 'status', label: 'Status', type: 'select', options: ['Enabled', 'Disabled'] },
        ] },
      { name: 'Channels', api: 'ops/integrations', readOnly: true,
        columns: [{ key: 'name', label: 'Channel' }, { key: 'category', label: 'Category' }, { key: 'target', label: 'Target' }, { key: 'status', label: 'Status', badge: true }] },
    ],
  },
  'ai-platform': {
    title: 'AI Platform', subtitle: 'Models, serving, GPUs and inference',
    meta: [{ k: 'GPUs', v: '8' }], backend: true,
    kpisLoad: async () => {
      const provs = await iget('ops/aiProviders')
      return [
        { label: 'Served Models', value: '12', state: 'ok' },
        { label: 'GPU Utilisation', value: '84%', state: 'warn' },
        { label: 'AI Providers', value: String(provs.length), state: 'ok' },
        { label: 'Avg GPU Temp', value: '62°C', state: 'ok' },
      ]
    },
    insights: [
      { level: 'info', text: 'vLLM replica auto-scaled to meet checkout-assist demand; latency within target.' },
      { level: 'warn', text: 'GPU node gpu-2 at 88% sustained — consider rebalancing inference pods.' },
    ],
    tabs: [
      { name: 'Overview', readOnly: true, api: 'ai-platform/overview',
        columns: [{ key: 'name', label: 'Model' }, { key: 'runtime', label: 'Runtime' }, { key: 'replicas', label: 'Replicas' }, { key: 'status', label: 'Status', badge: true }] },
      { name: 'Models', readOnly: true, api: 'ai-platform/models',
        columns: [{ key: 'name', label: 'Model' }, { key: 'version', label: 'Version' }, { key: 'stage', label: 'Stage' }, { key: 'status', label: 'Status', badge: true }] },
      { name: 'Serving', readOnly: true, api: 'ai-platform/serving',
        columns: [{ key: 'endpoint', label: 'Endpoint' }, { key: 'model', label: 'Model' }, { key: 'p99', label: 'p99' }, { key: 'status', label: 'Status', badge: true }] },
      { name: 'GPUs', readOnly: true, api: 'ai-platform/gpus',
        columns: [{ key: 'name', label: 'GPU' }, { key: 'type', label: 'Type' }, { key: 'util', label: 'Util' }, { key: 'temp', label: 'Temp' }, { key: 'status', label: 'Status', badge: true }] },
      { name: 'Providers', api: 'ops/aiProviders', singular: 'Provider',
        columns: [{ key: 'name', label: 'Provider' }, { key: 'type', label: 'Type' }, { key: 'model', label: 'Model' }, { key: 'keySet', label: 'API Key', render: (v, r) => (r.apiKey ? '🔑 set' : '—') }, { key: 'status', label: 'Status', badge: true }, { key: 'default', label: 'Default' }],
        defaults: { type: 'Hosted (OpenAI-compatible)', status: 'Connected', default: 'No' },
        fields: [
          { name: 'name', label: 'Provider Name', required: true, placeholder: 'Groq / Anthropic / OpenAI / Ollama / vLLM' },
          { name: 'type', label: 'Type', type: 'select', options: ['Hosted (OpenAI-compatible)', 'Hosted (Anthropic)', 'Self-hosted', 'Local'] },
          { name: 'baseUrl', label: 'Base URL / Endpoint', placeholder: 'https://api.groq.com/openai/v1' },
          { name: 'apiKey', label: 'API Key', type: 'password', placeholder: 'gsk_… / sk-ant-… (stored encrypted; leave blank to keep)' },
          { name: 'model', label: 'Model', placeholder: 'llama-3.3-70b-versatile', hint: 'The model id sent to the provider' },
          { name: 'status', label: 'Status', type: 'select', options: ['Primary', 'Connected', 'Disabled'] },
          { name: 'default', label: 'Default for AI features', type: 'select', options: ['Yes', 'No'] },
        ] },
      { name: 'Guardrails', api: 'ops/guardrails', singular: 'Policy',
        columns: [{ key: 'policy', label: 'Policy' }, { key: 'scope', label: 'Scope' }, { key: 'status', label: 'Status', badge: true }],
        defaults: { status: 'Enforced' },
        fields: [
          { name: 'policy', label: 'Policy Name', required: true },
          { name: 'scope', label: 'Scope' },
          { name: 'status', label: 'Status', type: 'select', options: ['Enforced', 'Disabled'] }
        ] },
    ]
  }
}
