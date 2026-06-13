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
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',system-ui,sans-serif;background:#111217;color:#d0d3db;height:100vh;display:flex;flex-direction:column}
  .topbar{background:#161719;border-bottom:1px solid #22252b;height:48px;display:flex;align-items:center;padding:0 16px;gap:12px;flex-shrink:0}
  .logo{font-size:16px;font-weight:800;color:#f5a623;letter-spacing:-0.03em}
  .logo span{color:#e75480}
  .nav{display:flex;gap:4px;margin-left:16px}
  .nav a{color:#9fa7b3;font-size:13px;padding:6px 10px;border-radius:4px;text-decoration:none}
  .nav a:hover{background:#22252b;color:#d0d3db}
  .spacer{flex:1}
  .layout{display:flex;flex:1;overflow:hidden}
  .sidebar{width:220px;background:#161719;border-right:1px solid #22252b;padding:12px 0;flex-shrink:0;overflow-y:auto}
  .sidebar-section{font-size:11px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:.06em;padding:12px 16px 4px}
  .sidebar-item{display:flex;align-items:center;gap:10px;padding:8px 16px;font-size:13px;color:#9fa7b3;cursor:pointer;border-radius:4px;margin:0 8px}
  .sidebar-item:hover,.sidebar-item.active{background:#22252b;color:#d0d3db}
  .main{flex:1;overflow:auto;padding:24px}
  .page-title{font-size:22px;font-weight:700;color:#e6e7ea;margin-bottom:20px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
  .card{background:#1c1e24;border:1px solid #22252b;border-radius:8px;padding:20px;cursor:pointer;transition:border-color .15s}
  .card:hover{border-color:#4f6bed}
  .card-title{font-size:14px;font-weight:600;color:#d0d3db;margin-bottom:6px}
  .card-meta{font-size:12px;color:#6b7280}
  .tag{background:#23252e;color:#9fa7b3;font-size:11px;padding:2px 6px;border-radius:3px;margin-right:4px}
  .star{color:#f5a623}
  .kpi-row{display:flex;gap:12px;margin-bottom:24px}
  .kpi{background:#1c1e24;border:1px solid #22252b;border-radius:8px;padding:16px 20px;flex:1}
  .kpi-val{font-size:28px;font-weight:700;color:#e6e7ea}
  .kpi-lbl{font-size:12px;color:#6b7280;margin-top:2px}
  .badge{display:inline-block;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600}
  .badge-ok{background:rgba(50,200,100,.15);color:#32c864}
  .badge-warn{background:rgba(245,166,35,.15);color:#f5a623}
  .badge-crit{background:rgba(255,80,80,.15);color:#ff5050}
  .panel{background:#1c1e24;border:1px solid #22252b;border-radius:8px;padding:20px;margin-bottom:20px}
  .panel-title{font-size:13px;font-weight:600;color:#9fa7b3;text-transform:uppercase;letter-spacing:.05em;margin-bottom:14px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;padding:8px 12px;border-bottom:1px solid #22252b;color:#6b7280;font-weight:600;font-size:11px;text-transform:uppercase}
  td{padding:10px 12px;border-bottom:1px solid #1a1c22;color:#c8cbd3}
  tr:last-child td{border-bottom:none}
  tr:hover td{background:#23252e}
  .chart-placeholder{height:140px;background:linear-gradient(90deg,#1c1e24 0%,#23272f 50%,#1c1e24 100%);border-radius:6px;display:flex;align-items:center;justify-content:center;color:#4b5263;font-size:12px;position:relative;overflow:hidden}
  .chart-placeholder::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0px,transparent 30px,rgba(79,107,237,.07) 31px,transparent 32px)}
</style>
</head>
<body>
<div class="topbar">
  <span class="logo">Meghadoot <span>Dashboards</span></span>
  <nav class="nav">
    <a href="#">Dashboards</a><a href="#">Explore</a><a href="#">Alerting</a><a href="#">Administration</a>
  </nav>
  <div class="spacer"></div>
  <span style="font-size:12px;color:#6b7280">Grafana 10.x (Meghadoot Edition)</span>
</div>
<div class="layout">
  <div class="sidebar">
    <div class="sidebar-section">Navigation</div>
    <div class="sidebar-item active">📊 Dashboards</div>
    <div class="sidebar-item">🔍 Explore</div>
    <div class="sidebar-item">🔔 Alerting</div>
    <div class="sidebar-section">Favourites</div>
    <div class="sidebar-item">⭐ SBI SRE Overview</div>
    <div class="sidebar-item">⭐ Kubernetes / Cluster</div>
    <div class="sidebar-item">⭐ Node Exporter Full</div>
    <div class="sidebar-section">Data Sources</div>
    <div class="sidebar-item">🟢 Prometheus</div>
    <div class="sidebar-item">🟡 Loki</div>
    <div class="sidebar-item">🔵 Tempo</div>
  </div>
  <div class="main">
    <div class="page-title">Dashboards</div>
    <div class="kpi-row">
      <div class="kpi"><div class="kpi-val">6</div><div class="kpi-lbl">Dashboards</div></div>
      <div class="kpi"><div class="kpi-val">4</div><div class="kpi-lbl">Data Sources</div></div>
      <div class="kpi"><div class="kpi-val">3</div><div class="kpi-lbl">Firing Alerts</div></div>
      <div class="kpi"><div class="kpi-val">100%</div><div class="kpi-lbl">Scrape Health</div></div>
    </div>
    <div class="panel">
      <div class="panel-title">Cluster Metrics — Live Preview</div>
      <div class="chart-placeholder">📈 Real-time metrics from Prometheus federation</div>
    </div>
    <div class="grid">
      <div class="card"><div class="card-title">⭐ SBI SRE Overview</div><div class="card-meta"><span class="tag">sbi</span><span class="tag">sre</span><br><br>Updated 2m ago</div></div>
      <div class="card"><div class="card-title">⭐ Kubernetes / Cluster</div><div class="card-meta"><span class="tag">kubernetes</span><br><br>Updated 5m ago</div></div>
      <div class="card"><div class="card-title">⭐ Node Exporter Full</div><div class="card-meta"><span class="tag">linux</span><br><br>Updated 1m ago</div></div>
      <div class="card"><div class="card-title">etcd by Prometheus</div><div class="card-meta"><span class="tag">etcd</span><br><br>Updated 3m ago</div></div>
      <div class="card"><div class="card-title">OCP Cluster Operators</div><div class="card-meta"><span class="tag">openshift</span><br><br>Updated 8m ago</div></div>
      <div class="card"><div class="card-title">Loki Logs</div><div class="card-meta"><span class="tag">loki</span><br><br>Updated 12m ago</div></div>
    </div>
    <div class="panel" style="margin-top:20px">
      <div class="panel-title">Firing Alert Rules</div>
      <table><thead><tr><th>Rule</th><th>State</th><th>Value</th></tr></thead>
      <tbody>
        <tr><td>High CPU Usage</td><td><span class="badge badge-crit">Alerting</span></td><td>92%</td></tr>
        <tr><td>etcd fsync latency</td><td><span class="badge badge-crit">Alerting</span></td><td>42ms</td></tr>
        <tr><td>Memory Pressure</td><td><span class="badge badge-ok">Normal</span></td><td>58%</td></tr>
      </tbody></table>
    </div>
  </div>
</div>
</body></html>"""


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
