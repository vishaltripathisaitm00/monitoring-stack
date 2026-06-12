# Meghadoot Observability Hub (MOH): Architectural Blueprint & Deep-Dive Analysis

## 🎯 1. Product Motto & Core Philosophy

**Motto:** *"Do Not Reinvent, Federate."*

**Meghadoot Observability Hub (MOH)** is designed as an enterprise control plane, unified GUI, and diagnostics correlation engine sitting *on top* of the best-of-breed open-source observability stack that Red Hat already ships. 

MOH is not a metrics database, log store, or tracing backend. Instead, it federates and consolidates alerts, logs, tracing, and metrics across **Red Hat OpenShift (OCP), OpenShift Virtualization (KubeVirt), OpenShift AI (RHOAI), Ansible Automation Platform (AAP), and RHEL**, specifically hardened for sovereign and air-gapped deployments (such as State Bank of India (SBI) air-gapped clusters, running OCP versions 4.12 to 4.18+).

---

## 🛠️ 2. Technology Stack (What We Used)

MOH relies on a production-ready python/js tech stack mapped to Red Hat's native design ecosystem:

```mermaid
graph TD
    A[PatternFly GUI - React/TypeScript] -->|FastAPI JSON Requests| B[FastAPI Gateway - Python]
    B -->|httpx / K8s Client| C[OCP Cluster Monitoring - Prometheus/Thanos]
    B -->|httpx / LogQL| D[OpenShift Logging - Vector/Loki]
    B -->|httpx / Alertmanager API| E[Alertmanager]
    B -->|REST Trigger| F[Ansible Automation Platform / EDA]
    B -->|Pluggable Gateway| G[SMTP / Twilio / Meta API / Webhooks]
    B -->|Anthropic API / HolmesGPT| H[AI Root-Cause Diagnostics]
```

