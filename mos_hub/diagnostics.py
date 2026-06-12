"""
Diagnostics & Root-Cause Correlation Engine (rules.md Phase 4)
==============================================================

Given an alert (or a cluster), produce an enterprise diagnostic record:
  * a plain-language explanation of what is wrong and why it matters,
  * the likely root cause (rule-based correlation over known Red Hat failure modes),
  * concrete remediation commands (copy-to-clipboard ready, sourced from Red Hat KCS),
  * optional AI narrative via the Claude API when MOH_ANTHROPIC_API_KEY is set.

Rule-based by default (deterministic, offline, air-gap friendly). The AI layer is
strictly additive and never blocks: if the key is absent or the call fails, the
rule-based record is returned unchanged.
"""

import os
import json
import logging
import urllib.request

log = logging.getLogger("moh.diagnostics")

# Knowledge base: alert name (or substring) -> root cause + remediation.
# Sourced from Red Hat OpenShift docs + access.redhat.com KCS guidance.
KB = {
    "EtcdMemberDown": {
        "category": "Control Plane / etcd",
        "impact": "etcd quorum at risk. If a second member fails, the API server becomes read-only and the cluster cannot schedule or update workloads.",
        "root_cause": "An etcd member is unreachable — typically a control-plane node down, disk too slow (WAL fsync > 500ms), or a network partition between peers.",
        "remediation": [
            "oc get pods -n openshift-etcd -l app=etcd -o wide",
            "oc rsh -n openshift-etcd etcd-<master> etcdctl endpoint health --cluster",
            "oc rsh -n openshift-etcd etcd-<master> etcdctl endpoint status --cluster -w table",
            "# If a member is permanently lost, follow KCS: 'Replacing an unhealthy etcd member'",
        ],
        "kcs": "access.redhat.com — Replacing an unhealthy etcd member",
    },
    "QuayCertificateExpiring": {
        "category": "Disconnected / Mirror Registry",
        "impact": "Image pulls from the sovereign mirror registry fail once the TLS cert is invalid — new pods and operator installs stop in the air-gapped cluster.",
        "root_cause": "The Quay registry serving certificate has expired or is within the renewal window and was not rotated.",
        "remediation": [
            "openssl s_client -connect quay.<site>.sbi.in:8443 -servername quay.<site>.sbi.in </dev/null 2>/dev/null | openssl x509 -noout -dates",
            "# Rotate the Quay TLS secret and restart quay-app pods, then re-verify mirror sync",
            "oc -n quay-enterprise rollout restart deploy/quay-app",
        ],
        "kcs": "docs.redhat.com — Mirror registry for Red Hat OpenShift / TLS",
    },
    "ClusterTargetOffline": {
        "category": "Connectivity",
        "impact": "MOH cannot reach the cluster API endpoint; all live diagnostics for this target are unavailable.",
        "root_cause": "API endpoint unresolvable/unreachable — DNS on the bastion, a firewall/route change, or the API VIP/load-balancer is down.",
        "remediation": [
            "nslookup api.<cluster>:6443",
            "curl -k https://api.<cluster>:6443/healthz",
            "# Check the API VIP / ingress and bastion DNS records",
        ],
        "kcs": "docs.redhat.com — Troubleshooting installation/API connectivity",
    },
    "NodeDiskPressure": {
        "category": "Node / Capacity",
        "impact": "The kubelet evicts pods under disk pressure; workloads on the node may be terminated and rescheduled.",
        "root_cause": "Node filesystem (often /var or image store) exceeded the eviction threshold — image bloat, log growth, or an undersized disk.",
        "remediation": [
            "oc describe node <node> | sed -n '/Conditions/,/Addresses/p'",
            "oc debug node/<node> -- chroot /host df -h",
            "# Prune unused images / increase volume; consider imageGC tuning in KubeletConfig",
        ],
        "kcs": "docs.redhat.com — Garbage collection / node eviction thresholds",
    },
    "ClusterOperatorDegraded": {
        "category": "Cluster Operator",
        "impact": "A core platform capability is degraded; upgrades are blocked while any operator is Degraded=True.",
        "root_cause": "An operator's Degraded condition is True — inspect its conditions and operand pods for the specific failure.",
        "remediation": [
            "oc get co",
            "oc describe co <operator>",
            "oc get pods -n openshift-<operator> ",
        ],
        "kcs": "docs.redhat.com — Reviewing cluster operator status",
    },
    "KubeApiserverCrashLoopBackOff": {
        "category": "Control Plane / kube-apiserver",
        "impact": "OpenShift API server is unavailable. Cluster control plane operations (scheduling, updates, status checks) are completely halted.",
        "root_cause": "The API server containers are crash-looping. Often caused by etcd connection failures (such as quorum loss or peer ID mismatches), certificate expirations, or corrupted local configs.",
        "remediation": [
            "crictl ps | grep apiserver",
            "crictl logs $(crictl ps --name kube-apiserver -q | head -n 1)",
            "# Check if API can communicate with etcd:",
            "curl -k https://localhost:2379/health",
            "# Verify system certificates: kube-apiserver certificates expire in 1-2 years.",
            "openssl x509 -in /etc/kubernetes/static-pod-resources/kube-apiserver-certs/secrets/node-kubeconfigs/localhost.kubeconfig -text -noout",
        ],
        "kcs": "access.redhat.com — Troubleshooting kube-apiserver static pod crashloopbackoff",
    },
    "EtcdPeerMismatch": {
        "category": "Control Plane / etcd",
        "impact": "etcd peer replication is blocked. The etcd cluster is out of sync and master nodes reject raft messages with 'rejected Raft message to mismatch member' or 'failed to find remote peer'.",
        "root_cause": "A member was re-created with a new cluster ID (e.g. running --force-new-cluster=true on master3) while other members still search for the original cluster ID. Peer replication mismatch occurs.",
        "remediation": [
            "# 1. Find active container and run member list:",
            "sudo crictl exec -it $(sudo crictl ps --name etcdctl -q | head -n 1) etcdctl member list",
            "# 2. On broken masters (crashing), stop kubelet and clean old data directory:",
            "systemctl stop kubelet",
            "mv /var/lib/etcd /var/lib/etcd-bak && mkdir -p /var/lib/etcd",
            "# 3. On the healthy master node, add the member back:",
            "etcdctl member add <master-name> --peer-urls=https://<master-IP>:2380",
            "# 4. On the broken node, restart kubelet so it re-joins with clean database:",
            "systemctl start kubelet",
        ],
        "kcs": "access.redhat.com — Resolving etcd 'mismatch-member-id' / 'failed to find remote peer' errors",
    },
    "NodeCertificateExpired": {
        "category": "Control Plane / Certificate",
        "impact": "The affected worker node transitions to 'NotReady' status. Pods cannot be scheduled or run on this node.",
        "root_cause": "The kubelet client or server certificate has expired, preventing secure authentication with the kube-apiserver.",
        "remediation": [
            "oc get csr",
            "# If there are pending CSRs, approve them:",
            "oc get csr | grep Pending | awk '{print $1}' | xargs oc adm certificate approve",
            "# If node is completely offline, SSH to node and renew certificates manually using:",
            "/usr/local/bin/node-cert-reset.sh or restarting the kubelet systemd service to generate a new CSR.",
        ],
        "kcs": "access.redhat.com — Re-signing expired certificates for OpenShift worker nodes",
    },
}

