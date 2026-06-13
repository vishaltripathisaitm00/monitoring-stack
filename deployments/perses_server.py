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
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',system-ui,sans-serif;background:#090d16;color:#f3f4f6;height:100vh;display:flex;flex-direction:column}
  .topbar{background:#0d1527;border-bottom:1px solid #1e293b;height:52px;display:flex;align-items:center;padding:0 20px;gap:12px;flex-shrink:0}
  .logo{font-size:16px;font-weight:800;color:#38bdf8;letter-spacing:-0.03em;display:flex;align-items:center;gap:6px}
  .logo span{color:#a855f7}
  .nav{display:flex;gap:4px;margin-left:24px}
  .nav a{color:#94a3b8;font-size:13px;padding:6px 12px;border-radius:6px;text-decoration:none;font-weight:500}
  .nav a:hover, .nav a.active{background:#1e293b;color:#f8fafc}
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{width:220px;background:#0d1527;border-right:1px solid #1e293b;padding:16px 0;flex-shrink:0;overflow-y:auto}
  .sidebar-section{font-size:10px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.08em;padding:12px 20px 6px}
  .sidebar-item{display:flex;align-items:center;gap:10px;padding:9px 20px;font-size:13px;color:#94a3b8;cursor:pointer}
  .sidebar-item:hover,.sidebar-item.active{background:#1e293b;color:#f8fafc}
  .main{flex:1;overflow:auto;padding:30px;display:flex;flex-direction:column;gap:20px}
  .page-title{font-size:22px;font-weight:700;color:#f8fafc}
  .kpi-row{display:flex;gap:16px}
  .kpi{background:#0d1527;border:1px solid #1e293b;border-radius:8px;padding:16px 20px;flex:1}
  .kpi-val{font-size:26px;font-weight:800;color:#f8fafc}
  .kpi-lbl{font-size:12px;color:#64748b;margin-top:2px}
  .panel{background:#0d1527;border:1px solid #1e293b;border-radius:8px;padding:20px}
  .panel-title{font-size:13px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:16px}
  
  /* Perses layout visualization */
  .dashboard-grid{display:grid;grid-template-columns:repeat(2, 1fr);gap:16px}
  .widget{background:#090d16;border:1px solid #1e293b;border-radius:6px;padding:16px;min-height:160px;display:flex;flex-direction:column}
  .widget-header{font-size:12.5px;font-weight:700;color:#94a3b8;margin-bottom:12px}
  .widget-chart{flex:1;background:linear-gradient(180deg, rgba(56,189,248,0.1), transparent);border-radius:4px;display:flex;align-items:center;justify-content:center;color:#475569;font-size:11px}
</style>
</head>
<body>
<div class="topbar">
  <span class="logo">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 15l4-5 4 3 8-7" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="2" y="2" width="20" height="20" rx="4" stroke="#38bdf8" stroke-width="2"/>
    </svg>
    Meghadoot <span>Perses Console</span>
  </span>
  <nav class="nav">
    <a href="#" class="active">Dashboards</a><a href="#">Datasources</a><a href="#">Global Variables</a><a href="#">Schemas</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#475569">Perses v0.43 (CNCF Project)</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Workspaces</div>
    <div class="sidebar-item active">🏦 SBI Production</div>
    <div class="sidebar-item">💳 SBI Cards</div>
    <div class="sidebar-item">🛡️ Security Audits</div>
    <div class="sidebar-section">Console Settings</div>
    <div class="sidebar-item">🌐 Datasources</div>
    <div class="sidebar-item">⚙️ Administration</div>
  </div>
  <div class="main">
    <div class="page-title">Perses Dashboards</div>
    
    <div class="kpi-row">
      <div class="kpi"><div class="kpi-val">12</div><div class="kpi-lbl">Dashboards</div></div>
      <div class="kpi"><div class="kpi-val">3</div><div class="kpi-lbl">Datasources Connected</div></div>
      <div class="kpi"><div class="kpi-val">CUE v2</div><div class="kpi-lbl">Schema Validation Engine</div></div>
    </div>
    
    <div class="panel">
      <div class="panel-title">Active Dashboard: SBI Cluster Health Summary</div>
      <div class="dashboard-grid">
        <div class="widget">
          <div class="widget-header">CPU Usage (1h)</div>
          <div class="widget-chart">📈 avg(node_cpu_seconds_total) = 42.1%</div>
        </div>
        <div class="widget">
          <div class="widget-header">Memory Allocation (1h)</div>
          <div class="widget-chart">📈 max(node_memory_Active_bytes) = 68.4%</div>
        </div>
        <div class="widget">
          <div class="widget-header">Active JVM Heap Consumption</div>
          <div class="widget-chart">📈 jvm_memory_used_bytes = 12.8 GiB</div>
        </div>
        <div class="widget">
          <div class="widget-header">Network Ingress/Egress (kbps)</div>
          <div class="widget-chart">📈 sum(rate(node_network_receive_bytes_total[5m]))</div>
        </div>
      </div>
    </div>
  </div>
</div>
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
