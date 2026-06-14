"""
Meghadoot Centers — backend data + persistence for the MEOP centers that were
previously curated only in the GUI:

  * Read-only federated domains: Virtualization (KubeVirt), AI Platform (RHOAI),
    Backup (OADP/Velero), Disaster Recovery, Tracing (Tempo/Jaeger).
  * Persistent IAM store (Identity Center): users, groups, roles, permissions,
    access policies, identity providers, conditional access, API tokens,
    sessions — full CRUD persisted to data_store/iam.json and audited.

Live connectors can replace the curated dicts later; the GUI contract stays the
same. Stdlib only (rules.md §2).
"""
import os
import json
import uuid
from datetime import datetime, timedelta
try:
    from connectors import deployments_scanner
except ImportError:
    from .connectors import deployments_scanner



def _now():
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def _uid(p):
    return f"{p}-{uuid.uuid4().hex[:6]}"


# ════════════════════════════════════════════════ read-only federated domains
def virtualization():
    scanned_vms = deployments_scanner.scan_virtual_machines()
    vms = []
    for vm in scanned_vms:
        vms.append({
            "name": vm["name"],
            "namespace": vm["namespace"],
            "os": "RHEL 9" if "rhel" in vm["name"].lower() else "Windows 2022" if "win" in vm["name"].lower() else "RHEL 9",
            "node": vm["node"],
            "vcpu": 8,
            "mem": vm["memory"],
            "cpu": 68,
            "memPct": 60,
            "status": vm["status"]
        })
    running = sum(1 for v in vms if v["status"] == "Running")
    return {
        "summary": {"total": len(vms), "running": running, "stopped": len(vms) - running, "migrating": 0, "storageUsed": 64},
        "vms": vms,
        "migrations": [{"vm": "app-tier-2", "fromNode": "worker-2", "toNode": "worker-5", "progress": 62, "status": "Migrating"}] if not vms else [],
        "snapshots": [{"vm": vms[0]["name"], "name": "pre-patch", "age": "2d", "status": "Valid"}] if vms else [],
        "backups": [{"vm": vms[0]["name"], "last": "6h ago", "status": "Success"}] if vms else [],
        "_running": running,
    }


def ai_platform():
    scanned_models = deployments_scanner.scan_ai_models()
    models = []
    for m in scanned_models:
        models.append({
            "name": m["name"],
            "version": "v1.0",
            "stage": "Production",
            "runtime": m["framework"],
            "replicas": 2,
            "status": m["status"]
        })
    return {
        "summary": {"servedModels": len(models), "gpuUtil": 84, "inferenceRate": "1.2k/s", "avgTemp": 62},
        "models": models,
        "endpoints": [{"path": f"/v1/{m['name']}", "model": m["name"], "p99": "420ms", "status": "Healthy"} for m in models],
        "gpus": [
            {"name": "gpu-0", "type": "A100", "util": 76, "temp": 60, "status": "Healthy"},
            {"name": "gpu-1", "type": "A100", "util": 81, "temp": 63, "status": "Healthy"},
            {"name": "gpu-2", "type": "A100", "util": 88, "temp": 68, "status": "Hot"},
            {"name": "gpu-3", "type": "A100", "util": 54, "temp": 55, "status": "Healthy"},
        ],
        "providers": [{"name": "Anthropic", "type": "Hosted", "status": "Connected"},
                      {"name": "vLLM (in-cluster)", "type": "Self-hosted", "status": "Connected"},
                      {"name": "Groq", "type": "Hosted", "status": "Connected"}],
        "guardrails": [{"policy": "PII redaction", "scope": "All endpoints", "status": "Enforced"},
                       {"policy": "Prompt-injection filter", "scope": "All endpoints", "status": "Enforced"}],
    }


