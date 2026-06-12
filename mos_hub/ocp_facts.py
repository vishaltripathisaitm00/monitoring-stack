"""
ocp_facts.py — enterprise OpenShift fact generators (rules.md §9, §A, build.md modules).

Provides the data behind the heavy diagnostic views: the 30+ cluster-operator
matrix, etcd deep health, certificate lifecycle, disconnected/air-gap stack, and
bastion binary inventory.

Mock generators are deterministic (seeded by target name) so the demo is stable.
Live wiring: `operators()` is overridden by LiveProvider via the OpenShift API;
etcd/certs/binaries require SSH+etcdctl / node access and are flagged as the
Phase 5 live follow-up (honest about what is synthetic today).
"""

import random
from datetime import datetime, timedelta

# Real OCP 4.x cluster operators (rules.md §9)
CLUSTER_OPERATORS = [
    "authentication", "baremetal", "cloud-controller-manager", "cluster-autoscaler",
    "cloud-credential", "config-operator", "console", "control-plane-machine-set",
    "csi-snapshot-controller", "dns", "etcd", "image-registry", "ingress", "insights",
    "kube-apiserver", "kube-controller-manager", "kube-scheduler",
    "kube-storage-version-migrator", "machine-api", "machine-approver", "machine-config",
    "marketplace", "monitoring", "network", "node-tuning", "openshift-apiserver",
    "openshift-controller-manager", "operator-lifecycle-manager",
    "operator-lifecycle-manager-catalog", "operator-lifecycle-manager-packageserver",
    "service-ca", "storage",
]

CERTS = [
    ("kube-apiserver serving cert", "openshift-kube-apiserver", 60),
    ("etcd serving cert", "openshift-etcd", 60),
    ("etcd peer cert", "openshift-etcd", 60),
    ("ingress default cert", "openshift-ingress", 30),
    ("service-ca signing cert", "openshift-service-ca", 60),
    ("kubelet client cert", "per-node", 30),
    ("Quay registry TLS cert", "quay-enterprise", 30),
]

BINARIES = [
    ("openshift-install", "/usr/local/bin/", "4.14.20"),
    ("oc", "/usr/local/bin/", "4.14.20"),
    ("kubectl", "/usr/local/bin/", "1.27.11"),
    ("oc-mirror", "/usr/local/bin/", "4.14.20"),
    ("mirror-registry", "/usr/local/bin/", "1.3.11"),
    ("helm", "/usr/local/bin/", "3.14.2"),
    ("podman", "/usr/bin/", "4.9.4"),
    ("ansible", "/usr/bin/", "2.16.3"),
    ("butane", "/usr/local/bin/", "0.20.0"),
    ("coreos-installer", "/usr/local/bin/", "0.21.0"),
]


def _rng(name):
    return random.Random(sum(ord(c) for c in (name or "x")))


def operators(cluster):
    """30+ cluster operators with Available/Progressing/Degraded conditions."""
    rng = _rng(cluster + "ops")
    # deterministically degrade 0-1 operator for realism
    degraded_idx = rng.choice([-1, -1, -1, CLUSTER_OPERATORS.index("image-registry")])
    progressing_idx = rng.choice([-1, -1, CLUSTER_OPERATORS.index("machine-config")])
    out = []
    for i, name in enumerate(CLUSTER_OPERATORS):
        degraded = i == degraded_idx
        progressing = i == progressing_idx
        out.append({
            "name": name, "version": "4.14.20",
            "available": not degraded,
            "progressing": progressing,
            "degraded": degraded,
            "since": (datetime.now() - timedelta(hours=rng.randint(1, 720))).strftime("%Y-%m-%d %H:%M"),
            "message": "Degraded: operand pods not ready" if degraded
                       else ("Progressing: rolling out new render" if progressing else "All is well"),
        })
    return out


