"""
Meghadoot Observability Hub — Notification & Reporting Gateway
===============================================================

Fans alerts / reports out to multiple channels:
  - Email   (SMTP, stdlib smtplib)
  - SMS     (Twilio Programmable SMS, stdlib urllib)
  - WhatsApp (Twilio WhatsApp API OR Meta WhatsApp Cloud API, stdlib urllib)
  - Chat    (Slack / Microsoft Teams incoming webhook, stdlib urllib)

Design rules (see rules.md §4, §5):
  * Stdlib only — no pip dependencies, runs in the existing python:alpine image.
  * SECRETS COME FROM ENV ONLY (never settings.json plaintext).
  * SAFE BY DEFAULT: if a channel is not fully configured, the gateway runs in
    DRY-RUN mode — it logs exactly what it *would* send and performs no network
    call. Nothing leaves the host until an operator sets the env credentials.
  * Every dispatch returns a structured result for the enterprise audit log.

Environment variables
----------------------
  Email / SMTP:
    MOH_SMTP_HOST, MOH_SMTP_PORT (default 587), MOH_SMTP_USER,
    MOH_SMTP_PASSWORD, MOH_SMTP_FROM, MOH_SMTP_STARTTLS (default "1")
  Twilio (SMS + WhatsApp):
    MOH_TWILIO_SID, MOH_TWILIO_TOKEN,
    MOH_TWILIO_SMS_FROM         (e.g. "+14155551234")
    MOH_TWILIO_WHATSAPP_FROM    (e.g. "whatsapp:+14155238886")
  Meta WhatsApp Cloud API (alternative to Twilio WhatsApp):
    MOH_META_WA_TOKEN, MOH_META_WA_PHONE_ID
  Routing (comma-separated recipients):
    MOH_EMAIL_TO, MOH_SMS_TO, MOH_WHATSAPP_TO
  Chat webhooks:
    MOH_SLACK_WEBHOOK, MOH_TEAMS_WEBHOOK
"""

import os
import json
import ssl
import base64
import smtplib
import urllib.request
import urllib.parse
import urllib.error
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime

# Severity → default channel routing (overridable via settings.json -> notifications)
DEFAULT_SEVERITY_ROUTING = {
    "CRITICAL": ["email", "whatsapp", "sms", "chat"],
    "WARNING": ["email", "chat"],
    "INFO": ["chat"],
}

SEVERITY_EMOJI = {"CRITICAL": "🔴", "WARNING": "🟠", "INFO": "🔵"}


def _env(name, default=""):
    return os.environ.get(name, default).strip()


def _split(csv):
    return [x.strip() for x in csv.split(",") if x.strip()]


class ChannelResult:
    """One channel's outcome — becomes part of the audit record."""

    def __init__(self, channel, status, detail, dry_run=False):
        self.channel = channel
        self.status = status          # "sent" | "dry_run" | "skipped" | "error"
        self.detail = detail
        self.dry_run = dry_run

    def to_dict(self):
        return {
            "channel": self.channel,
            "status": self.status,
            "detail": self.detail,
            "dry_run": self.dry_run,
        }