def backup():
    return {
        "summary": {"schedules": 6, "ok24h": 5, "restorePoints": 142, "failed": 1, "engine": "OADP 1.4 / Velero"},
        "schedules": [
            {"name": "prod-hourly", "scope": "sbi-banking-prod", "cron": "@hourly", "lastRun": "12m ago", "status": "Success"},
            {"name": "prod-daily", "scope": "sbi-card-gateway", "cron": "@daily", "lastRun": "5h ago", "status": "Success"},
            {"name": "dev-nightly", "scope": "sbi-dev", "cron": "@daily", "lastRun": "6h ago", "status": "Failed"},
        ],
        "restores": [{"name": "restore-banking-0612", "source": "prod-hourly", "when": "1d ago", "status": "Completed"}],
    }


def dr():
    return {
        "summary": {"readiness": 98, "rpo": "15m", "rto": "32m", "lastDrill": "14d ago"},
        "replication": [{"pair": "PROD-01 → PROD-02", "direction": "Active/Passive", "lag": "15m", "status": "Healthy"},
                        {"pair": "Registry → DR Mirror", "direction": "Active/Active", "lag": "2m", "status": "Healthy"}],
        "drills": [{"name": "Q2 failover drill", "date": "2026-05-30", "rtoAchieved": "31m", "result": "Pass"}],
        "failover": [{"service": "Core Banking", "primary": "PROD-01", "standby": "PROD-02", "status": "Ready"}],
    }


def tracing():
    return {
        "summary": {"spansPerSec": 420, "p99": "142ms", "errorPct": 0.8, "services": 12, "backend": "Tempo"},
        "traces": [
            {"trace": "checkout-7f2a91", "service": "checkout", "duration": "1.2s", "spans": 24, "status": "Slow"},
            {"trace": "auth-22b1c4", "service": "auth", "duration": "38ms", "spans": 6, "status": "OK"},
            {"trace": "payment-9d3e", "service": "payment", "duration": "210ms", "spans": 14, "status": "OK"},
        ],
        "latency": [{"service": "checkout", "p50": "180ms", "p99": "1.2s", "status": "Watch"},
                    {"service": "auth", "p50": "12ms", "p99": "38ms", "status": "OK"}],
    }


# ════════════════════════════════════════════════════════ Identity (IAM) store
IAM_COLLECTIONS = ("users", "groups", "roles", "permissions", "policies",
                   "idps", "conditionalAccess", "apiTokens", "sessions", "audit")