### 🎨 Frontend UI
*   **Design System:** **PatternFly** (Red Hat's official enterprise design system, ensuring consistency with the native OpenShift console).
*   **Chart Engine:** `@patternfly/react-charts` (built on Victory charts), replacing hand-drawn SVGs.
*   **Framework:** React 19, TypeScript, and Vitest + Testing Library for frontend component unit tests.

### 🐍 Backend API
*   **Framework:** **FastAPI (Python)** providing an ASGI application layer with typed routers, OpenAPI docs (`/docs`), and pluggable connectors.
*   **Fallback Web Server:** Standard python `http.server` implementation (`mos_server.py`) retained as a zero-dependency backup runner.
*   **HTTP Client:** `httpx` for making non-blocking federated requests to Prometheus, Thanos, Loki, and Alertmanager.
*   **Kubernetes Interface:** Native `kubernetes` Python client for querying OpenShift API servers.
*   **Certificate Parsing:** `cryptography` library for live x509 SSL certificate extraction and expiration validations.

---

## ⚙️ 3. Core Engines of MOH

MOH is built around four primary backend engines:

### 1️⃣ Federated Discovery & Telemetry Engine (`connectors/live.py`)
MOH does not write mock values to database stores; it queries the running environment:
*   **Inventory Discovery:** Automatically interrogates cluster API servers to map active CRDs: `ClusterVersion`, `ClusterOperator`, `MachineConfigPool`, `BareMetalHost`, `VirtualMachine` (KubeVirt), `DataScienceCluster` (RHOAI), and operator subscriptions.
*   **Telemetry Aggregation:** Performs real-time LogQL and PromQL queries to fetch operational metrics (`kubevirt_vmi_phase`, `DCGM_FI_DEV_GPU_UTIL`, `etcd_disk_wal_fsync_duration_seconds`, etc.) from Prometheus and Loki stacks.
*   **Secrets-Based Discovery:** Interrogates target namespaces for TLS secret configurations, parsing x509 validity directly from active cluster secrets.

### 2️⃣ Diagnostics & KCS Correlation Engine (`diagnostics.py`)
Provides deterministic and AI-assisted root-cause analysis:
*   **KCS Rules Matcher:** Cross-references active alarms against Red Hat KCS (Knowledge Connection Services) solutions to identify common errors (e.g., Quay registry TLS failures, slow etcd WAL fsync, disk pressure, and node out-of-memory states).
*   **AI Narrative Generator:** Integrates with Anthropic Claude API (`MOH_ANTHROPIC_API_KEY`) and HolmesGPT to generate human-readable alert summaries and recommended remediation commands.
*   **must-gather Orchestrator:** Triggers OpenShift diagnostic bundles on critical failures.

### 3️⃣ Notification & Reporting Gateway (`notifications.py`)
A single, centralized portal that forwards alerts and generated HTML/PDF reports to external channels:
*   **Supported Channels:**
    *   *Email:* SMTP with secure HTML attachment rendering.
    *   *SMS:* Twilio Programmable SMS or telco SMPP gateway.
    *   *WhatsApp:* Meta Cloud API or Twilio WhatsApp endpoint.
    *   *Chat Webhooks:* Slack and Microsoft Teams alerts.
    *   *Enterprise Ticketing:* ServiceNow & Jira REST integration.
*   **Routing Rules:** Alerts are dynamically routed based on severity levels (e.g. Critical alerts fan-out to WhatsApp, SMS, and ticketing, while Warnings default to email and chat).

### 4️⃣ Remediation & Automation Engine (`remediation.py`)
Connects the observability layer back to Ansible automation:
*   Sends REST webhooks to trigger **AAP (Ansible Automation Platform)** job templates or **Event-Driven Ansible (EDA)** rulebooks.
*   Enforces strict write separation: The dashboard operates in a **Read-Only** credential scope, and all actions that modify state must run through audited Ansible playbooks.

---

## 🖥️ 4. GUI Views (PatternFly Console Layout)

The **PatternFly** frontend organizes the control plane into 11 main views grouped inside the app shell:

```
Meghadoot Observability Hub (MOH) Navigation
├── 📈 Command Centre (Multi-cluster fleet health aggregation)
├── 📊 Resource Telemetry (Visualized CPU, GPU, memory, and VMI charts)
├── ⚙️ Cluster Operators (A matrix showing status of OCP's 30+ operator pods)
├── 💾 etcd Deep Health (fsync time metrics, watches, and DB defrag states)
├── 🔑 Certificate Lifecycle (Traffic-light status of system, etcd, and Ingress certs)
├── 🌐 Disconnected Stack (Quay registries, pull secrets, and ICSP mirrors)
├── 📦 Binary Store (Bastion utility tools: oc, kubectl, openshift-install versions)
├── 🔔 Alerting & Diagnostics (Real-time Alertmanager list with drawer context)
├── 🎛️ Notification Gateway (Opt-in configurations per notification channel)
├── 📝 Diagnostic Records (Audit logs of Must-Gather bundles and past evaluations)
└── 🗃️ Target Registry (Targets list mapping active OCP and RHEL hosts)
```

*   **Certificate Expiration Color-Coding:** Uses traffic-light colors:
    *   🟢 `Green`: Expiration > 60 days
    *   🟡 `Amber`: Expiration between 30 and 60 days
    *   🔴 `Red`: Expiration < 30 days (copy-to-clipboard renewal commands appear automatically).
*   **Air-Gapped Compliance (Disconnected Stack View):** Specially designed to monitor air-gapped dependencies, checking Quay registry sync age, pull-secret expiry dates, and the local bastion binary inventory status.

---

## 🔒 5. Security Architecture

*   **Secrets Sanitization:** Secrets (SMTP configurations, Twilio credentials, and OpenShift bearer tokens) are managed via env vars and Kubernetes Secrets. The `/api/v1/settings` API uses a strict `MOH_REDACT_SECRETS` mask-on-read parser.
*   **Least Privilege:** All target collection processes execute using read-only service accounts.
*   **Audit Logging:** Append-only event store (`events_history.json`) tracks every manual remediation trigger, report download, and notification dispatch for compliance reviews.
