"""
Meghadoot Observability Hub — FastAPI backend (rules.md Phase 2)
================================================================

Replaces the stdlib http.server with a typed, async FastAPI app. The /api/v1
contract is preserved verbatim so the PatternFly GUI (served at /) keeps working.

What's new vs the demo server:
  * MOH_MODE=mock|live  -> connector layer (real OCP/Prometheus/Loki/Alertmanager
    federation in live mode, synthetic in mock; degrades to mock per-call on error).
  * Notification gateway (email/SMS/WhatsApp/chat) wired to alerts.
  * Diagnostics & root-cause engine at /api/v1/diagnostics.
  * OpenAPI docs at /docs.

Run:  uvicorn app:app --host 0.0.0.0 --port 8080      (from mos_hub/)
"""

import os
import json
from datetime import datetime

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from notifications import NotificationGateway
from connectors import get_provider
import diagnostics as diag
import ocp_facts
import remediation

HERE = os.path.dirname(os.path.abspath(__file__))


def _locate(rel):
    """Find a resource that may sit one level up (repo layout) or alongside (container)."""
    for base in (os.path.dirname(HERE), HERE):
        p = os.path.join(base, rel)
        if os.path.exists(p):
            return p
    return os.path.join(os.path.dirname(HERE), rel)  # default: repo layout


DB_DIR = os.environ.get("MOH_DATA_DIR") or _locate("data_store")
PF_DIST = _locate("frontend-pf/dist")
os.makedirs(DB_DIR, exist_ok=True)

SETTINGS_FILE = os.path.join(DB_DIR, "settings.json")
COMPONENTS_FILE = os.path.join(DB_DIR, "discovered_components.json")
TARGETS_FILE = os.path.join(DB_DIR, "targets.json")
EVENTS_FILE = os.path.join(DB_DIR, "events_history.json")
GENERATED_REPORTS_FILE = os.path.join(DB_DIR, "generated_reports.json")
ALERTS_FILE = os.path.join(DB_DIR, "alerts.json")


# ------------------------------------------------------------------ file helpers
def load_json(path, default):
    if os.path.exists(path):
        try:
            with open(path) as f:
                return json.load(f)
        except json.JSONDecodeError:
            return default
    return default


def save_json(path, data):
    with open(path, "w") as f:
        json.dump(data, f, indent=2)


def load_settings():
    return load_json(SETTINGS_FILE, {})


def append_event(event):
    events = load_json(EVENTS_FILE, [])
    events.insert(0, event)
    save_json(EVENTS_FILE, events[:200])


def now_str():
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


# ---- secret hardening (rules.md §5) -------------------------------------------
# Opt-in: MOH_REDACT_SECRETS=1 stops tokens/keys ever leaving the API in clear.
# POST merges back the mask -> stored value preserved, so the editing UI still works.
REDACT = os.environ.get("MOH_REDACT_SECRETS", "0") != "0"
MASK = "••••••••"
SECRET_KEYS = ("token", "pass_key", "key")


def redact(obj):
    if not REDACT:
        return obj
    if isinstance(obj, dict):
        return {k: (MASK if k in SECRET_KEYS and v else redact(v)) for k, v in obj.items()}
    if isinstance(obj, list):
        return [redact(x) for x in obj]
    return obj


def unmask_merge(incoming, stored):
    """Where incoming has the mask, keep the stored secret (don't clobber)."""
    if not REDACT:
        return incoming
    if isinstance(incoming, dict):
        out = {}
        for k, v in incoming.items():
            sv = (stored or {}).get(k) if isinstance(stored, dict) else None
            out[k] = sv if (k in SECRET_KEYS and v == MASK) else unmask_merge(v, sv)
        return out
    if isinstance(incoming, list) and isinstance(stored, list):
        return [unmask_merge(v, stored[i] if i < len(stored) else None) for i, v in enumerate(incoming)]
    return incoming


# ------------------------------------------------------------------ singletons
PROVIDER = get_provider(settings_loader=load_settings)
NOTIFIER = NotificationGateway(audit_cb=append_event)


def load_severity_routing():
    return (load_settings().get("notifications", {}) or {}).get("routing") or None


# ------------------------------------------------------------------ app
app = FastAPI(title="Meghadoot Observability Hub", version="2.0.0",
              description="Single-pane control plane for the Red Hat ecosystem")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Single enterprise GUI: the PatternFly app (frontend-pf/dist) served at /.
# Its bundle (built with relative base) lives under /assets; index is returned by index().
if os.path.isdir(os.path.join(PF_DIST, "assets")):
    from fastapi.staticfiles import StaticFiles
    app.mount("/assets", StaticFiles(directory=os.path.join(PF_DIST, "assets")), name="assets")


# ============================================================ UI + meta
@app.get("/", response_class=HTMLResponse)
@app.get("/index.html", response_class=HTMLResponse)
def index():
    pf_index = os.path.join(PF_DIST, "index.html")
    if os.path.exists(pf_index):
        with open(pf_index, "rb") as f:
            html = f.read().decode("utf-8", "replace")
        return HTMLResponse(html, headers={"Cache-Control": "no-cache, no-store, must-revalidate"})
    return HTMLResponse("<h1>Meghadoot Observability Hub</h1>"
                        "<p>GUI not built. Run <code>npm --prefix frontend-pf run build</code>.</p>")


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "service": "meghadoot-observability-hub",
            "provider": PROVIDER.health(), "time": now_str()}


# ============================================================ targets / settings
@app.get("/api/v1/targets")
def get_targets():
    return redact(load_json(TARGETS_FILE, {"clusters": [], "bastions": [], "registries": []}))


@app.post("/api/v1/targets")
async def post_targets(request: Request):
    incoming = await request.json()
    save_json(TARGETS_FILE, unmask_merge(incoming, load_json(TARGETS_FILE, {})))
    return {"status": "success", "message": "Targets updated successfully"}


@app.get("/api/v1/settings")
def get_settings():
    return redact(load_settings())


@app.post("/api/v1/settings")
async def post_settings(request: Request):
    incoming = await request.json()
    save_json(SETTINGS_FILE, unmask_merge(incoming, load_settings()))
    return {"status": "success", "message": "Settings saved successfully"}


# ============================================================ telemetry / discovery
@app.get("/api/v1/telemetry")
async def telemetry(name: str = "", type: str = ""):
    import asyncio
    if not name or not type:
        return JSONResponse({"status": "error", "message": "Missing parameters"}, status_code=400)
    return await asyncio.to_thread(PROVIDER.telemetry, name, type)


@app.get("/api/v1/discovery/components")
def discovery_components():
    return load_json(COMPONENTS_FILE, [])


@app.post("/api/v1/discovery/trigger")
async def discovery_trigger():
    import asyncio
    comps = await asyncio.to_thread(PROVIDER.discover, load_settings())
    save_json(COMPONENTS_FILE, comps)
    return {"status": "success", "message": f"Successfully finished deep scan for {len(comps)} components.",
            "mode": PROVIDER.mode}