def _iam_seed():
    today = datetime.now()
    d = lambda n: (today + timedelta(days=n)).strftime("%Y-%m-%d")
    return {
        "users": [
            {"id": _uid("u"), "name": "Aarav Mehta", "email": "admin@sbi.in", "role": "platform-admin", "group": "Platform Admins", "status": "Active", "mfa": "On", "lastLogin": _now()},
            {"id": _uid("u"), "name": "Priya Nair", "email": "sre@sbi.in", "role": "sre", "group": "SRE", "status": "Active", "mfa": "On", "lastLogin": _now()},
            {"id": _uid("u"), "name": "Rohan Das", "email": "security@sbi.in", "role": "security-admin", "group": "Security", "status": "Active", "mfa": "On", "lastLogin": _now()},
            {"id": _uid("u"), "name": "Isha Verma", "email": "auditor@sbi.in", "role": "auditor", "group": "Auditors", "status": "Active", "mfa": "On", "lastLogin": _now()},
            {"id": _uid("u"), "name": "Karan Shah", "email": "dev@sbi.in", "role": "developer", "group": "Developers", "status": "Suspended", "mfa": "Off", "lastLogin": "2026-05-30 11:10"},
        ],
        "groups": [
            {"id": _uid("g"), "name": "Platform Admins", "source": "Entra ID", "members": 4, "role": "platform-admin"},
            {"id": _uid("g"), "name": "SRE", "source": "Entra ID", "members": 11, "role": "sre"},
            {"id": _uid("g"), "name": "Security", "source": "Entra ID", "members": 6, "role": "security-admin"},
            {"id": _uid("g"), "name": "Auditors", "source": "LDAP", "members": 5, "role": "auditor"},
            {"id": _uid("g"), "name": "Developers", "source": "Entra ID", "members": 22, "role": "developer"},
        ],
        "roles": [
            {"id": _uid("r"), "name": "super-admin", "scope": "Global", "permissions": "*", "builtin": "Yes"},
            {"id": _uid("r"), "name": "platform-admin", "scope": "Global", "permissions": "clusters:*, workloads:*, settings:*, identity:*", "builtin": "Yes"},
            {"id": _uid("r"), "name": "cluster-admin", "scope": "Cluster", "permissions": "clusters:*, workloads:*", "builtin": "Yes"},
            {"id": _uid("r"), "name": "security-admin", "scope": "Security", "permissions": "security:*, registry:read, compliance:*", "builtin": "Yes"},
            {"id": _uid("r"), "name": "sre", "scope": "Fleet", "permissions": "clusters:*, observability:*, automation:execute", "builtin": "Yes"},
            {"id": _uid("r"), "name": "developer", "scope": "Namespace", "permissions": "applications:*, observability:read", "builtin": "No"},
            {"id": _uid("r"), "name": "auditor", "scope": "Global", "permissions": "*:read, audit:read", "builtin": "Yes"},
            {"id": _uid("r"), "name": "executive", "scope": "Global", "permissions": "executive:read, reports:read", "builtin": "Yes"},
            {"id": _uid("r"), "name": "viewer", "scope": "Global", "permissions": "*:read", "builtin": "Yes"},
        ],
        "permissions": [
            {"id": _uid("p"), "resource": "Clusters", "verbs": "get, list, upgrade, drain", "category": "Platform"},
            {"id": _uid("p"), "resource": "Workloads", "verbs": "get, list, scale, restart, delete", "category": "Applications"},
            {"id": _uid("p"), "resource": "Security", "verbs": "get, list, policy:edit, exception:approve", "category": "Security"},
            {"id": _uid("p"), "resource": "Registry", "verbs": "get, list, sync, retention:edit", "category": "Registry"},
            {"id": _uid("p"), "resource": "Automation", "verbs": "get, list, execute, approve", "category": "Automation"},
            {"id": _uid("p"), "resource": "Identity", "verbs": "user:*, role:*, policy:*", "category": "Governance"},
            {"id": _uid("p"), "resource": "Settings", "verbs": "get, edit", "category": "Administration"},
        ],
        "policies": [
            {"id": _uid("ap"), "name": "admins-full-access", "effect": "Allow", "subjects": "group:Platform Admins", "resources": "*", "condition": "mfa=true"},
            {"id": _uid("ap"), "name": "sre-fleet-ops", "effect": "Allow", "subjects": "group:SRE", "resources": "clusters/*, workloads/*", "condition": "network=corp"},
            {"id": _uid("ap"), "name": "deny-prod-delete-dev", "effect": "Deny", "subjects": "group:Developers", "resources": "prod/*:delete", "condition": "-"},
            {"id": _uid("ap"), "name": "auditor-readonly", "effect": "Allow", "subjects": "group:Auditors", "resources": "*:read", "condition": "-"},
        ],
        "idps": [
            {"id": _uid("idp"), "name": "Microsoft Entra ID", "type": "OIDC", "tenant": "sbi.onmicrosoft.com", "status": "Connected", "users": 48, "default": "Yes"},
            {"id": _uid("idp"), "name": "Microsoft Entra ID (SAML)", "type": "SAML", "tenant": "sbi.onmicrosoft.com", "status": "Connected", "users": 48, "default": "No"},
            {"id": _uid("idp"), "name": "Keycloak", "type": "OIDC", "tenant": "sso.sbi.bank.in", "status": "Connected", "users": 12, "default": "No"},
            {"id": _uid("idp"), "name": "Corporate LDAP", "type": "LDAP", "tenant": "dc=sbi,dc=bank,dc=in", "status": "Connected", "users": 46, "default": "No"},
            {"id": _uid("idp"), "name": "Okta", "type": "SAML", "tenant": "sbi.okta.com", "status": "Disabled", "users": 0, "default": "No"},
        ],
        "conditionalAccess": [
            {"id": _uid("ca"), "name": "Require MFA for admins", "condition": "role=platform-admin", "control": "Require MFA", "status": "Enabled"},
            {"id": _uid("ca"), "name": "Block legacy authentication", "condition": "protocol=legacy", "control": "Block", "status": "Enabled"},
            {"id": _uid("ca"), "name": "Geo-restrict to India", "condition": "country!=IN", "control": "Block", "status": "Enabled"},
            {"id": _uid("ca"), "name": "Compliant devices only", "condition": "device=unmanaged", "control": "Require compliant device", "status": "Report-only"},
        ],
        "apiTokens": [
            {"id": _uid("tok"), "name": "ci-pipeline", "scope": "read-only", "created": "2026-03-15", "expires": d(90), "lastUsed": _now()},
            {"id": _uid("tok"), "name": "terraform", "scope": "clusters:write", "created": "2026-06-01", "expires": d(170), "lastUsed": _now()},
            {"id": _uid("tok"), "name": "metrics-exporter", "scope": "observability:read", "created": "2026-06-10", "expires": d(360), "lastUsed": _now()},
        ],
        "sessions": [
            {"id": _uid("s"), "user": "admin@sbi.in", "ip": "10.12.4.21", "device": "Chrome · Windows", "started": _now()},
            {"id": _uid("s"), "user": "sre@sbi.in", "ip": "10.12.5.88", "device": "Firefox · RHEL", "started": _now()},
        ],
        "audit": [],
    }


