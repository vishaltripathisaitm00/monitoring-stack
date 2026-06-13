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
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',system-ui,sans-serif;background:#0b0f19;color:#e2e8f0;height:100vh;display:flex;flex-direction:column}
  .topbar{background:#111827;border-bottom:1px solid #1f2937;height:52px;display:flex;align-items:center;padding:0 20px;gap:12px;flex-shrink:0}
  .logo{font-size:16px;font-weight:800;color:#f59e0b;letter-spacing:-0.03em;display:flex;align-items:center;gap:6px}
  .logo span{color:#10b981}
  .nav{display:flex;gap:4px;margin-left:24px}
  .nav a{color:#9ca3af;font-size:13px;padding:6px 12px;border-radius:6px;text-decoration:none;font-weight:500}
  .nav a:hover, .nav a.active{background:#1f2937;color:#f9fafb}
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{width:220px;background:#111827;border-right:1px solid #1f2937;padding:16px 0;flex-shrink:0;overflow-y:auto}
  .sidebar-section{font-size:10px;font-weight:700;color:#4b5563;text-transform:uppercase;letter-spacing:.08em;padding:12px 20px 6px}
  .sidebar-item{display:flex;align-items:center;gap:10px;padding:9px 20px;font-size:13px;color:#9ca3af;cursor:pointer}
  .sidebar-item:hover,.sidebar-item.active{background:#1f2937;color:#f9fafb}
  .main{flex:1;overflow:auto;padding:30px;display:flex;flex-direction:column;gap:20px}
  .page-title{font-size:22px;font-weight:700;color:#f9fafb}
  .panel{background:#111827;border:1px solid #1f2937;border-radius:8px;padding:20px}
  .panel-title{font-size:13px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.05em;margin-bottom:16px}
  .terminal{background:#030712;border:1px solid #1f2937;border-radius:6px;padding:16px;font-family:'Courier New',Courier,monospace;font-size:12px;color:#34d399;line-height:1.6;overflow-y:auto;height:240px}
  .log-line{margin-bottom:6px}
  .log-time{color:#6b7280;margin-right:8px}
  .log-warn{color:#f59e0b}
  .log-err{color:#ef4444}
  
  /* Tempo tracing Gantt chart simulation */
  .trace-container{display:flex;flex-direction:column;gap:10px;margin-top:14px}
  .trace-bar-row{display:flex;align-items:center}
  .trace-label{width:160px;font-size:12px;color:#9ca3af}
  .trace-track{flex:1;height:24px;background:#1f2937;border-radius:4px;position:relative}
  .trace-bar{height:100%;border-radius:4px}
  .bar-1{background:#3b82f6;left:0;width:100%}
  .bar-2{background:#10b981;left:15%;width:40%}
  .bar-3{background:#a855f7;left:55%;width:30%}
  .bar-4{background:#f59e0b;left:85%;width:10%}
</style>
</head>
<body>
<div class="topbar">
  <span class="logo">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.99 1.99 0 01-1.99-2" stroke="#f59e0b" stroke-width="2"/>
      <path d="M3 13V5a2 2 0 012-2h9a2 2 0 012 2v8a2 2 0 01-2 2H7l-4 4v-4z" stroke="#f59e0b" stroke-width="2"/>
    </svg>
    Meghadoot <span>Logs & Traces (Loki + Tempo)</span>
  </span>
  <nav class="nav">
    <a href="#" class="active">Log Browser</a><a href="#">Trace Explorer</a><a href="#">Alerting Rules</a><a href="#">Metric Generator</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#4b5563">Grafana Loki/Tempo v3.0</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Explore Loki Streams</div>
    <div class="sidebar-item active">📝 {container="retail-web"}</div>
    <div class="sidebar-item">📝 {namespace="openshift-monitoring"}</div>
    <div class="sidebar-item">📝 {app="payment-gateway"}</div>
    <div class="sidebar-section">Explore Tempo Traces</div>
    <div class="sidebar-item">🔗 Trace Index Search</div>
    <div class="sidebar-item">📊 Latency Spans</div>
  </div>
  <div class="main">
    <div class="page-title">Logging Center Log Streams (Loki)</div>
    
    <div class="panel">
      <div class="panel-title">Live Streams: sbi-banking-prod namespace</div>
      <div class="terminal">
        <div class="log-line"><span class="log-time">12:04:15.823</span> [INFO] retail-web-v1-88fc: Initializing configuration context from Spring Cloud Config Server...</div>
        <div class="log-line"><span class="log-time">12:04:16.104</span> [INFO] retail-web-v1-88fc: Database connection pool verified on jdbc:oracle:thin:@prod-db...</div>
        <div class="log-line"><span class="log-time">12:04:18.940</span> [INFO] retail-web-v1-88fc: Server listening on port 8080. HTTP route mappings compiled successfully.</div>
        <div class="log-line"><span class="log-time">12:04:22.311</span> <span class="log-warn">[WARN]</span> retail-web-v1-88fc: Hystrix circuit-breaker fallback triggered on payment-gateway timeout (limit 2000ms).</div>
        <div class="log-line"><span class="log-time">12:04:24.008</span> <span class="log-err">[ERROR]</span> retail-web-v1-88fc: NullPointerException in checkout controller: request payload missing transaction_uuid.</div>
        <div class="log-line"><span class="log-time">12:04:25.150</span> [INFO] retail-web-v1-88fc: Successfully routed request to secondary payment endpoint...</div>
      </div>
    </div>
    
    <div class="page-title">Tempo Distributed Tracing Spans</div>
    
    <div class="panel">
      <div class="panel-title">Trace ID: 7c2a98f12d8a4309c8ea120a112df09e</div>
      <div class="trace-container">
        <div class="trace-bar-row">
          <div class="trace-label">GET /checkout</div>
          <div class="trace-track"><div class="trace-bar bar-1"></div></div>
        </div>
        <div class="trace-bar-row">
          <div class="trace-label">retail-web auth</div>
          <div class="trace-track"><div class="trace-bar bar-2" style="position:absolute"></div></div>
        </div>
        <div class="trace-bar-row">
          <div class="trace-label">payment gateway call</div>
          <div class="trace-track"><div class="trace-bar bar-3" style="position:absolute"></div></div>
        </div>
        <div class="trace-bar-row">
          <div class="trace-label">oracle-db write</div>
          <div class="trace-track"><div class="trace-bar bar-4" style="position:absolute"></div></div>
        </div>
      </div>
    </div>
  </div>
</div>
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