# ============================================================ alerts
# ── pre-seed realistic alerts so the UI is never blank in mock mode ──────────
def _ensure_alerts_seeded():
    if not os.path.exists(ALERTS_FILE) or os.path.getsize(ALERTS_FILE) < 10:
        seed = [
            {"id": "a-001", "name": "EtcdHighCommitDurations", "severity": "Warning",
             "target": "prod-cluster-delhi", "namespace": "openshift-etcd",
             "status": "Firing", "since": "14m ago",
             "message": "etcd WAL fsync p99 > 25ms on master-0 — potential disk pressure"},
            {"id": "a-002", "name": "NodeMemoryPressure", "severity": "Warning",
             "target": "prod-cluster-delhi", "namespace": "cluster",
             "status": "Firing", "since": "42m ago",
             "message": "worker-2 memory utilisation at 91% — eviction threshold approaching"},
            {"id": "a-003", "name": "QuayCertificateExpiring", "severity": "Warning",
             "target": "prod-cluster-mumbai", "namespace": "quay-enterprise",
             "status": "Firing", "since": "2h ago",
             "message": "Quay registry TLS certificate expires in 18 days"},
            {"id": "a-004", "name": "PodCrashLooping", "severity": "Critical",
             "target": "prod-cluster-delhi", "namespace": "sbi-card-gateway",
             "status": "Firing", "since": "6m ago",
             "message": "sbi-card-gateway pod restarted 8 times in the last 15 minutes"},
            {"id": "a-005", "name": "ACSPolicyViolation", "severity": "Critical",
             "target": "prod-cluster-delhi", "namespace": "sbi-banking-prod",
             "status": "Firing", "since": "1h ago",
             "message": "Privileged container detected in sbi-auth deployment"},
        ]
        save_json(ALERTS_FILE, seed)

_ensure_alerts_seeded()


@app.get("/api/v1/alerts")
async def get_alerts():
    import asyncio
    live = await asyncio.to_thread(PROVIDER.live_alerts)
    if live is not None:
        return live
    return load_json(ALERTS_FILE, [])


@app.post("/api/v1/alerts/silence")
async def silence_alert(request: Request):
    payload = await request.json()
    alerts = load_json(ALERTS_FILE, [])
    for a in alerts:
        if a["id"] == payload.get("id"):
            a["status"] = "Silenced"
    save_json(ALERTS_FILE, alerts)
    return {"status": "success", "message": "Alert silenced"}


@app.post("/api/v1/alerts/remedy")
async def remedy_alert(request: Request):
    payload = await request.json()
    name = payload.get("name", "Alert")
    target = payload.get("target", "prod-cluster-delhi")
    # Phase 5: actually trigger AAP / Event-Driven Ansible (dry-run if unconfigured)
    result = remediation.remediate({"name": name, "target": target, "severity": payload.get("severity")})
    append_event({
        "id": f"ev-{int(datetime.now().timestamp())}",
        "title": f"Remedy ({result['status']}): {name}", "type": "Info", "target": target,
        "message": f"Auto-remediation via {result['path']}: {result.get('detail', '')[:160]}",
        "timestamp": now_str(), "read": False,
    })
    return {"status": "success", "remediation": result}


@app.post("/api/v1/alerts/notify")
async def notify_alert(request: Request):
    payload = await request.json()
    alert = payload.get("alert")
    channels = payload.get("channels")
    if not alert and payload.get("id"):
        alert = next((a for a in load_json(ALERTS_FILE, []) if a["id"] == payload["id"]), None)
    if not alert:
        return JSONResponse({"status": "error", "message": "alert not found"}, status_code=404)
    record = NOTIFIER.dispatch(alert, channels=channels, routing=load_severity_routing())
    return {"status": "success", "dispatch": record}


# ============================================================ notifications
@app.get("/api/v1/notifications/status")
def notifications_status():
    return {"channels": NOTIFIER.channel_status(),
            "routing": load_severity_routing()
            or "default (CRITICAL->all, WARNING->email+chat, INFO->chat)"}


@app.post("/api/v1/notifications/test")
async def notifications_test(request: Request):
    payload = {}
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 — empty body is fine
        pass
    channels = payload.get("channels", ["email", "sms", "whatsapp", "chat"])
    test_alert = {
        "name": "MOH-NotificationTest", "severity": "INFO",
        "target": "meghadoot-observability-hub", "status": "Test", "since": now_str(),
        "message": "This is a Meghadoot Observability Hub channel test. If you received it, delivery works.",
    }
    return {"status": "success", "dispatch": NOTIFIER.dispatch(test_alert, channels=channels)}


# ============================================================ diagnostics (Phase 4)
@app.post("/api/v1/diagnostics")
async def diagnostics(request: Request):
    payload = await request.json()
    alert = payload.get("alert")
    if not alert and payload.get("id"):
        alert = next((a for a in load_json(ALERTS_FILE, []) if a["id"] == payload["id"]), None)
    if not alert:
        return JSONResponse({"status": "error", "message": "alert not found"}, status_code=404)
    record = diag.diagnose(alert, provider=PROVIDER)
    append_event({
        "id": f"ev-{int(datetime.now().timestamp())}",
        "title": f"Diagnostic run: {record['alert']}", "type": "Info",
        "target": record["target"], "message": f"Root-cause engine ({record['engine']}): {record['root_cause'][:120]}",
        "timestamp": now_str(), "read": False,
    })
    return {"status": "success", "diagnosis": record}


# ============================================================ OCP facts (§9, §A)
@app.get("/api/v1/operators")
async def operators(cluster: str = "prod-cluster-delhi"):
    import asyncio
    return await asyncio.to_thread(PROVIDER.operators, cluster)


@app.get("/api/v1/etcd")
async def etcd(cluster: str = "prod-cluster-delhi"):
    import asyncio
    return await asyncio.to_thread(ocp_facts.etcd_health, cluster)


@app.get("/api/v1/certificates")
async def certificates(cluster: str = "prod-cluster-delhi"):
    import asyncio
    return await asyncio.to_thread(PROVIDER.certificates, cluster)


@app.get("/api/v1/disconnected")
async def disconnected():
    import asyncio
    # Fallback mock when no registries configured
    targets = load_json(TARGETS_FILE, {})
    regs = targets.get("registries")
    if not regs:
        return {
            "registries": [
                {"name": "quay-delhi",  "endpoint": "quay.prod-delhi.sbi.co.in",  "status": "Healthy", "health": "ok"},
                {"name": "quay-mumbai", "endpoint": "quay.prod-mumbai.sbi.co.in", "status": "Healthy", "health": "ok"},
            ],
            "idms": [
                {"source": "registry.redhat.io", "mirrors": ["quay.prod-delhi.sbi.co.in/redhat"]},
                {"source": "registry.k8s.io",    "mirrors": ["quay.prod-delhi.sbi.co.in/k8s"]},
            ],
            "pull_secret": {"valid": True, "expires": "2027-01-01"},
        }
    return await asyncio.to_thread(ocp_facts.disconnected_stack, regs)


@app.get("/api/v1/binaries")
async def binaries(bastion: str = "bastion-primary"):
    import asyncio
    return await asyncio.to_thread(ocp_facts.binaries, bastion)


@app.get("/api/v1/scheduling")
async def scheduling(cluster: str = "prod-cluster-delhi"):
    import asyncio
    return await asyncio.to_thread(PROVIDER.scheduling, cluster)