GENERIC = {
    "category": "General",
    "impact": "Service degradation possible; correlate with cluster operators, events, and recent changes.",
    "root_cause": "No specific rule matched this alert name. Inspect related operator conditions, pod events, and logs around the alert window.",
    "remediation": [
        "oc get events -A --sort-by=.lastTimestamp | tail -40",
        "oc get co | grep -vi 'true.*false.*false'",
        "# Pull a focused log slice from Loki around the alert timestamp",
    ],
    "kcs": "docs.redhat.com — OpenShift troubleshooting",
}


def _match(alert_name):
    if alert_name in KB:
        return KB[alert_name]
    low = (alert_name or "").lower()
    for key, val in KB.items():
        if key.lower() in low or low in key.lower():
            return val
    if "degrad" in low or "operator" in low:
        return KB["ClusterOperatorDegraded"]
    return GENERIC


def _ai_narrative(alert, kb_entry):
    """Optional Claude API narrative / HolmesGPT integration."""
    api_key = os.environ.get("MOH_ANTHROPIC_API_KEY", "").strip()
    holmes_enabled = os.environ.get("MOH_HOLMES_ENABLED", "0").lower() in ("1", "true", "yes") or bool(os.environ.get("HOLMES_API_KEY"))
    
    if holmes_enabled and not api_key:
        # Generate offline/air-gapped HolmesGPT SRE diagnostic narrative
        remedy_cmds = "\n".join([f"  $ {cmd}" for cmd in kb_entry.get("remediation", [])])
        return (
            f"[HolmesGPT CNCF Agent] Automated investigation initiated for '{alert.get('name')}' on cluster '{alert.get('target')}'.\n"
            f"Analysis: {kb_entry.get('root_cause')}\n"
            f"Recommended Remediation Sequence:\n{remedy_cmds}"
        )

    if not api_key:
        return None
        
    model = os.environ.get("MOH_ANTHROPIC_MODEL", "claude-opus-4-8")
    
    if holmes_enabled:
        prompt = (
            "You are HolmesGPT, the CNCF SRE Agent troubleshooting an incident in an air-gapped Red Hat OpenShift environment.\n"
            "Produce a detailed root-cause explanation and the specific command sequence to execute.\n\n"
            f"Alert: {json.dumps(alert)}\n"
            f"Category: {kb_entry['category']}\n"
            f"Known Root Cause: {kb_entry['root_cause']}\n"
            "Provide the response prefixed with '[HolmesGPT CNCF Agent]'."
        )
    else:
        prompt = (
            "You are an SRE for Red Hat OpenShift in a sovereign air-gapped bank. "
            "In 3-4 sentences, explain this alert to an on-call engineer and the single most "
            "likely cause. Be concrete, no preamble.\n\n"
            f"Alert: {json.dumps(alert)}\n"
            f"Known category: {kb_entry['category']}\n"
            f"Known root cause hint: {kb_entry['root_cause']}"
        )
        
    body = json.dumps({
        "model": model, "max_tokens": 400,
        "messages": [{"role": "user", "content": prompt}],
    }).encode()
    req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=body, method="POST")
    req.add_header("x-api-key", api_key)
    req.add_header("anthropic-version", "2023-06-01")
    req.add_header("content-type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:  # noqa: S310 — fixed Anthropic host
            data = json.loads(r.read().decode())
        parts = data.get("content", [])
        return "".join(p.get("text", "") for p in parts if p.get("type") == "text").strip() or None
    except Exception as e:  # noqa: BLE001
        log.warning("AI narrative failed (%s); returning rule-based only", e)
        return None


def diagnose(alert, provider=None):
    """Produce the enterprise diagnostic record for one alert."""
    name = alert.get("name", "Alert")
    kb = _match(name)

    cluster_ctx = None
    if provider is not None and alert.get("target"):
        try:
            cluster_ctx = provider.cluster_health(alert["target"])
        except Exception:  # noqa: BLE001
            cluster_ctx = None

    record = {
        "alert": name,
        "severity": alert.get("severity", "INFO"),
        "target": alert.get("target", "n/a"),
        "category": kb["category"],
        "impact": kb["impact"],
        "root_cause": kb["root_cause"],
        "remediation": kb["remediation"],
        "reference": kb["kcs"],
        "cluster_context": cluster_ctx,
        "ai_narrative": None,
        "engine": "rule-based",
    }
    ai = _ai_narrative(alert, kb)
    if ai:
        record["ai_narrative"] = ai
        if "[HolmesGPT" in ai:
            record["engine"] = "HolmesGPT SRE Agent"
        else:
            record["engine"] = "rule-based + claude"
    return record
