# Deploying Meghadoot Observability Hub on OpenShift

## Build & push the image
```bash
podman build -t quay.delhi.sbi.in:8443/sbi/meghadoot-observability-hub:2.0.0 -f dashboard/Dockerfile .
podman push quay.delhi.sbi.in:8443/sbi/meghadoot-observability-hub:2.0.0
```

## Install (Helm)
```bash
# mock mode (demo) — zero clusters needed
helm install moh deploy/helm/meghadoot -n meghadoot --create-namespace

# live mode — federate the cluster's own monitoring stack + supply secrets
helm upgrade --install moh deploy/helm/meghadoot -n meghadoot \
  --set mohMode=live \
  --set backends.prometheusUrl=https://thanos-querier-openshift-monitoring.apps.<cluster> \
  --set-string secrets.MOH_SMTP_HOST=smtp.sbi.in \
  --set-string secrets.MOH_SMTP_PASSWORD=*** \
  --set-string secrets.MOH_TWILIO_SID=*** \
  --set-string secrets.MOH_TWILIO_TOKEN=*** \
  --set-string secrets.MOH_WHATSAPP_TO=+91XXXXXXXXXX \
  --set-string secrets.MOH_AAP_URL=https://aap.sbi.in \
  --set-string secrets.MOH_AAP_TOKEN=***
```

The chart renders: Deployment (non-root, restricted SCC), Service, Route (edge TLS),
ServiceAccount, optional Secret (notification/remediation/cluster creds), NetworkPolicy
(router-only ingress on 8080). Health probes hit `/api/v1/health`.

## Secrets — never commit real values
All `MOH_*` credentials are supplied as a Kubernetes Secret (env-injected), never in
`settings.json`. With `redactSecrets: true` the API masks tokens in `/settings` and
`/targets`. Prefer `--set-string secrets.*` at install time or a pre-created Secret.

## Integrating the open-source observability stack (single pane of glass)

MOH **federates** production OSS rather than re-implementing it. Deploy each tool the
normal way (operator/Helm) and point MOH at it — MOH embeds the live UI (Settings →
Observability Backends) and federates the API. This is how you approach Datadog/Dynatrace
capability with open source, without building it yourself:

| Need | Open-source repo | Deploy on OpenShift via | Wire into MOH |
|---|---|---|---|
| Metrics + alerts | `prometheus/prometheus`, `prometheus/alertmanager`, `thanos-io/thanos` | Cluster Monitoring / Cluster Observability Operator | `prometheus_url`, `alertmanager_url` |
| Dashboards/panels | `grafana/grafana` (or `perses/perses`) | Grafana Operator | `grafana_url` (embedded) |
| Logs (ELK/EFK→) | `grafana/loki` + `vectordotdev/vector` | Red Hat OpenShift Logging (LokiStack) | `loki_url` |
| Traces / APM | `grafana/tempo` + `open-telemetry/opentelemetry-collector` | Tempo + Red Hat build of OTel | (Grafana datasource) |
| Service mesh | `istio/istio` + `kiali/kiali` | Red Hat OpenShift Service Mesh | `kiali_url` (embedded) |
| AI root-cause / auto-triage | `robusta-dev/robusta`, `robusta-dev/holmesgpt` | Robusta Helm | webhook → MOH `/alerts/notify` |
| Auto-remediation | `ansible/event-driven-ansible` + AAP | AAP operator | `MOH_AAP_URL` / `MOH_EDA_WEBHOOK_URL` |

The **Embedded Consoles (OSS)** nav group surfaces Grafana, Kiali, Prometheus, Loki and
Alertmanager inside MOH; each shows a "configure URL" prompt until wired, then renders the
real tool. MOH adds the value those tools lack individually: one branded pane, cross-tool
**fleet** view, **root-cause** correlation, **enterprise reports**, and **mail/SMS/WhatsApp**
notification + **Ansible** remediation.

## Local development
```bash
./run.sh            # backend (mock) on :8080  — open /docs
./run.sh pf-dev     # PatternFly GUI on :5174 (proxies /api -> :8080)
MOH_MODE=live ./run.sh
```