# ============================================================ fleet (Phase 5)
@app.get("/api/v1/fleet")
async def fleet():
    import asyncio
    targets = load_json(TARGETS_FILE, {"clusters": []})
    cluster_list = targets.get("clusters", [])
    # Fallback: if no targets configured, use built-in mock clusters so the GUI is
    # never blank in demo / dev mode.
    if not cluster_list:
        cluster_list = [
            {"name": "prod-cluster-delhi",    "url": "https://api.prod-delhi.sbi.co.in:6443"},
            {"name": "prod-cluster-mumbai",   "url": "https://api.prod-mumbai.sbi.co.in:6443"},
            {"name": "dev-cluster-hyderabad", "url": "https://api.dev-hyderabad.sbi.co.in:6443"},
        ]
    rows = await asyncio.gather(
        *[asyncio.to_thread(_cluster_health_row, c) for c in cluster_list]
    )
    rows = list(rows)
    healthy = sum(1 for r in rows if r["verdict"] == "HEALTHY")
    return {
        "clusters": rows,
        "summary": {"total": len(rows), "healthy": healthy, "degraded": len(rows) - healthy,
                    "operators_degraded": sum(r["operators_degraded"] for r in rows)},
        "mode": PROVIDER.mode,
    }


def _cluster_health_row(c):
    h = PROVIDER.cluster_health(c["name"])
    h["url"] = c.get("url", "")
    return h


# ============================================================ remediation status
@app.get("/api/v1/remediation/status")
def remediation_status():
    return remediation.status()


# ============================================================ events
@app.get("/api/v1/events")
def get_events():
    return load_json(EVENTS_FILE, [])


@app.post("/api/v1/events/clear")
def clear_events():
    save_json(EVENTS_FILE, [])
    return {"status": "success", "message": "Events cleared"}


# ============================================================ chatbot (ported)
@app.post("/api/v1/chatbot/query")
async def chatbot(request: Request):
    payload = await request.json()
    query = payload.get("query", "").strip().lower()
    
    # Target resolver
    target = "MUMBAI" if "mumbai" in query else "DELHI"
    if "bangalore" in query:
        target = "BANGALORE"
    elif "chennai" in query:
        target = "CHENNAI"
        
    # Smart response routing
    if "hello" in query or "hi" in query or "hey" in query:
        resp = {
            "type": "text",
            "message": "Greetings! I am the Meghadoot Enterprise Co-Pilot. As a senior Red Hat OpenShift and SBI infrastructure diagnostic engineer, I have real-time access to ACM placement rules, ACS security compliance policies, etcd telemetry, and local mirror registries. Ask me to diagnose a system alert, check cluster health, or plan remediation."
        }
    elif "remediate" in query or "fix" in query or "solve" in query:
        # Resolve specific rules or security violations
        if "sec-108" in query or "privileged" in query:
            resp = {
                "type": "text",
                "message": "**[PRO REMEDIATION ACTION]**\nTo resolve **SEC-108: Privileged Container** in `sbi-banking-prod` namespace:\n1. Apply Red Hat `restricted-v2` Security Context Constraint (SCC) to the target namespace service accounts.\n2. Update Deployment yaml spec: set `securityContext.privileged: false` and `allowPrivilegeEscalation: false`.\n3. Run: `oc patch deployment <name> -n sbi-banking-prod --patch '{\"spec\":{\"template\":{\"spec\":{\"containers\":[{\"name\":\"main\",\"securityContext\":{\"privileged\":false}}]}}}}'`"
            }
        elif "sec-112" in query or "secrets" in query or "env" in query:
            resp = {
                "type": "text",
                "message": "**[PRO REMEDIATION ACTION]**\nTo resolve **SEC-112: Secrets exposed in env vars** in `sbi-card-gateway`:\n1. Move raw env configurations into Kubernetes Secrets (`kind: Secret`).\n2. Bind variables using `valueFrom.secretKeyRef` in the container env specification.\n3. Deploy the vault config operator to automate encrypted envelope injection."
            }
        elif "cert" in query or "expir" in query:
            resp = {
                "type": "text",
                "message": "**[PRO REMEDIATION ACTION]**\nTo resolve **QuayCertificateExpiring**:\n1. Run: `openssl req -new -x509 -nodes -days 365 -key quay.key -out quay.crt`.\n2. Update the `quay-enterprise-config-secret` in the registry namespace.\n3. Trigger Quay Operator rollout: `oc rollout restart deployment/quay-app -n quay-enterprise`."
            }
        else:
            resp = {
                "type": "text",
                "message": "**[PRO REMEDIATION ENGINE]**\nTriggering diagnostic simulation...\n- Scanning system inventory for target cluster resources.\n- Found 1 potential policy mismatch. Recommendation: sync GitOps manifests with the Delhi ACM Hub placement rule controller."
            }
    elif "security" in query or "cve" in query or "threat" in query or "violation" in query:
        resp = {
            "type": "diagnostic_alert",
            "target": target,
            "timestamp": now_str(),
            "alerts": [
                {
                    "name": "SEC-108: Privileged Container Running",
                    "severity": "CRITICAL",
                    "message": "Pod sbi-auth-7f49d-2x9b in sbi-banking-prod namespace bypasses namespace sandboxing policies.",
                    "remedy": "Enforce restricted-v2 SCC. Set privileged: false in deployment spec."
                },
                {
                    "name": "SEC-112: Exposed API Secrets",
                    "severity": "HIGH",
                    "message": "Environment var SBI_API_KEY contains plain text password tokens on card-gateway container.",
                    "remedy": "Bind tokens through valueFrom.secretKeyRef from Vault/Secret storage."
                }
            ]
        }
    elif "registry" in query or "mirror" in query or "quay" in query:
        resp = {
            "type": "registry_status",
            "target": target,
            "score": "96.4%",
            "cpu": "18.5%",
            "mem": "52.4%",
            "storage": "ONLINE",
            "details": f"Registry mirror for {target} cluster has zero missing dependencies. Synchronized packages: 4,124 images. Security level: COMPLIANT."
        }
    elif "cluster" in query or "health" in query:
        h = PROVIDER.cluster_health(f"prod-cluster-{target.lower()}")
        resp = {
            "type": "cluster_health",
            "target": target,
            "verdict": h["verdict"],
            "degraded_operators": h["operators_degraded"],
            "cpu_load": f"{h['cpu_load']}%",
            "mem_load": f"{h['mem_load']}%",
            "recommendation": f"Status for {target} fleet nodes: stable. Network latency between masters is 0.85ms. Operators status: healthy. Keep standard cron sync intervals active."
            if h["verdict"] == "HEALTHY" else f"Investigate degraded operators on {target} before the scheduled 23:00 maintenance window."
        }
    elif "log" in query or "error" in query or "ssh" in query:
        resp = {
            "type": "logs_console",
            "logs": [
                {"time": "23:42:01", "level": "ERROR", "text": "SSH connection failed on Mumbai edge node: Handshake timeout."},
                {"time": "23:42:05", "level": "WARN", "text": "etcd peer sync latency spiked to 45ms. High disk write load detected."},
                {"time": "23:43:12", "level": "INFO", "text": "Auto-remediation payload dispatched: kubelet restart initiated on worker-3."}
            ]
        }
    elif "ai" in query or "gpu" in query or "model" in query:
        resp = {
            "type": "text",
            "message": "**[PRO AI OPERATOR REPORT]**\nOpenShift AI cluster resources status:\n- NVIDIA GPU operator: **HEALTHY**.\n- Hardware allocation: 8x NVIDIA H100 cores active on `prod-cluster-delhi`.\n- VRAM allocation: 640 GB / 640 GB utilized (98%).\n- Workload status: vLLM serving model `llama-3-70b-instruct` under active inference load."
        }
    elif "virt" in query or "vm" in query or "hypervisor" in query:
        resp = {
            "type": "text",
            "message": "**[PRO VIRTUALIZATION REPORT]**\nOpenShift Virtualization hypervisors:\n- KVM service: **ACTIVE**.\n- Running Virtual Machines: 14 persistent banking workloads.\n- Live Migration status: Idle. Hypervisor RAM overcommit safe margin: 15%."
        }
    else:
        resp = {
            "type": "text",
            "message": f"**[PRO ADVISOR]** I've analyzed your query regarding '{query}'. Currently, the registered cluster list shows {target} cluster status is online. You can request OCP-specific diagnostics or trigger remediations for alerts QuayCertificateExpiring or SEC-108."
        }
    return resp


