"""
Thin clients for the real open-source observability backends MOH federates.

These wrap the *standard* APIs of production tools — we are integrators, not
re-implementers (see rules.md §0):
  * PrometheusClient   -> Prometheus / Thanos HTTP API  (/api/v1/query[_range])
  * LokiClient         -> Grafana Loki HTTP API         (/loki/api/v1/query_range)
  * AlertmanagerClient -> Prometheus Alertmanager API   (/api/v2/alerts)
  * OpenShiftClient    -> Kubernetes/OpenShift API via the official python client

All clients fail soft: any error is raised to the caller, which decides whether to
fall back to mock. Auth tokens are passed per-call (sourced from targets.json /
settings.json), TLS verification is configurable for sovereign self-signed CAs.
"""

import os
import httpx

DEFAULT_TIMEOUT = float(os.environ.get("MOH_HTTP_TIMEOUT", "15"))
VERIFY_TLS = os.environ.get("MOH_VERIFY_TLS", "0") != "0"  # sovereign self-signed -> default off


def _headers(token):
    return {"Authorization": f"Bearer {token}"} if token else {}


class PrometheusClient:
    def __init__(self, base_url, token=None):
        self.base = base_url.rstrip("/")
        self.token = token

    def query(self, promql):
        with httpx.Client(timeout=DEFAULT_TIMEOUT, verify=VERIFY_TLS) as c:
            r = c.get(f"{self.base}/api/v1/query", params={"query": promql}, headers=_headers(self.token))
            r.raise_for_status()
            return r.json().get("data", {}).get("result", [])

    def query_range(self, promql, start, end, step="60s"):
        with httpx.Client(timeout=DEFAULT_TIMEOUT, verify=VERIFY_TLS) as c:
            r = c.get(f"{self.base}/api/v1/query_range",
                      params={"query": promql, "start": start, "end": end, "step": step},
                      headers=_headers(self.token))
            r.raise_for_status()
            return r.json().get("data", {}).get("result", [])

    def scalar(self, promql, default=0.0):
        res = self.query(promql)
        if res and "value" in res[0]:
            try:
                return float(res[0]["value"][1])
            except (ValueError, IndexError, TypeError):
                return default
        return default


class LokiClient:
    def __init__(self, base_url, token=None):
        self.base = base_url.rstrip("/")
        self.token = token

    def query_range(self, logql, start, end, limit=200, direction="backward"):
        with httpx.Client(timeout=DEFAULT_TIMEOUT, verify=VERIFY_TLS) as c:
            r = c.get(f"{self.base}/loki/api/v1/query_range",
                      params={"query": logql, "start": start, "end": end,
                              "limit": limit, "direction": direction},
                      headers=_headers(self.token))
            r.raise_for_status()
            out = []
            for stream in r.json().get("data", {}).get("result", []):
                labels = stream.get("stream", {})
                for ts, line in stream.get("values", []):
                    out.append({"ts": ts, "labels": labels, "line": line})
            return out


class AlertmanagerClient:
    def __init__(self, base_url, token=None):
        self.base = base_url.rstrip("/")
        self.token = token

    def alerts(self, active=True, silenced=False, inhibited=False):
        with httpx.Client(timeout=DEFAULT_TIMEOUT, verify=VERIFY_TLS) as c:
            r = c.get(f"{self.base}/api/v2/alerts",
                      params={"active": str(active).lower(), "silenced": str(silenced).lower(),
                              "inhibited": str(inhibited).lower()},
                      headers=_headers(self.token))
            r.raise_for_status()
            return r.json()


class OpenShiftClient:
    """Official kubernetes python client pointed at an OCP API endpoint + bearer token."""

    def __init__(self, api_url, token, verify_tls=VERIFY_TLS):
        from kubernetes import client  # imported lazily so mock mode needs no kube libs
        cfg = client.Configuration()
        cfg.host = api_url
        cfg.api_key = {"authorization": f"Bearer {token}"}
        cfg.verify_ssl = verify_tls
        self._api = client.ApiClient(cfg)
        self._core = client.CoreV1Api(self._api)
        self._custom = client.CustomObjectsApi(self._api)
        self._apps = client.AppsV1Api(self._api)
        self._policy = client.PolicyV1Api(self._api)
        self._net = client.NetworkingV1Api(self._api)

    def cluster_operators(self):
        return self._custom.list_cluster_custom_object(
            "config.openshift.io", "v1", "clusteroperators").get("items", [])

    def cluster_version(self):
        cv = self._custom.list_cluster_custom_object("config.openshift.io", "v1", "clusterversions").get("items", [])
        return cv[0] if cv else {}

    def nodes(self):
        return self._core.list_node().items

    def list_crd(self, group, version, plural, namespace=None):
        if namespace:
            return self._custom.list_namespaced_custom_object(group, version, namespace, plural).get("items", [])
        return self._custom.list_cluster_custom_object(group, version, plural).get("items", [])

    def pods(self, namespace):
        return self._core.list_namespaced_pod(namespace).items

    def deployments(self):
        return self._apps.list_deployment_for_all_namespaces().items

    def pdbs(self):
        return self._policy.list_pod_disruption_budget_for_all_namespaces().items

    def network_policies(self):
        return self._net.list_network_policy_for_all_namespaces().items

    def tls_secrets(self, namespace):
        """Return (name, pem_bytes) for every kubernetes.io/tls secret in a namespace."""
        import base64
        out = []
        for s in self._core.list_namespaced_secret(namespace).items:
            if s.type != "kubernetes.io/tls":
                continue
            crt = (s.data or {}).get("tls.crt")
            if crt:
                out.append((s.metadata.name, base64.b64decode(crt)))
        return out
