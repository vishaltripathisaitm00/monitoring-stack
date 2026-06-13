import http.server
import socketserver
import json
import sys

PORT = 3003

INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Meghadoot Perses Console</title>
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
    color:#38bdf8;
    letter-spacing:-0.02em;
    display:flex;
    align-items:center;
    gap:8px;
    text-transform: uppercase;
  }
  .logo span{
    color:#EE0000;
    font-weight: 700;
  }
  .nav{display:flex;gap:4px;margin-left:32px}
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
    background:rgba(56,189,248,0.1);
    color:#38bdf8;
    box-shadow: inset 0 -2px 0 #38bdf8;
  }
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{
    width:220px;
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
    font-size:13px;
    color:#9aa0a6;
    cursor:pointer;
    font-weight: 500;
    border-left: 3px solid transparent;
    transition: all 0.15s ease;
  }
  .sidebar-item:hover{background:#25272a;color:#f8f9fa}
  .sidebar-item.active{
    background:rgba(56,189,248,0.08);
    color:#f8f9fa;
    border-left-color:#38bdf8;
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
    margin-bottom:24px;
  }
  .kpi-row{display:flex;gap:16px;margin-bottom: 24px}
  .kpi{
    background:#1e2022;
    border:1px solid #2e3135;
    border-radius:8px;
    padding:16px 20px;
    flex:1;
  }
  .kpi-val{
    font-family:'Red Hat Display',sans-serif;
    font-size:26px;
    font-weight:800;
    color:#f8f9fa;
  }
  .kpi-lbl{
    font-size:12px;
    color:#9aa0a6;
    margin-top:2px;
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
  
  /* Perses layout visualization */
  .dashboard-grid{display:grid;grid-template-columns:repeat(2, 1fr);gap:16px}
  .widget{
    background:#161719;
    border:1px solid #2e3135;
    border-radius:6px;
    padding:16px;
    min-height:160px;
    display:flex;
    flex-direction:column;
  }
  .widget-header{font-size:12.5px;font-weight:700;color:#9aa0a6;margin-bottom:12px}
  .widget-chart{
    flex:1;
    background:linear-gradient(180deg, rgba(56,189,248,0.08), transparent);
    border-radius:4px;
    display:flex;
    align-items:center;
    justify-content:center;
    color:#9aa0a6;
    font-size:11.5px;
    font-weight: 500;
    border: 1px dashed #2e3135;
  }

  .btn{
    background:#38bdf8;
    color:#161719;
    border:none;
    padding:10px 18px;
    border-radius:6px;
    font-size:13px;
    font-weight:700;
    cursor:pointer;
    font-family: 'Red Hat Text', sans-serif;
    transition: all 0.15s ease;
  }
  .btn:hover{
    background:#0ea5e9;
  }
  .btn-sec{
    background:transparent;
    color:#e8eaed;
    border:1px solid #2e3135;
  }
  .btn-sec:hover{
    background:#25272a;
    color:#fff;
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
  tr:hover td{background:rgba(56,189,248,0.03)}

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

  /* Toast notification */
  .toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: #25272a;
    border: 1px solid #38bdf8;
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
  <span class="logo">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 15l4-5 4 3 8-7" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="2" y="2" width="20" height="20" rx="4" stroke="#38bdf8" stroke-width="2"/>
    </svg>
    Meghadoot <span>Perses Console</span>
  </span>
  <nav class="nav">
    <a href="javascript:void(0)" onclick="showView('dashboards')" id="tab-dashboards" class="active">Dashboards</a>
    <a href="javascript:void(0)" onclick="showView('datasources')" id="tab-datasources">Datasources</a>
    <a href="javascript:void(0)" onclick="showView('variables')" id="tab-variables">Global Variables</a>
    <a href="javascript:void(0)" onclick="showView('schemas')" id="tab-schemas">Schemas</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#9aa0a6;font-weight:600">Perses v0.43 (CNCF Project)</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Workspaces</div>
    <div class="sidebar-item active" onclick="selectWorkspace('prod')" id="side-ws-prod">🏦 SBI Production</div>
    <div class="sidebar-item" onclick="selectWorkspace('cards')" id="side-ws-cards">💳 SBI Cards</div>
    <div class="sidebar-item" onclick="selectWorkspace('audits')" id="side-ws-audits">🛡️ Security Audits</div>
    <div class="sidebar-section">Console Settings</div>
    <div class="sidebar-item" onclick="showView('datasources')" id="side-datasources">🌐 Datasources</div>
    <div class="sidebar-item" onclick="showView('schemas')" id="side-schemas">⚙️ Schema Engine</div>
  </div>
  <div class="main" id="main-content">
    <!-- Dyn content -->
  </div>
</div>

<div class="toast" id="toast-notify">Action triggered.</div>

<script>
  let activeView = 'dashboards';
  let activeWorkspace = 'prod';

  const workspaces = {
    'prod': {
      title: 'SBI Cluster Health Summary',
      dashboardsCount: 12,
      widgets: [
        {header: 'CPU Usage (1h)', query: 'avg(node_cpu_seconds_total) = 42.1%'},
        {header: 'Memory Allocation (1h)', query: 'max(node_memory_Active_bytes) = 68.4%'},
        {header: 'Active JVM Heap Consumption', query: 'jvm_memory_used_bytes = 12.8 GiB'},
        {header: 'Network Ingress/Egress (kbps)', query: 'sum(rate(node_network_receive_bytes_total[5m]))'}
      ]
    },
    'cards': {
      title: 'SBI Card Gateway Performance',
      dashboardsCount: 6,
      widgets: [
        {header: 'Gateway Latency (p99)', query: 'gateway_latency_seconds_bucket = 22ms'},
        {header: 'HTTP Request Rate', query: 'rate(http_requests_total[1m]) = 142 rps'},
        {header: 'Active Gateway Pods', query: 'kube_deployment_status_replicas_available = 4'},
        {header: 'Kafka Ingestion Lag', query: 'kafka_consumergroup_lag = 0 events'}
      ]
    },
    'audits': {
      title: 'Security Audits & Policies Compliance',
      dashboardsCount: 4,
      widgets: [
        {header: 'CIS Compliance Pass Rate', query: 'compliance_rules_pass = 94.2%'},
        {header: 'Network Policy Coverage', query: 'namespaces_with_network_policies = 8/8'},
        {header: 'Privileged Containers Count', query: 'privileged_pods_running_total = 0'},
        {header: 'Secrets Encryption Status', query: 'etcd_secrets_encrypted = Active'}
      ]
    }
  };

  let datasourcesList = [
    {name: 'Prometheus Local', type: 'Prometheus', url: 'http://localhost:9090', status: 'Active'},
    {name: 'Loki Archive', type: 'Loki', url: 'http://localhost:3100', status: 'Active'},
    {name: 'Tempo Engine', type: 'Tempo', url: 'http://localhost:3200', status: 'Active'}
  ];

  let globalVariables = [
    {name: 'env', type: 'Query', query: 'label_values(node_groups, env)', value: 'production'},
    {name: 'namespace', type: 'List', query: 'sbi-banking-prod, sbi-card-prod', value: 'sbi-banking-prod'},
    {name: 'cluster', type: 'Constant', query: 'PROD-01', value: 'PROD-01'}
  ];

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

  function selectWorkspace(wsId) {
    activeWorkspace = wsId;
    activeView = 'dashboards';
    showToast(`Switched workspace to ${wsId === 'prod' ? 'SBI Production' : wsId === 'cards' ? 'SBI Cards' : 'Security Audits'}`);
    renderView();
  }

  function renderView() {
    const main = document.getElementById('main-content');

    // De-activate
    document.querySelectorAll('.nav a').forEach(a => a.classList.remove('active'));
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));

    const tabEl = document.getElementById('tab-' + activeView);
    if(tabEl) tabEl.classList.add('active');

    if (activeView === 'dashboards') {
      const wsEl = document.getElementById('side-ws-' + activeWorkspace);
      if(wsEl) wsEl.classList.add('active');

      const ws = workspaces[activeWorkspace];
      main.innerHTML = `
        <div class="page-title">Perses Dashboards</div>
        <div class="page-subtitle">Standard skeuomorphic CNCF layout dashboards configured via declarative CUE schemas</div>

        <div class="kpi-row">
          <div class="kpi"><div class="kpi-val">${ws.dashboardsCount}</div><div class="kpi-lbl">Dashboards</div></div>
          <div class="kpi"><div class="kpi-val">${datasourcesList.length}</div><div class="kpi-lbl">Datasources Connected</div></div>
          <div class="kpi"><div class="kpi-val">CUE v2</div><div class="kpi-lbl">Schema Validation Engine</div></div>
        </div>

        <div class="panel">
          <div class="panel-title">Active Dashboard: ${ws.title}</div>
          <div class="dashboard-grid">
            ${ws.widgets.map(w => `
              <div class="widget">
                <div class="widget-header">${w.header}</div>
                <div class="widget-chart">📈 ${w.query}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
    else if (activeView === 'datasources') {
      document.getElementById('side-datasources').classList.add('active');
      main.innerHTML = `
        <div class="page-title">Datasource Integrations</div>
        <div class="page-subtitle">Configure cloud-native telemetry storage engines feeding Perses layout charts</div>

        <div class="panel">
          <div class="panel-header-actions" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px">
            <div class="panel-title" style="margin-bottom:0">Active Integrations</div>
            <button class="btn" onclick="addDatasource()">+ Add Datasource</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Datasource Name</th>
                <th>Type</th>
                <th>Endpoint URL</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${datasourcesList.map(d => `
                <tr>
                  <td><strong>${d.name}</strong></td>
                  <td>${d.type}</td>
                  <td><code>${d.url}</code></td>
                  <td><span class="badge badge-ok">${d.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'variables') {
      main.innerHTML = `
        <div class="page-title">Global Variables</div>
        <div class="page-subtitle">Manage workspace variables used for filtering dashboard telemetry dynamically</div>

        <div class="panel">
          <div class="panel-header-actions" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px">
            <div class="panel-title" style="margin-bottom:0">Variables</div>
            <button class="btn" onclick="addVariable()">+ Add Variable</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Variable Name</th>
                <th>Type</th>
                <th>Query / Definition</th>
                <th>Current Value</th>
              </tr>
            </thead>
            <tbody>
              ${globalVariables.map(v => `
                <tr>
                  <td><strong>$${v.name}</strong></td>
                  <td>${v.type}</td>
                  <td><code>${v.query}</code></td>
                  <td><span style="color:#38bdf8">${v.value}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'schemas') {
      document.getElementById('side-schemas').classList.add('active');
      main.innerHTML = `
        <div class="page-title">CUE Schemas Engine</div>
        <div class="page-subtitle">Validate chart properties, variables, and layouts against standard Perses specifications</div>

        <div class="panel">
          <div class="panel-title">Active Perses Core Spec Models</div>
          <table>
            <thead>
              <tr>
                <th>Schema Specification</th>
                <th>Validation Status</th>
                <th>Validation Engine</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>perses.io/v1/Dashboard</strong></td>
                <td><span class="badge badge-ok">Passed (Strict check)</span></td>
                <td>CNCF cue-lang engine</td>
              </tr>
              <tr>
                <td><strong>perses.io/v1/Datasource</strong></td>
                <td><span class="badge badge-ok">Passed (Strict check)</span></td>
                <td>CNCF cue-lang engine</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function addDatasource() {
    const name = prompt("Enter Datasource Name:");
    if(!name) return;
    const type = prompt("Enter Datasource Type (Prometheus/Loki/Tempo/InfluxDB):", "Prometheus");
    if(!type) return;
    const url = prompt("Enter Datasource URL Endpoint:", "http://localhost:9090");
    if(!url) return;

    datasourcesList.push({
      name: name,
      type: type,
      url: url,
      status: 'Active'
    });
    renderView();
    showToast(`Datasource "${name}" successfully registered.`);
  }

  function addVariable() {
    const name = prompt("Enter variable identifier (e.g. app):");
    if(!name) return;
    const value = prompt("Enter variable value:", "banking-core");
    if(!value) return;

    globalVariables.push({
      name: name,
      type: 'Constant',
      query: value,
      value: value
    });
    renderView();
    showToast(`Variable "$${name}" created.`);
  }

  // Init
  renderView();
</script>
</body>
</html>"""


class PersesHandler(http.server.BaseHTTPRequestHandler):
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
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        body = INDEX_HTML.encode()
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(('', PORT), PersesHandler) as httpd:
            print(f'Meghadoot Perses Console → http://localhost:{PORT}')
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.stderr.flush()