class IamStore:
    def __init__(self, db_dir):
        self.path = os.path.join(db_dir, "iam.json")
        if not os.path.exists(self.path):
            self._write(_iam_seed())

    def _read(self):
        try:
            with open(self.path) as f:
                return json.load(f)
        except (OSError, json.JSONDecodeError):
            return _iam_seed()

    def _write(self, data):
        with open(self.path, "w") as f:
            json.dump(data, f, indent=2)

    def _audit(self, db, action, coll, name):
        db.setdefault("audit", [])
        db["audit"].insert(0, {"id": _uid("a"), "time": _now(), "actor": "admin@sbi.in",
                               "action": action, "target": f"{coll}/{name}", "result": "Success"})
        db["audit"] = db["audit"][:200]

    def list(self, coll):
        return self._read().get(coll, [])

    def all(self):
        return self._read()

    def create(self, coll, obj):
        db = self._read()
        row = {"id": _uid(coll), **obj}
        db.setdefault(coll, []).insert(0, row)
        self._audit(db, "Create", coll, obj.get("name") or obj.get("email") or row["id"])
        self._write(db)
        return row

    def update(self, coll, _id, patch):
        db = self._read()
        rows = db.get(coll, [])
        for i, r in enumerate(rows):
            if r.get("id") == _id:
                rows[i] = {**r, **patch, "id": _id}
                self._audit(db, "Update", coll, patch.get("name") or patch.get("email") or _id)
                self._write(db)
                return rows[i]
        return None

    def delete(self, coll, _id):
        db = self._read()
        rows = db.get(coll, [])
        target = next((r for r in rows if r.get("id") == _id), None)
        db[coll] = [r for r in rows if r.get("id") != _id]
        self._audit(db, "Delete", coll, (target or {}).get("name") or (target or {}).get("email") or _id)
        self._write(db)
        return target is not None


# ════════════════════════════════════════════════════════ Ops store (generic CRUD)
OPS_COLLECTIONS = ("connections", "integrations", "pipelines", "runbooks", "tenants",
                   "gitopsApps", "policies", "aiProviders", "knowledge", "assets",
                   "notifRules", "audit", "guardrails")


