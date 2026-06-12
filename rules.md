# MEGHADOOT OBSERVABILITY HUB (MOH) — MASTER PLAN & ENGINEERING RULES

**Product:** Meghadoot Observability Hub — a single-pane control plane for the **Red Hat** ecosystem
**Scope:** OpenShift (OCP / RHCOS), OpenShift Virtualization (KubeVirt), OpenShift AI (RHOAI), Ansible Automation Platform (AAP), RHEL — across APM, logging (ELK/EFK → Loki), tracing, and service mesh.
**Owner:** Vishal Tripathi
**Reference target:** SBI sovereign / air-gapped OCP (4.12 → 4.18+)
**Doc status:** Living document. Updated 2026-06-11.

---

## 0. CORE PRINCIPLE — DO NOT REINVENT, FEDERATE

> MOH is **not** a metrics database, not a log store, not a tracing backend.
> MOH is the **enterprise control plane + unified GUI + diagnostics & notification engine**
> that sits *on top of* the best-of-breed open-source observability stack Red Hat already ships.

Every capability below maps to a **production-ready open-source project**. We integrate and orchestrate; we do not re-implement. Anything we build ourselves is limited to: (a) the unified GUI, (b) the federation/aggregation API, (c) the discovery + diagnostics correlation engine, (d) the notification/report gateway.