def etcd_health(cluster):
    rng = _rng(cluster + "etcd")
    members = []
    for i in range(3):
        members.append({
            "id": f"{rng.getrandbits(32):x}", "name": f"master-{i}",
            "peer_url": f"https://10.0.1.{10+i}:2380",
            "client_url": f"https://10.0.1.{10+i}:2379",
            "is_leader": i == 0, "is_learner": False,
            "db_size_mb": round(rng.uniform(800, 1400), 1),
            "raft_term": rng.randint(40, 60), "health": "healthy",
        })
    wal = round(rng.uniform(2, 9), 1)
    return {
        "cluster": cluster, "members": members,
        "alarms": [], "db_size_total_gb": round(sum(m["db_size_mb"] for m in members) / 1024 * 80, 1),
        "wal_fsync_p99_ms": wal, "peer_rtt_ms": round(rng.uniform(0.8, 2.5), 2),
        "slow_apply_alerts_24h": 1 if wal > 8 else 0,
        "verdict": "WARNING" if wal > 8 else "HEALTHY",
        "last_defrag": (datetime.now() - timedelta(days=rng.randint(1, 14))).strftime("%Y-%m-%d"),
    }


def certificates(cluster):
    rng = _rng(cluster + "certs")
    out = []
    for label, source, threshold in CERTS:
        days = rng.randint(8, 320)
        light = "green" if days > 60 else ("amber" if days >= 30 else "red")
        out.append({
            "name": label, "source": source, "days_to_expiry": days,
            "alert_threshold_days": threshold, "light": light,
            "expires": (datetime.now() + timedelta(days=days)).strftime("%Y-%m-%d"),
            "auto_rotation": "service-ca managed" if "service-ca" in label or "serving" in label else "manual",
        })
    out.sort(key=lambda c: c["days_to_expiry"])
    return out


def disconnected_stack(registries=None):
    rng = _rng("disconnected")
    regs = []
    for r in (registries or [{"name": "quay-registry-delhi", "url": "https://quay.delhi.sbi.in", "port": "8443"}]):
        regs.append({
            "name": r["name"], "host": f"{r.get('url','')}:{r.get('port','')}",
            "version": "mirror-registry 1.3.11",
            "pods": [{"name": p, "status": "Running"} for p in ("quay-app", "quay-postgres", "quay-redis")],
            "storage_used_pct": round(rng.uniform(35, 78), 1),
            "tls_days_to_expiry": rng.randint(20, 180),
            "sync_status": "GREEN", "out_of_sync_packages": 0,
        })
    return {
        "oc_mirror": {
            "last_sync": (datetime.now() - timedelta(hours=rng.randint(1, 48))).strftime("%Y-%m-%d %H:%M"),
            "channels": ["stable-4.14", "stable-4.15"], "images_synced": rng.randint(1800, 2400),
            "errors": 0,
            "command": "oc mirror --config=imagesetconfig.yaml docker://quay.delhi.sbi.in:8443",
        },
        "registries": regs,
        "idms": [{"source": "registry.redhat.io", "mirror": "quay.delhi.sbi.in:8443/redhat", "applied": True},
                 {"source": "quay.io", "mirror": "quay.delhi.sbi.in:8443/quayio", "applied": True}],
        "pull_secret": {"present": True, "registries": ["quay.delhi.sbi.in", "registry.redhat.io (masked)"],
                        "auth_valid": True},
    }


