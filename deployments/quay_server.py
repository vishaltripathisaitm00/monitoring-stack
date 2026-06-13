import http.server
import socketserver
import json
import sys

PORT = 3001

REPOSITORIES = [
    {"namespace": "sbi-banking", "name": "banking-core", "visibility": "private", "tags": 48, "pulls": "1.2k", "status": "Healthy"},
    {"namespace": "sbi-banking", "name": "retail-web", "visibility": "private", "tags": 22, "pulls": "880", "status": "Vulnerable"},
    {"namespace": "sbi-card", "name": "card-gateway", "visibility": "private", "tags": 31, "pulls": "740", "status": "Healthy"},
    {"namespace": "sbi-card", "name": "kyc-service", "visibility": "private", "tags": 15, "pulls": "320", "status": "Healthy"},
    {"namespace": "openshift", "name": "oauth-proxy", "visibility": "public", "tags": 4, "pulls": "12k", "status": "Healthy"},
]

INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Meghadoot Registry · Project Quay</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@400;700;900&family=Red+Hat+Text:wght@400;500;700&display=swap">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{
    font-family:'Red Hat Text',system-ui,-apple-system,sans-serif;
    background:#161719;
    color:#e8eaed;
    height:100vh;
    display:flex;
    flex-direction:column;
    overflow:hidden;
  }
  .topbar{
    background:#1e2022;
    border-bottom:1px solid #2e3135;
    height:56px;
    display:flex;
    align-items:center;
    padding:0 24px;
    gap:16px;
    flex-shrink:0;
    box-shadow: 0 1px 3px rgba(0,0,0,0.3);
    z-index: 10;
  }
  .logo{
    font-family:'Red Hat Display',sans-serif;
    font-size:16px;
    font-weight:800;
    color:#EE0000;
    letter-spacing:-0.02em;
    display:flex;
    align-items:center;
    gap:8px;
    text-transform: uppercase;
  }
  .logo span{
    color:#1a73e8;
    font-weight: 500;
    text-transform: none;
  }
  .nav{display:flex;gap:6px;margin-left:32px}
  .nav a{
    color:#9aa0a6;
    font-size:13px;
    padding:8px 16px;
    border-radius:6px;
    text-decoration:none;
    font-weight:600;
    transition: all 0.15s ease;
  }
  .nav a:hover{background:#25272a;color:#f8f9fa}
  .nav a.active{
    background:rgba(238,0,0,0.1);
    color:#EE0000;
    box-shadow: inset 0 -2px 0 #EE0000;
  }
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{
    width:240px;
    background:#1e2022;
    border-right:1px solid #2e3135;
    padding:20px 0;
    flex-shrink:0;
    overflow-y:auto;
  }
  .sidebar-section{
    font-family:'Red Hat Display',sans-serif;
    font-size:10px;
    font-weight:800;
    color:#9aa0a6;
    text-transform:uppercase;
    letter-spacing:.08em;
    padding:16px 24px 8px;
  }
  .sidebar-item{
    display:flex;
    align-items:center;
    gap:12px;
    padding:10px 24px;
    font-size:13.5px;
    color:#9aa0a6;
    cursor:pointer;
    font-weight: 500;
    border-left: 3px solid transparent;
    transition: all 0.15s ease;
  }
  .sidebar-item:hover{background:#25272a;color:#f8f9fa}
  .sidebar-item.active{
    background:rgba(238,0,0,0.08);
    color:#f8f9fa;
    border-left-color:#EE0000;
    font-weight: 600;
  }
  .main{
    flex:1;
    overflow:auto;
    padding:32px 40px;
    background: #161719;
  }
  .page-title{
    font-family:'Red Hat Display',sans-serif;
    font-size:24px;
    font-weight:700;
    color:#f8f9fa;
    margin-bottom:6px;
  }
  .page-subtitle{
    font-size:13.5px;
    color:#9aa0a6;
    margin-bottom:28px;
  }
  .grid{
    display:grid;
    grid-template-columns:repeat(auto-fill,minmax(240px,1fr));
    gap:20px;
    margin-bottom:28px;
  }
  .card{
    background:#1e2022;
    border:1px solid #2e3135;
    border-radius:8px;
    padding:20px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.15);
    transition: all 0.2s ease;
  }
  .card:hover{
    border-color:#EE0000;
    transform:translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.25);
  }
  .card-val{
    font-family:'Red Hat Display',sans-serif;
    font-size:28px;
    font-weight:800;
    color:#f8f9fa;
  }
  .card-lbl{
    font-size:12px;
    color:#9aa0a6;
    margin-top:4px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .panel{
    background:#1e2022;
    border:1px solid #2e3135;
    border-radius:8px;
    padding:24px;
    margin-bottom:24px;
    box-shadow: 0 2px 6px rgba(0,0,0,0.15);
  }
  .panel-title{
    font-family:'Red Hat Display',sans-serif;
    font-size:14px;
    font-weight:700;
    color:#f8f9fa;
    text-transform:uppercase;
    letter-spacing:.05em;
    margin-bottom:16px;
  }
  .panel-header-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    flex-wrap: wrap;
    gap: 12px;
  }
  table{width:100%;border-collapse:collapse;font-size:13.5px}
  th{
    text-align:left;
    padding:12px 16px;
    border-bottom:1px solid #2e3135;
    color:#9aa0a6;
    font-weight:700;
    font-size:11px;
    text-transform:uppercase;
    letter-spacing:0.06em;
    background: #25272a;
    font-family: 'Red Hat Display', sans-serif;
  }
  td{
    padding:14px 16px;
    border-bottom:1px solid #2e3135;
    color:#e8eaed;
  }
  tr:last-child td{border-bottom:none}
  tr:hover td{background:rgba(238,0,0,0.03)}
  .badge{
    display:inline-flex;
    align-items: center;
    padding:4px 10px;
    border-radius:4px;
    font-size:11px;
    font-weight:700;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }
  .badge-ok{background:rgba(30,142,62,.15);color:#34a853}
  .badge-warn{background:rgba(249,171,0,.15);color:#fbbc04}
  .badge-crit{background:rgba(217,48,37,.15);color:#ea4335}
  
  .search-input{
    background:#161719;
    border:1px solid #2e3135;
    color:#e8eaed;
    padding:10px 16px;
    border-radius:24px;
    font-size:13.5px;
    width:320px;
    outline: none;
    transition: all 0.15s ease;
  }
  .search-input:focus{
    border-color:#EE0000;
    box-shadow: 0 0 0 3px rgba(238,0,0,0.15);
  }
  
  .btn{
    background:#EE0000;
    color:#fff;
    border:none;
    padding:10px 18px;
    border-radius:6px;
    font-size:13px;
    font-weight:600;
    cursor:pointer;
    font-family: 'Red Hat Text', sans-serif;
    transition: all 0.15s ease;
    box-shadow: 0 1px 2px rgba(238,0,0,0.25);
  }
  .btn:hover{
    background:#CC0000;
    box-shadow: 0 2px 6px rgba(238,0,0,0.35);
  }
  .btn-sec{
    background:transparent;
    color:#e8eaed;
    border:1px solid #2e3135;
    box-shadow: none;
  }
  .btn-sec:hover{
    background:#25272a;
    color:#fff;
  }
  
  /* Form style */
  .form-group{
    display:flex;
    flex-direction:column;
    gap:6px;
    margin-bottom:16px;
  }
  .form-group label{
    font-size:12px;
    font-weight:700;
    color:#9aa0a6;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .form-control{
    background:#161719;
    border:1px solid #2e3135;
    color:#e8eaed;
    padding:10px 14px;
    border-radius:6px;
    font-size:13.5px;
    outline:none;
  }
  .form-control:focus{
    border-color:#EE0000;
  }
  
  /* Toast notification */
  .toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: #25272a;
    border: 1px solid #EE0000;
    color: #fff;
    padding: 12px 20px;
    border-radius: 8px;
    font-size: 13.5px;
    font-weight: 500;
    box-shadow: 0 4px 16px rgba(0,0,0,0.35);
    z-index: 100;
    opacity: 0;
    transform: translateY(12px);
    transition: all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    pointer-events: none;
  }
  .toast.show {
    opacity: 1;
    transform: translateY(0);
  }
  
  /* Modal Overlay */
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
  }
  .modal-overlay.open {
    opacity: 1;
    pointer-events: auto;
  }
  .modal {
    background: #1e2022;
    border: 1px solid #2e3135;
    border-radius: 8px;
    width: 460px;
    max-width: 90vw;
    padding: 24px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.4);
    transform: translateY(12px);
    transition: transform 0.2s ease;
  }
  .modal-overlay.open .modal {
    transform: translateY(0);
  }
  .modal-title {
    font-family: 'Red Hat Display', sans-serif;
    font-size: 18px;
    font-weight: 700;
    margin-bottom: 16px;
    color: #f8f9fa;
  }
  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 24px;
  }
  
  .clair-progress {
    width: 100%;
    height: 6px;
    background: #161719;
    border-radius: 3px;
    overflow: hidden;
    margin-top: 12px;
    display: none;
  }
  .clair-progress-bar {
    height: 100%;
    width: 0%;
    background: #EE0000;
    transition: width 0.1s linear;
  }
