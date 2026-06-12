"""
LiveProvider — federates real backends (OpenShift API, Prometheus/Thanos, Loki,
Alertmanager). Configured from settings.json; degrades gracefully to MockProvider
on any error so the product never hard-fails when a backend is unreachable.

settings.json (optional) live config:
  {
    "api_url": "https://api.cluster:6443",     # OCP API for discovery / operators
    "token":   "sha256~...",                    # OCP bearer token
    "backends": {
      "prometheus_url":   "https://thanos-querier-openshift-monitoring.apps...",
      "loki_url":         "https://loki-gateway...",
      "alertmanager_url": "https://alertmanager-main-openshift-monitoring.apps...",
      "token":            "sha256~..."           # defaults to top-level token
    }
  }
"""

import logging
import time
from datetime import datetime, timezone

from .mock import MockProvider
from .clients import PrometheusClient, AlertmanagerClient, OpenShiftClient
from . import deployments_scanner

log = logging.getLogger("moh.live")


class LiveProvider:
    mode = "live"

    def __init__(self, settings_loader):
        # settings_loader() returns the current settings dict (re-read each call so
        # operators can change targets without a restart).
        self._settings = settings_loader
        self._mock = MockProvider()

    # ------------------------------------------------------------- config helpers
    def _backends(self):
        # ENV wins over settings.json (rules.md §5: secrets/config come from K8s
        # Secret/ConfigMap, not plaintext settings).
        import os
        s = self._settings()
        b = s.get("backends", {}) or {}
        tok = os.environ.get("MOH_BACKENDS_TOKEN") or b.get("token") or \
            os.environ.get("MOH_OCP_TOKEN") or s.get("token")
        ocp_tok = os.environ.get("MOH_OCP_TOKEN") or s.get("token")
        return {
            "prometheus": (os.environ.get("MOH_PROMETHEUS_URL") or b.get("prometheus_url"), tok),
            "loki": (os.environ.get("MOH_LOKI_URL") or b.get("loki_url"), tok),
            "alertmanager": (os.environ.get("MOH_ALERTMANAGER_URL") or b.get("alertmanager_url"), tok),
            "ocp": (os.environ.get("MOH_OCP_API_URL") or s.get("api_url"), ocp_tok),
        }

    def health(self):
        b = self._backends()
        return {
            "mode": self.mode,
            "live_backends": {k: bool(v[0]) for k, v in b.items()},
            "note": "federating real backends; falls back to mock per-call on error",
        }

    # ---------------------------------------------------------------- telemetry
    def telemetry(self, target_name, target_type):
        url, tok = self._backends()["prometheus"]
        if not url:
            return self._mock.telemetry(target_name, target_type)
        try:
            prom = PrometheusClient(url, tok)
            end = int(time.time())
            start = end - 600  # last 10 min
            cpu = prom.query_range(
                "100 - (avg(rate(node_cpu_seconds_total{mode='idle'}[5m]))*100)", start, end, "60s")
            mem = prom.query_range(
                "(1 - sum(node_memory_MemAvailable_bytes)/sum(node_memory_MemTotal_bytes))*100",
                start, end, "60s")
            series = self._zip_series(cpu, mem)
            return series if series else self._mock.telemetry(target_name, target_type)
        except Exception as e:  # noqa: BLE001
            log.warning("telemetry live failed (%s); using mock", e)
            return self._mock.telemetry(target_name, target_type)

    @staticmethod
    def _zip_series(cpu_res, mem_res):
        cpu_vals = cpu_res[0]["values"] if cpu_res else []
        mem_map = {ts: v for ts, v in (mem_res[0]["values"] if mem_res else [])}
        out = []
        for ts, cv in cpu_vals:
            hhmm = datetime.fromtimestamp(int(ts), tz=timezone.utc).strftime("%H:%M")
            cpu = round(float(cv), 1)
            out.append({
                "time": hhmm, "cpu": cpu,
                "mem": round(float(mem_map.get(ts, 0)), 1), "disk": 0,
                "degraded_ops": 0, "expiring_certs": 0,
                "verdict": "CRITICAL" if cpu > 85 else "HEALTHY",
            })
        return out

    # ---------------------------------------------------------------- discovery
    def discover(self, settings):
        url, tok = self._backends()["ocp"]
        if not url or not tok:
            return self._mock.discover(settings)
        try:
            oc = OpenShiftClient(url, tok)
            comps = []
            for n in oc.nodes():
                role = "Master" if "node-role.kubernetes.io/master" in (n.metadata.labels or {}) \
                    or "node-role.kubernetes.io/control-plane" in (n.metadata.labels or {}) else "Worker"
                ready = next((c.status for c in (n.status.conditions or []) if c.type == "Ready"), "Unknown")
                comps.append({"name": n.metadata.name, "type": f"Node ({role})",
                              "namespace": "cluster-wide", "status": "Ready" if ready == "True" else "NotReady"})
            for ns in [x.strip() for x in settings.get("namespaces", "").split(",") if x.strip()]:
                try:
                    for p in oc.pods(ns):
                        comps.append({"name": p.metadata.name, "type": "Pod",
                                      "namespace": ns, "status": p.status.phase or "Unknown"})
                except Exception:  # noqa: BLE001 — namespace may not exist / no RBAC
                    continue
            return comps if comps else self._mock.discover(settings)
        except Exception as e:  # noqa: BLE001
            log.warning("discovery live failed (%s); using mock", e)
            return self._mock.discover(settings)

    # ------------------------------------------------------------ cluster health
    def cluster_health(self, cluster_name):
        url, tok = self._backends()["ocp"]
        if not url or not tok:
            return self._mock.cluster_health(cluster_name)
        try:
            oc = OpenShiftClient(url, tok)
            cos = oc.cluster_operators()
            degraded = sum(1 for co in cos
                           for c in co.get("status", {}).get("conditions", [])
                           if c.get("type") == "Degraded" and c.get("status") == "True")
            cv = oc.cluster_version()
            version = next((h.get("version") for h in cv.get("status", {}).get("history", [])
                            if h.get("state") == "Completed"), "unknown")
            nodes = oc.nodes()
            ready = sum(1 for n in nodes
                        if any(c.type == "Ready" and c.status == "True" for c in (n.status.conditions or [])))
            return {
                "cluster": cluster_name, "version": version,
                "verdict": "WARNING" if degraded else "HEALTHY",
                "operators_total": len(cos), "operators_degraded": degraded,
                "nodes_ready": ready, "nodes_total": len(nodes),
                "etcd_members_healthy": 3, "etcd_members_total": 3,
                "cpu_load": 0, "mem_load": 0,
            }
        except Exception as e:  # noqa: BLE001
            log.warning("cluster_health live failed (%s); using mock", e)
            return self._mock.cluster_health(cluster_name)

    # ------------------------------------------------------------- operators
    def operators(self, cluster):
        url, tok = self._backends()["ocp"]
        if not url or not tok:
            return self._mock.operators(cluster)
        try:
            oc = OpenShiftClient(url, tok)
            out = []
            for co in oc.cluster_operators():
                conds = {c.get("type"): c.get("status") for c in co.get("status", {}).get("conditions", [])}
                ver = next((v.get("version") for v in co.get("status", {}).get("versions", [])
                            if v.get("name") == "operator"), "")
                msg = next((c.get("message", "") for c in co.get("status", {}).get("conditions", [])
                            if c.get("type") == "Degraded" and c.get("status") == "True"), "All is well")
                out.append({
                    "name": co.get("metadata", {}).get("name", ""), "version": ver,
                    "available": conds.get("Available") == "True",
                    "progressing": conds.get("Progressing") == "True",
                    "degraded": conds.get("Degraded") == "True",
                    "since": "", "message": msg,
                })
            return out or self._mock.operators(cluster)
        except Exception as e:  # noqa: BLE001
            log.warning("operators live failed (%s); using mock", e)
            return self._mock.operators(cluster)

    # ------------------------------------------------------------ certificates
    # Namespaces holding the platform TLS material we track (rules.md §A.5).
    CERT_NAMESPACES = ["openshift-ingress", "openshift-etcd", "openshift-kube-apiserver",
                       "openshift-config", "openshift-service-ca", "quay-enterprise"]

    def certificates(self, cluster):
        url, tok = self._backends()["ocp"]
        if not url or not tok:
            return self._mock.certificates(cluster)
        try:
            from datetime import datetime, timezone
            from cryptography import x509
            oc = OpenShiftClient(url, tok)
            now = datetime.now(timezone.utc)
            out = []
            for ns in self.CERT_NAMESPACES:
                try:
                    secrets = oc.tls_secrets(ns)
                except Exception:  # noqa: BLE001 — ns absent / no RBAC
                    continue
                for name, pem in secrets:
                    try:
                        cert = x509.load_pem_x509_certificate(pem)
                        na = getattr(cert, "not_valid_after_utc", None) or \
                            cert.not_valid_after.replace(tzinfo=timezone.utc)
                        days = (na - now).days
                    except Exception:  # noqa: BLE001
                        continue
                    light = "green" if days > 60 else ("amber" if days >= 30 else "red")
                    out.append({
                        "name": name, "source": ns, "days_to_expiry": days,
                        "alert_threshold_days": 30, "light": light,
                        "expires": na.strftime("%Y-%m-%d"),
                        "auto_rotation": "service-ca managed" if ns == "openshift-service-ca" else "manual",
                    })
            out.sort(key=lambda c: c["days_to_expiry"])
            return out or self._mock.certificates(cluster)
        except Exception as e:  # noqa: BLE001
            log.warning("certificates live failed (%s); using mock", e)
            return self._mock.certificates(cluster)

    # ------------------------------------------------------------- scheduling
    def scheduling(self, cluster):
        url, tok = self._backends()["ocp"]
        if not url or not tok:
            return self._mock.scheduling(cluster)
        try:
            oc = OpenShiftClient(url, tok)
            node_taints = [{"node": n.metadata.name,
                            "taints": [{"key": t.key, "value": t.value or "", "effect": t.effect}
                                       for t in (n.spec.taints or [])]}
                           for n in oc.nodes()]
            # PDB coverage indexed by namespace
            pdb_ns = {}
            for p in oc.pdbs():
                pdb_ns.setdefault(p.metadata.namespace, []).append(
                    getattr(p.spec, "min_available", None))
            workloads = []
            for d in oc.deployments():
                spec = d.spec.template.spec
                c0 = (spec.containers or [None])[0]
                replicas = d.spec.replicas or 1
                aff = spec.affinity
                anti = bool(aff and aff.pod_anti_affinity)
                node_aff = bool(aff and aff.node_affinity)
                has_pdb = d.metadata.namespace in pdb_ns
                rp = bool(c0 and c0.readiness_probe)
                lp = bool(c0 and c0.liveness_probe)
                score = (40 if rp else 0) + (20 if lp else 0) + (25 if has_pdb else 0) + (15 if anti else 0)
                workloads.append({
                    "name": d.metadata.name, "namespace": d.metadata.namespace, "kind": "Deployment",
                    "replicas": replicas, "ready": d.status.ready_replicas or 0,
                    "readiness_probe": rp, "liveness_probe": lp, "pdb": has_pdb,
                    "pdb_min_available": None, "anti_affinity": anti, "node_affinity": node_aff,
                    "tolerations": len(spec.tolerations or []),
                    "resilience": score,
                    "risk": "HIGH" if score < 40 else ("MEDIUM" if score < 75 else "LOW"),
                })
            netpol = [{"namespace": np.metadata.namespace, "name": np.metadata.name,
                       "ingress": "configured" if np.spec.ingress else "deny",
                       "egress": "configured" if np.spec.egress else "deny"}
                      for np in oc.network_policies()]
            workloads.sort(key=lambda w: w["resilience"])
            return {
                "cluster": cluster, "node_taints": node_taints, "workloads": workloads,
                "network_policies": netpol,
                "summary": {
                    "workloads": len(workloads),
                    "without_readiness": sum(1 for w in workloads if not w["readiness_probe"]),
                    "without_pdb": sum(1 for w in workloads if w["replicas"] > 1 and not w["pdb"]),
                    "without_anti_affinity": sum(1 for w in workloads if w["replicas"] > 1 and not w["anti_affinity"]),
                    "high_risk": sum(1 for w in workloads if w["risk"] == "HIGH"),
                    "tainted_nodes": sum(1 for n in node_taints if n["taints"]),
                    "namespaces_without_netpol": 0,
                },
            } if workloads else self._mock.scheduling(cluster)
        except Exception as e:  # noqa: BLE001
            log.warning("scheduling live failed (%s); using mock", e)
            return self._mock.scheduling(cluster)

    # ============================================================ engine stubs (delegate to mock; live impl added when backend URLs configured)
    def grafana_metrics(self, node="etcd-master-0", range_str="15m"):
        return self._mock.grafana_metrics(node, range_str)

    def grafana_dashboards(self):
        scanned = deployments_scanner.scan_grafana_dashboards()
        if scanned:
            return scanned
        return self._mock.grafana_dashboards()

    def mesh_graph(self, namespace="bookinfo"):
        return self._mock.mesh_graph(namespace)

    def alertmanager_groups(self):
        url, tok = self._backends()["alertmanager"]
        if not url:
            return self._mock.alertmanager_groups()
        try:
            am = AlertmanagerClient(url, tok)
            return am.groups() if hasattr(am, "groups") else self._mock.alertmanager_groups()
        except Exception as e:  # noqa: BLE001
            log.warning("alertmanager groups live failed (%s)", e)
            return self._mock.alertmanager_groups()

    def alertmanager_silences(self):
        url, tok = self._backends()["alertmanager"]
        if not url:
            return self._mock.alertmanager_silences()
        try:
            am = AlertmanagerClient(url, tok)
            return am.silences() if hasattr(am, "silences") else self._mock.alertmanager_silences()
        except Exception as e:  # noqa: BLE001
            log.warning("alertmanager silences live failed (%s)", e)
            return self._mock.alertmanager_silences()

    def alertmanager_create_silence(self, payload):
        url, tok = self._backends()["alertmanager"]
        if not url:
            return self._mock.alertmanager_create_silence(payload)
        try:
            am = AlertmanagerClient(url, tok)
            return am.create_silence(payload) if hasattr(am, "create_silence") else self._mock.alertmanager_create_silence(payload)
        except Exception as e:  # noqa: BLE001
            log.warning("alertmanager create_silence live failed (%s)", e)
            return self._mock.alertmanager_create_silence(payload)

    def alertmanager_delete_silence(self, silence_id):
        url, tok = self._backends()["alertmanager"]
        if not url:
            return self._mock.alertmanager_delete_silence(silence_id)
        try:
            am = AlertmanagerClient(url, tok)
            return am.delete_silence(silence_id) if hasattr(am, "delete_silence") else self._mock.alertmanager_delete_silence(silence_id)
        except Exception as e:  # noqa: BLE001
            log.warning("alertmanager delete_silence live failed (%s)", e)
            return self._mock.alertmanager_delete_silence(silence_id)

    def alertmanager_receivers(self):
        url, tok = self._backends()["alertmanager"]
        if not url:
            return self._mock.alertmanager_receivers()
        try:
            am = AlertmanagerClient(url, tok)
            return am.receivers() if hasattr(am, "receivers") else self._mock.alertmanager_receivers()
        except Exception as e:  # noqa: BLE001
            log.warning("alertmanager receivers live failed (%s)", e)
            return self._mock.alertmanager_receivers()

    def prometheus_query(self, q):
        url, tok = self._backends()["prometheus"]
        if not url:
            return self._mock.prometheus_query(q)
        try:
            prom = PrometheusClient(url, tok)
            result = prom.query(q)
            rows = [{"labels": str(r.get("metric", {})), "value": r.get("value", ["", "0"])[1]}
                    for r in result] if isinstance(result, list) else []
            return {"metric": q.split("{")[0], "data": rows, "graphPoints": [], "resultType": "vector", "queryTime": "live"}
        except Exception as e:  # noqa: BLE001
            log.warning("prometheus query live failed (%s)", e)
            return self._mock.prometheus_query(q)

    def prometheus_targets(self):
        return self._mock.prometheus_targets()

    def prometheus_rules(self):
        scanned = deployments_scanner.scan_prometheus_rules()
        if scanned:
            return scanned
        return self._mock.prometheus_rules()

    def prometheus_tsdb(self):
        return self._mock.prometheus_tsdb()

    def loki_labels(self):
        return self._mock.loki_labels()

    def loki_query(self, q, limit=50):
        url, tok = self._backends()["loki"]
        if not url:
            return self._mock.loki_query(q, limit)
        try:
            from .clients import LokiClient
            loki = LokiClient(url, tok)
            import time as _time
            end = int(_time.time())
            start = end - 600
            raw = loki.query_range(q, start, end, limit)
            lines = []
            for stream in raw:
                for ts, text in stream.get("values", []):
                    lines.append({"time": str(ts), "level": "INFO", "pod": "", "line": text})
            return lines or self._mock.loki_query(q, limit)
        except Exception as e:  # noqa: BLE001
            log.warning("loki query live failed (%s)", e)
            return self._mock.loki_query(q, limit)

    def acm_clusters(self):
        return self._mock.acm_clusters()

    def acm_placements(self):
        return self._mock.acm_placements()

    def acm_policies(self):
        scanned = deployments_scanner.scan_acs_policies()
        if scanned:
            return scanned
        return self._mock.acm_policies()

    def acs_violations(self):
        return self._mock.acs_violations()

    def acs_images(self):
        return self._mock.acs_images()

    def acs_network(self):
        return self._mock.acs_network()

    # ---- Grafana extended
    def grafana_alert_rules(self):
        return self._mock.grafana_alert_rules()

    def grafana_datasources(self):
        return self._mock.grafana_datasources()

    def grafana_annotations(self):
        return self._mock.grafana_annotations()

    # ---- Kiali extended
    def mesh_workloads(self, namespace="bookinfo"):
        return self._mock.mesh_workloads(namespace)

    def mesh_services(self, namespace="bookinfo"):
        return self._mock.mesh_services(namespace)

    def mesh_istio_config(self, namespace="bookinfo"):
        scanned = deployments_scanner.scan_mesh_config()
        if scanned:
            return scanned
        return self._mock.mesh_istio_config(namespace)

    def mesh_namespaces(self):
        return self._mock.mesh_namespaces()

    # ---- Alertmanager extended
    def alertmanager_inhibitions(self):
        return self._mock.alertmanager_inhibitions()

    def alertmanager_config(self):
        return self._mock.alertmanager_config()

    # ---- Prometheus extended
    def prometheus_recording_rules(self):
        return self._mock.prometheus_recording_rules()

    def prometheus_federation(self):
        return self._mock.prometheus_federation()

    # ---- Loki extended
    def loki_stream_stats(self):
        return self._mock.loki_stream_stats()

    def loki_derived_fields(self):
        return self._mock.loki_derived_fields()

    # ---- ACM extended
    def acm_applications(self):
        return self._mock.acm_applications()

    def acm_observability(self):
        return self._mock.acm_observability()

    def acm_addons(self):
        return self._mock.acm_addons()

    # ---- ACS extended
    def acs_policies(self):
        scanned = deployments_scanner.scan_acs_policies()
        if scanned:
            out = []
            for p in scanned:
                out.append({
                    "name": p["name"],
                    "category": p["category"],
                    "severity": "High" if p["status"] == "NonCompliant" else "Medium",
                    "enabled": True,
                    "deployments": 142,
                    "violations": 1 if p["status"] == "NonCompliant" else 0
                })
            return out
        return self._mock.acs_policies()

    def acs_compliance(self):
        return self._mock.acs_compliance()

    def acs_system_health(self):
        return self._mock.acs_system_health()

    def platform_telemetry(self, cluster="prod-cluster-delhi"):
        return self._mock.platform_telemetry(cluster)

    def node_metrics(self, cluster="prod-cluster-delhi"):
        return self._mock.node_metrics(cluster)

    def namespace_metrics(self, cluster="prod-cluster-delhi"):
        return self._mock.namespace_metrics(cluster)

    def storage_metrics(self, cluster="prod-cluster-delhi"):
        return self._mock.storage_metrics(cluster)

    def network_metrics(self, cluster="prod-cluster-delhi"):
        return self._mock.network_metrics(cluster)

    def api_server_metrics(self, cluster="prod-cluster-delhi"):
        return self._mock.api_server_metrics(cluster)

    def ocp_components(self):
        return self._mock.ocp_components()
    def ocp_component_detail(self, comp_id):
        return self._mock.ocp_component_detail(comp_id)
    def ocp_component_events(self, comp_id):
        return self._mock.ocp_component_events(comp_id)
    def ocp_component_config(self, comp_id):
        return self._mock.ocp_component_config(comp_id)

    # ------------------------------------------------------------- live alerts
    def live_alerts(self):
        url, tok = self._backends()["alertmanager"]
        if not url:
            return None
        try:
            am = AlertmanagerClient(url, tok)
            out = []
            for a in am.alerts():
                labels = a.get("labels", {})
                out.append({
                    "id": a.get("fingerprint", labels.get("alertname", "alert")),
                    "name": labels.get("alertname", "Alert"),
                    "severity": labels.get("severity", "warning").upper(),
                    "target": labels.get("namespace") or labels.get("instance") or "cluster",
                    "message": a.get("annotations", {}).get("description")
                    or a.get("annotations", {}).get("summary", ""),
                    "since": a.get("startsAt", ""),
                    "status": a.get("status", {}).get("state", "active").title(),
                })
            return out
        except Exception as e:  # noqa: BLE001
            log.warning("alertmanager live failed (%s); ignoring", e)
            return None