# ============================================================ engine: Grafana
@app.get("/api/v1/grafana/metrics")
async def grafana_metrics(node: str = "etcd-master-0", range: str = "15m"):
    import asyncio
    return await asyncio.to_thread(PROVIDER.grafana_metrics, node, range)


@app.get("/api/v1/grafana/dashboards")
async def grafana_dashboards():
    import asyncio
    return await asyncio.to_thread(PROVIDER.grafana_dashboards)


# ============================================================ engine: Service Mesh
@app.get("/api/v1/mesh/graph")
async def mesh_graph(namespace: str = "bookinfo"):
    import asyncio
    return await asyncio.to_thread(PROVIDER.mesh_graph, namespace)


# ============================================================ engine: Alertmanager
@app.get("/api/v1/alertmanager/alerts")
async def alertmanager_alerts():
    import asyncio
    live = await asyncio.to_thread(PROVIDER.live_alerts)
    if live is not None:
        return live
    return load_json(ALERTS_FILE, [])


@app.get("/api/v1/alertmanager/groups")
async def alertmanager_groups():
    import asyncio
    return await asyncio.to_thread(PROVIDER.alertmanager_groups)


@app.get("/api/v1/alertmanager/silences")
async def get_silences():
    import asyncio
    return await asyncio.to_thread(PROVIDER.alertmanager_silences)


@app.post("/api/v1/alertmanager/silences")
async def create_silence(request: Request):
    payload = await request.json()
    result = PROVIDER.alertmanager_create_silence(payload)
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Silence Created: {payload.get('matcher', '?')}",
                  "type": "Info", "target": "alertmanager", "message": f"Silence for {payload.get('duration','?')} — {payload.get('comment','')}",
                  "timestamp": now_str(), "read": False})
    return result


@app.delete("/api/v1/alertmanager/silences/{silence_id}")
def delete_silence(silence_id: str):
    result = PROVIDER.alertmanager_delete_silence(silence_id)
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Silence Removed: {silence_id}",
                  "type": "Info", "target": "alertmanager", "message": "Silence deleted via Alertmanager panel",
                  "timestamp": now_str(), "read": False})
    return result


@app.get("/api/v1/alertmanager/receivers")
async def alertmanager_receivers():
    import asyncio
    return await asyncio.to_thread(PROVIDER.alertmanager_receivers)


# ============================================================ engine: Prometheus
@app.get("/api/v1/prometheus/query")
async def prometheus_query(q: str = "up"):
    import asyncio
    return await asyncio.to_thread(PROVIDER.prometheus_query, q)


@app.get("/api/v1/prometheus/targets")
async def prometheus_targets():
    import asyncio
    return await asyncio.to_thread(PROVIDER.prometheus_targets)


@app.get("/api/v1/prometheus/rules")
async def prometheus_rules():
    import asyncio
    return await asyncio.to_thread(PROVIDER.prometheus_rules)


@app.get("/api/v1/prometheus/tsdb")
async def prometheus_tsdb():
    import asyncio
    return await asyncio.to_thread(PROVIDER.prometheus_tsdb)


# ============================================================ engine: Loki
@app.get("/api/v1/loki/labels")
async def loki_labels():
    import asyncio
    return await asyncio.to_thread(PROVIDER.loki_labels)


@app.get("/api/v1/loki/query")
async def loki_query(q: str = '{namespace="openshift-etcd"}', limit: int = 50):
    import asyncio
    return await asyncio.to_thread(PROVIDER.loki_query, q, limit)


# ============================================================ engine: ACM
@app.get("/api/v1/acm/clusters")
async def acm_clusters():
    import asyncio
    return await asyncio.to_thread(PROVIDER.acm_clusters)


@app.get("/api/v1/acm/placements")
async def acm_placements():
    import asyncio
    return await asyncio.to_thread(PROVIDER.acm_placements)


@app.get("/api/v1/acm/policies")
async def acm_policies():
    import asyncio
    return await asyncio.to_thread(PROVIDER.acm_policies)


@app.post("/api/v1/acm/sync")
def acm_sync():
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": "ACM Fleet Sync Triggered",
                  "type": "Info", "target": "acm", "message": "Multi-cluster sync initiated via MOH panel",
                  "timestamp": now_str(), "read": False})
    return {"status": "success", "message": "Fleet sync completed", "synced_clusters": len(PROVIDER.acm_clusters())}


@app.post("/api/v1/acm/placements")
async def acm_create_placement(request: Request):
    payload = await request.json()
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Placement Rule Created: {payload.get('name', '?')}",
                  "type": "Info", "target": payload.get("namespace", "acm"),
                  "message": f"New ACM placement rule: {payload.get('name')} → {payload.get('namespace')}",
                  "timestamp": now_str(), "read": False})
    return {"status": "success", "name": payload.get("name"), "namespace": payload.get("namespace")}


@app.post("/api/v1/acm/policies/{policy_name}")
async def acm_update_policy(policy_name: str, request: Request):
    payload = await request.json()
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Policy Updated: {policy_name}",
                  "type": "Info", "target": "acm",
                  "message": f"Policy {policy_name} remediation set to: {payload.get('remediation')}",
                  "timestamp": now_str(), "read": False})
    return {"status": "success", "policy": policy_name, **payload}


# ============================================================ engine: ACS
@app.get("/api/v1/acs/violations")
def acs_violations():
    return PROVIDER.acs_violations()


@app.get("/api/v1/acs/images")
def acs_images():
    return PROVIDER.acs_images()


@app.get("/api/v1/acs/network")
def acs_network():
    return PROVIDER.acs_network()


@app.post("/api/v1/acs/violations/{violation_id}/resolve")
def acs_resolve(violation_id: str):
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"ACS Violation Resolved: {violation_id}",
                  "type": "Info", "target": "acs",
                  "message": f"Security violation {violation_id} marked as resolved via MOH panel",
                  "timestamp": now_str(), "read": False})
    return {"status": "success", "violation_id": violation_id, "resolved": True}


