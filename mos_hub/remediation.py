"""
remediation.py — auto-remediation via Ansible Automation Platform / Event-Driven Ansible.

When an alert fires, MOH can trigger a remediation playbook. Two production-ready
paths (rules.md §4 auto-remediation, Phase 5):

  1. AAP Controller job template  -> POST {controller}/api/v2/job_templates/{id}/launch/
  2. Event-Driven Ansible webhook  -> POST {eda_webhook_url}

Stdlib-only, ENV-config, SAFE BY DEFAULT: with nothing configured it runs in
dry-run (logs the intended action, no network). Remediation uses its OWN audited
credentials — never the dashboard's read-only cluster token (separation of duty).

Environment:
  MOH_AAP_URL            e.g. https://aap.sbi.in
  MOH_AAP_TOKEN          AAP OAuth2 token
  MOH_AAP_VERIFY_TLS     default "0" (sovereign self-signed)
  MOH_EDA_WEBHOOK_URL    Event-Driven Ansible eda-server webhook
  MOH_EDA_TOKEN          optional bearer for the EDA webhook
  MOH_REMEDIATION_MAP    JSON: {"<AlertName>": <aap_job_template_id>, ...}
"""

import os
import json
import base64
import logging
import urllib.request

log = logging.getLogger("moh.remediation")


def _env(n, d=""):
    return os.environ.get(n, d).strip()


def _map():
    raw = _env("MOH_REMEDIATION_MAP")
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        log.warning("MOH_REMEDIATION_MAP is not valid JSON; ignoring")
        return {}


def status():
    return {
        "aap": bool(_env("MOH_AAP_URL") and _env("MOH_AAP_TOKEN")),
        "eda": bool(_env("MOH_EDA_WEBHOOK_URL")),
        "mapped_alerts": list(_map().keys()),
    }


def _post(url, headers, body, verify_tls):
    data = json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method="POST")
    for k, v in headers.items():
        req.add_header(k, v)
    req.add_header("Content-Type", "application/json")
    ctx = None
    if url.startswith("https") and not verify_tls:
        import ssl
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:  # noqa: S310
        return r.status, r.read().decode("utf-8", "replace")[:500]


def remediate(alert):
    """Trigger remediation for one alert. Returns an audit-ready result dict."""
    name = alert.get("name", "Alert")
    target = alert.get("target", "n/a")
    verify = _env("MOH_AAP_VERIFY_TLS", "0") != "0"

    # Path 1: AAP job template (preferred when the alert is mapped to a template)
    aap_url, aap_tok = _env("MOH_AAP_URL"), _env("MOH_AAP_TOKEN")
    tmpl = _map().get(name)
    if aap_url and aap_tok and tmpl:
        url = f"{aap_url.rstrip('/')}/api/v2/job_templates/{tmpl}/launch/"
        try:
            code, txt = _post(url, {"Authorization": f"Bearer {aap_tok}"},
                              {"extra_vars": {"alert": name, "target": target}}, verify)
            return {"path": "aap", "status": "launched", "job_template": tmpl,
                    "http": code, "detail": txt}
        except Exception as e:  # noqa: BLE001
            return {"path": "aap", "status": "error", "detail": str(e)}

    # Path 2: Event-Driven Ansible webhook
    eda = _env("MOH_EDA_WEBHOOK_URL")
    if eda:
        headers = {}
        if _env("MOH_EDA_TOKEN"):
            headers["Authorization"] = f"Bearer {_env('MOH_EDA_TOKEN')}"
        try:
            code, txt = _post(eda, headers,
                              {"alert": name, "severity": alert.get("severity"), "target": target}, verify)
            return {"path": "eda", "status": "triggered", "http": code, "detail": txt}
        except Exception as e:  # noqa: BLE001
            return {"path": "eda", "status": "error", "detail": str(e)}

    # Safe default
    return {"path": "dry_run", "status": "dry_run",
            "detail": f"would remediate '{name}' on {target}; configure MOH_AAP_* (+MOH_REMEDIATION_MAP) "
                      "or MOH_EDA_WEBHOOK_URL to enable real auto-remediation"}