def _ops_seed():
    return {
        "connections": [
            {"id": _uid("cn"), "name": "PROD-01 API", "type": "Cluster", "endpoint": "https://api.prod-01:6443", "health": "OK", "status": "Connected"},
            {"id": _uid("cn"), "name": "DR Mirror Registry", "type": "Registry", "endpoint": "registry.dr.sbi:8443", "health": "OK", "status": "Connected"},
            {"id": _uid("cn"), "name": "ServiceNow", "type": "Ticketing", "endpoint": "sbi.service-now.com", "health": "OK", "status": "Connected"},
        ],
        "integrations": [
            {"id": _uid("in"), "name": "Slack", "category": "Chat", "target": "#sbi-sre-alerts", "status": "Enabled"},
            {"id": _uid("in"), "name": "Microsoft Teams", "category": "Chat", "target": "Platform Ops", "status": "Enabled"},
            {"id": _uid("in"), "name": "Jira", "category": "Ticketing", "target": "OPS project", "status": "Enabled"},
            {"id": _uid("in"), "name": "ServiceNow", "category": "Ticketing", "target": "INC queue", "status": "Enabled"},
            {"id": _uid("in"), "name": "SMTP", "category": "Email", "target": "smtp.sbi.bank.in", "status": "Enabled"},
            {"id": _uid("in"), "name": "PagerDuty", "category": "PagerDuty", "target": "SRE escalation", "status": "Disabled"},
        ],
        "pipelines": [
            {"id": _uid("pl"), "name": "build-banking-core", "repo": "git@sbi:banking-core", "trigger": "git push", "lastRun": "12m ago", "status": "Succeeded"},
            {"id": _uid("pl"), "name": "deploy-card-gateway", "repo": "git@sbi:card-gateway", "trigger": "manual", "lastRun": "1h ago", "status": "Succeeded"},
            {"id": _uid("pl"), "name": "nightly-image-scan", "repo": "git@sbi:platform", "trigger": "cron", "lastRun": "6h ago", "status": "Unstable"},
        ],
        "runbooks": [
            {"id": _uid("rb"), "name": "etcd-defrag", "category": "Maintenance", "approval": "CAB", "status": "Ready"},
            {"id": _uid("rb"), "name": "rotate-certificates", "category": "Security", "approval": "2-level", "status": "Ready"},
            {"id": _uid("rb"), "name": "scale-deployment", "category": "Operations", "approval": "1-level", "status": "Ready"},
        ],
        "tenants": [
            {"id": _uid("tn"), "name": "banking-prod", "owner": "core-bank", "quotaCpu": "120/160", "quotaMem": "480/600Gi", "status": "Healthy"},
            {"id": _uid("tn"), "name": "card-gateway", "owner": "cards", "quotaCpu": "40/80", "quotaMem": "160/300Gi", "status": "Healthy"},
            {"id": _uid("tn"), "name": "stage", "owner": "qa", "quotaCpu": "20/60", "quotaMem": "80/240Gi", "status": "Log gap"},
        ],
        "gitopsApps": [
            {"id": _uid("ga"), "name": "banking-core", "namespace": "sbi-banking-prod", "cluster": "PROD-01,PROD-02", "sync": "Synced", "health": "Healthy"},
            {"id": _uid("ga"), "name": "card-gateway", "namespace": "sbi-card", "cluster": "PROD-02", "sync": "Synced", "health": "Healthy"},
            {"id": _uid("ga"), "name": "retail-web", "namespace": "sbi-retail", "cluster": "PROD-01", "sync": "OutOfSync", "health": "Progressing"},
        ],
        "policies": [
            {"id": _uid("ap"), "name": "ocp-scc-restrict", "category": "Security", "status": "Compliant", "remediation": "enforce"},
            {"id": _uid("ap"), "name": "no-privileged-containers", "category": "Security", "status": "NonCompliant", "remediation": "inform"},
            {"id": _uid("ap"), "name": "etcd-backup-retention-14d", "category": "Operations", "status": "Compliant", "remediation": "inform"},
        ],
        "aiProviders": [
            {"id": _uid("ai"), "name": "Groq", "type": "Hosted (OpenAI-compatible)", "model": "llama-3.3-70b", "status": "Primary", "default": "Yes"},
            {"id": _uid("ai"), "name": "Anthropic", "type": "Hosted", "model": "claude-opus-4-8", "status": "Connected", "default": "No"},
            {"id": _uid("ai"), "name": "vLLM (in-cluster)", "type": "Self-hosted", "model": "mistral-7b", "status": "Connected", "default": "No"},
            {"id": _uid("ai"), "name": "Ollama (air-gapped)", "type": "Local", "model": "llama3", "status": "Disabled", "default": "No"},
        ],
        "knowledge": [
            {"id": _uid("kb"), "title": "etcd WAL fsync latency runbook", "category": "Operations", "author": "SRE", "updated": _now()},
            {"id": _uid("kb"), "title": "Quay air-gapped mirror recovery", "category": "Registry", "author": "Platform", "updated": _now()},
            {"id": _uid("kb"), "title": "RBI compliance evidence checklist", "category": "Compliance", "author": "Security", "updated": _now()},
        ],
        "assets": [
            {"id": _uid("as"), "name": "PROD-01", "kind": "Cluster", "owner": "core-bank", "env": "Production", "criticality": "Critical"},
            {"id": _uid("as"), "name": "core-db-01", "kind": "VirtualMachine", "owner": "core-bank", "env": "Production", "criticality": "Critical"},
            {"id": _uid("as"), "name": "quay-registry-mumbai", "kind": "Registry", "owner": "platform", "env": "Production", "criticality": "High"},
            {"id": _uid("as"), "name": "a100-pool", "kind": "GPU Pool", "owner": "ai-platform", "env": "Production", "criticality": "Medium"},
        ],
        "notifRules": [
            {"id": _uid("nr"), "name": "Critical → WhatsApp + SMS + ServiceNow", "severity": "Critical", "channels": "WhatsApp, SMS, ServiceNow", "status": "Enabled"},
            {"id": _uid("nr"), "name": "Warning → Email + Slack", "severity": "Warning", "channels": "Email, Slack", "status": "Enabled"},
            {"id": _uid("nr"), "name": "Info → Slack", "severity": "Info", "channels": "Slack", "status": "Enabled"},
        ],
        "guardrails": [
            {"id": _uid("gr"), "policy": "PII redaction", "scope": "All endpoints", "status": "Enforced"},
            {"id": _uid("gr"), "policy": "Prompt-injection filter", "scope": "All endpoints", "status": "Enforced"},
        ],
        "audit": [],
    }