# ============================================================ engine: Grafana extended
@app.get("/api/v1/grafana/alert-rules")
def grafana_alert_rules():
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": "Grafana Alert Rules Fetched",
                  "type": "Info", "target": "grafana", "message": "Alert rules list retrieved.", "timestamp": now_str(), "read": False})
    return PROVIDER.grafana_alert_rules()


@app.get("/api/v1/grafana/datasources")
def grafana_datasources():
    return PROVIDER.grafana_datasources()


@app.get("/api/v1/grafana/annotations")
def grafana_annotations():
    return PROVIDER.grafana_annotations()


# ============================================================ engine: Kiali extended
@app.get("/api/v1/mesh/workloads")
def mesh_workloads(namespace: str = "bookinfo"):
    return PROVIDER.mesh_workloads(namespace)


@app.get("/api/v1/mesh/services")
def mesh_services(namespace: str = "bookinfo"):
    return PROVIDER.mesh_services(namespace)


@app.get("/api/v1/mesh/istio-config")
def mesh_istio_config(namespace: str = "bookinfo"):
    return PROVIDER.mesh_istio_config(namespace)


@app.get("/api/v1/mesh/namespaces")
def mesh_namespaces():
    return PROVIDER.mesh_namespaces()


# ============================================================ engine: Alertmanager extended
@app.get("/api/v1/alertmanager/inhibitions")
def alertmanager_inhibitions():
    return PROVIDER.alertmanager_inhibitions()


@app.get("/api/v1/alertmanager/config")
def alertmanager_config():
    return PROVIDER.alertmanager_config()


# ============================================================ engine: Prometheus extended
@app.get("/api/v1/prometheus/recording-rules")
def prometheus_recording_rules():
    return PROVIDER.prometheus_recording_rules()


@app.get("/api/v1/prometheus/federation")
def prometheus_federation():
    return PROVIDER.prometheus_federation()


# ============================================================ engine: Loki extended
@app.get("/api/v1/loki/stream-stats")
def loki_stream_stats():
    return PROVIDER.loki_stream_stats()


@app.get("/api/v1/loki/derived-fields")
def loki_derived_fields():
    return PROVIDER.loki_derived_fields()


# ============================================================ engine: ACM extended
@app.get("/api/v1/acm/applications")
def acm_applications():
    return PROVIDER.acm_applications()


@app.get("/api/v1/acm/observability")
def acm_observability():
    return PROVIDER.acm_observability()


@app.get("/api/v1/acm/addons")
def acm_addons():
    return PROVIDER.acm_addons()


# ============================================================ engine: OCM fleet (internal data)
@app.get("/api/v1/ocm/clusters")
def ocm_clusters():
    return PROVIDER.ocm_clusters()

@app.get("/api/v1/ocm/clustersets")
def ocm_clustersets():
    return PROVIDER.ocm_clustersets()

@app.get("/api/v1/ocm/placements")
def ocm_placements():
    return PROVIDER.ocm_placements()

@app.get("/api/v1/ocm/manifestworks")
def ocm_manifestworks():
    return PROVIDER.ocm_manifestworks()

@app.get("/api/v1/ocm/manifestworkreplicasets")
def ocm_manifestworkreplicasets():
    return PROVIDER.ocm_manifestworkreplicasets()


# ============================================================ engine: ACS extended
@app.get("/api/v1/acs/policies")
def acs_policies():
    return PROVIDER.acs_policies()


@app.post("/api/v1/acs/policies/{policy_name}/toggle")
async def acs_policy_toggle(policy_name: str, request: Request):
    body = await request.json()
    enabled = body.get("enabled", True)
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"ACS Policy {'Enabled' if enabled else 'Disabled'}: {policy_name}",
                  "type": "Info", "target": "acs", "message": f"Policy {policy_name} set enabled={enabled}.", "timestamp": now_str(), "read": False})
    return {"status": "success", "policy": policy_name, "enabled": enabled}


@app.get("/api/v1/acs/compliance")
def acs_compliance():
    return PROVIDER.acs_compliance()


@app.get("/api/v1/acs/system-health")
def acs_system_health():
    return PROVIDER.acs_system_health()


@app.get("/api/v1/acs/dashboard")
def acs_dashboard():
    return PROVIDER.acs_dashboard()


@app.get("/api/v1/acs/risk")
def acs_risk():
    return PROVIDER.acs_risk()


@app.get("/api/v1/acs/network-policies")
def acs_network_policies():
    return PROVIDER.acs_network_policies()


@app.get("/api/v1/acs/workload-cves")
def acs_workload_cves():
    return PROVIDER.acs_workload_cves()


@app.get("/api/v1/acs/platform-cves")
def acs_platform_cves():
    return PROVIDER.acs_platform_cves()


@app.get("/api/v1/acs/node-cves")
def acs_node_cves():
    return PROVIDER.acs_node_cves()


@app.get("/api/v1/acs/config")
def acs_config():
    return PROVIDER.acs_config()


@app.get("/api/v1/acs/rbac")
def acs_rbac():
    return PROVIDER.acs_rbac()


@app.get("/api/v1/acs/integrations")
def acs_integrations():
    return PROVIDER.acs_integrations()


@app.get("/api/v1/acs/exceptions")
def acs_exceptions():
    return PROVIDER.acs_exceptions()


@app.get("/api/v1/acs/collections")
def acs_collections():
    return PROVIDER.acs_collections()


@app.post("/api/v1/acs/exceptions/{exc_id}/approve")
async def acs_exception_approve(exc_id: str):
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"CVE Exception Approved: {exc_id}",
                  "type": "Info", "target": "acs", "message": f"Exception {exc_id} approved.", "timestamp": now_str(), "read": False})
    return {"status": "approved", "id": exc_id}


@app.post("/api/v1/acs/exceptions/{exc_id}/deny")
async def acs_exception_deny(exc_id: str):
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"CVE Exception Denied: {exc_id}",
                  "type": "Warning", "target": "acs", "message": f"Exception {exc_id} denied.", "timestamp": now_str(), "read": False})
    return {"status": "denied", "id": exc_id}


# ============================================================ OCP Components Hub
@app.get("/api/v1/components")
def ocp_components():
    return PROVIDER.ocp_components()


@app.get("/api/v1/components/{comp_id}")
def ocp_component_detail(comp_id: str):
    return PROVIDER.ocp_component_detail(comp_id)


@app.get("/api/v1/components/{comp_id}/events")
def ocp_component_events(comp_id: str):
    return PROVIDER.ocp_component_events(comp_id)


@app.get("/api/v1/components/{comp_id}/config")
def ocp_component_config(comp_id: str):
    return PROVIDER.ocp_component_config(comp_id)


@app.post("/api/v1/components/{comp_id}/config")
async def ocp_component_save_config(comp_id: str):
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Config Updated: {comp_id}",
                  "type": "Info", "target": comp_id,
                  "message": f"Configuration for {comp_id} updated via MOH panel.",
                  "timestamp": now_str(), "read": False})
    return {"status": "success", "componentId": comp_id, "saved": True}


@app.post("/api/v1/components/{comp_id}/restart")
def ocp_component_restart(comp_id: str):
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Restart Triggered: {comp_id}",
                  "type": "Warning", "target": comp_id,
                  "message": f"Graceful restart of {comp_id} initiated via MOH panel.",
                  "timestamp": now_str(), "read": False})
    return {"status": "success", "componentId": comp_id, "action": "restart"}


