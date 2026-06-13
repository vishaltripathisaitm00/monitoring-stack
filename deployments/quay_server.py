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
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Outfit',system-ui,sans-serif;background:#0d0620;color:#e2e8f0;height:100vh;display:flex;flex-direction:column}
  .topbar{background:#130b2e;border-bottom:1px solid #28185c;height:52px;display:flex;align-items:center;padding:0 20px;gap:12px;flex-shrink:0}
  .logo{font-size:17px;font-weight:800;color:#f43f5e;letter-spacing:-0.03em;display:flex;align-items:center;gap:6px}
  .logo span{color:#38bdf8}
  .nav{display:flex;gap:4px;margin-left:24px}
  .nav a{color:#94a3b8;font-size:13.5px;padding:6px 12px;border-radius:6px;text-decoration:none;font-weight:500;transition:all 0.2s}
  .nav a:hover, .nav a.active{background:#28185c;color:#f8fafc}
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{width:240px;background:#130b2e;border-right:1px solid #28185c;padding:16px 0;flex-shrink:0;overflow-y:auto}
  .sidebar-section{font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.08em;padding:12px 20px 6px}
  .sidebar-item{display:flex;align-items:center;gap:10px;padding:9px 20px;font-size:13.5px;color:#94a3b8;cursor:pointer;transition:all 0.15s}
  .sidebar-item:hover,.sidebar-item.active{background:#28185c;color:#f8fafc}
  .main{flex:1;overflow:auto;padding:30px}
  .page-title{font-size:24px;font-weight:700;color:#f8fafc;margin-bottom:6px}
  .page-subtitle{font-size:13.5px;color:#94a3b8;margin-bottom:24px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px;margin-bottom:24px}
  .card{background:#180f3c;border:1px solid #28185c;border-radius:10px;padding:20px;transition:all 0.2s}
  .card:hover{border-color:#f43f5e;transform:translateY(-2px)}
  .card-val{font-size:28px;font-weight:800;color:#f8fafc}
  .card-lbl{font-size:12.5px;color:#94a3b8;margin-top:4px}
  .panel{background:#180f3c;border:1px solid #28185c;border-radius:10px;padding:24px;margin-bottom:24px}
  .panel-title{font-size:14px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:16px}
  table{width:100%;border-collapse:collapse;font-size:13.5px}
  th{text-align:left;padding:10px 14px;border-bottom:1px solid #28185c;color:#64748b;font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:0.04em}
  td{padding:12px 14px;border-bottom:1px solid #1f144d;color:#cbd5e1}
  tr:last-child td{border-bottom:none}
  tr:hover td{background:rgba(40,24,92,0.4)}
  .badge{display:inline-block;padding:3px 9px;border-radius:20px;font-size:11px;font-weight:700}
  .badge-ok{background:rgba(16,185,129,.15);color:#10b981}
  .badge-warn{background:rgba(245,158,11,.15);color:#f59e0b}
  .badge-crit{background:rgba(239,68,68,.15);color:#ef4444}
  .search-input{background:#130b2e;border:1px solid #28185c;color:#e2e8f0;padding:8px 14px;border-radius:6px;font-size:13.5px;width:300px;margin-bottom:16px}
  .search-input:focus{outline:none;border-color:#f43f5e}
</style>
</head>
<body>
<div class="topbar">
  <span class="logo">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#f43f5e" stroke-width="2" stroke-linejoin="round"/>
      <path d="M2 17L12 22L22 17" stroke="#f43f5e" stroke-width="2" stroke-linejoin="round"/>
      <path d="M2 12L12 17L22 12" stroke="#f43f5e" stroke-width="2" stroke-linejoin="round"/>
    </svg>
    Meghadoot <span>Registry (Quay)</span>
  </span>
  <nav class="nav">
    <a href="#" class="active">Repositories</a><a href="#">Organizations</a><a href="#">Super User</a><a href="#">Usage & Billing</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#64748b">Quay v3.11 Enterprise</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Registry Navigation</div>
    <div class="sidebar-item active">📁 Repositories</div>
    <div class="sidebar-item">👥 Organizations</div>
    <div class="sidebar-item">🛡️ Security Scanner</div>
    <div class="sidebar-item">🔄 Mirroring Tunnels</div>
    <div class="sidebar-item">⚙️ Registry Settings</div>
  </div>
  <div class="main">
    <div class="page-title">Sovereign Image Registries</div>
    <div class="page-subtitle">Air-gapped enterprise-grade registry mirror for secure banking environments</div>
    
    <div class="grid">
      <div class="card"><div class="card-val">5</div><div class="card-lbl">Total Namespaces</div></div>
      <div class="card"><div class="card-val">128</div><div class="card-lbl">Repositories</div></div>
      <div class="card"><div class="card-val">4.8k</div><div class="card-lbl">Container Images</div></div>
      <div class="card"><div class="card-val">99.9%</div><div class="card-lbl">Sync Health</div></div>
    </div>
    
    <div class="panel">
      <div class="panel-title">Repository Catalog</div>
      <input type="text" class="search-input" placeholder="Search repositories...">
      <table>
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
          <tr>
            <td>sbi-banking/banking-core</td>
            <td><span style="color:#64748b">Private</span></td>
            <td>48</td>
            <td>1.2k</td>
            <td><span class="badge badge-ok">Passed (0 critical)</span></td>
          </tr>
          <tr>
            <td>sbi-banking/retail-web</td>
            <td><span style="color:#64748b">Private</span></td>
            <td>22</td>
            <td>880</td>
            <td><span class="badge badge-crit">2 Critical CVEs detected</span></td>
          </tr>
          <tr>
            <td>sbi-card/card-gateway</td>
            <td><span style="color:#64748b">Private</span></td>
            <td>31</td>
            <td>740</td>
            <td><span class="badge badge-ok">Passed (0 critical)</span></td>
          </tr>
          <tr>
            <td>sbi-card/kyc-service</td>
            <td><span style="color:#64748b">Private</span></td>
            <td>15</td>
            <td>320</td>
            <td><span class="badge badge-warn">4 Medium CVEs</span></td>
          </tr>
          <tr>
            <td>openshift/oauth-proxy</td>
            <td><span style="color:#10b981">Public</span></td>
            <td>4</td>
            <td>12k</td>
            <td><span class="badge badge-ok">Passed (0 critical)</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</div>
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
