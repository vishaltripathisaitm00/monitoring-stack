"""
MockProvider — synthetic data so MOH runs with zero clusters (demo / dev / CI).

This ports the original synthetic behaviour into the provider interface so the GUI
works unchanged when MOH_MODE=mock (the default).
"""

import random
from datetime import datetime
from . import deployments_scanner


class MockProvider:
    mode = "mock"

    def health(self):
        return {"mode": self.mode, "live_backends": {}, "note": "synthetic data"}

    # ---------------------------------------------------------------- telemetry
    def telemetry(self, target_name, target_type):
        seed = sum(ord(c) for c in target_name) if target_name else 0
        rng = random.Random(seed)
        now = datetime.now()
        history = []
        for i in range(10):
            time_str = f"{(now.hour - 1 + (now.minute - 10 + i)//60) % 24:02d}:{(now.minute - 10 + i) % 60:02d}"
            wave = (1.0 + rng.uniform(-0.1, 0.1)) * (50.0 + 30.0 * rng.random())
            if target_type == "cluster":
                history.append({
                    "time": time_str, "cpu": round(wave * 0.8, 1),
                    "mem": round(60 + wave * 0.3, 1), "disk": round(45 + wave * 0.1, 1),
                    "degraded_ops": 1 if wave > 80 else 0,
                    "expiring_certs": 0 if i > 5 else 2,
                    "verdict": "CRITICAL" if wave > 85 else "HEALTHY",
                })
            elif target_type == "registry":
                history.append({
                    "time": time_str, "score": round(100 - wave * 0.5, 1),
                    "cpu": round(wave * 0.6, 1), "mem": round(40 + wave * 0.4, 1),
                    "disk": round(30 + wave * 0.2, 1),
                })
            else:  # bastion
                history.append({
                    "time": time_str, "load": round(wave * 0.02, 2), "zombies": 0,
                    "uptime": "Up 6 days", "status": "ONLINE" if wave < 95 else "DEGRADED",
                })
        return history

    # ---------------------------------------------------------------- discovery
    def discover(self, settings):
        namespaces = [ns.strip() for ns in settings.get("namespaces", "default").split(",")]
        comps = [
            {"name": "master-0.prod-cluster", "type": "Node (Master)", "namespace": "cluster-wide", "status": "Ready"},
            {"name": "master-1.prod-cluster", "type": "Node (Master)", "namespace": "cluster-wide", "status": "Ready"},
            {"name": "worker-0.prod-cluster", "type": "Node (Worker)", "namespace": "cluster-wide", "status": "Ready"},
        ]
        for ns in namespaces:
            if "monitoring" in ns:
                comps += [
                    {"name": "prometheus-operator", "type": "Operator Deployment", "namespace": ns, "status": "Active"},
                    {"name": "prometheus-k8s-0", "type": "Pod ClusterInstance", "namespace": ns, "status": "Running"},
                    {"name": "thanos-sidecar", "type": "Sidecar Pod", "namespace": ns, "status": "Active"},
                ]
            elif "logging" in ns:
                comps += [
                    {"name": "loki-operator", "type": "Operator Deployment", "namespace": ns, "status": "Active"},
                    {"name": "loki-stack-0", "type": "StatefulSet Instance", "namespace": ns, "status": "Running"},
                ]
            elif "quay" in ns:
                comps += [
                    {"name": "quay-app", "type": "Registry Deployment", "namespace": ns, "status": "Active"},
                    {"name": "clair-scanner", "type": "Scanner Pod", "namespace": ns, "status": "Running"},
                ]
        return comps

    # ------------------------------------------------------------ cluster health
    def cluster_health(self, cluster_name):
        rng = random.Random(sum(ord(c) for c in cluster_name) if cluster_name else 0)
        degraded = rng.choice([0, 0, 0, 1])
        return {
            "cluster": cluster_name,
            "version": rng.choice(["4.14.20", "4.16.8", "4.17.3"]),
            "verdict": "WARNING" if degraded else "HEALTHY",
            "operators_total": 30, "operators_degraded": degraded,
            "nodes_ready": 7, "nodes_total": 7,
            "etcd_members_healthy": 3, "etcd_members_total": 3,
            "cpu_load": round(rng.uniform(20, 65), 1),
            "mem_load": round(rng.uniform(40, 75), 1),
        }

    # ------------------------------------------------------------- operators
    def operators(self, cluster):
        import ocp_facts
        return ocp_facts.operators(cluster)

    # ------------------------------------------------------------ certificates
    def certificates(self, cluster):
        import ocp_facts
        return ocp_facts.certificates(cluster)

    # ------------------------------------------------------------- scheduling
    def scheduling(self, cluster):
        import ocp_facts
        return ocp_facts.scheduling(cluster)

    # ------------------------------------------------------------- live alerts
    def live_alerts(self):
        # Mock mode has no Alertmanager; file-backed alerts.json is used instead.
        return None

    # ============================================================ engine: Grafana metrics
    def grafana_metrics(self, node="etcd-master-0", range_str="15m"):
        rng = random.Random(sum(ord(c) for c in node))
        pts = []
        base_cpu = rng.uniform(25, 55)
        base_mem = rng.uniform(50, 75)
        base_net = rng.uniform(20, 80)
        for i in range(30):
            pts.append({
                "cpu": round(base_cpu + rng.uniform(-8, 8) + (i * 0.2), 1),
                "mem": round(base_mem + rng.uniform(-5, 5), 1),
                "net": round(base_net + rng.uniform(-15, 15), 1),
            })
        return {"node": node, "range": range_str, "dataPoints": pts}

    def grafana_dashboards(self):
        scanned = deployments_scanner.scan_grafana_dashboards()
        if scanned:
            return scanned
        return [
            {"uid": "sbi-fleet-001", "title": "SBI Fleet Overview",           "tags": ["fleet", "ocp", "nodes"],    "starred": True,  "panelCount": 12, "version": "14", "lastSaved": "2026-06-12T04:00Z", "url": "/grafana/d/sbi-fleet-001"},
            {"uid": "etcd-deep-002", "title": "etcd Deep Health",              "tags": ["etcd", "infra", "storage"], "starred": True,  "panelCount": 9,  "version": "8",  "lastSaved": "2026-06-11T20:00Z", "url": "/grafana/d/etcd-deep-002"},
            {"uid": "loki-logs-003", "title": "Platform Log Analytics",        "tags": ["loki", "logs"],             "starred": False, "panelCount": 7,  "version": "5",  "lastSaved": "2026-06-10T10:00Z", "url": "/grafana/d/loki-logs-003"},
            {"uid": "sec-acs-004",   "title": "ACS Security & Compliance",     "tags": ["acs", "security", "cve"],   "starred": True,  "panelCount": 11, "version": "6",  "lastSaved": "2026-06-12T01:00Z", "url": "/grafana/d/sec-acs-004"},
            {"uid": "node-perf-005", "title": "Node Performance",              "tags": ["nodes", "cpu", "memory"],   "starred": False, "panelCount": 8,  "version": "4",  "lastSaved": "2026-06-09T14:00Z", "url": "/grafana/d/node-perf-005"},
            {"uid": "svc-mesh-006",  "title": "Service Mesh Traffic",          "tags": ["istio", "kiali", "mesh"],   "starred": False, "panelCount": 10, "version": "3",  "lastSaved": "2026-06-08T08:00Z", "url": "/grafana/d/svc-mesh-006"},
        ]

    # ============================================================ engine: Service Mesh
    def mesh_graph(self, namespace="bookinfo"):
        nodes = [
            {"id": "gw",    "label": "istio-gw",      "type": "gateway",    "x": 80,  "y": 160, "rps": 120, "err": 0,   "lat": 2},
            {"id": "prod",  "label": "productpage",   "type": "service",    "x": 220, "y": 80,  "rps": 98,  "err": 0,   "lat": 14},
            {"id": "det",   "label": "details",       "type": "service",    "x": 360, "y": 50,  "rps": 85,  "err": 0,   "lat": 8},
            {"id": "rev",   "label": "reviews-v3",    "type": "service",    "x": 360, "y": 160, "rps": 60,  "err": 2,   "lat": 32},
            {"id": "rat",   "label": "ratings",       "type": "service",    "x": 360, "y": 270, "rps": 45,  "err": 0,   "lat": 5},
        ]
        edges = [
            {"from": "gw",  "to": "prod", "mtls": True},
            {"from": "prod","to": "det",  "mtls": True},
            {"from": "prod","to": "rev",  "mtls": True},
            {"from": "rev", "to": "rat",  "mtls": False},
        ]
        return {"namespace": namespace, "nodes": nodes, "edges": edges}

    # ============================================================ engine: Alertmanager
    def alertmanager_groups(self):
        return [
            {"groupLabels": {"alertname": "EtcdMemberDown"}, "receiver": {"name": "critical-pagerduty"},
             "alerts": [{"labels": {"alertname": "EtcdMemberDown", "namespace": "openshift-etcd"}},
                        {"labels": {"alertname": "EtcdHighCommitDurations", "namespace": "openshift-etcd"}}]},
            {"groupLabels": {"alertname": "NodeNotReady"}, "receiver": {"name": "warning-email"},
             "alerts": [{"labels": {"alertname": "NodeNotReady", "namespace": "cluster"}}]},
        ]

    def alertmanager_silences(self):
        return [
            {"id": "sil-001", "matcher": 'alertname="EtcdHighCommitDurations"', "creator": "vishal.t",
             "duration": "4h", "comment": "Planned disk maintenance window", "endsAt": "2026-06-12 22:00"},
            {"id": "sil-002", "matcher": 'namespace="sbi-dev"', "creator": "ops-bot",
             "duration": "8h", "comment": "Dev namespace experiments — expected noise", "endsAt": "2026-06-13 06:00"},
        ]

    def alertmanager_create_silence(self, payload):
        sid = f"sil-{int(datetime.now().timestamp())}"
        return {"id": sid, "status": "created", **payload}

    def alertmanager_delete_silence(self, silence_id):
        return {"status": "deleted", "id": silence_id}

    def alertmanager_receivers(self):
        return [
            {"name": "critical-pagerduty", "integrations": [
                {"type": "PagerDuty", "target": "sbi-ocp-critical", "healthy": True},
                {"type": "Email",     "target": "noc@sbi.co.in",    "healthy": True},
            ]},
            {"name": "warning-email", "integrations": [
                {"type": "Email",    "target": "ops@sbi.co.in",     "healthy": True},
                {"type": "Webhook",  "target": "https://msteams.sbi/hook", "healthy": False},
            ]},
            {"name": "slack-infra", "integrations": [
                {"type": "Slack",    "target": "#infra-alerts",     "healthy": True},
            ]},
        ]

    # ============================================================ engine: Prometheus
    def prometheus_query(self, q):
        rng = random.Random(sum(ord(c) for c in q))
        metric_name = q.split("{")[0] if "{" in q else q.split("[")[0]
        rows = []
        for i in range(8):
            rows.append({"labels": f'{{instance="node-{i}.ocp.sbi", job="node-exporter"}}',
                         "value": str(round(rng.uniform(0.1, 99.9), 6))})
        graph_pts = [round(rng.uniform(30, 80) + i * 0.5, 1) for i in range(10)]
        return {"metric": metric_name, "data": rows, "graphPoints": graph_pts,
                "resultType": "vector", "queryTime": f"{rng.uniform(0.002, 0.18):.3f}s"}

    def prometheus_targets(self):
        jobs = [("node-exporter", "openshift-monitoring"), ("kube-apiserver", "openshift-kube-apiserver"),
                ("etcd", "openshift-etcd"), ("prometheus-operator", "openshift-monitoring"),
                ("loki", "openshift-logging"), ("alertmanager", "openshift-monitoring")]
        targets = []
        for job, ns in jobs:
            for i in range(3):
                targets.append({
                    "instance": f"{job}-{i}.{ns}.svc:9090",
                    "job": job, "health": "up" if random.random() > 0.1 else "down",
                    "lastScrape": f"{random.randint(1, 59)}s ago",
                    "labels": f'namespace="{ns}", service="{job}"',
                })
        return targets

    def prometheus_rules(self):
        scanned = deployments_scanner.scan_prometheus_rules()
        if scanned:
            return scanned
        return [
            {"name": "EtcdMemberDown",            "type": "alerting", "group": "etcd",       "state": "inactive", "query": 'up{job="etcd"} == 0'},
            {"name": "EtcdHighCommitDurations",   "type": "alerting", "group": "etcd",       "state": "firing",   "query": "histogram_quantile(0.99, ...)"},
            {"name": "NodeNotReady",              "type": "alerting", "group": "kubernetes", "state": "inactive", "query": "kube_node_status_ready == 0"},
            {"name": "CPUThrottlingHigh",         "type": "alerting", "group": "resources",  "state": "pending",  "query": "rate(cpu_throttle_total[5m]) > 0.5"},
            {"name": "node:cpu_utilization:rate", "type": "recording","group": "recording",  "state": None,       "query": "instance:node_cpu_utilisation:rate5m"},
            {"name": "KubePodCrashLooping",       "type": "alerting", "group": "kubernetes", "state": "inactive", "query": "increase(kube_pod_container_restarts[15m]) > 0"},
        ]

    def prometheus_tsdb(self):
        return {
            "numSeries": 1_842_310,
            "storageSizeBytes": 62_400_000_000,
            "chunkCount": 14_288_000,
            "minTime": "2026-05-14T00:00:00Z",
            "maxTime": datetime.now().strftime("%Y-%m-%dT%H:%M:%SZ"),
            "numChunksToRemove": 0,
            "topLabels": [
                {"name": "__name__",   "value": "48,210"},
                {"name": "namespace",  "value": "32,105"},
                {"name": "pod",        "value": "28,842"},
                {"name": "container",  "value": "22,017"},
                {"name": "instance",   "value": "18,334"},
            ],
        }

    # ============================================================ engine: Loki
    def loki_labels(self):
        return [
            {"name": "namespace",  "values": ["openshift-etcd", "openshift-monitoring", "openshift-logging", "sbi-banking-prod", "sbi-card-gateway"]},
            {"name": "pod",        "values": ["etcd-master-0", "etcd-master-1", "prometheus-k8s-0", "loki-stack-0", "kube-apiserver-pod-a"]},
            {"name": "container",  "values": ["etcd", "prometheus", "loki", "kube-apiserver", "manager"]},
            {"name": "level",      "values": ["error", "warn", "info", "debug"]},
            {"name": "app",        "values": ["etcd", "prometheus", "loki", "alertmanager", "kube-apiserver"]},
        ]

    def loki_query(self, q, limit=50):
        levels = ["INFO", "WARN", "ERROR", "DEBUG"]
        pods   = ["etcd-master-0", "etcd-master-1", "prometheus-k8s-0", "kube-apiserver-pod-a", "loki-stack-0"]
        messages = [
            "leader heartbeat sent to peers",
            "compaction triggered: db size exceeded threshold",
            "raft: failed to send message to follower — retrying",
            "slow apply: took 512ms to process 1 proposal",
            "etcd health check: quorum size = 3/3 OK",
            "TLS handshake completed for peer endpoint",
            "scrape job completed: 1842 metrics collected",
            "alert rule evaluation: EtcdHighCommitDurations is firing",
            "certificate rotation: renewed cert for openshift-etcd",
        ]
        rng = random.Random()
        now = datetime.now()
        lines = []
        for i in range(min(limit, 15)):
            ts = now.strftime(f"%H:%M:{rng.randint(0,59):02d}")
            lv = random.choice(levels)
            lines.append({
                "time": ts, "level": lv,
                "pod": random.choice(pods),
                "line": random.choice(messages),
            })
        return lines

    # ============================================================ engine: ACM
    def acm_clusters(self):
        return [
            {"name": "prod-cluster-delhi",    "role": "Hub / Production",    "status": "Ready",    "version": "4.16.8",  "nodes": 7, "cpu": "38%", "mem": "62%"},
            {"name": "prod-cluster-mumbai",   "role": "DR / Standby",        "status": "Ready",    "version": "4.16.8",  "nodes": 7, "cpu": "22%", "mem": "48%"},
            {"name": "dev-cluster-hyderabad", "role": "Dev / QA",            "status": "Ready",    "version": "4.17.3",  "nodes": 4, "cpu": "15%", "mem": "34%"},
            {"name": "staging-cluster-pune",  "role": "Staging / PreProd",   "status": "NotReady", "version": "4.14.20", "nodes": 3, "cpu": "—",   "mem": "—"},
        ]

    def acm_placements(self):
        return [
            {"name": "core-banking-placement",  "namespace": "sbi-banking-prod",   "clusters": "delhi, mumbai", "status": "Active"},
            {"name": "card-gateway-placement",  "namespace": "sbi-card-gateway",   "clusters": "delhi",         "status": "Active"},
            {"name": "dev-workloads-placement", "namespace": "sbi-dev",            "clusters": "hyderabad",     "status": "Active"},
        ]

    def acm_policies(self):
        scanned = deployments_scanner.scan_acs_policies()
        if scanned:
            return scanned
        return [
            {"name": "ocp-scc-restrict-v2",       "category": "Security",    "status": "Compliant",    "remediation": "enforce"},
            {"name": "network-policy-required",    "category": "Networking",  "status": "Compliant",    "remediation": "enforce"},
            {"name": "no-privileged-containers",   "category": "Security",    "status": "NonCompliant", "remediation": "inform"},
            {"name": "etcd-backup-retention-14d",  "category": "Operations",  "status": "Compliant",    "remediation": "inform"},
            {"name": "cert-expiry-alert-30d",      "category": "Certificates","status": "Compliant",    "remediation": "inform"},
        ]

    # ============================================================ engine: ACS
    def acs_violations(self):
        return [
            {"id": "v-001", "policy": "Privileged Container", "severity": "Critical",
             "namespace": "sbi-banking-prod", "time": "10m ago",
             "description": "Pod sbi-auth-7f49d-2x9b running in privileged mode"},
            {"id": "v-002", "policy": "Exposed Secrets in Env Vars", "severity": "High",
             "namespace": "sbi-card-gateway", "time": "32m ago",
             "description": "SBI_API_KEY set as plain-text environment variable"},
            {"id": "v-003", "policy": "Log4Shell CVE-2021-44228", "severity": "Critical",
             "namespace": "sbi-payments", "time": "1h ago",
             "description": "Vulnerable log4j-core 2.14.1 detected in sbi-payment-processor image"},
        ]

    def acs_images(self):
        return [
            {"name": "sbi-banking-core:v3.2.1",     "cvss": "9.8", "totalCve": 12, "fixable": 9,  "components": "log4j-core, jackson-databind, netty"},
            {"name": "sbi-card-gateway:v2.0.0",     "cvss": "7.5", "totalCve": 5,  "fixable": 4,  "components": "spring-web, snakeyaml"},
            {"name": "sbi-auth-service:v1.8.3",     "cvss": "6.1", "totalCve": 3,  "fixable": 2,  "components": "openssl, curl"},
            {"name": "redis:6.2-alpine",             "cvss": "4.3", "totalCve": 1,  "fixable": 1,  "components": "musl-libc"},
            {"name": "postgres:14.2",                "cvss": "3.1", "totalCve": 1,  "fixable": 0,  "components": "openssl"},
        ]

    def acs_network(self):
        return {
            "nodes": [
                {"id": "sbi-gateway", "label": "sbi-gateway", "x": 80,  "y": 120},
                {"id": "banking-api", "label": "banking-api", "x": 220, "y": 70},
                {"id": "database",    "label": "database",    "x": 360, "y": 120},
            ],
            "edges": [
                {"from": "sbi-gateway", "to": "banking-api", "policy": "allowed"},
                {"from": "banking-api", "to": "database",    "policy": "allowed"},
                {"from": "sbi-gateway", "to": "database",    "policy": "blocked"},
            ],
        }

    # ============================================================ engine: Grafana (extended)
    def grafana_alert_rules(self):
        return [
            {"uid": "ar-001", "name": "High CPU on etcd", "group": "etcd",       "state": "Alerting",  "severity": "critical", "query": "node_cpu_percent > 85", "updated": "2m ago"},
            {"uid": "ar-002", "name": "Disk Fill Rate",   "group": "infra",      "state": "Normal",    "severity": "warning",  "query": "rate(disk_used[1h]) > 5", "updated": "15m ago"},
            {"uid": "ar-003", "name": "Pod Crash Loop",   "group": "kubernetes", "state": "Pending",   "severity": "warning",  "query": "kube_pod_container_restarts > 5", "updated": "5m ago"},
            {"uid": "ar-004", "name": "API Latency P99",  "group": "api",        "state": "Normal",    "severity": "info",     "query": "histogram_quantile(0.99, rate(http_duration[5m])) > 2", "updated": "1m ago"},
        ]

    def grafana_datasources(self):
        return [
            {"uid": "prom-main",  "name": "Prometheus (MOH Native)",    "type": "prometheus", "url": "http://prometheus-k8s.openshift-monitoring:9090", "healthy": True,  "default": True},
            {"uid": "loki-main",  "name": "Loki (MOH Native)",          "type": "loki",       "url": "http://loki.openshift-logging:3100",              "healthy": True,  "default": False},
            {"uid": "alerts-ds",  "name": "Alertmanager (MOH Native)",  "type": "alertmanager","url": "http://alertmanager-main.openshift-monitoring:9093","healthy": True, "default": False},
        ]

    def grafana_annotations(self):
        return [
            {"time": "2026-06-12 08:00", "text": "OCP 4.16 → 4.16.8 upgrade started",    "tags": ["upgrade", "ocp"],    "dashboards": "all"},
            {"time": "2026-06-12 09:45", "text": "Upgrade completed successfully",          "tags": ["upgrade", "ocp"],    "dashboards": "all"},
            {"time": "2026-06-12 14:30", "text": "Maintenance window: etcd compaction",    "tags": ["maintenance","etcd"],"dashboards": "etcd"},
            {"time": "2026-06-11 22:00", "text": "Loki log retention policy updated (14d)","tags": ["loki","config"],     "dashboards": "logs"},
        ]

    # ============================================================ engine: Kiali (extended)
    def mesh_workloads(self, namespace="bookinfo"):
        return [
            {"name": "productpage-v1",  "type": "Deployment", "pods": "1/1",  "status": "Healthy", "labels": "app=productpage,version=v1", "istioSidecar": True},
            {"name": "details-v1",      "type": "Deployment", "pods": "1/1",  "status": "Healthy", "labels": "app=details,version=v1",     "istioSidecar": True},
            {"name": "reviews-v1",      "type": "Deployment", "pods": "1/1",  "status": "Healthy", "labels": "app=reviews,version=v1",     "istioSidecar": True},
            {"name": "reviews-v2",      "type": "Deployment", "pods": "1/1",  "status": "Healthy", "labels": "app=reviews,version=v2",     "istioSidecar": True},
            {"name": "reviews-v3",      "type": "Deployment", "pods": "1/1",  "status": "Healthy", "labels": "app=reviews,version=v3",     "istioSidecar": True},
            {"name": "ratings-v1",      "type": "Deployment", "pods": "1/1",  "status": "Warning", "labels": "app=ratings,version=v1",     "istioSidecar": True},
        ]

    def mesh_services(self, namespace="bookinfo"):
        return [
            {"name": "productpage", "port": "9080/HTTP", "endpoints": 1, "istioRole": "Destination", "virtualService": True,  "destinationRule": False},
            {"name": "details",     "port": "9080/HTTP", "endpoints": 1, "istioRole": "Destination", "virtualService": False, "destinationRule": False},
            {"name": "reviews",     "port": "9080/HTTP", "endpoints": 3, "istioRole": "Destination", "virtualService": True,  "destinationRule": True},
            {"name": "ratings",     "port": "9080/HTTP", "endpoints": 1, "istioRole": "Destination", "virtualService": False, "destinationRule": False},
        ]

    def mesh_istio_config(self, namespace="bookinfo"):
        scanned = deployments_scanner.scan_mesh_config()
        if scanned:
            return scanned
        return [
            {"kind": "VirtualService",    "name": "bookinfo",         "namespace": namespace, "valid": True,  "warning": False},
            {"kind": "VirtualService",    "name": "reviews-vs",       "namespace": namespace, "valid": True,  "warning": False},
            {"kind": "DestinationRule",   "name": "reviews-dr",       "namespace": namespace, "valid": True,  "warning": False},
            {"kind": "Gateway",           "name": "bookinfo-gateway",  "namespace": namespace, "valid": True,  "warning": False},
            {"kind": "PeerAuthentication","name": "default-mtls",      "namespace": namespace, "valid": True,  "warning": False},
            {"kind": "AuthorizationPolicy","name": "deny-all-except-productpage", "namespace": namespace, "valid": True, "warning": True},
        ]

    def mesh_namespaces(self):
        return [
            {"name": "bookinfo",              "status": "Healthy",  "services": 4,  "workloads": 6, "istioSidecar": "6/6",  "mtls": "Enabled"},
            {"name": "sbi-banking-prod",      "status": "Healthy",  "services": 12, "workloads": 18,"istioSidecar": "18/18","mtls": "Enabled"},
            {"name": "sbi-card-gateway",      "status": "Warning",  "services": 5,  "workloads": 7, "istioSidecar": "5/7",  "mtls": "Partial"},
            {"name": "openshift-monitoring",  "status": "Healthy",  "services": 8,  "workloads": 12,"istioSidecar": "0/12", "mtls": "Disabled"},
        ]

    # ============================================================ engine: Alertmanager (extended)
    def alertmanager_inhibitions(self):
        return [
            {"sourceMatch": "severity=critical", "targetMatch": "severity=warning", "equal": ["alertname"], "comment": "Critical alerts suppress warnings of same name"},
            {"sourceMatch": "alertname=NodeNotReady", "targetMatch": "job=node-exporter", "equal": ["instance"], "comment": "Node down suppresses all node metrics alerts"},
        ]

    def alertmanager_config(self):
        return {
            "global": {"resolve_timeout": "5m", "smtp_from": "alertmanager@sbi.co.in", "smtp_smarthost": "smtp.sbi.co.in:587"},
            "route": {"receiver": "critical-pagerduty", "group_wait": "30s", "group_interval": "5m", "repeat_interval": "4h",
                      "routes": [
                          {"match": {"severity": "warning"}, "receiver": "warning-email", "group_wait": "1m"},
                          {"match_re": {"namespace": "sbi-dev.*"}, "receiver": "slack-infra"},
                      ]},
            "receivers_count": 3,
            "silences_count": 2,
            "inhibit_rules_count": 2,
        }

    # ============================================================ engine: Prometheus (extended)
    def prometheus_recording_rules(self):
        return [
            {"name": "instance:node_cpu_utilisation:rate5m",    "group": "node_recording", "expr": "1 - avg(rate(node_cpu_seconds_total{mode='idle'}[5m]))", "interval": "30s"},
            {"name": "instance:node_memory_utilisation:ratio",  "group": "node_recording", "expr": "1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes", "interval": "30s"},
            {"name": "cluster:kube_pod_container_resource_requests:sum", "group": "cluster_recording", "expr": "sum(kube_pod_container_resource_requests)", "interval": "1m"},
            {"name": "namespace:container_cpu_usage_seconds_total:sum_rate", "group": "cluster_recording", "expr": "sum by(namespace) (rate(container_cpu_usage_seconds_total[5m]))", "interval": "30s"},
        ]

    def prometheus_federation(self):
        return {
            "federationEndpoint": "/federate",
            "scrapedSeries": 1_842_310,
            "match_param_examples": [
                '{__name__=~"job:.*"}',
                '{__name__=~"node_.*"}',
                '{job="kubernetes-apiservers"}',
            ],
            "remoteWrite": [
                {"url": "https://thanos-receive.openshift-monitoring:10908/api/v1/receive", "queueSize": 512, "status": "Active"},
            ],
            "remoteRead": [],
        }

    # ============================================================ engine: Loki (extended)
    def loki_stream_stats(self):
        return {
            "totalStreams": 284,
            "activeStreams": 147,
            "ingestRate": "48.2 MB/min",
            "totalBytesIngested": "2.4 TB",
            "retentionDays": 14,
            "topNamespaces": [
                {"namespace": "openshift-monitoring",  "streams": 42, "rate": "12.1 MB/min"},
                {"namespace": "openshift-etcd",        "streams": 18, "rate": "8.4 MB/min"},
                {"namespace": "sbi-banking-prod",      "streams": 35, "rate": "7.9 MB/min"},
                {"namespace": "openshift-logging",     "streams": 24, "rate": "6.2 MB/min"},
                {"namespace": "sbi-card-gateway",      "streams": 20, "rate": "4.5 MB/min"},
            ],
        }

    def loki_derived_fields(self):
        return [
            {"name": "TraceID",       "matcherRegex": "traceID=(\\w+)",     "url": "https://jaeger.sbi.co.in/trace/${__value.raw}",    "datasource": "Jaeger"},
            {"name": "RequestID",     "matcherRegex": "reqID=([A-F0-9-]+)", "url": "/dashboard/d/req-explorer?reqId=${__value.raw}",   "datasource": "Internal"},
            {"name": "ErrorCode",     "matcherRegex": "ERR_(\\d+)",         "url": "https://wiki.sbi.co.in/errors/${__value.raw}",     "datasource": "Wiki"},
        ]

    # ============================================================ engine: ACM (extended)
    def acm_applications(self):
        return [
            {"name": "sbi-banking-core",    "namespace": "sbi-banking-prod",  "kind": "Application", "clusters": "delhi, mumbai", "status": "Deployed",  "health": "Healthy",   "syncStatus": "Synced"},
            {"name": "sbi-card-gateway",    "namespace": "sbi-card-gateway",  "kind": "Application", "clusters": "delhi",         "status": "Deployed",  "health": "Warning",   "syncStatus": "OutOfSync"},
            {"name": "sbi-auth-service",    "namespace": "sbi-banking-prod",  "kind": "Application", "clusters": "delhi, mumbai", "status": "Deployed",  "health": "Healthy",   "syncStatus": "Synced"},
            {"name": "monitoring-stack",    "namespace": "openshift-monitoring","kind": "Subscription","clusters": "all",          "status": "Deployed",  "health": "Healthy",   "syncStatus": "Synced"},
            {"name": "loki-logging-stack",  "namespace": "openshift-logging",  "kind": "Subscription","clusters": "delhi, mumbai","status": "Progressing","health": "Progressing","syncStatus": "Synced"},
        ]

    def acm_observability(self):
        return {
            "enabled": True,
            "endpoint": "https://observatorium.sbi.co.in",
            "metricsRetentionDays": 30,
            "logsEnabled": True,
            "alertsForwarding": True,
            "connectedClusters": 3,
            "totalClusters": 4,
            "alertCount": 5,
            "storageUsedGB": 842,
            "storageLimitGB": 2048,
        }

    def acm_addons(self):
        return [
            {"name": "work-manager",          "cluster": "prod-cluster-delhi",    "status": "Available", "version": "0.14.0"},
            {"name": "managed-serviceaccount", "cluster": "prod-cluster-delhi",   "status": "Available", "version": "0.5.0"},
            {"name": "cluster-proxy",          "cluster": "prod-cluster-delhi",    "status": "Available", "version": "0.6.0"},
            {"name": "work-manager",           "cluster": "prod-cluster-mumbai",   "status": "Available", "version": "0.14.0"},
            {"name": "observability-addon",    "cluster": "prod-cluster-mumbai",   "status": "Available", "version": "0.30.0"},
            {"name": "work-manager",           "cluster": "dev-cluster-hyderabad", "status": "Available", "version": "0.13.0"},
            {"name": "observability-addon",    "cluster": "dev-cluster-hyderabad", "status": "Degraded",  "version": "0.29.0"},
        ]

    # ============================================================ engine: ACS (extended)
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
        return [
            {"name": "No Privileged Containers",      "category": "Security Best Practices",   "severity": "Critical", "enabled": True,  "deployments": 142, "violations": 1},
            {"name": "Exposed Secrets in Env",        "category": "Security Best Practices",   "severity": "High",     "enabled": True,  "deployments": 142, "violations": 1},
            {"name": "Log4Shell CVE-2021-44228",      "category": "Vulnerability Management",  "severity": "Critical", "enabled": True,  "deployments": 142, "violations": 1},
            {"name": "No Root User in Image",         "category": "Docker CIS",                "severity": "High",     "enabled": True,  "deployments": 142, "violations": 0},
            {"name": "Writable Host Mount",           "category": "Security Best Practices",   "severity": "High",     "enabled": True,  "deployments": 142, "violations": 0},
            {"name": "Latest Image Tag",              "category": "DevOps Best Practices",     "severity": "Medium",   "enabled": True,  "deployments": 142, "violations": 3},
            {"name": "No HostPID or HostIPC",         "category": "Security Best Practices",   "severity": "High",     "enabled": True,  "deployments": 142, "violations": 0},
            {"name": "Resource Limits Required",      "category": "DevOps Best Practices",     "severity": "Low",      "enabled": False, "deployments": 0,   "violations": 0},
        ]

    def acs_compliance(self):
        return {
            "overall": 87,
            "categories": [
                {"name": "NIST SP 800-190",    "score": 92, "controls": 18, "passing": 17},
                {"name": "PCI DSS",            "score": 88, "controls": 24, "passing": 21},
                {"name": "HIPAA",              "score": 95, "controls": 20, "passing": 19},
                {"name": "CIS Docker Bench",   "score": 84, "controls": 38, "passing": 32},
                {"name": "SOC 2",              "score": 91, "controls": 15, "passing": 14},
                {"name": "ISO 27001",          "score": 78, "controls": 30, "passing": 23},
            ],
        }

    def acs_system_health(self):
        return {
            "central": {"status": "Healthy", "version": "4.11.0", "db": "Connected", "uptime": "12d 4h"},
            "securedClusters": [
                {"name": "prod-cluster-delhi",    "status": "Healthy",  "sensors": 7, "collectors": 7},
                {"name": "prod-cluster-mumbai",   "status": "Healthy",  "sensors": 7, "collectors": 7},
                {"name": "dev-cluster-hyderabad", "status": "Degraded", "sensors": 3, "collectors": 2},
            ],
            "integrations": [
                {"name": "Red Hat Registry",   "type": "Image Registry",  "status": "Healthy"},
                {"name": "PagerDuty",          "type": "Alert Notifier",  "status": "Healthy"},
                {"name": "Jira SBI",           "type": "Ticket System",   "status": "Healthy"},
                {"name": "SonarQube",          "type": "Build Notifier",  "status": "Degraded"},
            ],
        }

    def acs_dashboard(self):
        return {
            "version": "4.11.0",
            "totalViolations": 12,
            "criticalViolations": 2,
            "highViolations": 4,
            "mediumViolations": 6,
            "totalImages": 48,
            "imagesCritical": 3,
            "activePolicies": 84,
            "deployments": 142,
            "clustersSecured": 3,
            "byGroup": [
                {"group": "Security Best Practices", "critical": 1, "high": 3, "medium": 4, "low": 0},
                {"group": "Privileges",              "critical": 0, "high": 2, "medium": 2, "low": 1},
                {"group": "Vulnerability Mgmt",      "critical": 1, "high": 1, "medium": 0, "low": 0},
                {"group": "DevOps Best Practices",   "critical": 0, "high": 0, "medium": 3, "low": 5},
                {"group": "Network",                 "critical": 0, "high": 1, "medium": 1, "low": 0},
            ],
            "recentViolations": [
                {"policy": "Privileged Container",    "severity": "Critical", "deployment": "sbi-auth",     "namespace": "sbi-banking-prod",  "time": "10m ago"},
                {"policy": "Log4Shell CVE-2021-44228","severity": "Critical", "deployment": "sbi-payments", "namespace": "sbi-payments",      "time": "1h ago"},
                {"policy": "Exposed Secrets in Env",  "severity": "High",    "deployment": "sbi-card-gw",  "namespace": "sbi-card-gateway",  "time": "32m ago"},
                {"policy": "Latest Image Tag",         "severity": "Medium",  "deployment": "batch-runner", "namespace": "sbi-batch",         "time": "2h ago"},
            ],
        }

    def acs_risk(self):
        return [
            {"deployment": "sbi-auth-service",       "namespace": "sbi-banking-prod", "cluster": "prod-cluster-delhi",  "riskScore": 7.8, "indicators": ["Privileged mode", "Root user", "Exposed secrets"], "priority": "Critical"},
            {"deployment": "sbi-payment-processor",  "namespace": "sbi-payments",     "cluster": "prod-cluster-delhi",  "riskScore": 7.2, "indicators": ["Log4j vuln", "Network exposure"], "priority": "Critical"},
            {"deployment": "sbi-card-gateway",       "namespace": "sbi-card-gateway", "cluster": "prod-cluster-mumbai", "riskScore": 5.9, "indicators": ["Exposed secrets", "Latest tag"], "priority": "High"},
            {"deployment": "redis-session",          "namespace": "sbi-banking-prod", "cluster": "prod-cluster-delhi",  "riskScore": 4.1, "indicators": ["No resource limits"], "priority": "High"},
            {"deployment": "batch-report-runner",    "namespace": "sbi-batch",        "cluster": "prod-cluster-mumbai", "riskScore": 2.8, "indicators": ["Latest image tag"], "priority": "Medium"},
            {"deployment": "nginx-ingress",          "namespace": "sbi-ingress",      "cluster": "prod-cluster-delhi",  "riskScore": 2.2, "indicators": ["Port 80 exposed"], "priority": "Medium"},
            {"deployment": "sbi-kyc-worker",         "namespace": "sbi-kyc",          "cluster": "prod-cluster-mumbai", "riskScore": 1.5, "indicators": [], "priority": "Low"},
            {"deployment": "prometheus-agent",       "namespace": "monitoring",        "cluster": "prod-cluster-delhi",  "riskScore": 1.1, "indicators": [], "priority": "Low"},
        ]

    def acs_network_policies(self):
        return {
            "nodes": [
                {"id": "sbi-gateway",    "label": "sbi-gateway",    "x": 70,  "y": 130, "namespace": "sbi-ingress"},
                {"id": "banking-api",    "label": "banking-api",    "x": 200, "y": 60,  "namespace": "sbi-banking-prod"},
                {"id": "payment-proc",   "label": "payment-proc",   "x": 330, "y": 60,  "namespace": "sbi-payments"},
                {"id": "database",       "label": "postgres",       "x": 380, "y": 190, "namespace": "sbi-data"},
                {"id": "redis",          "label": "redis",          "x": 200, "y": 210, "namespace": "sbi-banking-prod"},
                {"id": "ext-load-bal",   "label": "external-lb",   "x": 70,  "y": 30,  "namespace": "internet"},
            ],
            "edges": [
                {"from": "ext-load-bal", "to": "sbi-gateway",   "policy": "allowed",  "port": "443"},
                {"from": "sbi-gateway",  "to": "banking-api",   "policy": "allowed",  "port": "8080"},
                {"from": "sbi-gateway",  "to": "payment-proc",  "policy": "allowed",  "port": "8080"},
                {"from": "banking-api",  "to": "database",      "policy": "allowed",  "port": "5432"},
                {"from": "banking-api",  "to": "redis",         "policy": "allowed",  "port": "6379"},
                {"from": "sbi-gateway",  "to": "database",      "policy": "blocked",  "port": "5432"},
                {"from": "payment-proc", "to": "redis",         "policy": "blocked",  "port": "6379"},
            ],
            "networkPolicies": [
                {"name": "deny-all-ingress",      "namespace": "sbi-banking-prod", "podSelector": "{}",               "type": "Ingress", "action": "Deny"},
                {"name": "allow-api-to-db",       "namespace": "sbi-data",         "podSelector": "app=postgres",     "type": "Ingress", "action": "Allow"},
                {"name": "allow-ingress-gateway", "namespace": "sbi-ingress",      "podSelector": "app=gateway",      "type": "Ingress", "action": "Allow"},
                {"name": "deny-cross-ns",         "namespace": "sbi-payments",     "podSelector": "{}",               "type": "Egress",  "action": "Deny"},
                {"name": "allow-monitoring",      "namespace": "monitoring",        "podSelector": "app=prometheus",   "type": "Egress",  "action": "Allow"},
            ],
            "listeningEndpoints": [
                {"deployment": "sbi-gateway",       "namespace": "sbi-ingress",      "port": 443,  "protocol": "TCP", "process": "nginx"},
                {"deployment": "banking-api",       "namespace": "sbi-banking-prod", "port": 8080, "protocol": "TCP", "process": "java"},
                {"deployment": "payment-proc",      "namespace": "sbi-payments",     "port": 8080, "protocol": "TCP", "process": "java"},
                {"deployment": "postgres",          "namespace": "sbi-data",         "port": 5432, "protocol": "TCP", "process": "postgres"},
                {"deployment": "redis-session",     "namespace": "sbi-banking-prod", "port": 6379, "protocol": "TCP", "process": "redis-server"},
            ],
        }

    def acs_workload_cves(self):
        return [
            {"image": "sbi-banking-core:v3.2.1",    "cve": "CVE-2021-44228", "cvss": 10.0, "component": "log4j-core:2.14.1",     "fixedIn": "2.17.1",    "severity": "Critical", "deployment": "banking-api",     "namespace": "sbi-banking-prod"},
            {"image": "sbi-banking-core:v3.2.1",    "cve": "CVE-2022-42003", "cvss": 7.5,  "component": "jackson-databind:2.12", "fixedIn": "2.14.0",    "severity": "High",     "deployment": "banking-api",     "namespace": "sbi-banking-prod"},
            {"image": "sbi-card-gateway:v2.0.0",    "cve": "CVE-2022-22965", "cvss": 9.8,  "component": "spring-webmvc:5.3.14",  "fixedIn": "5.3.18",    "severity": "Critical", "deployment": "card-gateway",    "namespace": "sbi-card-gateway"},
            {"image": "sbi-auth-service:v1.8.3",    "cve": "CVE-2022-0778",  "cvss": 7.5,  "component": "openssl:1.1.1k",        "fixedIn": "1.1.1n",    "severity": "High",     "deployment": "auth-service",    "namespace": "sbi-banking-prod"},
            {"image": "redis:6.2-alpine",            "cve": "CVE-2022-24735", "cvss": 3.3,  "component": "redis:6.2.6",           "fixedIn": "6.2.7",     "severity": "Low",      "deployment": "redis-session",   "namespace": "sbi-banking-prod"},
            {"image": "sbi-payment-processor:v4.1", "cve": "CVE-2021-44228", "cvss": 10.0, "component": "log4j-core:2.14.1",     "fixedIn": "2.17.1",    "severity": "Critical", "deployment": "payment-proc",    "namespace": "sbi-payments"},
        ]

    def acs_platform_cves(self):
        return [
            {"cve": "CVE-2024-45496", "cvss": 9.9, "component": "openshift-apiserver",   "fixedIn": "4.16.20",  "severity": "Critical", "affectedClusters": 3, "description": "Privilege escalation via build API"},
            {"cve": "CVE-2024-6387",  "cvss": 8.1, "component": "openssh",               "fixedIn": "9.8p1",    "severity": "High",     "affectedClusters": 3, "description": "Remote code execution in sshd (regreSSHion)"},
            {"cve": "CVE-2024-38428", "cvss": 7.5, "component": "wget",                  "fixedIn": "1.21.4-2", "severity": "High",     "affectedClusters": 2, "description": "URL credential leak"},
            {"cve": "CVE-2024-3651",  "cvss": 6.5, "component": "python-idna",           "fixedIn": "3.7",      "severity": "Medium",   "affectedClusters": 3, "description": "DoS via quadratic complexity"},
            {"cve": "CVE-2024-1086",  "cvss": 7.8, "component": "kernel-netfilter",      "fixedIn": "5.15.149", "severity": "High",     "affectedClusters": 1, "description": "Use-after-free in netfilter"},
        ]

    def acs_node_cves(self):
        return [
            {"cve": "CVE-2024-1086",  "cvss": 7.8, "component": "kernel",       "fixedIn": "5.15.149-rhel9", "severity": "High",     "affectedNodes": 6,  "operatingSystem": "RHCOS 9.4"},
            {"cve": "CVE-2024-6387",  "cvss": 8.1, "component": "openssh",      "fixedIn": "9.8p1-rhel9",    "severity": "High",     "affectedNodes": 6,  "operatingSystem": "RHCOS 9.4"},
            {"cve": "CVE-2024-4032",  "cvss": 3.7, "component": "python3",      "fixedIn": "3.11.9",         "severity": "Low",      "affectedNodes": 3,  "operatingSystem": "RHCOS 9.4"},
            {"cve": "CVE-2024-28182", "cvss": 5.3, "component": "nghttp2",      "fixedIn": "1.59.0",         "severity": "Medium",   "affectedNodes": 6,  "operatingSystem": "RHCOS 9.4"},
        ]

    def acs_config(self):
        return {
            "namespaces": [
                {"name": "sbi-banking-prod",  "cluster": "prod-cluster-delhi",  "deployments": 8,  "secrets": 12, "serviceAccounts": 6, "networkPolicies": 4},
                {"name": "sbi-payments",      "cluster": "prod-cluster-delhi",  "deployments": 5,  "secrets": 8,  "serviceAccounts": 3, "networkPolicies": 3},
                {"name": "sbi-card-gateway",  "cluster": "prod-cluster-mumbai", "deployments": 3,  "secrets": 5,  "serviceAccounts": 2, "networkPolicies": 2},
                {"name": "sbi-kyc",           "cluster": "prod-cluster-mumbai", "deployments": 4,  "secrets": 6,  "serviceAccounts": 3, "networkPolicies": 2},
                {"name": "monitoring",        "cluster": "prod-cluster-delhi",  "deployments": 12, "secrets": 4,  "serviceAccounts": 8, "networkPolicies": 1},
                {"name": "openshift-etcd",    "cluster": "prod-cluster-delhi",  "deployments": 1,  "secrets": 18, "serviceAccounts": 1, "networkPolicies": 0},
            ],
            "secrets": [
                {"name": "sbi-db-credentials",    "namespace": "sbi-banking-prod", "type": "Opaque",               "age": "45d", "cluster": "prod-cluster-delhi",  "risk": "High"},
                {"name": "sbi-api-key",            "namespace": "sbi-banking-prod", "type": "Opaque",               "age": "12d", "cluster": "prod-cluster-delhi",  "risk": "Critical"},
                {"name": "registry-pull-secret",   "namespace": "default",          "type": "kubernetes.io/dockerconfigjson", "age": "180d", "cluster": "prod-cluster-delhi", "risk": "Medium"},
                {"name": "tls-ingress-cert",       "namespace": "sbi-ingress",      "type": "kubernetes.io/tls",    "age": "90d", "cluster": "prod-cluster-delhi",  "risk": "Low"},
                {"name": "payment-gateway-key",    "namespace": "sbi-payments",     "type": "Opaque",               "age": "7d",  "cluster": "prod-cluster-mumbai", "risk": "High"},
                {"name": "kyc-provider-token",     "namespace": "sbi-kyc",          "type": "Opaque",               "age": "30d", "cluster": "prod-cluster-mumbai", "risk": "Medium"},
            ],
            "serviceAccounts": [
                {"name": "sbi-banking-sa",   "namespace": "sbi-banking-prod", "cluster": "prod-cluster-delhi",  "roles": 2, "clusterRoles": 0, "automountToken": True,  "risk": "High"},
                {"name": "payment-sa",       "namespace": "sbi-payments",     "cluster": "prod-cluster-delhi",  "roles": 1, "clusterRoles": 0, "automountToken": True,  "risk": "Medium"},
                {"name": "monitoring-sa",    "namespace": "monitoring",        "cluster": "prod-cluster-delhi",  "roles": 0, "clusterRoles": 2, "automountToken": True,  "risk": "High"},
                {"name": "default",          "namespace": "sbi-kyc",          "cluster": "prod-cluster-mumbai", "roles": 0, "clusterRoles": 0, "automountToken": False, "risk": "Low"},
            ],
            "subjects": [
                {"name": "sbi-admin",       "type": "User",           "cluster": "prod-cluster-delhi",  "clusterAdmin": True,  "namespaceAccess": "all"},
                {"name": "sbi-devops",      "type": "Group",          "cluster": "prod-cluster-delhi",  "clusterAdmin": False, "namespaceAccess": "sbi-banking-prod, sbi-payments"},
                {"name": "system:masters",  "type": "Group",          "cluster": "prod-cluster-delhi",  "clusterAdmin": True,  "namespaceAccess": "all"},
                {"name": "pipeline-sa",     "type": "ServiceAccount", "cluster": "prod-cluster-mumbai", "clusterAdmin": False, "namespaceAccess": "sbi-card-gateway"},
            ],
        }

    def acs_rbac(self):
        return {
            "roles": [
                {"name": "Admin",          "type": "System", "permissionSet": "Admin",          "accessScope": "Unrestricted", "users": 2},
                {"name": "Analyst",        "type": "System", "permissionSet": "Analyst",        "accessScope": "Unrestricted", "users": 5},
                {"name": "Continuous Integration","type": "System", "permissionSet": "Continuous Integration","accessScope": "Unrestricted", "users": 1},
                {"name": "Scope Manager",  "type": "System", "permissionSet": "Scope Manager",  "accessScope": "Unrestricted", "users": 0},
                {"name": "Sensor Creator", "type": "System", "permissionSet": "Sensor Creator", "accessScope": "Unrestricted", "users": 0},
                {"name": "SBI-Dev-Role",   "type": "Custom", "permissionSet": "Read-Only",      "accessScope": "sbi-namespaces", "users": 8},
                {"name": "SBI-Ops-Role",   "type": "Custom", "permissionSet": "Analyst",        "accessScope": "prod-clusters", "users": 4},
            ],
            "permissionSets": [
                {"name": "Admin",                   "description": "Full access to all resources", "resources": 42},
                {"name": "Analyst",                 "description": "Read access + vulnerability management", "resources": 28},
                {"name": "Continuous Integration",  "description": "Image scan + build integration", "resources": 8},
                {"name": "Scope Manager",           "description": "Manage access scopes only", "resources": 3},
                {"name": "Read-Only",               "description": "Read-only access to all resources", "resources": 42},
            ],
            "authProviders": [
                {"name": "Local Credentials", "type": "basic",  "enabled": True,  "groups": 0},
                {"name": "SBI-LDAP",          "type": "ldap",   "enabled": True,  "groups": 3},
                {"name": "RH SSO",            "type": "oidc",   "enabled": False, "groups": 0},
            ],
            "accessScopes": [
                {"name": "Unrestricted", "description": "All clusters and namespaces", "clusters": 3, "namespaces": "all"},
                {"name": "prod-clusters", "description": "Production clusters only",  "clusters": 2, "namespaces": "all"},
                {"name": "sbi-namespaces","description": "SBI application namespaces","clusters": 3, "namespaces": "sbi-*"},
            ],
        }

    def acs_integrations(self):
        return {
            "imageIntegrations": [
                {"name": "Red Hat Registry",         "type": "redhat",        "endpoint": "registry.access.redhat.com",          "status": "Healthy",  "autoscan": True},
                {"name": "Quay SBI Internal",        "type": "quay",          "endpoint": "quay.sbi.internal",                   "status": "Healthy",  "autoscan": True},
                {"name": "Docker Hub",               "type": "dockerhub",     "endpoint": "registry-1.docker.io",                "status": "Degraded", "autoscan": False},
                {"name": "StackRox Scanner",         "type": "clairify",      "endpoint": "central.stackrox.svc:8080",           "status": "Healthy",  "autoscan": True},
            ],
            "notifiers": [
                {"name": "PagerDuty-SBI-Prod",  "type": "pagerduty",     "endpoint": "events.pagerduty.com",  "status": "Healthy"},
                {"name": "Jira-SBI-Security",   "type": "jira",          "endpoint": "sbi.atlassian.net",     "status": "Healthy"},
                {"name": "Slack-SecOps",        "type": "slack",         "endpoint": "hooks.slack.com",       "status": "Healthy"},
                {"name": "Email-CISO",          "type": "email",         "endpoint": "smtp.sbi.co.in",        "status": "Degraded"},
            ],
            "backupIntegrations": [
                {"name": "S3-Backup-Primary",   "type": "s3",     "endpoint": "s3.ap-south-1.amazonaws.com", "status": "Healthy",  "lastBackup": "2026-06-12T03:00Z"},
                {"name": "GCS-Backup-DR",       "type": "gcs",    "endpoint": "storage.googleapis.com",      "status": "Healthy",  "lastBackup": "2026-06-12T03:10Z"},
            ],
            "signatureIntegrations": [
                {"name": "cosign-sbi-prod",  "cosign": True,  "keys": 2, "status": "Healthy"},
            ],
        }

    def acs_exceptions(self):
        return [
            {"id": "exc-001", "cve": "CVE-2021-44228", "status": "Pending",  "type": "Deferral",      "requestor": "sbi-dev@sbi.co.in",  "expires": "2026-07-01", "scope": "sbi-banking-prod", "comment": "Vendor patch in progress"},
            {"id": "exc-002", "cve": "CVE-2022-0778",  "status": "Approved", "type": "False Positive","requestor": "sbi-sec@sbi.co.in",   "expires": "N/A",        "scope": "sbi-auth-service", "comment": "Library not used in affected code path"},
            {"id": "exc-003", "cve": "CVE-2024-45496", "status": "Denied",   "type": "Deferral",      "requestor": "ops@sbi.co.in",       "expires": "2026-06-30", "scope": "all",              "comment": "Critical — must patch"},
            {"id": "exc-004", "cve": "CVE-2024-6387",  "status": "Pending",  "type": "Deferral",      "requestor": "infra@sbi.co.in",     "expires": "2026-06-25", "scope": "prod-cluster-*",   "comment": "SSH not exposed externally"},
        ]

    def acs_collections(self):
        return [
            {"name": "SBI Production Workloads", "description": "All SBI production namespaces", "deployments": 16, "namespaces": ["sbi-banking-prod","sbi-payments","sbi-card-gateway"], "inUse": 3},
            {"name": "SBI Dev Workloads",        "description": "Development and staging",        "deployments": 8,  "namespaces": ["sbi-dev","sbi-staging"],                              "inUse": 1},
            {"name": "Monitoring Stack",         "description": "Observability infrastructure",   "deployments": 12, "namespaces": ["monitoring","openshift-monitoring","openshift-logging"],"inUse": 2},
            {"name": "All Clusters",             "description": "Every cluster, every namespace", "deployments": 142,"namespaces": ["*"],                                                    "inUse": 5},
        ]

    # ============================================================ OCP Components Hub
    def ocp_components(self):
        """All OCP platform components organized by category."""
        return [
            # ── Control Plane ──
            {"id":"kube-apiserver","name":"kube-apiserver","display":"Kubernetes API Server","category":"Control Plane","namespace":"openshift-kube-apiserver","version":"1.29.4","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"The core API server that exposes the Kubernetes API. All cluster communication goes through the API server."},
            {"id":"openshift-apiserver","name":"openshift-apiserver","display":"OpenShift API Server","category":"Control Plane","namespace":"openshift-apiserver","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"Extends the Kubernetes API with OpenShift-specific resources: Routes, BuildConfigs, ImageStreams, Projects, OAuth."},
            {"id":"openshift-oauth-apiserver","name":"openshift-oauth-apiserver","display":"OAuth API Server","category":"Control Plane","namespace":"openshift-oauth-apiserver","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"2/2","description":"Manages OAuth tokens and user authentication. Handles token creation, validation and expiry for the OAuth flow."},
            {"id":"kube-controller-manager","name":"kube-controller-manager","display":"Kube Controller Manager","category":"Control Plane","namespace":"openshift-kube-controller-manager","version":"1.29.4","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"Runs core Kubernetes controllers: Node, ReplicaSet, Deployment, Job, Namespace, ServiceAccount, and ResourceQuota controllers."},
            {"id":"openshift-controller-manager","name":"openshift-controller-manager","display":"OpenShift Controller Manager","category":"Control Plane","namespace":"openshift-controller-manager","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"Runs OpenShift-specific controllers for Builds, DeploymentConfigs, ImageStreams and namespace lifecycle."},
            {"id":"kube-scheduler","name":"kube-scheduler","display":"Kubernetes Scheduler","category":"Control Plane","namespace":"openshift-kube-scheduler","version":"1.29.4","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"Assigns pods to nodes based on resource requirements, affinity/anti-affinity rules, taints/tolerations, and policies."},
            {"id":"cluster-version-operator","name":"cluster-version-operator","display":"Cluster Version Operator","category":"Control Plane","namespace":"openshift-cluster-version","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages OpenShift platform updates. Downloads, validates, and applies new cluster versions. Controls the upgrade graph."},
            {"id":"cloud-credential-operator","name":"cloud-credential-operator","display":"Cloud Credential Operator","category":"Control Plane","namespace":"openshift-cloud-credential-operator","version":"0.14.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages cloud provider credentials for cluster components using CredentialsRequest objects. Supports STS/Workload Identity."},
            # ── Networking ──
            {"id":"ovn-kubernetes","name":"ovn-kubernetes","display":"OVN-Kubernetes (CNI)","category":"Networking","namespace":"openshift-ovn-kubernetes","version":"24.03.1","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"7/7","description":"The default CNI plugin. Uses Open Virtual Network (OVN) for pod networking, NetworkPolicy enforcement, and east-west traffic. Replaces SDN as the default since OCP 4.12."},
            {"id":"cluster-network-operator","name":"cluster-network-operator","display":"Cluster Network Operator","category":"Networking","namespace":"openshift-network-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the cluster network configuration, CNI plugin lifecycle, and network operator reconciliation loop."},
            {"id":"multus","name":"multus","display":"Multus CNI","category":"Networking","namespace":"openshift-multus","version":"4.1.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"7/7","description":"Meta CNI plugin that enables attaching multiple network interfaces to pods. Required for SR-IOV, macvlan, ipvlan and DPDK workloads."},
            {"id":"dns-operator","name":"dns-operator","display":"DNS Operator (CoreDNS)","category":"Networking","namespace":"openshift-dns-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages CoreDNS deployment for in-cluster DNS. Provides service discovery and configures upstream forwarding for external DNS queries."},
            {"id":"ingress-operator","name":"ingress-operator","display":"Ingress Operator (HAProxy)","category":"Networking","namespace":"openshift-ingress-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages IngressController resources which deploy HAProxy pods. Handles Route termination (edge, passthrough, re-encrypt) and load balancing."},
            {"id":"service-ca","name":"service-ca","display":"Service CA Operator","category":"Networking","namespace":"openshift-service-ca-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Issues signed TLS certificates for services via the service.beta.openshift.io/serving-cert-secret-name annotation. Auto-rotates before expiry."},
            {"id":"cluster-proxy-operator","name":"cluster-proxy-operator","display":"Cluster Proxy Operator","category":"Networking","namespace":"openshift-cluster-proxy-operator","version":"0.1.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Configures and manages the cluster-wide HTTP proxy settings, injecting proxy environment variables into Pods and Operators."},
            {"id":"whereabouts","name":"whereabouts","display":"Whereabouts IPAM","category":"Networking","namespace":"openshift-multus","version":"0.7.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"7/7","description":"Cluster-wide IPAM plugin for Multus. Manages IP address allocation across multiple nodes for secondary network interfaces."},
            # ── Storage ──
            {"id":"csi-driver","name":"csi-driver","display":"CSI Node Driver (vSphere)","category":"Storage","namespace":"openshift-cluster-csi-drivers","version":"1.7.1","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"7/7","description":"Container Storage Interface node plugin for VMware vSphere. Handles volume attachment, mount, and block device provisioning for PVCs."},
            {"id":"cluster-storage-operator","name":"cluster-storage-operator","display":"Cluster Storage Operator","category":"Storage","namespace":"openshift-cluster-storage-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the default StorageClass and CSI driver operators. Ensures storage providers are properly installed and configured."},
            {"id":"local-storage-operator","name":"local-storage-operator","display":"Local Storage Operator","category":"Storage","namespace":"openshift-local-storage","version":"4.16.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Provisions local PersistentVolumes backed by local disks or directories on nodes. Used for etcd, ODF, and high-performance storage needs."},
            {"id":"ocs-operator","name":"ocs-operator","display":"ODF / OCS Operator","category":"Storage","namespace":"openshift-storage","version":"4.16.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Deploys and manages OpenShift Data Foundation (Ceph). Provides block, file, and object storage services backed by a distributed Ceph cluster."},
            {"id":"pv-binder","name":"pv-binder","display":"PV Binder Controller","category":"Storage","namespace":"openshift-kube-controller-manager","version":"1.29.4","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Binds PersistentVolumeClaims to matching PersistentVolumes. Part of kube-controller-manager, handles the PVC/PV lifecycle."},
            # ── Container Runtime ──
            {"id":"crio","name":"crio","display":"CRI-O Container Runtime","category":"Runtime","namespace":"node-wide","version":"1.29.2","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"7/7","description":"The OCI-compliant container runtime interface for Kubernetes. Manages the full container lifecycle: pull → create → start → stop → remove using runc/crun."},
            {"id":"kubelet","name":"kubelet","display":"kubelet","category":"Runtime","namespace":"node-wide","version":"1.29.4","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"7/7","description":"The primary node agent. Watches PodSpecs via the API server and ensures containers are running and healthy. Reports node status and enforces resource limits."},
            {"id":"node-tuning-operator","name":"node-tuning-operator","display":"Node Tuning Operator","category":"Runtime","namespace":"openshift-cluster-node-tuning-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Applies kernel tuning profiles (TuneD) to nodes. Manages sysctl parameters, CPU frequency scaling, and NUMA topology for performance-critical workloads."},
            {"id":"crun","name":"crun","display":"crun OCI Runtime","category":"Runtime","namespace":"node-wide","version":"1.14.1","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"7/7","description":"Low-level OCI runtime written in C. Used by CRI-O as the default container execution engine. Faster startup than runc."},
            # ── Node Management ──
            {"id":"machine-config-operator","name":"machine-config-operator","display":"Machine Config Operator","category":"Node Mgmt","namespace":"openshift-machine-config-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages low-level OS and kubelet configuration through MachineConfig objects. Applies config via ignition files, handles node drain and reboot for changes."},
            {"id":"machine-api-operator","name":"machine-api-operator","display":"Machine API Operator","category":"Node Mgmt","namespace":"openshift-machine-api","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Implements the Cluster Machine API for automated node provisioning. Manages Machine and MachineSet resources for scaling and node lifecycle."},
            {"id":"cluster-autoscaler-operator","name":"cluster-autoscaler-operator","display":"Cluster Autoscaler Operator","category":"Node Mgmt","namespace":"openshift-machine-api","version":"1.2.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the Cluster Autoscaler which scales node pools up/down based on pending pod resource requirements."},
            {"id":"node-feature-discovery","name":"node-feature-discovery","display":"Node Feature Discovery","category":"Node Mgmt","namespace":"openshift-nfd","version":"4.16.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Detects hardware features (CPU flags, GPU, NUMA, accelerators) and labels nodes with feature keys for intelligent workload scheduling."},
            {"id":"performance-addon-operator","name":"performance-addon-operator","display":"Performance Profile Controller","category":"Node Mgmt","namespace":"openshift-cluster-node-tuning-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Configures nodes for latency-sensitive workloads: CPU pinning, huge pages, IRQ balancing, NUMA topology awareness for real-time/telco workloads."},
            {"id":"cluster-baremetal-operator","name":"cluster-baremetal-operator","display":"Baremetal Operator","category":"Node Mgmt","namespace":"openshift-machine-api","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages BareMetalHost resources using Ironic. Handles bare-metal server provisioning, IPMI/Redfish discovery, and OS deployment for IPI installs."},
            # ── Monitoring ──
            {"id":"cluster-monitoring-operator","name":"cluster-monitoring-operator","display":"Cluster Monitoring Operator","category":"Monitoring","namespace":"openshift-monitoring","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the full OCP monitoring stack: Prometheus, Alertmanager, Thanos, Grafana, and related scrape configs. Enforces the monitoring configuration."},
            {"id":"prometheus-operator","name":"prometheus-operator","display":"Prometheus Operator","category":"Monitoring","namespace":"openshift-monitoring","version":"0.75.1","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Simplifies Prometheus deployment and management via PrometheusRule, ServiceMonitor, PodMonitor, and Alertmanager CRDs."},
            {"id":"prometheus","name":"prometheus","display":"Prometheus k8s","category":"Monitoring","namespace":"openshift-monitoring","version":"2.52.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"2/2","description":"Core metrics collection and storage. Scrapes all cluster and workload metrics, evaluates alert rules, and federates to Thanos for long-term storage."},
            {"id":"alertmanager","name":"alertmanager","display":"Alertmanager","category":"Monitoring","namespace":"openshift-monitoring","version":"0.27.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"Handles Prometheus alerts: deduplication, grouping, silencing, inhibition, and routing to PagerDuty/email/Slack/webhook receivers."},
            {"id":"thanos-querier","name":"thanos-querier","display":"Thanos Querier","category":"Monitoring","namespace":"openshift-monitoring","version":"0.35.1","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"2/2","description":"Fan-out query layer across multiple Prometheus instances. Deduplicates metrics and provides a single query endpoint for multi-cluster federation."},
            {"id":"thanos-ruler","name":"thanos-ruler","display":"Thanos Ruler","category":"Monitoring","namespace":"openshift-user-workload-monitoring","version":"0.35.1","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"2/2","description":"Evaluates recording rules and alerts against long-term Thanos storage. Used for user-workload monitoring rules that span the retention window."},
            {"id":"loki-operator","name":"loki-operator","display":"Loki Operator","category":"Monitoring","namespace":"openshift-operators-redhat","version":"5.9.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages LokiStack deployment for log aggregation. Integrates with OCP logging via ClusterLogForwarder and Vector/Fluentd collectors."},
            {"id":"cluster-logging-operator","name":"cluster-logging-operator","display":"Cluster Logging Operator","category":"Monitoring","namespace":"openshift-logging","version":"5.9.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the logging stack: Vector/Fluentd collectors, log forwarding rules, and integration with Loki, Elasticsearch, or external syslog destinations."},
            # ── Authentication ──
            {"id":"oauth-server","name":"oauth-server","display":"OAuth Server","category":"Auth","namespace":"openshift-authentication","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"2/2","description":"Implements the OpenShift OAuth 2.0 flow for user authentication. Integrates with LDAP, HTPasswd, GitHub, GitLab, and OIDC identity providers."},
            {"id":"authentication-operator","name":"authentication-operator","display":"Authentication Operator","category":"Auth","namespace":"openshift-authentication-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the OAuth server deployment, OAuth client configuration, and authentication integration with the API server."},
            {"id":"oauth-apiserver","name":"oauth-apiserver","display":"OAuth API Server","category":"Auth","namespace":"openshift-oauth-apiserver","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"Aggregated API server that serves oauth.openshift.io API group: OAuthClients, OAuthAccessTokens, OAuthAuthorizeTokens."},
            # ── Image & Registry ──
            {"id":"image-registry","name":"image-registry","display":"Image Registry Operator","category":"Image","namespace":"openshift-image-registry","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the integrated container image registry. Stores built images and ImageStream references. Supports S3, PVC, Azure Blob, and GCS backends."},
            {"id":"samples-operator","name":"samples-operator","display":"Cluster Samples Operator","category":"Image","namespace":"openshift-cluster-samples-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the Red Hat sample ImageStreams and Templates in the openshift namespace. Controls whether samples are Managed, Removed, or Unmanaged."},
            {"id":"cluster-image-pruner","name":"cluster-image-pruner","display":"Image Pruner","category":"Image","namespace":"openshift-image-registry","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Periodically removes old, unused, and orphaned images from the registry to manage storage. Configurable retention period and thresholds."},
            # ── Console & UI ──
            {"id":"console-operator","name":"console-operator","display":"Console Operator","category":"Console","namespace":"openshift-console-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the OpenShift Web Console deployment, route, branding configuration, plugins, and console customizations."},
            {"id":"openshift-console","name":"openshift-console","display":"OpenShift Web Console","category":"Console","namespace":"openshift-console","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"2/2","description":"The OpenShift web UI. Provides cluster administration, workload management, log viewing, metrics, and developer perspective for application development."},
            # ── Build & CI/CD ──
            {"id":"openshift-builds","name":"openshift-builds","display":"OpenShift Builds (Tekton)","category":"CI/CD","namespace":"openshift-builds","version":"1.1.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages S2I and Dockerfile-based container image builds. Integrates with Tekton Pipelines for modern pipeline-based CI workflows."},
            {"id":"gitops-operator","name":"gitops-operator","display":"GitOps Operator (ArgoCD)","category":"CI/CD","namespace":"openshift-gitops-operator","version":"1.12.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages ArgoCD instances for GitOps continuous delivery. Syncs Kubernetes manifests from Git repositories to clusters declaratively."},
            {"id":"pipeline-operator","name":"pipeline-operator","display":"Pipeline Operator (Tekton)","category":"CI/CD","namespace":"openshift-pipelines","version":"1.15.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages Tekton Pipelines and Triggers for Kubernetes-native CI/CD. Provides Tasks, Pipelines, PipelineRuns, and EventListeners."},
            # ── Security ──
            {"id":"cert-manager-operator","name":"cert-manager-operator","display":"cert-manager Operator","category":"Security","namespace":"cert-manager-operator","version":"1.13.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Automates certificate lifecycle management via Certificate, CertificateRequest, Issuer, and ClusterIssuer resources. Integrates with ACME, Vault, and Venafi."},
            {"id":"compliance-operator","name":"compliance-operator","display":"Compliance Operator","category":"Security","namespace":"openshift-compliance","version":"1.5.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Runs OpenSCAP compliance scans against nodes and API resources. Reports compliance status for CIS, NIST SP 800-53, PCI-DSS profiles."},
            {"id":"file-integrity-operator","name":"file-integrity-operator","display":"File Integrity Operator","category":"Security","namespace":"openshift-file-integrity","version":"1.3.3","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Monitors node filesystem integrity using AIDE. Detects unauthorized changes to critical system files and reports violations."},
            {"id":"security-profiles-operator","name":"security-profiles-operator","display":"Security Profiles Operator","category":"Security","namespace":"security-profiles-operator","version":"0.8.2","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages seccomp and SELinux profiles for pods via SeccompProfile and SelinuxProfile CRDs. Enforces pod-level syscall restrictions."},
            # ── Service Mesh ──
            {"id":"ossm-operator","name":"ossm-operator","display":"Service Mesh Operator (OSSM)","category":"Service Mesh","namespace":"openshift-operators","version":"2.5.2","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages OpenShift Service Mesh (Istio) deployment via ServiceMeshControlPlane CRD. Configures Envoy sidecar injection, mTLS, and traffic policies."},
            {"id":"kiali-operator","name":"kiali-operator","display":"Kiali Operator","category":"Service Mesh","namespace":"openshift-operators","version":"1.86.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages Kiali deployment for service mesh observability. Provides topology graph, traffic metrics, and Istio configuration validation."},
            {"id":"jaeger-operator","name":"jaeger-operator","display":"Jaeger Operator (Distributed Tracing)","category":"Service Mesh","namespace":"openshift-distributed-tracing","version":"1.57.0","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages Jaeger distributed tracing via Jaeger CRDs. Collects, stores, and queries distributed traces from Istio-instrumented services."},
            # ── etcd ──
            {"id":"etcd-operator","name":"etcd-operator","display":"etcd Cluster Operator","category":"etcd","namespace":"openshift-etcd-operator","version":"4.16.8","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"1/1","description":"Manages the etcd cluster lifecycle: quorum maintenance, backup triggering, member health monitoring, and defragmentation scheduling."},
            {"id":"etcd","name":"etcd","display":"etcd","category":"etcd","namespace":"openshift-etcd","version":"3.5.13","status":"Running","available":True,"progressing":False,"degraded":False,"replicas":"3/3","description":"Distributed key-value store that is the primary datastore for all cluster state. All API objects (Pods, ConfigMaps, Secrets, etc.) are persisted in etcd."},
        ]

    def ocp_component_detail(self, comp_id):
        """Detailed info for one OCP component."""
        comp_map = {c["id"]: c for c in self.ocp_components()}
        base = comp_map.get(comp_id, {"id": comp_id, "display": comp_id, "category": "Unknown", "status": "Unknown"})
        rng = __import__("random").Random(sum(ord(c) for c in comp_id))
        return {
            **base,
            "conditions": [
                {"type": "Available",    "status": "True" if base.get("available",    True)  else "False", "lastTransition": "2026-06-10T08:00:00Z", "reason": "AsExpected",       "message": f"{base.get('display','Component')} is available."},
                {"type": "Progressing",  "status": "True" if base.get("progressing",  False) else "False", "lastTransition": "2026-06-10T08:00:00Z", "reason": "AsExpected",       "message": "No progressing changes."},
                {"type": "Degraded",     "status": "True" if base.get("degraded",     False) else "False", "lastTransition": "2026-06-10T08:00:00Z", "reason": "AsExpected",       "message": "No degraded conditions."},
            ],
            "metrics": {
                "cpu":    round(rng.uniform(0.5, 12.0), 2),
                "memory": round(rng.uniform(50, 512), 1),
                "uptime": f"{rng.randint(5,30)}d {rng.randint(0,23)}h",
                "restarts": rng.randint(0, 3),
            },
            "relatedResources": [
                {"kind": "Deployment",    "name": f"{comp_id}-controller",    "namespace": base.get("namespace","openshift"), "replicas": base.get("replicas","1/1")},
                {"kind": "ServiceAccount","name": f"{comp_id}-sa",            "namespace": base.get("namespace","openshift"), "replicas": "—"},
                {"kind": "ConfigMap",     "name": f"{comp_id}-config",        "namespace": base.get("namespace","openshift"), "replicas": "—"},
                {"kind": "Service",       "name": f"{comp_id}-metrics",       "namespace": base.get("namespace","openshift"), "replicas": "—"},
            ],
        }

    def ocp_component_events(self, comp_id):
        """Recent events for a component."""
        now = __import__("datetime").datetime.now()
        rng = __import__("random").Random(sum(ord(c) for c in comp_id))
        templates = [
            ("Normal",  "Pulled",     f"Successfully pulled image for {comp_id}"),
            ("Normal",  "Started",    f"Started container {comp_id}"),
            ("Normal",  "Created",    f"Created container {comp_id}"),
            ("Normal",  "ScalingUp",  "Scaled up replica set"),
            ("Warning", "BackOff",    f"Back-off restarting failed container {comp_id}"),
            ("Normal",  "Scheduled",  f"Successfully assigned {comp_id} to worker-node-1"),
            ("Normal",  "Killing",    f"Stopping container {comp_id}"),
        ]
        events = []
        for i in range(8):
            t = templates[rng.randint(0, len(templates)-1)]
            ago_min = rng.randint(1, 180)
            events.append({"type": t[0], "reason": t[1], "message": t[2], "count": rng.randint(1, 5), "age": f"{ago_min}m ago"})
        return events

    def ocp_component_config(self, comp_id):
        """Config YAML snippet for a component (editable)."""
        configs = {
            "kube-apiserver":        "apiVersion: operator.openshift.io/v1\nkind: KubeAPIServer\nmetadata:\n  name: cluster\nspec:\n  logLevel: Normal\n  operatorLogLevel: Normal\n  unsupportedConfigOverrides: null",
            "kube-controller-manager":"apiVersion: operator.openshift.io/v1\nkind: KubeControllerManager\nmetadata:\n  name: cluster\nspec:\n  logLevel: Normal\n  operatorLogLevel: Normal",
            "kube-scheduler":        "apiVersion: operator.openshift.io/v1\nkind: KubeScheduler\nmetadata:\n  name: cluster\nspec:\n  logLevel: Normal\n  operatorLogLevel: Normal",
            "ovn-kubernetes":        "apiVersion: operator.openshift.io/v1\nkind: Network\nmetadata:\n  name: cluster\nspec:\n  defaultNetwork:\n    type: OVNKubernetes\n    ovnKubernetesConfig:\n      mtu: 1400\n      genevePort: 6081\n      policyAuditConfig:\n        destination: null\n        maxFileSize: 50\n        rateLimit: 20",
            "ingress-operator":      "apiVersion: operator.openshift.io/v1\nkind: IngressController\nmetadata:\n  name: default\n  namespace: openshift-ingress-operator\nspec:\n  replicas: 2\n  endpointPublishingStrategy:\n    type: LoadBalancerService\n  tuningOptions:\n    maxConnections: 50000\n    threadCount: 4",
            "cluster-monitoring-operator": "apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: cluster-monitoring-config\n  namespace: openshift-monitoring\ndata:\n  config.yaml: |\n    prometheusK8s:\n      retention: 15d\n      volumeClaimTemplate:\n        spec:\n          storageClassName: gp2\n          resources:\n            requests:\n              storage: 100Gi\n    alertmanagerMain:\n      enableUserAlertmanagerConfig: true",
            "machine-config-operator":"apiVersion: machineconfiguration.openshift.io/v1\nkind: MachineConfig\nmetadata:\n  name: 99-custom-kubelet\n  labels:\n    machineconfiguration.openshift.io/role: worker\nspec:\n  config:\n    ignition:\n      version: 3.4.0",
            "etcd":                  "apiVersion: operator.openshift.io/v1\nkind: Etcd\nmetadata:\n  name: cluster\nspec:\n  logLevel: Normal\n  operatorLogLevel: Normal\n  unsupportedConfigOverrides: null",
            "oauth-server":          "apiVersion: config.openshift.io/v1\nkind: OAuth\nmetadata:\n  name: cluster\nspec:\n  identityProviders:\n  - name: SBI-LDAP\n    mappingMethod: claim\n    type: LDAP\n    ldap:\n      attributes:\n        id: [dn]\n        preferredUsername: [uid]\n        name: [cn]\n        email: [mail]\n      insecure: false\n      url: ldaps://ldap.sbi.co.in/ou=users,dc=sbi,dc=co,dc=in",
        }
        default = f"apiVersion: operator.openshift.io/v1\nkind: {comp_id.replace('-',' ').title().replace(' ','')}\nmetadata:\n  name: cluster\nspec:\n  logLevel: Normal\n  managementState: Managed"
        return {"componentId": comp_id, "yaml": configs.get(comp_id, default), "editable": True}

    # ============================================================ platform telemetry (enhanced)
    def platform_telemetry(self, cluster="prod-cluster-delhi"):
        rng = random.Random(sum(ord(c) for c in cluster))
        now = datetime.now()
        pts = []
        for i in range(30):
            t = f"{(now.hour + (now.minute - 30 + i)//60) % 24:02d}:{(now.minute - 30 + i) % 60:02d}"
            cpu = round(rng.uniform(28, 68) + 4 * (i % 5), 1)
            pts.append({
                "time": t,
                "cpu":  cpu,
                "mem":  round(rng.uniform(52, 78), 1),
                "disk": round(rng.uniform(38, 58), 1),
                "net_in":  round(rng.uniform(80, 320), 1),
                "net_out": round(rng.uniform(40, 180), 1),
                "pods":    rng.randint(180, 240),
                "api_rps": round(rng.uniform(120, 480), 1),
            })
        latest = pts[-1]
        return {
            "cluster": cluster,
            "dataPoints": pts,
            "summary": {
                "cpu":      latest["cpu"],
                "mem":      latest["mem"],
                "disk":     latest["disk"],
                "net_in":   latest["net_in"],
                "net_out":  latest["net_out"],
                "pods":     latest["pods"],
                "api_rps":  latest["api_rps"],
                "nodes_ready": 7,
                "nodes_total": 7,
                "pvc_bound": 42,
                "pvc_total": 45,
                "etcd_db_gb": 122.4,
                "etcd_latency_ms": 1.8,
                "uptime_days": 42,
            },
        }

    def node_metrics(self, cluster="prod-cluster-delhi"):
        nodes = [
            {"name":"master-0","role":"master","cpu":38.2,"mem":61.4,"disk":42.1,"pods":28,"net_in":45.2,"net_out":21.4,"status":"Ready"},
            {"name":"master-1","role":"master","cpu":36.8,"mem":59.8,"disk":41.7,"pods":26,"net_in":42.1,"net_out":20.2,"status":"Ready"},
            {"name":"master-2","role":"master","cpu":40.1,"mem":63.2,"disk":43.5,"pods":30,"net_in":48.8,"net_out":22.9,"status":"Ready"},
            {"name":"worker-0","role":"worker","cpu":62.4,"mem":74.1,"disk":55.2,"pods":52,"net_in":112.4,"net_out":58.1,"status":"Ready"},
            {"name":"worker-1","role":"worker","cpu":58.8,"mem":71.9,"disk":53.8,"pods":48,"net_in":105.2,"net_out":54.3,"status":"Ready"},
            {"name":"worker-2","role":"worker","cpu":71.3,"mem":79.2,"disk":61.4,"pods":58,"net_in":128.8,"net_out":64.2,"status":"Ready"},
            {"name":"worker-3","role":"worker","cpu":45.6,"mem":65.8,"disk":48.9,"pods":44,"net_in":92.1,"net_out":48.7,"status":"Ready"},
        ]
        return nodes

    def namespace_metrics(self, cluster="prod-cluster-delhi"):
        return [
            {"name":"openshift-etcd",         "cpu":"2.8%","mem":"512 Mi","pods":5, "pvcs":3,"net":"12 MB/s","status":"ok"},
            {"name":"openshift-monitoring",    "cpu":"8.4%","mem":"4.2 Gi","pods":24,"pvcs":8,"net":"28 MB/s","status":"ok"},
            {"name":"openshift-logging",       "cpu":"4.1%","mem":"2.8 Gi","pods":12,"pvcs":5,"net":"18 MB/s","status":"ok"},
            {"name":"openshift-kube-apiserver","cpu":"6.2%","mem":"3.4 Gi","pods":6, "pvcs":0,"net":"42 MB/s","status":"ok"},
            {"name":"openshift-ingress",       "cpu":"1.4%","mem":"256 Mi","pods":2, "pvcs":0,"net":"88 MB/s","status":"ok"},
            {"name":"sbi-banking-prod",        "cpu":"18.4%","mem":"12.8 Gi","pods":48,"pvcs":12,"net":"112 MB/s","status":"ok"},
            {"name":"sbi-card-gateway",        "cpu":"9.2%","mem":"6.4 Gi","pods":22,"pvcs":6,"net":"58 MB/s","status":"warn"},
            {"name":"sbi-payments",            "cpu":"12.8%","mem":"8.2 Gi","pods":34,"pvcs":8,"net":"76 MB/s","status":"ok"},
            {"name":"openshift-storage",       "cpu":"5.6%","mem":"3.8 Gi","pods":18,"pvcs":24,"net":"22 MB/s","status":"ok"},
        ]

    def storage_metrics(self, cluster="prod-cluster-delhi"):
        return {
            "totalPV":       52,
            "boundPV":       48,
            "releasedPV":    3,
            "failedPV":      1,
            "totalCapacityGb": 12480,
            "usedCapacityGb":  7240,
            "storageClasses": [
                {"name":"gp2-csi",        "provisioner":"ebs.csi.aws.com",         "pvcs":28,"usedGb":4200,"totalGb":7680,"reclaimPolicy":"Delete"},
                {"name":"local-storage",  "provisioner":"kubernetes.io/no-provisioner","pvcs":12,"usedGb":2400,"totalGb":3200,"reclaimPolicy":"Retain"},
                {"name":"ocs-storagecluster-ceph-rbd","provisioner":"openshift-storage.rbd.csi.ceph.com","pvcs":8,"usedGb":640,"totalGb":1600,"reclaimPolicy":"Delete"},
            ],
            "etcd": {"db_gb":122.4,"quota_gb":8192,"fragmentation_pct":12.4,"last_defrag":"2026-06-11T02:00:00Z"},
            "topPVCsByUsage": [
                {"name":"prometheus-db-0","namespace":"openshift-monitoring","usedGb":82,"capacityGb":100},
                {"name":"loki-store-0",  "namespace":"openshift-logging",   "usedGb":640,"capacityGb":1000},
                {"name":"etcd-data-0",   "namespace":"openshift-etcd",      "usedGb":122,"capacityGb":400},
            ],
        }

    def network_metrics(self, cluster="prod-cluster-delhi"):
        return {
            "ingressRps":    842,
            "ingressLatencyMs": 12.4,
            "egressRps":     612,
            "dnsQps":        4820,
            "activePolicies": 34,
            "ovnNorthbound": {"status":"healthy","entries":1248},
            "ovnSouthbound": {"status":"healthy","entries":8420},
            "interfaces": [
                {"node":"master-0","iface":"ens192","rx_mbps":45.2,"tx_mbps":21.4,"drops":0,"errors":0},
                {"node":"master-1","iface":"ens192","rx_mbps":42.1,"tx_mbps":20.2,"drops":0,"errors":0},
                {"node":"worker-0","iface":"ens192","rx_mbps":112.4,"tx_mbps":58.1,"drops":2,"errors":0},
                {"node":"worker-1","iface":"ens192","rx_mbps":105.2,"tx_mbps":54.3,"drops":0,"errors":0},
            ],
        }

    # ============================================================ engine: OCM (fleet)
    def ocm_clusters(self):
        return [
            {
                "id": "prod-cluster-delhi", "name": "prod-cluster-delhi",
                "status": "Online", "version": "4.16.8", "hubAccepted": True,
                "creationTimestamp": "2025-01-10T08:00:00Z",
                "labels": {"vendor": "OpenShift", "region": "in-south-1", "env": "production", "tier": "gold"},
                "clusterClaims": [
                    {"name": "usage", "value": "prod"},
                    {"name": "platform.open-cluster-management.io", "value": "vSphere"},
                    {"name": "product.open-cluster-management.io", "value": "OpenShift"},
                ],
                "managedClusterClientConfigs": [{"url": "https://api.prod-delhi.sbi.co.in:6443"}],
                "capacity":    {"cpu": "38", "memory": "196Gi"},
                "allocatable": {"cpu": "34", "memory": "178Gi"},
                "conditions": [
                    {"type": "ManagedClusterConditionAvailable", "status": "True",  "reason": "ClusterAvailable", "message": "Cluster is available"},
                    {"type": "ManagedClusterJoined",             "status": "True",  "reason": "ClusterJoined",    "message": "Cluster has joined the hub"},
                    {"type": "HubAcceptedManagedCluster",        "status": "True",  "reason": "HubClusterAdminAccepted", "message": "Accepted by hub"},
                ],
            },
            {
                "id": "prod-cluster-mumbai", "name": "prod-cluster-mumbai",
                "status": "Online", "version": "4.16.8", "hubAccepted": True,
                "creationTimestamp": "2025-01-12T08:00:00Z",
                "labels": {"vendor": "OpenShift", "region": "in-west-1", "env": "production", "tier": "gold",
                           "feature.open-cluster-management.io/addon-managed-serviceaccount": "available",
                           "feature.open-cluster-management.io/addon-application-manager": "available"},
                "clusterClaims": [
                    {"name": "usage", "value": "dr"},
                    {"name": "platform.open-cluster-management.io", "value": "vSphere"},
                    {"name": "product.open-cluster-management.io", "value": "OpenShift"},
                ],
                "managedClusterClientConfigs": [{"url": "https://api.prod-mumbai.sbi.co.in:6443"}],
                "capacity":    {"cpu": "38", "memory": "196Gi"},
                "allocatable": {"cpu": "32", "memory": "172Gi"},
                "conditions": [
                    {"type": "ManagedClusterConditionAvailable", "status": "True",  "reason": "ClusterAvailable", "message": "Cluster is available"},
                    {"type": "ManagedClusterJoined",             "status": "True",  "reason": "ClusterJoined",    "message": "Cluster has joined the hub"},
                ],
            },
            {
                "id": "dev-cluster-hyderabad", "name": "dev-cluster-hyderabad",
                "status": "Online", "version": "4.17.3", "hubAccepted": True,
                "creationTimestamp": "2025-02-01T08:00:00Z",
                "labels": {"vendor": "OpenShift", "region": "in-south-2", "env": "development", "tier": "bronze",
                           "feature.open-cluster-management.io/addon-managed-serviceaccount": "available"},
                "clusterClaims": [
                    {"name": "usage", "value": "dev"},
                    {"name": "platform.open-cluster-management.io", "value": "AWS"},
                    {"name": "product.open-cluster-management.io", "value": "OpenShift"},
                ],
                "managedClusterClientConfigs": [{"url": "https://api.dev-hyderabad.sbi.co.in:6443"}],
                "capacity":    {"cpu": "16", "memory": "64Gi"},
                "allocatable": {"cpu": "14", "memory": "58Gi"},
                "conditions": [
                    {"type": "ManagedClusterConditionAvailable", "status": "True",  "reason": "ClusterAvailable", "message": "Cluster is available"},
                    {"type": "ManagedClusterJoined",             "status": "True",  "reason": "ClusterJoined",    "message": "Cluster has joined the hub"},
                ],
            },
            {
                "id": "staging-cluster-pune", "name": "staging-cluster-pune",
                "status": "Offline", "version": "4.14.20", "hubAccepted": True,
                "creationTimestamp": "2025-03-15T08:00:00Z",
                "labels": {"vendor": "OpenShift", "region": "in-west-2", "env": "staging", "tier": "silver"},
                "clusterClaims": [
                    {"name": "usage", "value": "staging"},
                    {"name": "platform.open-cluster-management.io", "value": "GCP"},
                ],
                "managedClusterClientConfigs": [{"url": "https://api.staging-pune.sbi.co.in:6443"}],
                "capacity":    {"cpu": "12", "memory": "32Gi"},
                "allocatable": {"cpu": "10", "memory": "28Gi"},
                "conditions": [
                    {"type": "ManagedClusterConditionAvailable", "status": "False", "reason": "ClusterOffline", "message": "Cluster is not responding"},
                ],
            },
        ]

    def ocm_clustersets(self):
        return [
            {
                "id": "sbi-production", "name": "sbi-production",
                "creationTimestamp": "2025-01-10T09:00:00Z",
                "spec": {"clusterSelector": {"selectorType": "ExclusiveClusterSetLabel"}},
                "status": {"conditions": [{"type": "ClusterSetEmpty", "status": "False", "reason": "ClustersSelected", "message": "2 ManagedClusters selected"}]},
            },
            {
                "id": "global", "name": "global",
                "creationTimestamp": "2025-01-10T09:00:00Z",
                "spec": {"clusterSelector": {"selectorType": "LabelSelector", "labelSelector": {}}},
                "status": {"conditions": [{"type": "ClusterSetEmpty", "status": "False", "reason": "ClustersSelected", "message": "4 ManagedClusters selected"}]},
            },
        ]

    def ocm_placements(self):
        return [
            {
                "id": "core-banking-placement", "name": "core-banking-placement",
                "namespace": "sbi-banking-prod",
                "creationTimestamp": "2025-01-15T10:00:00Z",
                "clusterSets": ["sbi-production"],
                "numberOfClusters": 2, "numberOfSelectedClusters": 2,
                "predicates": [{"requiredClusterSelector": {"labelSelector": {"matchLabels": {"env": "production"}}}}],
                "decisionGroups": [{"decisionGroupIndex": 0, "decisions": ["prod-cluster-delhi", "prod-cluster-mumbai"], "clusterCount": 2}],
                "conditions": [
                    {"type": "PlacementSatisfied", "status": "True", "reason": "AllDecisionsScheduled", "message": "All cluster decisions scheduled"},
                ],
            },
            {
                "id": "dev-workloads-placement", "name": "dev-workloads-placement",
                "namespace": "sbi-dev",
                "creationTimestamp": "2025-02-05T10:00:00Z",
                "clusterSets": ["global"],
                "numberOfClusters": 1, "numberOfSelectedClusters": 1,
                "predicates": [{"requiredClusterSelector": {"claimSelector": {"matchExpressions": [{"key": "usage", "operator": "In", "values": ["dev"]}]}}}],
                "decisionGroups": [{"decisionGroupIndex": 0, "decisions": ["dev-cluster-hyderabad"], "clusterCount": 1}],
                "conditions": [
                    {"type": "PlacementSatisfied", "status": "True", "reason": "AllDecisionsScheduled", "message": "All cluster decisions scheduled"},
                ],
            },
        ]

    def ocm_manifestworks(self):
        return [
            {
                "id": "mw-banking-core", "name": "deploy-banking-core",
                "namespace": "prod-cluster-delhi",
                "creationTimestamp": "2025-01-20T10:00:00Z",
                "conditions": [
                    {"type": "Applied",    "status": "True", "reason": "WorkApplied",       "message": "All resources applied"},
                    {"type": "Available",  "status": "True", "reason": "ResourcesAvailable","message": "All resources available"},
                ],
                "resourceStatus": {"manifests": [
                    {"resourceMeta": {"kind": "Deployment", "name": "sbi-banking-core", "namespace": "sbi-banking-prod"}},
                    {"resourceMeta": {"kind": "Service",    "name": "sbi-banking-svc",  "namespace": "sbi-banking-prod"}},
                ]},
            },
            {
                "id": "mw-card-gateway", "name": "deploy-card-gateway",
                "namespace": "prod-cluster-mumbai",
                "creationTimestamp": "2025-01-22T10:00:00Z",
                "conditions": [
                    {"type": "Applied",    "status": "True", "reason": "WorkApplied",       "message": "All resources applied"},
                    {"type": "Available",  "status": "True", "reason": "ResourcesAvailable","message": "All resources available"},
                ],
                "resourceStatus": {"manifests": [
                    {"resourceMeta": {"kind": "Deployment", "name": "card-gateway", "namespace": "sbi-card-gateway"}},
                ]},
            },
        ]

    def ocm_manifestworkreplicasets(self):
        return [
            {
                "id": "mwrs-banking", "name": "sbi-banking-rollout",
                "namespace": "sbi-banking-prod",
                "creationTimestamp": "2025-01-20T10:00:00Z",
                "placementRefs": [{"name": "core-banking-placement", "rolloutStrategyType": "All"}],
                "conditions": [
                    {"type": "PlacementVerified",    "status": "True", "reason": "AsExpected", "message": "Placement verified"},
                    {"type": "ManifestworkApplied",  "status": "True", "reason": "AsExpected", "message": "All ManifestWorks applied"},
                ],
                "summary": {"total": 2, "available": 2, "progressing": 0, "degraded": 0, "applied": 2},
            },
        ]

    def api_server_metrics(self, cluster="prod-cluster-delhi"):
        import random as _r
        rng = _r.Random(42)
        pts = [{"t": f"{i}m", "rps": round(rng.uniform(200, 600), 1)} for i in range(20)]
        return {
            "requestsTotal":    482_310,
            "requestsPerSecond": 348.2,
            "errorRate4xx":     0.42,
            "errorRate5xx":     0.08,
            "latencyP50Ms":     18.4,
            "latencyP99Ms":     142.8,
            "activeSessions":   284,
            "auditEvents":      12_480,
            "topVerbs":         [{"verb":"get","pct":58},{"verb":"list","pct":22},{"verb":"watch","pct":14},{"verb":"create","pct":4},{"verb":"patch","pct":2}],
            "series": pts,
        }
