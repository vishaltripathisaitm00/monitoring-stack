import http.server
import socketserver
import json
import sys

PORT = 3002

INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Meghadoot Service Mesh · Kiali Console</title>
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
    color:#06b6d4;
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
    background:rgba(6,182,212,0.1);
    color:#06b6d4;
    box-shadow: inset 0 -2px 0 #06b6d4;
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
    font-size:13.5px;
    color:#9aa0a6;
    cursor:pointer;
    font-weight: 500;
    border-left: 3px solid transparent;
    transition: all 0.15s ease;
  }
  .sidebar-item:hover{background:#25272a;color:#f8f9fa}
  .sidebar-item.active{
    background:rgba(6,182,212,0.08);
    color:#f8f9fa;
    border-left-color:#06b6d4;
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
  .graph-container{
    height:380px;
    background:#131416;
    border:1px solid #2e3135;
    border-radius:8px;
    position:relative;
    overflow:hidden;
    display:flex;
    align-items:center;
    justify-content:center;
    margin-bottom: 24px;
  }
  
  /* Live graph simulation */
  .node{
    position:absolute;
    width:84px;
    height:84px;
    background:#25272a;
    border:2.5px solid #06b6d4;
    border-radius:50%;
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    font-size:11px;
    font-weight:700;
    color:#e8eaed;
    z-index:2;
    box-shadow: 0 4px 10px rgba(0,0,0,0.3);
  }
  .node.gateway{border-color:#EE0000;box-shadow:0 0 12px rgba(238,0,0,0.2)}
  .node-label{font-size:9.5px;color:#9aa0a6;margin-top:2px}
  
  .edge{
    position:absolute;
    background:linear-gradient(90deg, #06b6d4, #EE0000);
    height:2px;
    z-index:1;
    transform-origin:0 0;
    animation:pulse 2s infinite linear;
  }
  
  @keyframes pulse {
    0% { opacity: 0.5; }
    50% { opacity: 1; }
    100% { opacity: 0.5; }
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
  tr:hover td{background:rgba(6,182,212,0.03)}
  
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
  
  .btn{
    background:#06b6d4;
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
    background:#0891b2;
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
  
  /* Namespace selector */
  .ns-select {
    background: #1e2022;
    border: 1px solid #2e3135;
    color: #e8eaed;
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 13.5px;
    outline: none;
    font-weight: 600;
  }
  .ns-select:focus {
    border-color: #06b6d4;
  }
  
  /* Toast notification */
  .toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: #25272a;
    border: 1px solid #06b6d4;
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
      <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#06b6d4" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M2 17L12 22L22 17" stroke="#06b6d4" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M2 12L12 17L22 12" stroke="#06b6d4" stroke-width="2.5" stroke-linejoin="round"/>
    </svg>
    Meghadoot <span>Mesh (Kiali)</span>
  </span>
  <nav class="nav">
    <a href="javascript:void(0)" onclick="showView('graph')" id="tab-graph" class="active">Graph</a>
    <a href="javascript:void(0)" onclick="showView('applications')" id="tab-applications">Applications</a>
    <a href="javascript:void(0)" onclick="showView('services')" id="tab-services">Services</a>
    <a href="javascript:void(0)" onclick="showView('workloads')" id="tab-workloads">Workloads</a>
    <a href="javascript:void(0)" onclick="showView('istio')" id="tab-istio">Istio Config</a>
  </nav>
  <div class="spacer"></div>
  <select class="ns-select" onchange="changeNamespace(this.value)">
    <option value="sbi-banking-prod">sbi-banking-prod</option>
    <option value="sbi-card-prod">sbi-card-prod</option>
    <option value="openshift-operators">openshift-operators</option>
  </select>
  <span style="font-size:12px;color:#9aa0a6;font-weight:600;margin-left:12px">Kiali v1.89 Enterprise</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Mesh Views</div>
    <div class="sidebar-item active" onclick="showView('graph')" id="side-graph">🕸️ Graph Topology</div>
    <div class="sidebar-item" onclick="showView('applications')" id="side-applications">📦 Applications</div>
    <div class="sidebar-item" onclick="showView('services')" id="side-services">⚙️ Services</div>
    <div class="sidebar-item" onclick="showView('workloads')" id="side-workloads">🏃 Workloads</div>
    <div class="sidebar-item" onclick="showView('istio')" id="side-istio">🛡️ Istio Config</div>
  </div>
  <div class="main" id="main-content">
    <!-- Dyn content -->
  </div>
</div>

<div class="toast" id="toast-notify">Mesh sync completed.</div>

<script>
  let activeView = 'graph';
  let activeNamespace = 'sbi-banking-prod';

  let meshHealth = {
    'sbi-banking-prod': [
      {name: 'retail-web', type: 'HTTP', rps: '42.5 rps', error: '0.0%', latency: '18ms', mtls: 'STRICT', status: 'Healthy', state: 'ok'},
      {name: 'checkout-service', type: 'gRPC', rps: '18.2 rps', error: '0.2%', latency: '42ms', mtls: 'STRICT', status: 'Healthy', state: 'ok'},
      {name: 'payment-gateway', type: 'HTTPS', rps: '5.1 rps', error: '1.8%', latency: '110ms', mtls: 'STRICT', status: 'Degraded', state: 'warn'}
    ],
    'sbi-card-prod': [
      {name: 'card-gateway', type: 'gRPC', rps: '68.0 rps', error: '0.0%', latency: '12ms', mtls: 'STRICT', status: 'Healthy', state: 'ok'},
      {name: 'kyc-service', type: 'HTTP', rps: '12.4 rps', error: '0.0%', latency: '35ms', mtls: 'STRICT', status: 'Healthy', state: 'ok'}
    ],
    'openshift-operators': [
      {name: 'prometheus-operator', type: 'HTTP', rps: '2.5 rps', error: '0.0%', latency: '5ms', mtls: 'PERMISSIVE', status: 'Healthy', state: 'ok'}
    ]
  };

  let istioConfigs = [
    {name: 'banking-gateway', type: 'Gateway', namespace: 'sbi-banking-prod', status: 'Valid', state: 'ok'},
    {name: 'retail-routing', type: 'VirtualService', namespace: 'sbi-banking-prod', status: 'Valid', state: 'ok'},
    {name: 'checkout-mtls', type: 'PeerAuthentication', namespace: 'sbi-banking-prod', status: 'Valid', state: 'ok'},
    {name: 'card-gateway-vs', type: 'VirtualService', namespace: 'sbi-card-prod', status: 'Valid', state: 'ok'}
  ];

  function showToast(msg) {
    const toast = document.getElementById('toast-notify');
    toast.innerText = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  function changeNamespace(val) {
    activeNamespace = val;
    showToast(`Switched namespace to ${val}`);
    renderView();
  }

  function renderView() {
    const main = document.getElementById('main-content');
    
    // reset tabs
    document.querySelectorAll('.nav a').forEach(a => a.classList.remove('active'));
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));

    const activeTab = document.getElementById('tab-' + activeView);
    if(activeTab) activeTab.classList.add('active');
    const activeSide = document.getElementById('side-' + activeView);
    if(activeSide) activeSide.classList.add('active');

    const services = meshHealth[activeNamespace] || [];

    if (activeView === 'graph') {
      main.innerHTML = `
        <div class="page-title">Service Mesh Topology — ${activeNamespace}</div>
        <div class="page-subtitle">Live graphical visualization of active microservice dependencies and traffic paths</div>
        
        <div class="graph-container">
          <!-- ingress-gateway -->
          <div class="node gateway" style="left:10%;top:45%">
            ingress
            <div class="node-label">Gateway</div>
          </div>
          
          <!-- retail-web or primary node -->
          <div class="node" style="left:35%;top:25%">
            ${services[0] ? services[0].name : 'web-app'}
            <div class="node-label">Active</div>
          </div>
          
          <!-- checkout-service or secondary node -->
          <div class="node" style="left:60%;top:25%">
            ${services[1] ? services[1].name : 'service-a'}
            <div class="node-label">Active</div>
          </div>
          
          <!-- third node if exists -->
          ${services[2] ? `
            <div class="node" style="left:60%;top:65%">
              ${services[2].name}
              <div class="node-label">Active</div>
            </div>
          ` : ''}
          
          <!-- database -->
          <div class="node" style="left:85%;top:45%">
            oracle-db
            <div class="node-label">External</div>
          </div>
          
          <!-- Edge lines -->
          <div class="edge" style="left:14%;top:49%;width:22%;transform:rotate(-25deg)"></div>
          <div class="edge" style="left:14%;top:51%;width:47%;transform:rotate(17deg)"></div>
          <div class="edge" style="left:39%;top:30%;width:22%;transform:rotate(0deg)"></div>
          <div class="edge" style="left:64%;top:30%;width:26%;transform:rotate(36deg)"></div>
          ${services[2] ? `<div class="edge" style="left:64%;top:69%;width:26%;transform:rotate(-36deg)"></div>` : ''}
        </div>
        
        <div class="panel">
          <div class="panel-title">Active Mesh Services Health</div>
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Type</th>
                <th>RPS</th>
                <th>Error Rate</th>
                <th>Latency (p99)</th>
                <th>mTLS Status</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${services.map(s => `
                <tr>
                  <td><strong>${s.name}</strong></td>
                  <td>${s.type}</td>
                  <td>${s.rps}</td>
                  <td>${s.error}</td>
                  <td>${s.latency}</td>
                  <td><span style="color:#06b6d4">${s.mtls}</span></td>
                  <td><span class="badge badge-${s.state}">${s.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'applications') {
      main.innerHTML = `
        <div class="page-title">Service Mesh Applications</div>
        <div class="page-subtitle">Logical groups of service components running in the microservice environment</div>
        
        <div class="panel">
          <div class="panel-title">Applications List</div>
          <table>
            <thead>
              <tr>
                <th>Application Name</th>
                <th>Managed Services</th>
                <th>Telemetry Source</th>
                <th>Health Score</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>banking-operations</strong></td>
                <td>retail-web, checkout-service, payment-gateway</td>
                <td>Prometheus Envoy-stats</td>
                <td><span class="badge badge-ok">98%</span></td>
              </tr>
              <tr>
                <td><strong>card-management</strong></td>
                <td>card-gateway, kyc-service</td>
                <td>Prometheus Envoy-stats</td>
                <td><span class="badge badge-ok">100%</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'services') {
      main.innerHTML = `
        <div class="page-title">Envoy Services Catalog</div>
        <div class="page-subtitle">Kubernetes services with sidecar proxies injected under Istio mesh control</div>
        
        <div class="panel">
          <div class="panel-title">Services</div>
          <table>
            <thead>
              <tr>
                <th>Service Name</th>
                <th>IP Address</th>
                <th>Ports</th>
                <th>Sidecar Injected</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${services.map(s => `
                <tr>
                  <td><strong>${s.name}</strong></td>
                  <td>10.96.14.${Math.floor(Math.random() * 250)}</td>
                  <td>8080/TCP, 9090/TCP</td>
                  <td><span style="color:#06b6d4">✓ Yes (envoy-1.28)</span></td>
                  <td><span class="badge badge-${s.state}">${s.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'workloads') {
      main.innerHTML = `
        <div class="page-title">Workloads Status</div>
        <div class="page-subtitle">Underlying deployments, replica sets and pods managed by the mesh runtime</div>
        
        <div class="panel">
          <div class="panel-title">Deployments &amp; Daemonsets</div>
          <table>
            <thead>
              <tr>
                <th>Workload Name</th>
                <th>Type</th>
                <th>Desired Replicas</th>
                <th>Ready Replicas</th>
                <th>Memory RSS</th>
              </tr>
            </thead>
            <tbody>
              ${services.map(s => `
                <tr>
                  <td><strong>${s.name}-v1</strong></td>
                  <td>Deployment</td>
                  <td>3</td>
                  <td>3</td>
                  <td>245 MiB</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'istio') {
      const currentConfigs = istioConfigs.filter(c => c.namespace === activeNamespace);
      main.innerHTML = `
        <div class="page-title">Istio Configurations</div>
        <div class="page-subtitle">Gateways, VirtualServices, PeerAuthentications, and DestinationRules in namespace</div>
        
        <div class="panel">
          <div class="panel-header-actions" style="display:flex; justify-content:space-between; margin-bottom:16px">
            <div class="panel-title" style="margin-bottom:0">Configured Rules</div>
            <button class="btn" onclick="createConfig()">+ Create Istio Rule</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Rule Name</th>
                <th>Resource Type</th>
                <th>Namespace</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${currentConfigs.length > 0 ? currentConfigs.map(c => `
                <tr>
                  <td><strong>${c.name}</strong></td>
                  <td>${c.type}</td>
                  <td>${c.namespace}</td>
                  <td><span class="badge badge-${c.state}">${c.status}</span></td>
                </tr>
              `).join('') : `<tr><td colspan="4" style="text-align:center; color:#9aa0a6">No Istio Rules configured for this namespace.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function showView(viewId) {
    activeView = viewId;
    renderView();
  }

  function createConfig() {
    const name = prompt("Enter Istio Config Rule Name:");
    if(!name) return;
    const type = prompt("Enter Istio Resource Type (VirtualService/Gateway/DestinationRule/PeerAuthentication):", "VirtualService");
    if(!type) return;

    istioConfigs.push({
      name: name,
      type: type,
      namespace: activeNamespace,
      status: 'Valid',
      state: 'ok'
    });
    renderView();
    showToast(`Istio config rule "${name}" successfully created.`);
  }

  // Init
  renderView();
</script>
</body>
</html>"""


class KialiHandler(http.server.BaseHTTPRequestHandler):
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
        with socketserver.TCPServer(('', PORT), KialiHandler) as httpd:
            print(f'Meghadoot Kiali Console → http://localhost:{PORT}')
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.stderr.flush()