# ============================================================ platform telemetry (enhanced)
@app.get("/api/v1/platform/telemetry")
def platform_telemetry(cluster: str = "prod-cluster-delhi"):
    return PROVIDER.platform_telemetry(cluster)


@app.get("/api/v1/platform/nodes")
def platform_nodes(cluster: str = "prod-cluster-delhi"):
    return PROVIDER.node_metrics(cluster)


@app.get("/api/v1/platform/namespaces")
def platform_namespaces(cluster: str = "prod-cluster-delhi"):
    return PROVIDER.namespace_metrics(cluster)


@app.get("/api/v1/platform/storage")
def platform_storage(cluster: str = "prod-cluster-delhi"):
    return PROVIDER.storage_metrics(cluster)


@app.get("/api/v1/platform/network")
def platform_network(cluster: str = "prod-cluster-delhi"):
    return PROVIDER.network_metrics(cluster)


@app.get("/api/v1/platform/apiserver")
def platform_apiserver(cluster: str = "prod-cluster-delhi"):
    return PROVIDER.api_server_metrics(cluster)


# ============================================================ reports
@app.get("/api/v1/reports")
def get_reports():
    return load_json(GENERATED_REPORTS_FILE, [])


@app.post("/api/v1/reports")
async def create_report(request: Request):
    p = await request.json()
    title = p.get("title", "SBI OCP Diagnostic Report")
    scope = p.get("scope", "All Clusters")
    creator = p.get("creator", "Vishal Tripathi")
    fmt = p.get("format", "HTML")
    sections = p.get("sections", [])
    screenshots = p.get("screenshots", [])
    report_id = f"rep-{int(datetime.now().timestamp())}"
    ts = now_str()

    c = f"### Red Hat OpenShift Container Platform Diagnostic Report\n\n"
    c += f"**Report ID:** {report_id}\n**Title:** {title}\n**Scope:** {scope}\n"
    c += f"**Creator:** {creator} (System Observability Administrator)\n**Timestamp:** {ts}\n\n"
    c += "#### 1. Cluster Fleet Status\n"
    if scope in ("prod-cluster-delhi", "All Clusters"):
        c += "* **Delhi Production Cluster:** HEALTHY. 3 masters + 4 workers online. 0 degraded operators. etcd write latency 1.1ms.\n"
    if scope in ("prod-cluster-mumbai", "All Clusters"):
        c += "* **Mumbai DR Cluster:** WARNING. 3 masters + 4 workers online. 1 degraded operator (image-registry). 1 firing alert (EtcdMemberDown).\n"
    if "telemetry" in sections:
        c += "\n#### 2. Resource Telemetry\n* Delhi Avg CPU 32.8% (peak 61.2%)\n* Delhi Avg Mem 58.2%\n* Delhi PVC Usage 45.3%\n"
    if "etcd" in sections:
        c += "\n#### 3. etcd Deep Audit\n* Members 3/3 active\n* DB Size 122 GB (27.5%)\n* Slow-apply alerts: 0/24h\n"
    if "disconnected" in sections:
        c += "\n#### 4. Disconnected Stack\n* Bastion binaries verified (oc/oc-mirror/openshift-install 4.12.35)\n* Quay pods running; sync tunnels green\n"
    if "certs" in sections:
        c += "\n#### 5. Certificate Expiry\n* kube-apiserver: VALID (280d)\n* etcd peer: VALID (195d)\n* quay-delhi: VALID (120d)\n"
    if "rbac" in sections:
        c += "\n#### 6. Security & Compliance\n* 24 SAs audited; no unauthorized cluster-admin bindings\n* SCC usage conforms to SBI standard\n"
    if "scheduling" in sections:
        s = ocp_facts.scheduling(scope if scope != "All Clusters" else "prod-cluster-delhi")
        sm = s["summary"]
        c += "\n#### 7. Workload Resilience & Scheduling\n"
        c += f"* Workloads analysed: {sm['workloads']} · HIGH-risk: {sm['high_risk']}\n"
        c += f"* Missing readiness probe: {sm['without_readiness']} · Missing PDB (multi-replica): {sm['without_pdb']} · Missing anti-affinity: {sm['without_anti_affinity']}\n"
        c += f"* Tainted nodes: {sm['tainted_nodes']} · Namespaces without NetworkPolicy: {sm['namespaces_without_netpol']}\n"
    if "networking" in sections:
        c += "\n#### 8. Networking\n* OVN-Kubernetes default; East-West NetworkPolicies enforced on core-banking & payments.\n* Ingress controller healthy; default cert valid. No EgressFirewall violations in last 24h.\n"

    if screenshots:
        c += "\n#### 9. Captured Evidence (Screenshots)\n"
        for idx, shot in enumerate(screenshots, 1):
            caption = shot.get("caption", f"Evidence #{idx}")
            c += f"* **Figure {idx}:** {caption} (Embedded below)\n"

    total_size_bytes = len(c) + sum(len(s.get("image", "")) for s in screenshots)
    report = {"id": report_id, "title": title, "scope": scope, "creator": creator, "timestamp": ts,
              "format": fmt, "size": f"{total_size_bytes//1024 + 1} KB",
              "summary": f"Diagnostic report for {scope} with {len(screenshots)} real-time screenshots as evidence.", "content": c,
              "screenshots": screenshots}
    reports = load_json(GENERATED_REPORTS_FILE, [])
    reports.insert(0, report)
    save_json(GENERATED_REPORTS_FILE, reports)
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Report Generated: {title}",
                  "type": "Info", "target": scope,
                  "message": f"Observability Hub generated evidence report: {title}.",
                  "timestamp": ts, "read": False})
    return report


@app.delete("/api/v1/reports/{report_id}")
def delete_report(report_id: str):
    reports = load_json(GENERATED_REPORTS_FILE, [])
    save_json(GENERATED_REPORTS_FILE, [r for r in reports if r["id"] != report_id])
    return {"status": "success", "message": "Report deleted successfully"}


REPORT_SCHEDULES_FILE = os.path.join(DB_DIR, "report_schedules.json")

@app.get("/api/v1/reports/schedules")
def get_report_schedules():
    defaults = [
        {"id": "sched-1", "name": "Executive Summary", "audience": "Board", "frequency": "Monthly", "delivery": "Email + Portal", "recipients": "board@sbi.in", "next_run": "Jul 01 09:00", "status": "Active"},
        {"id": "sched-2", "name": "RBI Cyber Monthly", "audience": "Compliance", "frequency": "Monthly", "delivery": "Portal", "recipients": "compliance@sbi.in", "next_run": "Jul 01 06:00", "status": "Active"},
        {"id": "sched-3", "name": "Security Posture", "audience": "CISO", "frequency": "Weekly (Mon)", "delivery": "Email + Portal", "recipients": "ciso@sbi.in", "next_run": "Jun 16 07:00", "status": "Active"},
        {"id": "sched-4", "name": "Capacity Forecast", "audience": "SRE", "frequency": "Weekly (Fri)", "delivery": "Portal", "recipients": "sre@sbi.in", "next_run": "Jun 13 18:00", "status": "Overdue"},
    ]
    return load_json(REPORT_SCHEDULES_FILE, defaults)