class OpsStore(IamStore):
    """Generic operable-center store (ops.json) — reuses IamStore CRUD logic."""
    def __init__(self, db_dir):
        self.path = os.path.join(db_dir, "ops.json")
        if not os.path.exists(self.path):
            self._write(_ops_seed())

    def _read(self):
        try:
            with open(self.path) as f:
                return json.load(f)
        except (OSError, json.JSONDecodeError):
            return _ops_seed()


# ════════════════════════════════════════════════════════ Discovery / onboarding
def discovery_inventory():
    """Resources the universal discovery engine has found (read-only, vision.md)."""
    vms_count = len(deployments_scanner.scan_virtual_machines())
    ai_count = len(deployments_scanner.scan_ai_models())
    gitops_count = len(deployments_scanner.scan_gitops_apps())
    automation_count = len(deployments_scanner.scan_automation_rules())
    logging_count = len(deployments_scanner.scan_logging_pipelines())
    registry_count = len(deployments_scanner.scan_oci_registries())
    
    kinds = [
        ("ClusterVersion", "config", 6),
        ("ClusterOperator", "config", 198),
        ("Node", "core", 48),
        ("MachineConfigPool", "machineconfiguration", 12),
        ("Namespace", "core", 142),
        ("Deployment", "apps", 612),
        ("StatefulSet", "apps", 88),
        ("DaemonSet", "apps", 54),
        ("Service", "core", 740),
        ("Route", "route", 210),
        ("StorageClass", "storage", 8),
        ("PersistentVolumeClaim", "core", 1240),
        ("Operator", "operators", 33),
        ("VirtualMachine", "kubevirt", vms_count),
        ("BareMetalHost", "metal3", 18),
        ("Certificate", "cert-manager", 96),
        ("NetworkPolicy", "networking", 220),
        ("ManagedCluster", "ocm", 6),
        ("ImageRegistry", "imageregistry", registry_count),
        ("Prometheus", "monitoring", 2),
        ("Loki", "logging", 1),
        ("Kiali", "mesh", 1),
        ("DataScienceCluster", "rhoai", ai_count),
        ("GPU", "nvidia", 8),
        ("GitOpsApplication", "argoproj.io", gitops_count),
        ("AnsiblePlaybook", "ansible", automation_count),
        ("LogPipeline", "logging", logging_count)
    ]
    return {
        "summary": {"clusters": 6, "kinds": len(kinds), "resources": sum(k[2] for k in kinds), "lastScan": _now()},
        "inventory": [{"kind": k, "group": g, "count": c, "discovered": True} for k, g, c in kinds],
    }