This kills three problems in the current codebase at once:
1. Mock data (`random.seed`) → replaced by real federated queries against Prometheus/Loki/etc.
2. 4,100-line `App.jsx` + hand CSS → replaced by **PatternFly** (Red Hat's own design system — the OpenShift console is built on it).
3. `http.server` toy backend → replaced by a real ASGI app (FastAPI) with typed routes, auth, and pluggable connectors.

---

## 1. RED HAT PRODUCT → OPEN-SOURCE STACK MAPPING

| Capability (what user asked for) | Red Hat product | Upstream OSS we reuse | Repo |
|---|---|---|---|
| Metrics / APM | OCP Cluster Monitoring, Cluster Observability Operator (COO) | Prometheus, Thanos, Alertmanager | `prometheus/prometheus`, `thanos-io/thanos`, `prometheus/alertmanager` |
| Dashboards | OCP console / COO | Perses, Grafana | `perses/perses`, `grafana/grafana` |
| Distributed tracing (APM) | Red Hat build of OpenTelemetry + Tempo | OpenTelemetry Collector, Tempo | `open-telemetry/opentelemetry-collector`, `grafana/tempo` |
| Logging (ELK / EFK replacement) | Red Hat OpenShift Logging (Vector + LokiStack) | Vector, Loki | `vectordotdev/vector`, `grafana/loki` |
| Legacy ELK/EFK (if mandated) | — | Elasticsearch, Fluentd/Fluent Bit, Kibana | `elastic/elasticsearch`, `fluent/fluent-bit` |
| Service mesh | Red Hat OpenShift Service Mesh (Istio) | Istio, Kiali | `istio/istio`, `kiali/kiali` |
| Virtualization | OpenShift Virtualization | KubeVirt + kubevirt metrics | `kubevirt/kubevirt` |
| AI / GPU | OpenShift AI (RHOAI) | Open Data Hub, KServe, vLLM, DCGM | `opendatahub-io/*`, `kserve/kserve`, `NVIDIA/dcgm-exporter`, `NVIDIA/gpu-operator` |
| Automation / remediation | Ansible Automation Platform, Event-Driven Ansible | Ansible, ansible-rulebook | `ansible/ansible`, `ansible/event-driven-ansible` |
| AI root-cause / diagnostics | — | Robusta + HolmesGPT | `robusta-dev/robusta`, `robusta-dev/holmesgpt` |
| Enterprise GUI design system | OpenShift Console design language | **PatternFly** | `patternfly/patternfly-react`, `patternfly/patternfly` |

**Primary documentation sources (always cite latest + the cluster's running version):**
- docs.redhat.com → OpenShift Container Platform (per-version: 4.12 … 4.18)
- docs.redhat.com → OpenShift Virtualization, OpenShift AI, Service Mesh, Logging, AAP
- access.redhat.com → KCS solutions (etcd latency thresholds, must-gather, cert rotation)
- patternfly.org → component + design tokens

---

## 2. ENTERPRISE DESIGN SYSTEM (Apple / Google / Red Hat discipline)

The "enterprise principle followed by Apple, Google, Red Hat" is **a single design system with tokens, not bespoke CSS per screen.** We adopt **PatternFly** because it *is* Red Hat's enterprise system and gives us, for free:

- Design tokens (color/space/typography/elevation) → consistency Apple/Google enforce via HIG/Material.
- Accessible (WCAG 2.1 AA) components: tables, charts, toolbars, drawers, masthead, nav, empty/loading/error states.
- Built-in **states** (loading skeleton, empty, error, danger) so there are "no dead ends."
- Charts via `@patternfly/react-charts` (Victory) — replaces the hand-drawn SVG charts.

Migration rule: new screens are PatternFly-first. The SBI/Red Hat brand (teal `#00a8a8`, Red Hat red `#ee0000`) is applied **only** as token overrides, never as one-off inline styles.

Component hierarchy (atomic, every micro-component re-designed under one system):
`tokens → primitives (Button, Badge, Label) → patterns (StatusCard, MetricTile, DiagnosticDrawer) → views (16 modules) → app shell (Masthead + Nav)`.

---

## 3. DISCOVERY & DIAGNOSTICS ENGINE

Three depths, all read-only and credential-scoped from `targets.json`:

1. **Inventory discovery** — enumerate real objects: `oc get clusterversion / co / nodes / mcp / csv / subscription / catalogsource / vm / vmi / inferenceservice / clusterpolicy / baremetalhost`.
2. **Telemetry correlation** — pull KPIs from each cluster's own Prometheus/Thanos (`kubevirt_vmi_phase`, `DCGM_FI_DEV_GPU_UTIL`, `etcd_disk_wal_fsync_duration_seconds`, `cluster_operator_degraded`, `apiserver_request_duration_seconds`).
3. **Deep diagnostics** — on anomaly: targeted `oc adm must-gather`, `etcdctl endpoint health`, log slice from Loki (LogQL), and (optional) **HolmesGPT** AI root-cause that explains the alert in plain language with a remediation command.

CRDs / metrics / air-gap checks already specified in the appendix (§A) remain authoritative.

---

## 4. NOTIFICATION & REPORTING GATEWAY (mail / message / WhatsApp)

A single **Notification Gateway** module fans every alert/report to multiple channels. Standard pattern: Alertmanager (and MOH-internal checks) → MOH gateway → channels.

| Channel | Mechanism (production-ready) |
|---|---|
| **Email** | SMTP (stdlib `smtplib` / Alertmanager `email_configs`) — HTML enterprise report attached |
| **SMS** | Twilio Programmable SMS, or telco SMPP gateway |
| **WhatsApp** | Twilio WhatsApp API **or** Meta WhatsApp Cloud API (template messages) |
| **Chat** | Slack / Microsoft Teams incoming webhooks |
| **Ticketing** | ServiceNow / Jira REST (enterprise record of the incident) |
| **Auto-remediation** | Event-Driven Ansible rulebook trigger |

Rules:
- Every channel is **opt-in per severity** (e.g. CRITICAL → WhatsApp + email + SMS; WARNING → email + chat).
- Secrets (SMTP password, Twilio SID/token, Meta token) live in env / mounted Secret — **never** in `settings.json` plaintext (current `settings.json` storing tokens in clear is a finding to fix).
- Every send is logged to `events_history.json` as an enterprise audit record (who/what/when/channel/result).
- Reports are generated as HTML/PDF "enterprise record" and can be both downloaded and emailed.

---

## 5. SECURITY & DATA MODEL

- **No plaintext secrets at rest.** Move cluster tokens, pull-secrets, SMTP/Twilio creds to env vars or K8s Secrets; `settings.json` keeps only non-sensitive config + references.
- Backend runs as non-root (already `USER 1001` in Dockerfile) — keep OCP-restricted SCC compatible.
- All cluster access is **read-only** by RBAC; remediation goes through AAP/EDA with its own audited credentials, not the dashboard's.
- Audit every mutating action (silence, remedy, report, notification) to an append-only event log.

---

## 6. PHASED DELIVERY ROADMAP

> Each phase is independently shippable. ✅ done · 🚧 in progress · ⬜ planned

### Phase 0 — Baseline (existing demo) ✅
- React GUI + Python mock API + data_store JSON + Dockerfile. (As-is today.)

### Phase 1 — Notification & Reporting Gateway 🚧  *(current)*
- `mos_hub/notifications.py`: pluggable channels — Email (SMTP), SMS/WhatsApp (Twilio), Chat (Slack/Teams webhook), with env-based secrets + audit logging.
- Wire `/api/v1/alerts/notify` + auto-notify on CRITICAL.
- Channel config in settings (non-secret) + `/api/v1/notifications/test`.
- **No external network call unless explicitly configured** (safe default = dry-run that logs intent).

### Phase 2 — Real backend (FastAPI) + real connectors ✅
- `mos_hub/app.py`: FastAPI port of the whole `/api/v1/*` contract (+ OpenAPI `/docs`). The legacy `mos_server.py` is kept as a stdlib fallback.
- `mos_hub/connectors/`: `mock.py`, `clients.py` (Prometheus/Loki/Alertmanager via httpx + OpenShift via kubernetes client), `live.py`, factory `__init__.py`.
- `MOH_MODE=mock|live` flag — **verified**: live mode makes real kube-client calls and degrades to mock per-call on error, so the demo still runs with zero clusters.

### Phase 3 — PatternFly GUI rebuild ✅
- `frontend-pf/` is the **single enterprise GUI** (real Red Hat design system + fonts), served at **`/`** by the backend. The legacy hand-built GUI was removed. 11 views in 5 nav groups: Command Centre (fleet), **Resource Telemetry (`@patternfly/react-charts`)**, Cluster Operators (filterable matrix), etcd Deep Health, Certificate Lifecycle, Disconnected Stack, Binary Store, Alerting & Diagnostics (drawer), Notification Gateway, Diagnostic Records, Target Registry. All wired to the live API; builds clean.
- **Render QA**: `vitest` + Testing Library mounts every view with mocked APIs (12/12 pass) — verifies the GUI runs at runtime, not just compiles. Container builds the GUI via multi-stage Docker.

### Phase 4 — Diagnostics + AI root-cause ✅ (core)
- `mos_hub/diagnostics.py`: rule-based root-cause engine (Red Hat KCS knowledge base: etcd, Quay TLS, connectivity, disk pressure, degraded operators) + optional Claude API narrative (`MOH_ANTHROPIC_API_KEY`). Endpoint `POST /api/v1/diagnostics`.
- Next: `oc adm must-gather` orchestration + Loki LogQL slices in the drawer; optional Robusta/HolmesGPT.

### Phase 5 — Multi-cluster fleet + AAP remediation ✅
- `GET /api/v1/fleet` aggregates health across all targets. `mos_hub/remediation.py`: triggers **AAP job templates** or **Event-Driven Ansible** webhooks (env-config, dry-run safe, separation-of-duty creds); wired into `/api/v1/alerts/remedy`.
- Enterprise data layer `ocp_facts.py`: 30+ operator matrix, etcd deep health, cert lifecycle, disconnected stack, bastion binary inventory + RHCOS images.
- **Live certificate collection**: `LiveProvider.certificates()` reads `kubernetes.io/tls` secrets across platform namespaces and parses x509 expiry (`cryptography`) → real traffic-light status; mock fallback.
- Next: Thanos cross-cluster federation; live etcd via `oc rsh`+etcdctl pod-exec.

### Phase 6 — Hardening & delivery ✅
- Secrets: `MOH_REDACT_SECRETS=1` (mask-merge on save) + **env-sourced** cluster/backend creds (`MOH_OCP_TOKEN`, `MOH_PROMETHEUS_URL`, …) override `settings.json`. `scripts/moh-must-gather.sh` produces a redacted diagnostics bundle.
- Helm chart `deploy/helm/meghadoot` (Deployment non-root/restricted-SCC, Service, Route edge-TLS, ServiceAccount, Secret, NetworkPolicy) — `helm lint` clean. Multi-stage Dockerfile (node build + python slim). `deploy/README.md`.
- Next: move `settings.json` cluster tokens fully into the Secret; OLM Operator packaging.

---

## APPENDIX A — RED HAT TECHNICAL REFERENCE (authoritative specs)

### A.1 CRDs to parse
- **Virtualization:** `VirtualMachine`, `VirtualMachineInstance`, `VirtualMachineInstanceMigration`, `DataVolume` (kubevirt.io / cdi.kubevirt.io).
- **AI:** `DSCInitialization`, `DataScienceCluster` (opendatahub.io), `InferenceService` (serving.kserve.io), `ClusterPolicy` (gpu.nvidia.com).
- **Cluster:** `ClusterOperator`, `ClusterVersion`, `Infrastructure`, `Network` (config.openshift.io); `Subscription`, `CatalogSource`, `CSV`, `InstallPlan` (operators.coreos.com); `MachineConfigPool`/`MachineConfig`; `BareMetalHost`.

### A.2 Key Prometheus metrics
- Virt: `kubevirt_vm_info`, `kubevirt_vmi_phase`, migration bandwidth/timestamp counters, guest `node-exporter` presence.
- AI/GPU: `DCGM_FI_DEV_GPU_UTIL`, `DCGM_FI_DEV_MEM_COPY_UTIL`, `DCGM_FI_DEV_GPU_TEMP`, `kserve_inferenceservice_request_duration_seconds`.
- Platform: `etcd_disk_wal_fsync_duration_seconds_bucket`, `etcd_network_peer_round_trip_time_seconds_bucket`, `apiserver_request_duration_seconds`, `cluster_operator_degraded`.

### A.3 Disconnected / air-gap mandatory checks
1. Quay mirror sync time, Quay pod health (`quay-app/postgres/redis`), TLS cert validity.
2. ICSP / `ImageDigestMirrorSet` mappings (e.g. `quay.delhi.sbi.in:8443` → `registry.redhat.io`).
3. Pull-secret validity/expiry (`/var/lib/kubelet/config.json`).
4. Binary store on bastion: `oc`, `kubectl`, `oc-mirror`, `openshift-install`, `mirror-registry`, `helm`, `butane`, `coreos-installer` — version + SHA256 + last-updated; RHCOS ISO/rootfs inventory.

### A.4 etcd deep-health (SSH → `oc rsh` → `etcdctl`)
`member list -w table`, `endpoint health --cluster`, `endpoint status --cluster -w table`, `alarm list`; thresholds: slow-apply > 500ms (KCS), watch DB size, defrag cadence, peer RTT.

### A.5 Certificates tracked (traffic-light: >60d green / 30–60d amber / <30d red)
kube-apiserver serving, etcd serving + peer, ingress default, service-ca signing, kubelet client, Quay TLS, custom-domain cert. Provide renewal commands (copy-to-clipboard) + auto-rotation status.

### A.6 Cluster Operator matrix
All ~30 OCP operators; per-row `Available/Progressing/Degraded` with `Since`, expandable conditions + related pods; filters (Degraded/Progressing/Unavailable); sort by name/status/version.

---

## APPENDIX B — DESIGN TOKENS (brand overlay on PatternFly)

```css
--moh-bg-dark:      #070a13;   --moh-bg-light: #f8fafc;
--moh-card:         rgba(13,20,38,0.72);
--sbi-teal:         #00a8a8;   --sbi-teal-light: #2dd4bf;
--rh-red:           #ee0000;   /* official Red Hat red */
--state-green:      #10b981;   --state-amber: #f59e0b;  --state-red: #ef4444;
--terminal-bg:      #020617;   --terminal-fg: #22d3ee;
/* Type: Outfit (headings) · Plus Jakarta Sans (body) · JetBrains Mono (code) */
```
Status dots glow: green=Healthy, amber=Warning/Progressing, red=Critical/Degraded. Micro-interactions: accordion expand, hover-lift, badge pulse on active alerts — applied via tokens, not per-component CSS.