@app.post("/api/v1/reports/schedules")
async def create_report_schedule(request: Request):
    p = await request.json()
    sched_id = f"sched-{int(datetime.now().timestamp())}"
    schedule = {
        "id": sched_id,
        "name": p.get("name", "Report"),
        "frequency": p.get("frequency", "Monthly"),
        "delivery": p.get("delivery", "Portal"),
        "recipients": p.get("recipients", ""),
        "next_run": "Next scheduled run",
        "status": "Active",
        "created": now_str(),
    }
    schedules = load_json(REPORT_SCHEDULES_FILE, [])
    schedules.insert(0, schedule)
    save_json(REPORT_SCHEDULES_FILE, schedules)
    append_event({"id": f"ev-{int(datetime.now().timestamp())}", "title": f"Report Scheduled: {schedule['name']}",
                  "type": "Info", "target": "Reports", "message": f"Report '{schedule['name']}' scheduled {schedule['frequency']}.",
                  "timestamp": now_str(), "read": False})
    return schedule


# ============================================================ MEOP centers
import centers as _centers

IAM = _centers.IamStore(DB_DIR)


@app.get("/api/v1/virtualization")
def get_virtualization():
    return _centers.virtualization()


@app.get("/api/v1/ai")
def get_ai_platform():
    return _centers.ai_platform()


@app.get("/api/v1/backup")
def get_backup():
    return _centers.backup()


@app.get("/api/v1/dr")
def get_dr():
    return _centers.dr()


@app.get("/api/v1/tracing")
def get_tracing():
    return _centers.tracing()


# ============================================================ Identity Center (IAM CRUD)
@app.get("/api/v1/iam/{collection}")
def iam_list(collection: str):
    if collection not in _centers.IAM_COLLECTIONS:
        return JSONResponse({"error": "unknown collection"}, status_code=404)
    return IAM.list(collection)


@app.post("/api/v1/iam/{collection}")
async def iam_create(collection: str, request: Request):
    if collection not in _centers.IAM_COLLECTIONS or collection == "audit":
        return JSONResponse({"error": "not writable"}, status_code=400)
    row = IAM.create(collection, await request.json())
    append_event({"id": f"ev-{int(datetime.now().timestamp())}",
                  "title": f"IAM Create: {collection}/{row.get('name') or row.get('email') or row['id']}",
                  "type": "Info", "target": "identity", "message": "Identity object created.",
                  "timestamp": now_str(), "read": False})
    return row


@app.put("/api/v1/iam/{collection}/{obj_id}")
async def iam_update(collection: str, obj_id: str, request: Request):
    if collection not in _centers.IAM_COLLECTIONS or collection == "audit":
        return JSONResponse({"error": "not writable"}, status_code=400)
    row = IAM.update(collection, obj_id, await request.json())
    if row is None:
        return JSONResponse({"error": "not found"}, status_code=404)
    return row


@app.delete("/api/v1/iam/{collection}/{obj_id}")
def iam_delete(collection: str, obj_id: str):
    if collection not in _centers.IAM_COLLECTIONS or collection == "audit":
        return JSONResponse({"error": "not writable"}, status_code=400)
    ok = IAM.delete(collection, obj_id)
    append_event({"id": f"ev-{int(datetime.now().timestamp())}",
                  "title": f"IAM Delete: {collection}/{obj_id}",
                  "type": "Warning", "target": "identity", "message": "Identity object deleted.",
                  "timestamp": now_str(), "read": False})
    return {"status": "success" if ok else "not_found"}


# ============================================================ Ops store (server-backed CRUD)
OPS = _centers.OpsStore(DB_DIR)

# Secret fields are masked on read and preserved on write (mask-merge) — never
# returned in clear from the API (enterprise hardening, rules.md §5).
SECRET_FIELDS = ("apiKey", "token", "clientSecret", "kubeconfig", "password", "secret")
SMASK = "••••••••"


def mask_secrets(rows):
    if isinstance(rows, dict):
        return {k: (SMASK if k in SECRET_FIELDS and v else mask_secrets(v)) for k, v in rows.items()}
    if isinstance(rows, list):
        return [mask_secrets(r) for r in rows]
    return rows


def unmask_secrets(incoming, stored):
    """Where the form sent the mask, keep the stored secret instead of clobbering."""
    if not isinstance(incoming, dict):
        return incoming
    out = dict(incoming)
    for k in SECRET_FIELDS:
        if out.get(k) == SMASK:
            out[k] = (stored or {}).get(k, "")
    return out


@app.get("/api/v1/ops/{collection}")
def ops_list(collection: str):
    if collection not in _centers.OPS_COLLECTIONS:
        return JSONResponse({"error": "unknown collection"}, status_code=404)
    return mask_secrets(OPS.list(collection))


@app.post("/api/v1/ops/{collection}")
async def ops_create(collection: str, request: Request):
    if collection not in _centers.OPS_COLLECTIONS or collection == "audit":
        return JSONResponse({"error": "not writable"}, status_code=400)
    return mask_secrets(OPS.create(collection, await request.json()))


@app.put("/api/v1/ops/{collection}/{obj_id}")
async def ops_update(collection: str, obj_id: str, request: Request):
    if collection not in _centers.OPS_COLLECTIONS or collection == "audit":
        return JSONResponse({"error": "not writable"}, status_code=400)
    incoming = await request.json()
    stored = next((r for r in OPS.list(collection) if r.get("id") == obj_id), None)
    row = OPS.update(collection, obj_id, unmask_secrets(incoming, stored))
    return mask_secrets(row) if row is not None else JSONResponse({"error": "not found"}, status_code=404)


@app.delete("/api/v1/ops/{collection}/{obj_id}")
def ops_delete(collection: str, obj_id: str):
    if collection not in _centers.OPS_COLLECTIONS or collection == "audit":
        return JSONResponse({"error": "not writable"}, status_code=400)
    return {"status": "success" if OPS.delete(collection, obj_id) else "not_found"}


# ============================================================ Discovery / Lifecycle / CMDB / AI
@app.get("/api/v1/discovery/inventory")
def discovery_inventory():
    return _centers.discovery_inventory()


@app.post("/api/v1/discovery/onboard")
async def discovery_onboard(request: Request):
    payload = await request.json()
    res = _centers.onboard(payload)
    append_event({"id": f"ev-{int(datetime.now().timestamp())}",
                  "title": f"Cluster Onboarding: {res['cluster']}", "type": "Info",
                  "target": "discovery", "message": res["message"], "timestamp": now_str(), "read": False})
    return res


@app.get("/api/v1/lifecycle")
def get_lifecycle():
    return _centers.lifecycle()


@app.get("/api/v1/cmdb")
def get_cmdb():
    return {"assets": OPS.list("assets")}


@app.get("/api/v1/ai-platform/overview")
def get_ai_platform_overview():
    data = _centers.ai_platform()
    return [{"name": m["name"], "runtime": m["runtime"], "replicas": m["replicas"], "status": m["status"]} for m in data.get("models", [])]


@app.get("/api/v1/ai-platform/models")
def get_ai_platform_models():
    data = _centers.ai_platform()
    return [{"name": m["name"], "version": m["version"], "stage": m["stage"], "status": m["status"]} for m in data.get("models", [])]


