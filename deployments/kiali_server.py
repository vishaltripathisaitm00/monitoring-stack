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
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',system-ui,sans-serif;background:#030712;color:#f3f4f6;height:100vh;display:flex;flex-direction:column}
  .topbar{background:#111827;border-bottom:1px solid #1f2937;height:52px;display:flex;align-items:center;padding:0 20px;gap:12px;flex-shrink:0}
  .logo{font-size:16px;font-weight:800;color:#06b6d4;letter-spacing:-0.03em;display:flex;align-items:center;gap:6px}
  .logo span{color:#a855f7}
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
  .graph-container{height:380px;background:#0b0f19;border:1px dashed #1f2937;border-radius:8px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center}
  
  /* Live graph simulation */
  .node{position:absolute;width:80px;height:80px;background:#1e293b;border:2px solid #06b6d4;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:#e2e8f0;z-index:2;box-shadow:0 0 12px rgba(6,182,212,0.15)}
  .node.gateway{border-color:#a855f7;box-shadow:0 0 12px rgba(168,85,247,0.15)}
  .node-label{font-size:10px;color:#9ca3af;margin-top:2px}
  
  .edge{position:absolute;background:linear-gradient(90deg, #06b6d4, #a855f7);height:2px;z-index:1;transform-origin:0 0;animation:pulse 2s infinite linear}
  
  @keyframes pulse {
    0% { opacity: 0.6; }
    50% { opacity: 1; }
    100% { opacity: 0.6; }
  }

  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;padding:10px 14px;border-bottom:1px solid #1f2937;color:#4b5563;font-weight:700;font-size:11px;text-transform:uppercase}
  td{padding:12px 14px;border-bottom:1px solid #1f2937;color:#cbd5e1}
  tr:last-child td{border-bottom:none}
  
  .badge{display:inline-block;padding:3px 9px;border-radius:20px;font-size:11px;font-weight:700}
  .badge-ok{background:rgba(16,185,129,.15);color:#10b981}
  .badge-warn{background:rgba(245,158,11,.15);color:#f59e0b}
</style>
</head>
<body>
<div class="topbar">
  <span class="logo">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#06b6d4" stroke-width="2" stroke-linejoin="round"/>
      <path d="M2 17L12 22L22 17" stroke="#06b6d4" stroke-width="2" stroke-linejoin="round"/>
      <path d="M2 12L12 17L22 12" stroke="#06b6d4" stroke-width="2" stroke-linejoin="round"/>
    </svg>
    Meghadoot <span>Mesh (Kiali)</span>
  </span>
  <nav class="nav">
    <a href="#" class="active">Graph</a><a href="#">Applications</a><a href="#">Services</a><a href="#">Workloads</a><a href="#">Istio Config</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#4b5563">Kiali v1.89 (Meghadoot Edition)</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Mesh Views</div>
    <div class="sidebar-item active">🕸️ Graph Topology</div>
    <div class="sidebar-item">📦 Applications</div>
    <div class="sidebar-item">⚙️ Services</div>
    <div class="sidebar-item">🏃 Workloads</div>
    <div class="sidebar-item">🛡️ Istio Config</div>
  </div>
  <div class="main">
    <div style="display:flex;align-items:center;justify-content:between">
      <div class="page-title">Service Mesh Topology — sbi-banking-prod</div>
    </div>
    
    <div class="graph-container">
      <!-- ingress-gateway -->
      <div class="node gateway" style="left:10%;top:45%">
        ingress
        <div class="node-label">Gateway</div>
      </div>
      
      <!-- retail-web -->
      <div class="node" style="left:35%;top:25%">
        retail-web
        <div class="node-label">v1.8.0</div>
      </div>
      
      <!-- checkout-service -->
      <div class="node" style="left:60%;top:25%">
        checkout
        <div class="node-label">v2.4.1</div>
      </div>
      
      <!-- payment-gateway -->
      <div class="node" style="left:60%;top:65%">
        payment
        <div class="node-label">v1.2.0</div>
      </div>
      
      <!-- database -->
      <div class="node" style="left:85%;top:45%">
        oracle-db
        <div class="node-label">External</div>
      </div>
      
      <!-- Edge lines (simulated) -->
      <div class="edge" style="left:14%;top:49%;width:22%;transform:rotate(-25deg)"></div>
      <div class="edge" style="left:14%;top:51%;width:47%;transform:rotate(17deg)"></div>
      <div class="edge" style="left:39%;top:30%;width:22%;transform:rotate(0deg)"></div>
      <div class="edge" style="left:64%;top:30%;width:26%;transform:rotate(36deg)"></div>
      <div class="edge" style="left:64%;top:69%;width:26%;transform:rotate(-36deg)"></div>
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
          <tr>
            <td>retail-web</td>
            <td>HTTP</td>
            <td>42.5 rps</td>
            <td>0.0%</td>
            <td>18ms</td>
            <td><span style="color:#10b981">STRICT</span></td>
            <td><span class="badge badge-ok">Healthy</span></td>
          </tr>
          <tr>
            <td>checkout-service</td>
            <td>gRPC</td>
            <td>18.2 rps</td>
            <td>0.2%</td>
            <td>42ms</td>
            <td><span style="color:#10b981">STRICT</span></td>
            <td><span class="badge badge-ok">Healthy</span></td>
          </tr>
          <tr>
            <td>payment-gateway</td>
            <td>HTTPS</td>
            <td>5.1 rps</td>
            <td>1.8%</td>
            <td>110ms</td>
            <td><span style="color:#10b981">STRICT</span></td>
            <td><span class="badge badge-warn">Degraded</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</div>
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