def scheduling(cluster):
    """Deep workload-resilience + scheduling signals: node taints, tolerations,
    readiness/liveness probes, PodDisruptionBudgets, (anti-)affinity, NetworkPolicies."""
    rng = _rng(cluster + "sched")
    namespaces = ["openshift-monitoring", "openshift-logging", "core-banking",
                  "payments", "quay-enterprise", "openshift-ingress"]
    kinds = ["Deployment", "StatefulSet", "DaemonSet"]

    node_taints = [
        {"node": "master-0", "taints": [{"key": "node-role.kubernetes.io/master", "value": "", "effect": "NoSchedule"}]},
        {"node": "master-1", "taints": [{"key": "node-role.kubernetes.io/master", "value": "", "effect": "NoSchedule"}]},
        {"node": "master-2", "taints": [{"key": "node-role.kubernetes.io/master", "value": "", "effect": "NoSchedule"}]},
        {"node": "infra-0", "taints": [{"key": "node-role.kubernetes.io/infra", "value": "reserved", "effect": "NoSchedule"}]},
        {"node": "gpu-0", "taints": [{"key": "nvidia.com/gpu", "value": "present", "effect": "NoSchedule"}]},
        {"node": "worker-0", "taints": []},
        {"node": "worker-1", "taints": []},
    ]

    workloads = []
    for i in range(14):
        ns = rng.choice(namespaces)
        replicas = rng.choice([1, 2, 3, 3, 5])
        has_probe_r = rng.random() > 0.18
        has_probe_l = rng.random() > 0.25
        has_pdb = replicas > 1 and rng.random() > 0.3
        anti = replicas > 1 and rng.random() > 0.4
        # resilience score: probes + pdb + anti-affinity weighting
        score = (40 if has_probe_r else 0) + (20 if has_probe_l else 0) + \
                (25 if has_pdb else 0) + (15 if anti else 0)
        workloads.append({
            "name": f"{ns.split('-')[-1]}-app-{i}", "namespace": ns,
            "kind": rng.choice(kinds), "replicas": replicas,
            "ready": replicas if rng.random() > 0.12 else replicas - 1,
            "readiness_probe": has_probe_r, "liveness_probe": has_probe_l,
            "pdb": has_pdb, "pdb_min_available": (replicas - 1) if has_pdb else None,
            "anti_affinity": anti, "node_affinity": rng.random() > 0.5,
            "tolerations": rng.choice([0, 0, 1, 2]),
            "resilience": score,
            "risk": "HIGH" if score < 40 else ("MEDIUM" if score < 75 else "LOW"),
        })

    netpol = [
        {"namespace": "core-banking", "name": "deny-all-ingress", "ingress": "deny", "egress": "allow"},
        {"namespace": "core-banking", "name": "allow-from-ingress", "ingress": "router", "egress": "allow"},
        {"namespace": "payments", "name": "default-deny", "ingress": "deny", "egress": "deny"},
    ]
    ns_with_np = {n["namespace"] for n in netpol}
    return {
        "cluster": cluster,
        "node_taints": node_taints,
        "workloads": sorted(workloads, key=lambda w: w["resilience"]),
        "network_policies": netpol,
        "summary": {
            "workloads": len(workloads),
            "without_readiness": sum(1 for w in workloads if not w["readiness_probe"]),
            "without_pdb": sum(1 for w in workloads if w["replicas"] > 1 and not w["pdb"]),
            "without_anti_affinity": sum(1 for w in workloads if w["replicas"] > 1 and not w["anti_affinity"]),
            "high_risk": sum(1 for w in workloads if w["risk"] == "HIGH"),
            "tainted_nodes": sum(1 for n in node_taints if n["taints"]),
            "namespaces_without_netpol": len([n for n in namespaces if n not in ns_with_np]),
        },
    }


def binaries(bastion="bastion-primary"):
    rng = _rng(bastion + "bin")
    out = []
    for tool, path, ver in BINARIES:
        verified = tool not in ("podman", "ansible")  # OS-pkg tools have no SHA verify line
        out.append({
            "tool": tool, "path": path, "version": ver,
            "sha256_verified": verified and rng.random() > 0.05,
            "last_updated": (datetime.now() - timedelta(days=rng.randint(2, 40))).strftime("%Y-%m-%d"),
        })
    return {
        "bastion": bastion, "binaries": out,
        "rhcos_images": [
            {"version": "414.92.202402201450-0", "arch": "x86_64", "type": "ISO", "size_mb": 1024},
            {"version": "414.92.202402201450-0", "arch": "x86_64", "type": "rootfs", "size_mb": 880},
        ],
        "http_server": {"status": "ONLINE", "note": "PXE/iPXE boot assets served for IPI/UPI"},
    }