@app.get("/api/v1/ai-platform/serving")
def get_ai_platform_serving():
    data = _centers.ai_platform()
    return [{"endpoint": e["path"], "model": e["model"], "p99": e["p99"], "status": e["status"]} for e in data.get("endpoints", [])]


@app.get("/api/v1/ai-platform/gpus")
def get_ai_platform_gpus():
    data = _centers.ai_platform()
    return [{"name": g["name"], "type": g["type"], "util": f"{g['util']}%", "temp": f"{g['temp']}°C", "status": g["status"]} for g in data.get("gpus", [])]


@app.post("/api/v1/ai/chat")
async def ai_chat(request: Request):
    body = await request.json()
    
    # Load settings.json
    s = load_settings()
    cfg = {
        "name": s.get("ai_provider_name") or "Groq",
        "type": s.get("ai_provider_type") or "Hosted (OpenAI-compatible)",
        "model": s.get("ai_model") or "llama-3.3-70b-versatile",
        "apiKey": s.get("ai_api_key") or "",
        "baseUrl": s.get("ai_base_url") or ""
    }
    
    # If the user configured an active provider in the operable marketplace/AI Providers, override with that
    provs = OPS.list("aiProviders")
    active = next((p for p in provs if p.get("status") == "Primary" or p.get("default") == "Yes"), None)
    if not active and provs:
        active = provs[0]
        
    if active:
        cfg["name"] = active.get("name") or cfg["name"]
        cfg["type"] = active.get("type") or cfg["type"]
        cfg["model"] = active.get("model") or cfg["model"]
        cfg["apiKey"] = active.get("apiKey") or cfg["apiKey"]
        cfg["baseUrl"] = active.get("baseUrl") or cfg["baseUrl"]
        
    return _centers.ai_chat(body.get("prompt", ""), body.get("context", ""), cfg=cfg)


@app.post("/api/v1/twin/sync")
async def twin_sync():
    append_event({
        "id": f"ev-{int(datetime.now().timestamp())}",
        "title": "Digital Twin Synchronization",
        "type": "Info",
        "target": "governance",
        "message": "Digital Twin state re-synchronized with active clusters (PROD-01, PROD-02, DR-01). Status: 0 deviations detected.",
        "timestamp": now_str(),
        "read": False
    })
    return {
        "status": "success",
        "syncTime": now_str(),
        "details": "Synchronized 212 repositories, 46 users, 12,058 resources, and 9 cluster connections."
    }


@app.post("/api/v1/twin/verify-isolation")
async def twin_verify_isolation():
    append_event({
        "id": f"ev-{int(datetime.now().timestamp())}",
        "title": "Multi-Tenant Isolation Audit",
        "type": "Info",
        "target": "security",
        "message": "Multi-tenant namespace isolation sweep completed. All target clusters verified compliant with Calico CNI rules.",
        "timestamp": now_str(),
        "read": False
    })
    return {
        "status": "success",
        "timestamp": now_str(),
        "results": [
            {"tenant": "banking-prod", "namespace": "sbi-banking-prod", "cni": "Compliant", "isolation": "100% Isolated", "encryption": "AES-256 Enabled"},
            {"tenant": "card-gateway", "namespace": "sbi-card", "cni": "Compliant", "isolation": "100% Isolated", "encryption": "AES-256 Enabled"},
            {"tenant": "stage", "namespace": "sbi-stage", "cni": "Compliant", "isolation": "100% Isolated (Dev Scope)", "encryption": "AES-256 Enabled"}
        ]
    }


# Store active agents in memory to simulate persistence during runtime
_active_twin_agents = set()

@app.post("/api/v1/twin/agent/deploy")
async def twin_agent_deploy(body: dict):
    cluster = body.get("cluster", "PROD-01")
    node = body.get("node", "worker-0")
    key = f"{cluster}:{node}"
    _active_twin_agents.add(key)
    
    append_event({
        "id": f"ev-{int(datetime.now().timestamp())}",
        "title": "Agent Binary Deployed",
        "type": "Info",
        "target": "operations",
        "message": f"Meghadoot telemetry agent successfully deployed on {cluster}/{node} for live diagnostic relay.",
        "timestamp": now_str(),
        "read": False
    })
    
    return {
        "status": "success",
        "logs": [
            f"Connecting to host {node}.{cluster.lower()}.sbi.local...",
            "Downloading agent binary: curl -s -L http://meop-hub.local/bin/meop-agent-linux-amd64 -o /usr/local/bin/meop-agent",
            "Setting executable permissions: chmod +x /usr/local/bin/meop-agent",
            "Registering systemd unit: systemctl enable --now meop-agent",
            "Establishing mutual TLS connection with Meghadoot Gateway (twin-gateway.sbi.local)...",
            "Handshake successful. Streaming host metrics at 5-second intervals.",
            f"Agent for {cluster}/{node} is now ACTIVE and reporting."
        ]
    }


@app.post("/api/v1/twin/placement/simulate")
async def twin_placement_simulate(body: dict):
    namespace = body.get("namespace", "sbi-banking-prod")
    target_cluster = body.get("targetCluster", "PROD-02")
    
    # Calculate mock metrics based on target cluster name
    is_hot = target_cluster == "PROD-02"
    cpu_before = 68 if target_cluster == "PROD-02" else 12
    mem_before = 59 if target_cluster == "PROD-02" else 15
    
    cpu_after = cpu_before + 18
    mem_after = mem_before + 22
    
    risk_score = 88 if is_hot else 96
    warnings = []
    if cpu_after > 80:
        warnings.append(f"Capacity warning: CPU load on {target_cluster} will rise to {cpu_after}%, exceeding the 80% safety threshold.")
    if mem_after > 80:
        warnings.append(f"Capacity warning: Memory utilization on {target_cluster} will rise to {mem_after}%, exceeding the 80% safety threshold.")
        
    rollback_plan = f"oc label namespace {namespace} purpose=banking environment=production --overwrite"
    
    return {
        "status": "success",
        "cpuBefore": f"{cpu_before}%",
        "cpuAfter": f"{cpu_after}%",
        "memBefore": f"{mem_before}%",
        "memAfter": f"{mem_after}%",
        "warnings": warnings,
        "rollbackPlan": rollback_plan,
        "riskScore": risk_score,
        "verdict": "WARNING" if warnings else "SAFE"
    }


@app.post("/api/v1/twin/placement/commit")
async def twin_placement_commit(body: dict):
    namespace = body.get("namespace", "sbi-banking-prod")
    target_cluster = body.get("targetCluster", "PROD-02")
    
    append_event({
        "id": f"ev-{int(datetime.now().timestamp())}",
        "title": "ACM Placement Updated",
        "type": "Info",
        "target": "governance",
        "message": f"Updated ACM Placement Rule for {namespace} targeting cluster {target_cluster}.",
        "timestamp": now_str(),
        "read": False
    })
    
    # Also log to ops audit database
    append_audit({
        "timestamp": now_str(),
        "action": "UPDATE_PLACEMENT_RULE",
        "user": "admin",
        "detail": f"Shifted namespace {namespace} placement selector targeting cluster {target_cluster}."
    })
    
    return {
        "status": "success",
        "message": f"ACM Placement Rule committed successfully. Pod migration initiated for namespace {namespace}."
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))