class NotificationGateway:
    def __init__(self, audit_cb=None):
        """audit_cb(event_dict) is called for every dispatch (e.g. append to events_history.json)."""
        self.audit_cb = audit_cb

    # ---------------------------------------------------------------- config
    def channel_status(self):
        """Report which channels are configured (no secrets exposed)."""
        return {
            "email": bool(_env("MOH_SMTP_HOST") and _env("MOH_EMAIL_TO")),
            "sms": bool(_env("MOH_TWILIO_SID") and _env("MOH_TWILIO_TOKEN")
                        and _env("MOH_TWILIO_SMS_FROM") and _env("MOH_SMS_TO")),
            "whatsapp": bool(self._whatsapp_provider() and _env("MOH_WHATSAPP_TO")),
            "chat": bool(_env("MOH_SLACK_WEBHOOK") or _env("MOH_TEAMS_WEBHOOK")),
        }

    def _whatsapp_provider(self):
        if _env("MOH_TWILIO_SID") and _env("MOH_TWILIO_TOKEN") and _env("MOH_TWILIO_WHATSAPP_FROM"):
            return "twilio"
        if _env("MOH_META_WA_TOKEN") and _env("MOH_META_WA_PHONE_ID"):
            return "meta"
        return None

    # ------------------------------------------------------------- formatting
    @staticmethod
    def format_text(alert):
        sev = alert.get("severity", "INFO").upper()
        emoji = SEVERITY_EMOJI.get(sev, "⚪")
        return (
            f"{emoji} [{sev}] {alert.get('name', 'Alert')}\n"
            f"Target : {alert.get('target', 'n/a')}\n"
            f"Status : {alert.get('status', 'Firing')}\n"
            f"Since  : {alert.get('since', 'n/a')}\n"
            f"Detail : {alert.get('message', '')}\n"
            f"— Meghadoot Observability Hub"
        )

    @staticmethod
    def format_html(alert):
        sev = alert.get("severity", "INFO").upper()
        color = {"CRITICAL": "#ee0000", "WARNING": "#f59e0b", "INFO": "#00a8a8"}.get(sev, "#64748b")
        return f"""\
<div style="font-family:Arial,sans-serif;max-width:640px;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">
  <div style="background:{color};color:#fff;padding:14px 18px;font-weight:700">
    {SEVERITY_EMOJI.get(sev,'')} {sev} &middot; {alert.get('name','Alert')}
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:14px">
    <tr><td style="padding:8px 18px;color:#64748b">Target</td><td style="padding:8px 18px"><b>{alert.get('target','n/a')}</b></td></tr>
    <tr><td style="padding:8px 18px;color:#64748b">Status</td><td style="padding:8px 18px">{alert.get('status','Firing')}</td></tr>
    <tr><td style="padding:8px 18px;color:#64748b">Since</td><td style="padding:8px 18px">{alert.get('since','n/a')}</td></tr>
    <tr><td style="padding:8px 18px;color:#64748b;vertical-align:top">Detail</td><td style="padding:8px 18px">{alert.get('message','')}</td></tr>
  </table>
  <div style="padding:10px 18px;background:#f8fafc;color:#94a3b8;font-size:12px">
    Meghadoot Observability Hub &middot; State Bank of India &times; Red Hat OpenShift
  </div>
</div>"""

    # ---------------------------------------------------------------- channels
    def send_email(self, alert):
        host = _env("MOH_SMTP_HOST")
        to = _split(_env("MOH_EMAIL_TO"))
        if not host or not to:
            return ChannelResult("email", "dry_run",
                                 f"would email {len(to) or '0'} recipient(s); MOH_SMTP_HOST/MOH_EMAIL_TO not set",
                                 dry_run=True)
        port = int(_env("MOH_SMTP_PORT", "587") or "587")
        sender = _env("MOH_SMTP_FROM") or _env("MOH_SMTP_USER") or "moh@localhost"
        sev = alert.get("severity", "INFO").upper()
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"[MOH][{sev}] {alert.get('name','Alert')} — {alert.get('target','')}"
        msg["From"] = sender
        msg["To"] = ", ".join(to)
        msg.attach(MIMEText(self.format_text(alert), "plain"))
        msg.attach(MIMEText(self.format_html(alert), "html"))
        try:
            with smtplib.SMTP(host, port, timeout=15) as s:
                if _env("MOH_SMTP_STARTTLS", "1") != "0":
                    s.starttls(context=ssl.create_default_context())
                user, pw = _env("MOH_SMTP_USER"), _env("MOH_SMTP_PASSWORD")
                if user and pw:
                    s.login(user, pw)
                s.sendmail(sender, to, msg.as_string())
            return ChannelResult("email", "sent", f"emailed {len(to)} recipient(s) via {host}:{port}")
        except Exception as e:  # noqa: BLE001 — surface any SMTP failure to the audit log
            return ChannelResult("email", "error", f"SMTP error: {e}")

    def _twilio_message(self, from_, to, body):
        sid, token = _env("MOH_TWILIO_SID"), _env("MOH_TWILIO_TOKEN")
        url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
        data = urllib.parse.urlencode({"From": from_, "To": to, "Body": body}).encode()
        req = urllib.request.Request(url, data=data, method="POST")
        auth = base64.b64encode(f"{sid}:{token}".encode()).decode()
        req.add_header("Authorization", f"Basic {auth}")
        with urllib.request.urlopen(req, timeout=15) as r:  # noqa: S310 — fixed Twilio host
            return r.status

    def send_sms(self, alert):
        from_ = _env("MOH_TWILIO_SMS_FROM")
        to = _split(_env("MOH_SMS_TO"))
        if not (_env("MOH_TWILIO_SID") and _env("MOH_TWILIO_TOKEN") and from_ and to):
            return ChannelResult("sms", "dry_run",
                                 "would send SMS via Twilio; MOH_TWILIO_* / MOH_SMS_TO not set", dry_run=True)
        body = self.format_text(alert)[:1500]
        sent, errors = 0, []
        for num in to:
            try:
                self._twilio_message(from_, num, body)
                sent += 1
            except Exception as e:  # noqa: BLE001
                errors.append(f"{num}: {e}")
        if errors:
            return ChannelResult("sms", "error", f"sent {sent}/{len(to)}; errors: {'; '.join(errors)}")
        return ChannelResult("sms", "sent", f"SMS sent to {sent} recipient(s)")

    def send_whatsapp(self, alert):
        provider = self._whatsapp_provider()
        to = _split(_env("MOH_WHATSAPP_TO"))
        if not provider or not to:
            return ChannelResult("whatsapp", "dry_run",
                                 "would send WhatsApp; Twilio WhatsApp / Meta Cloud API creds or MOH_WHATSAPP_TO not set",
                                 dry_run=True)
        body = self.format_text(alert)[:1500]
        sent, errors = 0, []
        if provider == "twilio":
            from_ = _env("MOH_TWILIO_WHATSAPP_FROM")
            for num in to:
                dest = num if num.startswith("whatsapp:") else f"whatsapp:{num}"
                try:
                    self._twilio_message(from_, dest, body)
                    sent += 1
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{num}: {e}")
        else:  # meta cloud api
            token, phone_id = _env("MOH_META_WA_TOKEN"), _env("MOH_META_WA_PHONE_ID")
            url = f"https://graph.facebook.com/v21.0/{phone_id}/messages"
            for num in to:
                payload = {"messaging_product": "whatsapp", "to": num.replace("whatsapp:", ""),
                           "type": "text", "text": {"body": body}}
                req = urllib.request.Request(url, data=json.dumps(payload).encode(), method="POST")
                req.add_header("Authorization", f"Bearer {token}")
                req.add_header("Content-Type", "application/json")
                try:
                    with urllib.request.urlopen(req, timeout=15):  # noqa: S310
                        sent += 1
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{num}: {e}")
        if errors:
            return ChannelResult("whatsapp", "error", f"sent {sent}/{len(to)} via {provider}; errors: {'; '.join(errors)}")
        return ChannelResult("whatsapp", "sent", f"WhatsApp ({provider}) sent to {sent} recipient(s)")

    def send_chat(self, alert):
        slack, teams = _env("MOH_SLACK_WEBHOOK"), _env("MOH_TEAMS_WEBHOOK")
        if not slack and not teams:
            return ChannelResult("chat", "dry_run",
                                 "would post to Slack/Teams; MOH_SLACK_WEBHOOK/MOH_TEAMS_WEBHOOK not set", dry_run=True)
        text = self.format_text(alert)
        sent, errors = [], []
        for name, hook, payload in (
            ("slack", slack, {"text": text}),
            ("teams", teams, {"text": text}),
        ):
            if not hook:
                continue
            req = urllib.request.Request(hook, data=json.dumps(payload).encode(), method="POST")
            req.add_header("Content-Type", "application/json")
            try:
                with urllib.request.urlopen(req, timeout=15):  # noqa: S310
                    sent.append(name)
            except Exception as e:  # noqa: BLE001
                errors.append(f"{name}: {e}")
        if errors:
            return ChannelResult("chat", "error", f"posted {sent}; errors: {'; '.join(errors)}")
        return ChannelResult("chat", "sent", f"posted to {', '.join(sent)}")

    # ---------------------------------------------------------------- dispatch
    def dispatch(self, alert, channels=None, routing=None):
        """Send one alert to the requested channels (or severity-routed defaults).
        Returns an audit-ready dict; also invokes audit_cb if provided."""
        sev = alert.get("severity", "INFO").upper()
        if channels is None:
            routing = routing or DEFAULT_SEVERITY_ROUTING
            channels = routing.get(sev, routing.get("INFO", ["chat"]))

        handlers = {
            "email": self.send_email,
            "sms": self.send_sms,
            "whatsapp": self.send_whatsapp,
            "chat": self.send_chat,
        }
        results = []
        for ch in channels:
            h = handlers.get(ch)
            results.append(h(alert).to_dict() if h
                           else ChannelResult(ch, "skipped", "unknown channel").to_dict())

        any_sent = any(r["status"] == "sent" for r in results)
        any_dry = any(r["status"] == "dry_run" for r in results)
        record = {
            "id": f"ntf-{int(datetime.now().timestamp())}",
            "title": f"Notification dispatched: {alert.get('name', 'Alert')}",
            "type": "Info" if any_sent else ("Warning" if any_dry else "Critical"),
            "target": alert.get("target", "n/a"),
            "message": f"Alert '{alert.get('name','Alert')}' [{sev}] fanned to channels: "
                       + ", ".join(f"{r['channel']}={r['status']}" for r in results),
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "read": False,
            "results": results,
        }
        if self.audit_cb:
            try:
                self.audit_cb(record)
            except Exception:  # noqa: BLE001 — auditing must never break delivery
                pass
        return record


if __name__ == "__main__":
    # Manual smoke test — runs entirely in dry-run unless env creds are set.
    gw = NotificationGateway(audit_cb=lambda e: print("AUDIT:", json.dumps(e, indent=2)))
    print("Channel status:", json.dumps(gw.channel_status(), indent=2))
    sample = {
        "name": "EtcdMemberDown", "severity": "CRITICAL", "target": "prod-cluster-mumbai",
        "status": "Firing", "since": "12 hours ago",
        "message": "etcd member 1 in mumbai is unresponsive. High-availability at risk.",
    }
    gw.dispatch(sample)