</style>
</head>
<body>
<div class="topbar">
  <span class="logo">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#EE0000" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M2 17L12 22L22 17" stroke="#EE0000" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M2 12L12 17L22 12" stroke="#EE0000" stroke-width="2.5" stroke-linejoin="round"/>
    </svg>
    Meghadoot <span>Registry (Quay)</span>
  </span>
  <nav class="nav">
    <a href="javascript:void(0)" onclick="showView('repositories')" id="tab-repositories" class="active">Repositories</a>
    <a href="javascript:void(0)" onclick="showView('organizations')" id="tab-organizations">Organizations</a>
    <a href="javascript:void(0)" onclick="showView('superuser')" id="tab-superuser">Super User</a>
    <a href="javascript:void(0)" onclick="showView('billing')" id="tab-billing">Usage & Billing</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#9aa0a6;font-weight:600">Quay v3.11 Enterprise</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Registry Navigation</div>
    <div class="sidebar-item active" onclick="showView('repositories')" id="side-repositories">📁 Repositories</div>
    <div class="sidebar-item" onclick="showView('organizations')" id="side-organizations">👥 Organizations</div>
    <div class="sidebar-item" onclick="showView('scanner')" id="side-scanner">🛡️ Security Scanner</div>
    <div class="sidebar-item" onclick="showView('mirroring')" id="side-mirroring">🔄 Mirroring Tunnels</div>
    <div class="sidebar-item" onclick="showView('settings')" id="side-settings">⚙️ Registry Settings</div>
  </div>
  <div class="main" id="main-content">
    <!-- Dyn content goes here -->
  </div>