def onboard(payload):
    name = payload.get("name") or payload.get("api_url") or "new-cluster"
    return {"status": "accepted", "cluster": name,
            "message": f"Discovery scheduled for {name}. Read-only, non-intrusive scan in progress.",
            "steps": ["Validate endpoint", "Authenticate", "Discover ClusterVersion & Operators",
                      "Discover Nodes & MCPs", "Discover workloads & storage", "Index inventory"]}


# ════════════════════════════════════════════════════════ Lifecycle manager
def lifecycle():
    comps = [
        ("OpenShift", "4.16.8", "4.16.11", "Full support", 0, "2027-04"),
        ("ACM", "2.11.2", "2.12.0", "Full support", 1, "2026-12"),
        ("ACS", "4.5.1", "4.6.0", "Full support", 0, "2027-01"),
        ("Quay", "3.11.3", "3.12.0", "Full support", 2, "2026-10"),
        ("Prometheus", "2.53", "2.54", "Maintenance", 0, "2026-09"),
        ("Grafana", "10.4.2", "11.1.0", "Full support", 1, "2027-03"),
        ("Loki", "3.0.0", "3.1.0", "Full support", 0, "2027-02"),
        ("OpenShift Service Mesh", "2.6.0", "2.6.2", "Full support", 0, "2026-11"),
        ("ODF", "4.16.1", "4.16.2", "Full support", 0, "2027-04"),
        ("AAP", "2.5", "2.5.1", "Full support", 0, "2027-05"),
    ]
    def stat(cur, avail, cves):
        if cves >= 2:
            return "Patch available"
        if cur != avail:
            return "Update available"
        return "Up to date"
    return {
        "summary": {"components": len(comps), "updates": sum(1 for c in comps if c[1] != c[2]),
                    "cves": sum(c[4] for c in comps), "eolSoon": sum(1 for c in comps if c[5] < "2026-12")},
        "components": [{"component": c[0], "current": c[1], "available": c[2], "support": c[3],
                        "cves": c[4], "eol": c[5], "status": stat(c[1], c[2], c[4])} for c in comps],
    }


