import http.server
import socketserver
import json
import sys

PORT = 3004

INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Meghadoot Logging & Tracing Console (Loki + Tempo)</title>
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
    color:#f59e0b;
    letter-spacing:-0.02em;
    display:flex;
    align-items:center;
    gap:8px;
    text-transform: uppercase;
  }
  .logo span{
    color:#10b981;
    text-transform: none;
    font-weight: 500;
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
    background:rgba(245,158,11,0.1);
    color:#f59e0b;
    box-shadow: inset 0 -2px 0 #f59e0b;
  }
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{
    width:230px;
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
    font-size:13.0px;
    color:#9aa0a6;
    cursor:pointer;
    font-weight: 500;
    border-left: 3px solid transparent;
    transition: all 0.15s ease;
  }
  .sidebar-item:hover{background:#25272a;color:#f8f9fa}
  .sidebar-item.active{
    background:rgba(245,158,11,0.08);
    color:#f8f9fa;
    border-left-color:#f59e0b;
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
  .terminal{
    background:#0f1011;
    border:1px solid #2e3135;
    border-radius:6px;
    padding:18px;
    font-family:'Courier New',Courier,monospace;
    font-size:12px;
    color:#34d399;
    line-height:1.7;
    overflow-y:auto;
    height:280px;
    box-shadow: inset 0 2px 8px rgba(0,0,0,0.4);
  }
  .log-line{margin-bottom:6px}
  .log-time{color:#5f6368;margin-right:8px}
  .log-warn{color:#f59e0b; font-weight: 600;}
  .log-err{color:#ea4335; font-weight: 600;}
  
  /* Tempo tracing Gantt chart simulation */
  .trace-container{display:flex;flex-direction:column;gap:12px;margin-top:14px}
  .trace-bar-row{display:flex;align-items:center}
  .trace-label{width:180px;font-size:12px;color:#9aa0a6;font-weight:600}
  .trace-track{flex:1;height:24px;background:#25272a;border-radius:4px;position:relative}
  .trace-bar{height:100%;border-radius:4px;position:absolute}
  .bar-1{background:#1a73e8;left:0;width:100%}
  .bar-2{background:#34a853;left:15%;width:40%}
  .bar-3{background:#a855f7;left:55%;width:30%}
  .bar-4{background:#fbbc04;left:85%;width:10%}

  .btn{
    background:#f59e0b;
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
    background:#d97706;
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
    border-color:#f59e0b;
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
  tr:hover td{background:rgba(245,158,11,0.03)}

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

  /* Toast notification */
  .toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: #25272a;
    border: 1px solid #f59e0b;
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
      <path d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.99 1.99 0 01-1.99-2" stroke="#f59e0b" stroke-width="2.5"/>
      <path d="M3 13V5a2 2 0 012-2h9a2 2 0 012 2v8a2 2 0 01-2 2H7l-4 4v-4z" stroke="#f59e0b" stroke-width="2.5"/>
    </svg>
    Meghadoot <span>Logs & Traces (Loki + Tempo)</span>
  </span>
  <nav class="nav">
    <a href="javascript:void(0)" onclick="showView('logs')" id="tab-logs" class="active">Log Browser</a>
    <a href="javascript:void(0)" onclick="showView('traces')" id="tab-traces">Trace Explorer</a>
    <a href="javascript:void(0)" onclick="showView('rules')" id="tab-rules">Alerting Rules</a>
    <a href="javascript:void(0)" onclick="showView('generator')" id="tab-generator">Metric Generator</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#9aa0a6;font-weight:600">Grafana Loki/Tempo v3.0</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Explore Loki Streams</div>
    <div class="sidebar-item active" onclick="selectStream('retail-web')" id="side-stream-retail">📝 {container="retail-web"}</div>
    <div class="sidebar-item" onclick="selectStream('openshift')" id="side-stream-openshift">📝 {namespace="openshift-monitoring"}</div>
    <div class="sidebar-item" onclick="selectStream('payment')" id="side-stream-payment">📝 {app="payment-gateway"}</div>
    
    <div class="sidebar-section">Explore Tempo Traces</div>
    <div class="sidebar-item" onclick="showView('traces')" id="side-traces-search">🔗 Trace Index Search</div>
    <div class="sidebar-item" onclick="showView('traces')" id="side-traces-spans">📊 Latency Spans</div>
  </div>
  <div class="main" id="main-content">
    <!-- Dyn content -->
  </div>
</div>

<div class="toast" id="toast-notify">Logs updated.</div>

<script>
  let activeView = 'logs';
  let activeStream = 'retail-web';

  const logStreams = {
    'retail-web': [
      {time: '12:04:15.823', level: 'INFO', text: 'retail-web-v1-88fc: Initializing configuration context from Spring Cloud Config Server...'},
      {time: '12:04:16.104', level: 'INFO', text: 'retail-web-v1-88fc: Database connection pool verified on jdbc:oracle:thin:@prod-db...'},
      {time: '12:04:18.940', level: 'INFO', text: 'retail-web-v1-88fc: Server listening on port 8080. HTTP route mappings compiled successfully.'},
      {time: '12:04:22.311', level: 'WARN', text: 'retail-web-v1-88fc: Hystrix circuit-breaker fallback triggered on payment-gateway timeout (limit 2000ms).'},
      {time: '12:04:24.008', level: 'ERROR', text: 'retail-web-v1-88fc: NullPointerException in checkout controller: request payload missing transaction_uuid.'},
      {time: '12:04:25.150', level: 'INFO', text: 'retail-web-v1-88fc: Successfully routed request to secondary payment endpoint...'}
    ],
    'openshift': [
      {time: '12:04:02.110', level: 'INFO', text: 'cluster-monitoring-operator: Reconciliation cycle started for core namespace monitoring.'},
      {time: '12:04:05.480', level: 'INFO', text: 'prometheus-k8s: Reloading scraping configurations for 142 service monitors...'},
      {time: '12:04:10.992', level: 'WARN', text: 'alertmanager-main: Configuration reloaded; 1 custom integration channel degraded (Slack-dev webhook returning 404).'},
      {time: '12:04:15.004', level: 'INFO', text: 'node-exporter: Gathered system network metrics in 4ms.'}
    ],
    'payment': [
      {time: '12:04:20.002', level: 'INFO', text: 'payment-gateway: Decrypting merchant credentials for banking channel transaction...'},
      {time: '12:04:22.302', level: 'WARN', text: 'payment-gateway: Egress gateway latency high (1982ms) routing payload to host endpoint.sbi.in.'},
      {time: '12:04:25.112', level: 'INFO', text: 'payment-gateway: Transaction ID txn_981240182 completed successfully in 88ms.'}
    ]
  };

  let alertRules = [
    {name: 'HighErrorRatePercent', query: 'sum(rate(http_requests_total{status=~"5.."}[5m])) > 1%', category: 'Loki Alert', status: 'Enabled', state: 'ok'},
    {name: 'SlowSpansDetected', query: 'duration > 2000ms', category: 'Tempo Alert', status: 'Enabled', state: 'ok'},
    {name: 'CredentialFailureSpike', query: 'count_over_time({container="auth"} |= "fail"[5m]) > 10', category: 'Loki Alert', status: 'Enabled', state: 'ok'}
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

  function selectStream(streamId) {
    activeStream = streamId;
    activeView = 'logs';
    showToast(`Exploring stream: ${streamId}`);
    renderView();
  }

  function renderView() {
    const main = document.getElementById('main-content');
    
    // reset nav/sidebar links
    document.querySelectorAll('.nav a').forEach(a => a.classList.remove('active'));
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));

    // activate tab
    const tabEl = document.getElementById('tab-' + activeView);
    if(tabEl) tabEl.classList.add('active');

    if (activeView === 'logs') {
      // Highlight sidebar stream item
      const itemEl = document.getElementById('side-stream-' + activeStream);
      if(itemEl) itemEl.classList.add('active');

      const logs = logStreams[activeStream] || [];
      main.innerHTML = `
        <div class="page-title">Logging Center Log Streams (Loki)</div>
        <div class="page-subtitle">Real-time log stream capture using logQL tags matching your active container workloads</div>

        <div class="panel">
          <div class="panel-header-actions" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px">
            <div class="panel-title" style="margin-bottom:0">Stream: {container="${activeStream}"}</div>
            <input type="text" class="search-input" id="log-search" oninput="filterLogs()" placeholder="Filter logs in stream...">
          </div>
          <div class="terminal" id="log-terminal">
            ${renderLogLines(logs)}
          </div>
        </div>
      `;
    }
    else if (activeView === 'traces') {
      document.getElementById('side-traces-search').classList.add('active');
      main.innerHTML = `
        <div class="page-title">Tempo Distributed Tracing Spans</div>
        <div class="page-subtitle">Distributed trace span mapping for HTTP/gRPC routes across sovereign namespaces</div>

        <div class="panel">
          <div class="panel-title">Trace Search By ID</div>
          <div style="display:flex; gap:12px; margin-bottom: 24px;">
            <input type="text" class="search-input" id="trace-id-input" value="7c2a98f12d8a4309c8ea120a112df09e" style="width: 400px;">
            <button class="btn" onclick="searchTrace()">Search Trace</button>
          </div>
          
          <div class="panel-title">Trace ID: 7c2a98f12d8a4309c8ea120a112df09e</div>
          <div class="trace-container">
            <div class="trace-bar-row">
              <div class="trace-label">GET /checkout</div>
              <div class="trace-track"><div class="trace-bar bar-1"></div></div>
            </div>
            <div class="trace-bar-row">
              <div class="trace-label">retail-web auth</div>
              <div class="trace-track"><div class="trace-bar bar-2"></div></div>
            </div>
            <div class="trace-bar-row">
              <div class="trace-label">payment gateway call</div>
              <div class="trace-track"><div class="trace-bar bar-3"></div></div>
            </div>
            <div class="trace-bar-row">
              <div class="trace-label">oracle-db write</div>
              <div class="trace-track"><div class="trace-bar bar-4"></div></div>
            </div>
          </div>
        </div>
      `;
    }
    else if (activeView === 'rules') {
      main.innerHTML = `
        <div class="page-title">Alerting Rules (Loki/Tempo)</div>
        <div class="page-subtitle">Configure real-time alerting hooks matching log logs and trace metrics</div>

        <div class="panel">
          <div class="panel-header-actions" style="display:flex; justify-content:space-between; margin-bottom:16px">
            <div class="panel-title" style="margin-bottom:0">Configured Alerts</div>
            <button class="btn" onclick="createAlertRule()">+ Create Alerting Rule</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Rule Name</th>
                <th>Query Expression</th>
                <th>Category</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${alertRules.map(r => `
                <tr>
                  <td><strong>${r.name}</strong></td>
                  <td><code>${r.query}</code></td>
                  <td>${r.category}</td>
                  <td><span class="badge badge-${r.state}">${r.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    else if (activeView === 'generator') {
      main.innerHTML = `
        <div class="page-title">Telemetry Metrics Generator</div>
        <div class="page-subtitle">Real-time stats generation from raw logs and span events</div>

        <div class="panel">
          <div class="panel-title">Generated Metrics Streams</div>
          <table>
            <thead>
              <tr>
                <th>Generated Metric</th>
                <th>Source Type</th>
                <th>Rate (1m)</th>
                <th>Aggregation Mode</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>log_error_rate_gauge</strong></td>
                <td>Log Stream</td>
                <td>0.12 errors/sec</td>
                <td>sum_over_time</td>
              </tr>
              <tr>
                <td><strong>trace_duration_seconds_bucket</strong></td>
                <td>Span Stream</td>
                <td>24 spans/sec</td>
                <td>histogram_quantile</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function renderLogLines(lines) {
    return lines.map(l => {
      let lvlSpan = `[${l.level}]`;
      if(l.level === 'WARN') lvlSpan = `<span class="log-warn">[WARN]</span>`;
      if(l.level === 'ERROR') lvlSpan = `<span class="log-err">[ERROR]</span>`;
      return `<div class="log-line"><span class="log-time">${l.time}</span> ${lvlSpan} ${l.text}</div>`;
    }).join('');
  }

  function filterLogs() {
    const query = document.getElementById('log-search').value.toLowerCase();
    const logs = logStreams[activeStream] || [];
    const filtered = logs.filter(l => l.text.toLowerCase().includes(query) || l.level.toLowerCase().includes(query));
    document.getElementById('log-terminal').innerHTML = renderLogLines(filtered);
  }

  function searchTrace() {
    const id = document.getElementById('trace-id-input').value;
    if(!id) return;
    showToast(`Querying trace database for ID: ${id}`);
  }

  function createAlertRule() {
    const name = prompt("Enter Alert Rule Name:");
    if(!name) return;
    const query = prompt("Enter logQL/traceQL query expression:", "duration > 5000ms");
    if(!query) return;

    alertRules.push({
      name: name,
      query: query,
      category: 'Tempo Alert',
      status: 'Enabled',
      state: 'ok'
    });
    renderView();
    showToast(`Alerting rule "${name}" created.`);
  }

  // Init
  renderView();
</script>
</body>
</html>"""


class LokiTempoHandler(http.server.BaseHTTPRequestHandler):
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
        with socketserver.TCPServer(('', PORT), LokiTempoHandler) as httpd:
            print(f'Meghadoot Loki/Tempo Console → http://localhost:{PORT}')
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.stderr.flush()
