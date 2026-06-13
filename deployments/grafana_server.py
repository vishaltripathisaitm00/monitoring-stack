"""
Meghadoot — Grafana mock server (port 3000)
Serves a realistic Grafana-like HTML UI + REST API mocks so the
Observability Center iframes and API calls work without a real Grafana.
"""
import http.server
import socketserver
import json
import os
import sys

PORT = 3000

DASHBOARDS = [
    {"id": 1, "uid": "rYdddlPWk", "title": "Node Exporter Full", "uri": "db/node-exporter-full", "type": "dash-db", "tags": ["linux"], "isStarred": True},
    {"id": 2, "uid": "k8s-cluster", "title": "Kubernetes / Cluster", "uri": "db/kubernetes-cluster", "type": "dash-db", "tags": ["kubernetes"], "isStarred": True},
    {"id": 3, "uid": "etcd-stats", "title": "etcd by Prometheus", "uri": "db/etcd-by-prometheus", "type": "dash-db", "tags": ["etcd"], "isStarred": False},
    {"id": 4, "uid": "ocp-operators", "title": "OCP Cluster Operators", "uri": "db/ocp-cluster-operators", "type": "dash-db", "tags": ["openshift"], "isStarred": True},
    {"id": 5, "uid": "loki-logs", "title": "Loki Logs", "uri": "db/loki-logs", "type": "dash-db", "tags": ["loki"], "isStarred": False},
    {"id": 6, "uid": "sbi-sre", "title": "SBI SRE Overview", "uri": "db/sbi-sre-overview", "type": "dash-db", "tags": ["sbi", "sre"], "isStarred": True},
]

DATASOURCES = [
    {"id": 1, "name": "Prometheus", "type": "prometheus", "url": "http://localhost:9090", "access": "proxy", "isDefault": True},
    {"id": 2, "name": "Loki", "type": "loki", "url": "http://localhost:3100", "access": "proxy", "isDefault": False},
    {"id": 3, "name": "Tempo", "type": "tempo", "url": "http://localhost:3200", "access": "proxy", "isDefault": False},
    {"id": 4, "name": "Alertmanager", "type": "alertmanager", "url": "http://localhost:9093", "access": "proxy", "isDefault": False},
]

ALERT_RULES = [
    {"id": "rule-1", "title": "High CPU Usage", "condition": "C", "state": "Alerting", "health": "ok", "evalData": {"evalMatches": [{"metric": "cpu", "value": 92}]}},
    {"id": "rule-2", "title": "Memory Pressure", "condition": "C", "state": "Normal", "health": "ok", "evalData": {}},
    {"id": "rule-3", "title": "etcd fsync latency", "condition": "C", "state": "Alerting", "health": "ok", "evalData": {"evalMatches": [{"metric": "latency", "value": 42}]}},
]

ANNOTATIONS = [
    {"id": 1, "time": 1718280000000, "text": "Deployment: banking-core v2.4.1", "tags": ["deploy"]},
    {"id": 2, "time": 1718265600000, "text": "Scale up: card-gateway x3", "tags": ["scale"]},
]

INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Meghadoot Dashboards · Grafana</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@400;700;900&family=Red+Hat+Text:wght@400;500;700&display=swap">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{
    font-family:'Red Hat Text',system-ui,-apple-system,sans-serif;
    background:#111217;
    color:#d0d3db;
    height:100vh;
    display:flex;
    flex-direction:column;
    overflow:hidden;
  }
  .topbar{
    background:#161719;
    border-bottom:1px solid #22252b;
    height:52px;
    display:flex;
    align-items:center;
    padding:0 20px;
    gap:16px;
    flex-shrink:0;
    z-index:10;
  }
  .logo{
    font-family:'Red Hat Display',sans-serif;
    font-size:15px;
    font-weight:800;
    color:#EE0000;
    letter-spacing:-0.02em;
    text-transform: uppercase;
  }
  .logo span{
    color:#f5a623;
    text-transform: none;
    font-weight: 500;
  }
  .nav{display:flex;gap:4px;margin-left:24px}
  .nav a{
    color:#9fa7b3;
    font-size:13px;
    padding:6px 12px;
    border-radius:4px;
    text-decoration:none;
    font-weight:600;
    transition: all 0.15s ease;
  }
  .nav a:hover{background:#22252b;color:#e6e7ea}
  .nav a.active{
    background:rgba(245,166,35,0.1);
    color:#f5a623;
    box-shadow: inset 0 -2px 0 #f5a623;
  }
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{
    width:220px;
    background:#161719;
    border-right:1px solid #22252b;
    padding:16px 0;
    flex-shrink:0;
    overflow-y:auto;
  }
  .sidebar-section{
    font-family:'Red Hat Display',sans-serif;
    font-size:10px;
    font-weight:700;
    color:#6b7280;
    text-transform:uppercase;
    letter-spacing:.08em;
    padding:12px 20px 6px;
  }
  .sidebar-item{
    display:flex;
    align-items:center;
    gap:10px;
    padding:8px 16px;
    font-size:13px;
    color:#9fa7b3;
    cursor:pointer;
    font-weight: 500;
    border-left: 3px solid transparent;
    transition: all 0.15s ease;
  }
  .sidebar-item:hover{background:#22252b;color:#e6e7ea}
  .sidebar-item.active{
    background:rgba(245,166,35,0.08);
    color:#e6e7ea;
    border-left-color:#f5a623;
    font-weight:600;
  }
  .main{
    flex:1;
    overflow:auto;
    padding:24px;
    background: #111217;
  }
  .page-title{
    font-family:'Red Hat Display',sans-serif;
    font-size:22px;
    font-weight:700;
    color:#e6e7ea;
    margin-bottom:20px;
  }
  .grid{
    display:grid;
    grid-template-columns:repeat(auto-fill,minmax(280px,1fr));
    gap:16px;
    margin-bottom: 24px;
  }
  .card{
    background:#1c1e24;
    border:1px solid #22252b;
    border-radius:6px;
    padding:18px;
    cursor:pointer;
    transition:border-color .15s ease;
  }
  .card:hover{border-color:#f5a623}
  .card-title{font-size:13.5px;font-weight:600;color:#d0d3db;margin-bottom:6px}
  .card-meta{font-size:11.5px;color:#6b7280}
  .tag{background:#23252e;color:#9fa7b3;font-size:10.5px;padding:2px 6px;border-radius:3px;margin-right:4px}
  .star{color:#f5a623}
  
  .kpi-row{display:flex;gap:12px;margin-bottom:24px}
  .kpi{
    background:#1c1e24;
    border:1px solid #22252b;
    border-radius:6px;
    padding:16px 20px;
    flex:1;
  }
  .kpi-val{
    font-family:'Red Hat Display',sans-serif;
    font-size:26px;
    font-weight:800;
    color:#e6e7ea;
  }
  .kpi-lbl{font-size:11.5px;color:#6b7280;margin-top:2px}
  
  .badge{display:inline-block;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600;text-transform:uppercase}
  .badge-ok{background:rgba(50,200,100,.15);color:#32c864}
  .badge-warn{background:rgba(245,166,35,.15);color:#f5a623}
  .badge-crit{background:rgba(255,80,80,.15);color:#ff5050}
  
  .panel{
    background:#1c1e24;
    border:1px solid #22252b;
    border-radius:6px;
    padding:20px;
    margin-bottom:20px;
  }
  .panel-title{
    font-family:'Red Hat Display',sans-serif;
    font-size:13px;
    font-weight:700;
    color:#9fa7b3;
    text-transform:uppercase;
    letter-spacing:.05em;
    margin-bottom:14px;
  }
  .chart-placeholder{
    height:160px;
    background:linear-gradient(90deg,#1c1e24 0%,#23272f 50%,#1c1e24 100%);
    border-radius:6px;
    display:flex;
    flex-direction: column;
    align-items:center;
    justify-content:center;
    color:#6b7280;
    font-size:12px;
    position:relative;
    overflow:hidden;
    border: 1px dashed #22252b;
    gap: 8px;
  }
  .chart-placeholder::after{
    content:'';
    position:absolute;
    inset:0;
    background:repeating-linear-gradient(90deg,transparent 0px,transparent 30px,rgba(245,166,35,.04) 31px,transparent 32px);
  }
  
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{
    text-align:left;
    padding:10px 14px;
    border-bottom:1px solid #22252b;
    color:#6b7280;
    font-weight:700;
    font-size:11px;
    text-transform:uppercase;
    background:#161719;
  }
  td{
    padding:12px 14px;
    border-bottom:1px solid #22252b;
    color:#c8cbd3;
  }
  tr:last-child td{border-bottom:none}
  tr:hover td{background:#23252e}

  .btn{
    background:#f5a623;
    color:#111217;
    border:none;
    padding:10px 18px;
    border-radius:4px;
    font-size:13px;
    font-weight:700;
    cursor:pointer;
    font-family: 'Red Hat Text', sans-serif;
    transition: all 0.15s ease;
  }
  .btn:hover{
    background:#d98e16;
  }
  .btn-sec{
    background:transparent;
    color:#c8cbd3;
    border:1px solid #22252b;
  }
  .btn-sec:hover{
    background:#22252b;
    color:#fff;
  }

  .search-input{
    background:#111217;
    border:1px solid #22252b;
    color:#d0d3db;
    padding:10px 16px;
    border-radius:4px;
    font-size:13.5px;
    width:320px;
    outline: none;
    transition: all 0.15s ease;
  }
  .search-input:focus{
    border-color:#f5a623;
  }

  /* Toast notification */
  .toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: #1c1e24;
    border: 1px solid #f5a623;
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
</style>
</head>
<body>
<div class="topbar">
  <span class="logo">Meghadoot <span>Dashboards (Grafana)</span></span>
  <nav class="nav">
    <a href="javascript:void(0)" onclick="showView('dashboards')" id="tab-dashboards" class="active">Dashboards</a>
    <a href="javascript:void(0)" onclick="showView('explore')" id="tab-explore">Explore</a>
    <a href="javascript:void(0)" onclick="showView('alerting')" id="tab-alerting">Alerting</a>
    <a href="javascript:void(0)" onclick="showView('admin')" id="tab-admin">Administration</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#6b7280;font-weight:600">Grafana v10.4 (Meghadoot Edition)</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Navigation</div>
    <div class="sidebar-item active" onclick="showView('dashboards')" id="side-dashboards">📊 Dashboards</div>
    <div class="sidebar-item" onclick="showView('explore')" id="side-explore">🔍 Explore</div>
    <div class="sidebar-item" onclick="showView('alerting')" id="side-alerting">🔔 Alerting</div>
    
    <div class="sidebar-section">Favourites</div>
    <div class="sidebar-item" onclick="selectDashboard('sbi-sre')" id="side-fav-sbi">⭐ SBI SRE Overview</div>
    <div class="sidebar-item" onclick="selectDashboard('k8s-cluster')" id="side-fav-k8s">⭐ Kubernetes / Cluster</div>
    <div class="sidebar-item" onclick="selectDashboard('rYdddlPWk')" id="side-fav-node">⭐ Node Exporter Full</div>
    
    <div class="sidebar-section">Data Sources</div>
    <div class="sidebar-item" onclick="showView('explore')">🟢 Prometheus</div>
    <div class="sidebar-item" onclick="showView('explore')">🟡 Loki</div>
    <div class="sidebar-item" onclick="showView('explore')">🔵 Tempo</div>
  </div>
  <div class="main" id="main-content">
    <!-- Dyn content -->
  </div>
</div>

<div class="toast" id="toast-notify">Action triggered.</div>

<script>
  let activeView = 'dashboards';
  let selectedDb = 'sbi-sre';

  let alertRulesData = [
    {title: "High CPU Usage", state: "Alerting", health: "ok", value: "92%", type: "prometheus"},
    {title: "etcd fsync latency", state: "Alerting", health: "ok", value: "42ms", type: "prometheus"},
    {title: "Memory Pressure", state: "Normal", health: "ok", value: "58%", type: "prometheus"},
    {title: "Log Ingestion Failure", state: "Normal", health: "ok", value: "0/s", type: "loki"}
  ];

  let datasourcesList = [
    {name: "Prometheus", type: "prometheus", url: "http://localhost:9090", isDefault: "Yes"},
    {name: "Loki", type: "loki", url: "http://localhost:3100", isDefault: "No"},
    {name: "Tempo", type: "tempo", url: "http://localhost:3200", isDefault: "No"},
    {name: "Alertmanager", type: "alertmanager", url: "http://localhost:9093", isDefault: "No"}
  ];

  const dashboardsPreview = {
    'sbi-sre': {
      title: 'SBI SRE Overview',
      metrics: '📈 Total Transactions = 24.5k/s | Success Rate = 99.99% | Average DB Connection Latency = 4ms'
    },
    'k8s-cluster': {
      title: 'Kubernetes / Cluster',
      metrics: '📈 Running Pods = 142 | Node Count = 12 | CPU Load Average = 34.5% | Allocatable Memory = 86.2GiB'
    },
    'rYdddlPWk': {
      title: 'Node Exporter Full',
      metrics: '📈 Host CPU Util = 12.4% | I/O wait = 0.02% | Network bytes in = 12.8MB/s | Network bytes out = 8.4MB/s'
    },
    'etcd-stats': {
      title: 'etcd by Prometheus',
      metrics: '📈 DB size = 244 MiB | Keys total = 14,280 | Proposals applied/sec = 12.8 | Fsync duration p99 = 2ms'
    },
    'ocp-operators': {
      title: 'OCP Cluster Operators',
      metrics: '📈 Operators total = 34 | Available = 34 | Progressing = 0 | Degraded = 0 | Health = Perfect'
    },
    'loki-logs': {
      title: 'Loki Logs',
      metrics: '📈 Streams count = 8 | Streams throughput = 1.2 MB/s | Alert rules matching = 2'
    }
  };

  function showToast(msg) {
    const toast = document.getElementById('toast-notify');
    toast.innerText = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  function showView(viewId) {
    activeView = viewId;
    renderView();
  }

  function selectDashboard(dbUid) {
    selectedDb = dbUid;
    activeView = 'dashboards';
    showToast(`Loading dashboard: ${dashboardsPreview[dbUid].title}`);
    renderView();
  }

  function renderView() {
    const main = document.getElementById('main-content');
    
    // reset nav/sidebar
    document.querySelectorAll('.nav a').forEach(a => a.classList.remove('active'));
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));

    const tabEl = document.getElementById('tab-' + activeView);
    if(tabEl) tabEl.classList.add('active');

    if (activeView === 'dashboards') {
      document.getElementById('side-dashboards').classList.add('active');
      const db = dashboardsPreview[selectedDb] || dashboardsPreview['sbi-sre'];

      main.innerHTML = `
        <div class="page-title">Dashboards Overview</div>
        <div class="kpi-row">
          <div class="kpi"><div class="kpi-val">6</div><div class="kpi-lbl">Dashboards</div></div>
          <div class="kpi"><div class="kpi-val">${datasourcesList.length}</div><div class="kpi-lbl">Data Sources</div></div>
          <div class="kpi"><div class="kpi-val">${alertRulesData.filter(r => r.state === 'Alerting').length}</div><div class="kpi-lbl">Firing Alerts</div></div>
          <div class="kpi"><div class="kpi-val">100%</div><div class="kpi-lbl">Scrape Health</div></div>
        </div>

        <div class="panel">
          <div class="panel-title">Live Preview: ${db.title}</div>
          <div class="chart-placeholder">
            <div style="font-size: 15px; font-weight:700; color:#e6e7ea">${db.title} Panel metrics</div>
            <div>${db.metrics}</div>
          </div>
        </div>

        <div class="grid">
          ${Object.keys(dashboardsPreview).map(uid => `
            <div class="card" onclick="selectDashboard('${uid}')">
              <div class="card-title">${uid.startsWith('sbi') || uid==='k8s-cluster' || uid==='rYdddlPWk' ? '⭐ ' : ''}${dashboardsPreview[uid].title}</div>
              <div class="card-meta">
                <span class="tag">sbi</span>
                <span class="tag">grafana</span>
                <br><br>
                Click to load preview
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    else if (activeView === 'explore') {
      document.getElementById('side-explore').classList.add('active');
      main.innerHTML = `
        <div class="page-title">Grafana Explore Console</div>
        <div class="page-subtitle">Interactive PromQL / LogQL query debugging and data source testing sandbox</div>

        <div class="panel">
          <div class="panel-title">Query Editor</div>
          <div style="display:flex; gap:12px; margin-bottom: 20px; flex-wrap:wrap">
            <select class="search-input" id="explore-ds" style="width:200px">
              ${datasourcesList.map(ds => `<option value="${ds.name}">${ds.name}</option>`).join('')}
            </select>
            <input type="text" class="search-input" id="explore-query" value="sum(rate(node_cpu_seconds_total[5m])) by (mode)" style="flex:1; min-width:300px">
            <button class="btn" onclick="runQuery()">Run Query</button>
          </div>

          <div class="panel-title">Query Results</div>
          <div class="chart-placeholder" id="query-placeholder">
            Select a data source and click "Run Query" to fetch metrics.
          </div>
        </div>
      `;
    }
    else if (activeView === 'alerting') {
      document.getElementById('side-alerting').classList.add('active');
      main.innerHTML = `
        <div class="page-title">Alerting Manager rules</div>
        <div class="page-subtitle">Configure, debug and enable/disable alert evaluation limits</div>

        <div class="panel">
          <div class="panel-header-actions" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px">
            <div class="panel-title" style="margin-bottom:0">Active Alerting Rules</div>
            <button class="btn" onclick="createAlertRule()">+ Create Alert Rule</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Alert Rule Name</th>
                <th>State</th>
                <th>Current Value</th>
                <th>Datasource Target</th>
              </tr>
            </thead>
            <tbody>
              ${alertRulesData.map(r => `
                <tr>
                  <td><strong>${r.title}</strong></td>
                  <td><span class="badge badge-${r.state === 'Alerting' ? 'crit' : 'ok'}">${r.state}</span></td>
                  <td>${r.value}</td>
                  <td><code>${r.type}</code></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'admin') {
      main.innerHTML = `
        <div class="page-title">Grafana Administration Settings</div>
        <div class="page-subtitle">Manage default data sources, user management and system settings</div>

        <div class="panel">
          <div class="panel-header-actions" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px">
            <div class="panel-title" style="margin-bottom:0">Configured Data Sources</div>
            <button class="btn" onclick="addDatasource()">+ Add Data Source</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Data Source Name</th>
                <th>Type</th>
                <th>Endpoint URL</th>
                <th>Default Source</th>
              </tr>
            </thead>
            <tbody>
              ${datasourcesList.map(ds => `
                <tr>
                  <td><strong>${ds.name}</strong></td>
                  <td>${ds.type}</td>
                  <td><code>${ds.url}</code></td>
                  <td><span class="badge badge-ok">${ds.isDefault}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function runQuery() {
    const ds = document.getElementById('explore-ds').value;
    const query = document.getElementById('explore-query').value;
    showToast(`Evaluating query against ${ds}...`);
    
    setTimeout(() => {
      document.getElementById('query-placeholder').innerHTML = `
        <div style="font-size:14px; font-weight:700; color:#32c864">✓ Query successfully executed against ${ds}</div>
        <div style="font-family:monospace; margin-top:8px">{mode="user"} 0.12 | {mode="system"} 0.04 | {mode="idle"} 0.84</div>
      `;
    }, 1000);
  }

  function createAlertRule() {
    const name = prompt("Enter Alert Rule Name:");
    if(!name) return;
    const value = prompt("Enter alert trigger limit (e.g. >95%):");
    if(!value) return;

    alertRulesData.push({
      title: name,
      state: 'Normal',
      health: 'ok',
      value: value,
      type: 'prometheus'
    });
    renderView();
    showToast(`Alert rule "${name}" successfully registered.`);
  }

  function addDatasource() {
    const name = prompt("Enter Data Source Name:");
    if(!name) return;
    const type = prompt("Enter Data Source Type (prometheus/loki/tempo):", "prometheus");
    if(!type) return;
    const url = prompt("Enter endpoint URL:", "http://localhost:9090");
    if(!url) return;

    datasourcesList.push({
      name: name,
      type: type,
      url: url,
      isDefault: 'No'
    });
    renderView();
    showToast(`Data source "${name}" registered successfully.`);
  }

  // Init
  renderView();
</script>
</body>
</html>"""


class GrafanaHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass  # silence access log

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE')
        self.send_header('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Grafana-Org-Id')
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def send_json(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_html(self, html):
        body = html.encode()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        p = self.path.split('?')[0]

        # REST API routes
        if p == '/api/health':
            return self.send_json({"commit": "abc1234", "database": "ok", "version": "10.4.2"})
        if p == '/api/user':
            return self.send_json({"id": 1, "email": "admin@sbi.in", "name": "Admin", "login": "admin", "role": "Admin", "isGrafanaAdmin": True})
        if p in ('/api/search', '/api/search/'):
            return self.send_json(DASHBOARDS)
        if p.startswith('/api/dashboards/uid/'):
            uid = p.split('/')[-1]
            db = next((d for d in DASHBOARDS if d['uid'] == uid), DASHBOARDS[0])
            return self.send_json({"dashboard": {"id": db['id'], "uid": db['uid'], "title": db['title'], "panels": []}, "meta": {"url": f"/d/{db['uid']}"}})
        if p == '/api/datasources':
            return self.send_json(DATASOURCES)
        if p == '/api/alert-rules' or p == '/api/alerts':
            return self.send_json(ALERT_RULES)
        if p == '/api/annotations':
            return self.send_json(ANNOTATIONS)
        if p == '/api/folders':
            return self.send_json([{"id": 1, "uid": "general", "title": "General"}])
        if p == '/api/org':
            return self.send_json({"id": 1, "name": "Meghadoot", "address": {}})
        if p == '/api/frontend/settings':
            return self.send_json({"defaultDatasource": "Prometheus", "panels": {}, "alertingEnabled": True, "authProxyEnabled": False, "buildInfo": {"version": "10.4.2"}})
        if p.startswith('/api/'):
            return self.send_json({"message": "ok"})

        # SPA fallback
        return self.send_html(INDEX_HTML)

    def do_POST(self):
        length = int(self.headers.get('Content-Length', 0))
        if length:
            self.rfile.read(length)
        self.send_json({"message": "ok", "id": 1})


if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(('', PORT), GrafanaHandler) as httpd:
            print(f'Meghadoot Dashboards (Grafana) → http://localhost:{PORT}')
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.stderr.flush()