# ════════════════════════════════════════════════════════ AI chat (Groq → Anthropic → local)
def _http_json(url, headers, body, timeout=30):
    import urllib.request
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST")
    for k, v in headers.items():
        req.add_header(k, v)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def ai_chat(prompt, context="", cfg=None):
    """Route to the configured AI provider (its API key/URL/model) → env keys →
    deterministic local synthesis. Groq is the default OpenAI-compatible target."""
    sys = ("You are Meghadoot AI, the operations copilot for an air-gapped OpenShift "
           "banking platform. Be concise, technical and action-oriented.")
    user = (context + "\n\n" + prompt).strip()
    cfg = cfg or {}
    ckey = (cfg.get("apiKey") or "").strip()
    cmodel = (cfg.get("model") or "").strip()
    cbase = (cfg.get("baseUrl") or "").strip().rstrip("/")
    is_anthropic = "anthropic" in (cfg.get("type", "") + cfg.get("name", "")).lower()
    groq_env = os.environ.get("GROQ_API_KEY", "").strip()
    anth_env = os.environ.get("MOH_ANTHROPIC_API_KEY", "").strip()
    try:
        # 1) explicitly configured provider
        if ckey and is_anthropic:
            d = _http_json("https://api.anthropic.com/v1/messages",
                           {"x-api-key": ckey, "anthropic-version": "2023-06-01", "Content-Type": "application/json"},
                           {"model": cmodel or "claude-opus-4-8", "max_tokens": 700, "system": sys,
                            "messages": [{"role": "user", "content": user}]})
            return {"provider": cfg.get("name", "Anthropic"), "reply": d["content"][0]["text"]}
        if ckey:  # OpenAI-compatible (Groq, OpenAI, vLLM, Ollama…)
            base = cbase or "https://api.groq.com/openai/v1"
            d = _http_json(f"{base}/chat/completions",
                           {"Authorization": f"Bearer {ckey}", "Content-Type": "application/json"},
                           {"model": cmodel or "llama-3.3-70b-versatile",
                            "messages": [{"role": "system", "content": sys}, {"role": "user", "content": user}],
                            "max_tokens": 700})
            return {"provider": cfg.get("name", "AI Provider"), "reply": d["choices"][0]["message"]["content"]}
        # 2) environment keys
        if groq_env:
            d = _http_json("https://api.groq.com/openai/v1/chat/completions",
                           {"Authorization": f"Bearer {groq_env}", "Content-Type": "application/json"},
                           {"model": os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile"),
                            "messages": [{"role": "system", "content": sys}, {"role": "user", "content": user}],
                            "max_tokens": 700})
            return {"provider": "Groq", "reply": d["choices"][0]["message"]["content"]}
        if anth_env:
            d = _http_json("https://api.anthropic.com/v1/messages",
                           {"x-api-key": anth_env, "anthropic-version": "2023-06-01", "Content-Type": "application/json"},
                           {"model": os.environ.get("MOH_ANTHROPIC_MODEL", "claude-opus-4-8"),
                            "max_tokens": 700, "system": sys, "messages": [{"role": "user", "content": user}]})
            return {"provider": "Anthropic", "reply": d["content"][0]["text"]}
    except Exception as e:  # noqa: BLE001 — air-gapped fallback below
        return {"provider": "local", "reply": _local_synth(prompt) + f"\n\n_(provider error: {e})_"}
    return {"provider": "local", "reply": _local_synth(prompt)}


def _local_synth(prompt):
    p = prompt.lower()
    if "etcd" in p:
        return ("etcd WAL fsync latency on PROD-01 master-0 is trending above 80ms. Likely cause: disk "
                "I/O contention on the control-plane datastore. Recommended: run the `etcd-defrag` runbook "
                "during the next maintenance window and verify backend storage IOPS headroom.")
    if "cve" in p or "vuln" in p or "security" in p:
        return ("3 critical CVEs are present across 4 base images (incl. CVE-2024-34064). All are fixable in "
                "patched tags. Recommended: generate a CVE remediation plan from the Security Center and re-scan.")
    if "upgrade" in p:
        return ("PROD-01 is upgrade-ready to 4.16.11 with Low risk; 2 deprecated APIs are still in use — remediate "
                "before moving to 4.17. Generate the upgrade and rollback plans from the Upgrade Center.")
    if "cost" in p or "capacity" in p or "finops" in p:
        return ("Storage class thin-encrypted is projected to exhaust in 14 days. Consolidating 4 idle dev nodes "
                "recovers ~₹1.02L/month with no SLA impact.")
    return ("I've correlated the current signals across clusters, security, observability and capacity. "
            "No new critical incidents beyond the open etcd latency alert on PROD-01. Ask about a specific "
            "cluster, CVE, upgrade, or capacity forecast for a focused analysis.")