</div>

<div class="toast" id="toast-notify">Action triggered successfully.</div>

<!-- Modal for Create Org -->
<div class="modal-overlay" id="org-modal" onclick="closeOrgModal()">
  <div class="modal" onclick="event.stopPropagation()">
    <div class="modal-title">Create New Registry Organization</div>
    <div class="form-group">
      <label>Organization Name</label>
      <input type="text" class="form-control" id="org-name-input" placeholder="e.g. sbi-finance">
    </div>
    <div class="form-group">
      <label>Billing Plan</label>
      <input type="text" class="form-control" value="Enterprise-Included" readonly>
    </div>
    <div class="modal-footer">
      <button class="btn btn-sec" onclick="closeOrgModal()">Cancel</button>
      <button class="btn" onclick="submitCreateOrg()">Create Organization</button>
    </div>
  </div>
</div>

<script>
  let reposData = [
    {namespace: "sbi-banking", name: "banking-core", visibility: "Private", tags: 48, pulls: "1.2k", vulnerabilities: "Passed (0 critical)", state: "ok"},
    {namespace: "sbi-banking", name: "retail-web", visibility: "Private", tags: 22, pulls: "880", vulnerabilities: "2 Critical CVEs detected", state: "crit"},
    {namespace: "sbi-card", name: "card-gateway", visibility: "Private", tags: 31, pulls: "740", vulnerabilities: "Passed (0 critical)", state: "ok"},
    {namespace: "sbi-card", name: "kyc-service", visibility: "Private", tags: 15, pulls: "320", vulnerabilities: "4 Medium CVEs", state: "warn"},
    {namespace: "openshift", name: "oauth-proxy", visibility: "Public", tags: 4, pulls: "12k", vulnerabilities: "Passed (0 critical)", state: "ok"}
  ];

  let orgsData = [
    {name: "sbi-banking", repos: 14, members: 28, created: "2025-05-12", status: "Active"},
    {name: "sbi-card", repos: 8, members: 16, created: "2025-06-01", status: "Active"},
    {name: "openshift", repos: 120, members: 4, created: "2025-01-15", status: "System"},
    {name: "partners", repos: 2, members: 5, created: "2025-11-20", status: "Active"}
  ];

  let mirrorData = [
    {rule: "prod→dr", target: "DR secondary mirror", lag: "14m", status: "Lagging", state: "warn"},
    {rule: "upstream→local", target: "Local air-gapped hub", lag: "0m", status: "Synced", state: "ok"},
    {rule: "card-gateway→dmz", target: "DMZ read-only replica", lag: "1m", status: "Synced", state: "ok"}
  ];

  let activeView = 'repositories';

  function showToast(msg) {
    const toast = document.getElementById('toast-notify');
    toast.innerText = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  function renderView() {
    const main = document.getElementById('main-content');
    
    // De-activate all tabs and sidebars
    document.querySelectorAll('.nav a').forEach(a => a.classList.remove('active'));
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));

    // Highlight active
    const activeTab = document.getElementById('tab-' + activeView);
    if(activeTab) activeTab.classList.add('active');
    const activeSide = document.getElementById('side-' + activeView);
    if(activeSide) activeSide.classList.add('active');

    if (activeView === 'repositories') {
      main.innerHTML = `
        <div class="page-title">Sovereign Image Registries</div>
        <div class="page-subtitle">Air-gapped enterprise-grade registry mirror for secure banking environments</div>
        
        <div class="grid">
          <div class="card"><div class="card-val">5</div><div class="card-lbl">Total Namespaces</div></div>
          <div class="card"><div class="card-val">${reposData.length}</div><div class="card-lbl">Repositories</div></div>
          <div class="card"><div class="card-val">4.8k</div><div class="card-lbl">Container Images</div></div>
          <div class="card"><div class="card-val">99.9%</div><div class="card-lbl">Sync Health</div></div>
        </div>
        
        <div class="panel">
          <div class="panel-header-actions">
            <div class="panel-title" style="margin-bottom:0">Repository Catalog</div>
            <div style="display:flex; gap:12px; align-items:center;">
              <input type="text" class="search-input" id="repo-search" oninput="filterRepos()" placeholder="Search repositories...">
              <button class="btn" onclick="forceMirrorSync()">Force Mirror Sync</button>
            </div>
          </div>
          <table id="repos-table">
            <thead>
              <tr>
                <th>Repository</th>
                <th>Visibility</th>
                <th>Tags Count</th>
                <th>Pulls (24h)</th>
                <th>Security Vulnerabilities</th>
              </tr>
            </thead>
            <tbody>
              ${renderRepoRows(reposData)}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'organizations') {
      main.innerHTML = `
        <div class="page-title">Registry Organizations</div>
        <div class="page-subtitle">Manage workspace isolations, developer groups and access matrices</div>
        
        <div class="grid">
          <div class="card"><div class="card-val">${orgsData.length}</div><div class="card-lbl">Total Organizations</div></div>
          <div class="card"><div class="card-val">53</div><div class="card-lbl">Total Members</div></div>
          <div class="card"><div class="card-val">Active</div><div class="card-lbl">SCIM Sync Status</div></div>
        </div>

        <div class="panel">
          <div class="panel-header-actions">
            <div class="panel-title" style="margin-bottom:0">Organizations List</div>
            <button class="btn" onclick="openOrgModal()">+ Create Organization</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Organization</th>
                <th>Repositories Count</th>
                <th>Members</th>
                <th>Created Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${orgsData.map(o => `
                <tr>
                  <td><strong>${o.name}</strong></td>
                  <td>${o.repos}</td>
                  <td>${o.members}</td>
                  <td>${o.created}</td>
                  <td><span class="badge badge-${o.status === 'Active' ? 'ok' : 'warn'}">${o.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'superuser') {
      main.innerHTML = `
        <div class="page-title">Registry Super User Console</div>
        <div class="page-subtitle">Registry root control, database management and garbage collection operations</div>

        <div class="grid">
          <div class="card"><div class="card-val">Optimal</div><div class="card-lbl">Database Health</div></div>
          <div class="card"><div class="card-val">6.2 TiB / 10 TiB</div><div class="card-lbl">Object Storage</div></div>
          <div class="card"><div class="card-val">142</div><div class="card-lbl">Active API Keys</div></div>
        </div>

        <div class="panel">
          <div class="panel-title">Administrative Actions</div>
          <div style="display:flex; gap:12px; margin-bottom: 24px;">
            <button class="btn" onclick="rotateRegistryKeys()">Rotate Registry Keys</button>
            <button class="btn btn-sec" onclick="triggerGC()">Run Garbage Collector</button>
            <button class="btn btn-sec" onclick="rebuildRegistryIndexes()">Rebuild Search Indexes</button>
          </div>
          
          <div class="panel-title">System Administrators</div>
          <table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Super User Status</th>
                <th>Last Console Access</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>admin</strong></td>
                <td>admin@sbi.in</td>
                <td><span class="badge badge-ok">Super User</span></td>
                <td>Just now</td>
              </tr>
              <tr>
                <td><strong>sre-sec</strong></td>
                <td>sre-security@sbi.in</td>
                <td><span class="badge badge-ok">Super User</span></td>
                <td>1d ago</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'billing') {
      main.innerHTML = `
        <div class="page-title">Usage &amp; Storage Quotas</div>
        <div class="page-subtitle">Billing metrics, data egress, storage allocation and department billing allocation</div>

        <div class="grid">
          <div class="card"><div class="card-val">6.2 TiB</div><div class="card-lbl">Active Storage</div></div>
          <div class="card"><div class="card-val">14.8k</div><div class="card-lbl">Daily Image Pulls</div></div>
          <div class="card"><div class="card-val">2.4 TB</div><div class="card-lbl">Egress Bandwidth (30d)</div></div>
          <div class="card"><div class="card-val">₹48.2L</div><div class="card-lbl">Est. Monthly Cost</div></div>
        </div>

        <div class="panel">
          <div class="panel-title">Department Quota &amp; Egress Cost Allocation</div>
          <table>
            <thead>
              <tr>
                <th>Department Namespace</th>
                <th>Storage Used</th>
                <th>Quota Limit</th>
                <th>Daily Pulls</th>
                <th>Cost Allocation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>sbi-banking</strong></td>
                <td>3.4 TiB</td>
                <td>5.0 TiB</td>
                <td>8.4k</td>
                <td>₹26.4L</td>
              </tr>
              <tr>
                <td><strong>sbi-card</strong></td>
                <td>2.1 TiB</td>
                <td>3.0 TiB</td>
                <td>5.2k</td>
                <td>₹16.8L</td>
              </tr>
              <tr>
                <td><strong>openshift</strong></td>
                <td>0.7 TiB</td>
                <td>2.0 TiB</td>
                <td>1.2k</td>
                <td>₹5.0L</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'scanner') {
      main.innerHTML = `
        <div class="page-title">Security Scanner (Clair V4)</div>
        <div class="page-subtitle">Vulnerability static analysis scanner for sovereign repositories</div>

        <div class="grid">
          <div class="card"><div class="card-val">2</div><div class="card-lbl">Critical CVEs</div></div>
          <div class="card"><div class="card-val">10</div><div class="card-lbl">Medium / High CVEs</div></div>
          <div class="card"><div class="card-val">Clair v4.7</div><div class="card-lbl">Scanner Engine</div></div>
          <div class="card"><div class="card-val">Active</div><div class="card-lbl">Real-time Hook</div></div>
        </div>

        <div class="panel">
          <div class="panel-header-actions">
            <div class="panel-title" style="margin-bottom:0">Security Registry Scan Report</div>
            <div>
              <button class="btn" onclick="runClairScan()">Scan Registry Now</button>
            </div>
          </div>
          <div class="clair-progress" id="clair-progress-parent">
            <div class="clair-progress-bar" id="clair-progress-fill"></div>
          </div>
          <table style="margin-top: 14px;">
            <thead>
              <tr>
                <th>Image Repository</th>
                <th>Last Scanned</th>
                <th>Critical CVEs</th>
                <th>High CVEs</th>
                <th>Medium CVEs</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>sbi-banking/retail-web</strong></td>
                <td>10m ago</td>
                <td style="color:#ea4335; font-weight:700">2</td>
                <td>6</td>
                <td>12</td>
                <td><span class="badge badge-crit">Fix Required</span></td>
              </tr>
              <tr>
                <td><strong>sbi-card/kyc-service</strong></td>
                <td>1h ago</td>
                <td>0</td>
                <td>0</td>
                <td style="color:#fbbc04; font-weight:700">4</td>
                <td><span class="badge badge-warn">Medium Risk</span></td>
              </tr>
              <tr>
                <td><strong>sbi-banking/banking-core</strong></td>
                <td>2h ago</td>
                <td>0</td>
                <td>0</td>
                <td>0</td>
                <td><span class="badge badge-ok">Passed</span></td>
              </tr>
              <tr>
                <td><strong>sbi-card/card-gateway</strong></td>
                <td>4h ago</td>
                <td>0</td>
                <td>0</td>
                <td>0</td>
                <td><span class="badge badge-ok">Passed</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'mirroring') {
      main.innerHTML = `
        <div class="page-title">Mirroring Tunnels</div>
        <div class="page-subtitle">Manage air-gapped registry replication, mirroring rules and sync scheduling</div>

        <div class="grid">
          <div class="card"><div class="card-val">3</div><div class="card-lbl">Replication Tunnels</div></div>
          <div class="card"><div class="card-val">14m</div><div class="card-lbl">Max Replication Lag</div></div>
          <div class="card"><div class="card-val">99.8%</div><div class="card-lbl">Transmission Rate</div></div>
        </div>

        <div class="panel">
          <div class="panel-header-actions">
            <div class="panel-title" style="margin-bottom:0">Mirror Replication Status</div>
            <button class="btn" onclick="openAddTunnelModal()">+ Add Mirroring Tunnel</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Replication Rule</th>
                <th>Target Endpoint</th>
                <th>Replication Lag</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${mirrorData.map(m => `
                <tr>
                  <td><strong>${m.rule}</strong></td>
                  <td>${m.target}</td>
                  <td>${m.lag}</td>
                  <td><span class="badge badge-${m.state}">${m.status}</span></td>
                  <td><button class="btn btn-sec" style="padding:6px 12px; font-size:12px" onclick="triggerTunnelSync('${m.rule}')">Sync Now</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'settings') {
      main.innerHTML = `
        <div class="page-title">Registry Global Settings</div>
        <div class="page-subtitle">Configure Quay storage backends, visibility settings and retention policies</div>

        <div class="panel" style="max-width: 600px;">
          <div class="panel-title">General Settings</div>
          
          <div class="form-group">
            <label>Default Repository Visibility</label>
            <select class="form-control" id="visibility-setting">
              <option value="private">Private (Default for Banking security)</option>
              <option value="public">Public</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>GPG Signature Verification</label>
            <select class="form-control" id="gpg-setting">
              <option value="enabled">Enabled (Strict verification)</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Tag Retention Rules</label>
            <input type="text" class="form-control" id="retention-setting" value="Delete untagged after 14 days, keep last 20 tags">
          </div>
          
          <div class="form-group">
            <label>Storage Provider Backend</label>
            <input type="text" class="form-control" value="Ceph Object Store Gateway (S3 Compatible)" readonly>
          </div>

          <div style="margin-top:24px">
            <button class="btn" onclick="saveSettings()">Save Configuration</button>
          </div>
        </div>
      `;
    }
  }

  function renderRepoRows(repos) {
    return repos.map(r => `
      <tr>
        <td><strong>${r.namespace}/${r.name}</strong></td>
        <td>${r.visibility}</td>
        <td>${r.tags}</td>
        <td>${r.pulls}</td>
        <td><span class="badge badge-${r.state}">${r.vulnerabilities}</span></td>
      </tr>
    `).join('');
  }

  function showView(viewId) {
    activeView = viewId;
    renderView();
  }

  function filterRepos() {
    const query = document.getElementById('repo-search').value.toLowerCase();
    const filtered = reposData.filter(r => 
      r.name.toLowerCase().includes(query) || r.namespace.toLowerCase().includes(query)
    );
    const tbody = document.querySelector('#repos-table tbody');
    if (tbody) {
      tbody.innerHTML = renderRepoRows(filtered);
    }
  }

  function forceMirrorSync() {
    showToast('Mirror sync triggered for all repositories...');
    setTimeout(() => {
      showToast('Registry mirror catalog fully synchronized.');
    }, 1500);
  }

  function openOrgModal() {
    document.getElementById('org-modal').classList.add('open');
  }

  function closeOrgModal() {
    document.getElementById('org-modal').classList.remove('open');
    document.getElementById('org-name-input').value = '';
  }

  function submitCreateOrg() {
    const name = document.getElementById('org-name-input').value.trim();
    if (!name) {
      alert('Please enter organization name');
      return;
    }
    orgsData.unshift({
      name: name,
      repos: 0,
      members: 1,
      created: new Date().toISOString().split('T')[0],
      status: "Active"
    });
    closeOrgModal();
    renderView();
    showToast(`Organization "${name}" created successfully.`);
  }

  function rotateRegistryKeys() {
    showToast('Rotating registry encryption and mirroring tunnel certificates...');
    setTimeout(() => {
      showToast('All security keys rotated successfully. Mirroring tunnels re-established.');
    }, 1500);
  }

  function triggerGC() {
    showToast('Starting Project Quay Garbage Collector...');
    setTimeout(() => {
      showToast('Garbage collection complete: Reclaimed 142 GB of untagged image blocks.');
    }, 1500);
  }

  function rebuildRegistryIndexes() {
    showToast('Reindexing all registry repository catalogs...');
    setTimeout(() => {
      showToast('Catalog search indexes successfully re-built.');
    }, 1200);
  }

  function runClairScan() {
    const parent = document.getElementById('clair-progress-parent');
    const fill = document.getElementById('clair-progress-fill');
    if(!parent || !fill) return;

    parent.style.display = 'block';
    fill.style.width = '0%';
    showToast('Clair Static vulnerability scan started...');

    let width = 0;
    const interval = setInterval(() => {
      width += 10;
      fill.style.width = width + '%';
      if(width >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          parent.style.display = 'none';
          showToast('Scan complete. 0 new vulnerabilities found.');
        }, 300);
      }
    }, 150);
  }

  function triggerTunnelSync(rule) {
    showToast(`Triggering full binary sync for replication tunnel "${rule}"...`);
    setTimeout(() => {
      // Find and update mirror lagging status
      mirrorData = mirrorData.map(m => {
        if(m.rule === rule) {
          return {...m, lag: "0m", status: "Synced", state: "ok"};
        }
        return m;
      });
      renderView();
      showToast(`Tunnel "${rule}" successfully synchronized.`);
    }, 1500);
  }

  function openAddTunnelModal() {
    const rule = prompt("Enter tunnel name / rule (e.g. staging→prod):");
    if(!rule) return;
    const endpoint = prompt("Enter target registry endpoint:", "http://localhost:3001");
    if(!endpoint) return;
    
    mirrorData.push({
      rule: rule,
      target: endpoint,
      lag: "0m",
      status: "Synced",
      state: "ok"
    });
    renderView();
    showToast(`Tunnel "${rule}" created and connected.`);
  }

  function saveSettings() {
    showToast('Saving Quay settings...');
    setTimeout(() => {
      showToast('Registry settings successfully updated and applied.');
    }, 1000);
  }

  // Init
  renderView();
</script>
</body>
</html>"""


class QuayHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        p = self.path.split('?')[0]
        if p == '/api/v1/repositories':
            body = json.dumps({"repositories": REPOSITORIES}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        body = INDEX_HTML.encode()
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(('', PORT), QuayHandler) as httpd:
            print(f'Meghadoot Quay Console → http://localhost:{PORT}')
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.stderr.flush()
