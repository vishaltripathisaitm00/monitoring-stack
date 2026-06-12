# Indrajāla Neural Engine: Architectural Blueprint & Deep-Dive Analysis

## 🎯 1. Mission and Motto of the Product

**Motto:** *"A fully autonomous, self-improving, quantum-resistant, air-gapped infrastructure neural engine that replaces operations teams entirely."*

The core philosophy of **Indrajāla** (named after the Sanskrit concept of "Indra's Net" — an infinite, interconnected web of nodes representing the universe) is to achieve **Zero-Ops**. Rather than simply alerting human operators, Indrajāla aims to autonomously monitor, diagnose, and heal enterprise Kubernetes and hybrid-cloud infrastructure in real-time, operating with zero-trust security and complete air-gapped independence.

---

## 🛠️ 2. Core Technology Stack (What We Used)

Indrajāla is built using a highly optimized, dual-tier system composed of a high-performance **Rust Systems Backend** and a premium, spatial **React/Next.js Frontend**.

```mermaid
graph TD
    A[Aether GUI - React/Next.js] -->|HTTPS REST / SSE| B[Aether BFF - Express Node.js]
    B -->|gRPC / Local IPC| C[Indrajāla Neural Engine - Single Rust Binary]
    C -->|kube-rs API| D[Kubernetes / OpenShift Clusters]
    C -->|Bollard API| E[Sandboxed Docker Executions]
    C -->|SurrealDB / Heed| F[State & Memory Stores]
    C -->|Rig Abstraction| G[AI Providers & Local Braincore]
```

### 🦀 Rust Systems Backend
To ensure sub-millisecond execution times, absolute memory safety, and post-quantum security, the backend is written entirely in Rust and compiles into a **single static executable (~18–22 MB)**.
*   **Async Runtime:** `tokio` (running full multi-threaded executor) and `tokio-util` (for advanced select/timeout loops).
*   **JSON & Serialization:** `serde` and `serde_json` for robust mapping; `simd-json` is used in fast streaming query pipelines.
*   **Database & Storage:** `surrealdb` (for temporal graph query execution) and `heed` (LMDB bindings for hot cache state storage).
*   **Kubernetes Client:** `kube` and `k8s-openapi` (tracking OpenShift/Kubernetes clusters natively via Informers).
*   **Sandboxing:** `bollard` for containerized code verification runs.

### ⚛️ Frontend GUI (Aether)
The frontend dashboard provides an intuitive, Apple-like spatial experience:
*   **Core Framework:** React 19+ and Next.js (Dashboard Route Handler).
*   **Component System:** Radix UI primitives styled via ShadCN with custom animations.
*   **Styling:** TailwindCSS and custom variables for enterprise dark/light modes.
*   **State & Caching:** React Query v5 (TanStack Query) for declarative server state management.
*   **Animations:** Framer Motion for premium micro-animations and spatial transitions.

### 🔐 Cryptography & Future-Proofing
*   **Fast Hashing:** `blake3` and `sha2` for quick integrity validations.
*   **Access Keys:** `ed25519-dalek` for cryptographically signing agent tasks.
*   **Post-Quantum Cryptography:** `pqcrypto-kyber` and `pqcrypto-dilithium` embedded in the workspace dependencies to future-proof communication layers.

---

## ⚙️ 3. Core Engines of the Product

Indrajāla’s intelligence is modularized into **five core engines**:

```
Indrajāla Neural Engine
├── 1. Safety & Governance Engine (L0-L5)
├── 2. Approval Engine (Pending -> Approved -> Executed)
├── 3. Persistent Memory Engine (mem0-rust + heed)
├── 4. Temporal Knowledge Graph Engine (Graphiti Port)
└── 5. Self-Healing & Chaos Engine (chaos-eater + krkn)
```

### 1️⃣ Safety & Governance Engine
Every action, prompt, and tool invocation passes through a strict **Pre-Execution Security Firewall** (powered by `armorer-guard`).
*   **Risk Classification (L0–L5):**
    *   `L0: ReadOnly` - No approval needed.
    *   `L1: ReadMetadata` - Basic system details.
    *   `L2: DescribedResources` - Resource specifications.
    *   `L3: RestrictedRead` - Requires explicit operator authorization.
    *   `L4: ModifyNonCritical` - Non-blocking state modifications.
    *   `L5: CriticalForbidden` - Permanently blocked commands (e.g., cluster deletions).
*   **Data Redaction:** Scans prompts and LLM outputs for secrets, API keys, or IP leaks before storing or displaying them.

### 2️⃣ Approval Engine
For operations classified at risk levels **L3 or higher**, the approval engine halts execution and requests operator verification.
*   Calculates the **blast radius** of the proposed command.
*   Runs a non-destructive **dry-run** to verify expected output.
*   Tracks an automatic **rollback plan** in case execution fails.

### 3️⃣ Persistent Memory Engine
Utilizes a Rust port of `mem0` combined with `heed` LMDB:
*   **Episodic Memory:** Stores historical actions and their success rates in a local vector database.
*   **User Preferences:** Remembers system-operator preferences across execution turns.
*   **Context Optimization:** Automatically retrieves and injects relevant memories into prompt windows, preventing token bloat.

### 4️⃣ Temporal Knowledge Graph Engine
Ported from `graphiti`, this engine tracks infrastructural changes over time.
*   **Entity Nodes:** Repositories, Pods, Services, and Namespaces.
*   **Fact Edges:** Bitemporal relations (e.g., `Pod A is_connected_to Database B` valid from `T1` to `T2`).
*   **Episodes:** Raw provenance logs detailing why a change occurred.

### 5️⃣ Self-Healing & Chaos Engine
Combines concepts from `chaos-eater` and `krkn` to autonomously verify infrastructure resiliency:
1.  **Hypothesis:** Evaluates cluster setup and assumes a potential failure point.
2.  **Experiment:** Injects safe chaos scenarios (killing pods, adding latency) via `kube-rs`.
3.  **Analysis:** Measures real impact against the initial hypothesis.
4.  **Improvement:** Recommends or auto-applies resource adjustments (replica scaling, network policy hardening).

---

## 🖥️ 4. GUI Components (Aether Interface)

The dashboard is structured into distinct, spatial control centers:

### 🔑 AI Providers Vault (`/settings/providers`)
An enterprise settings page designed for secure LLM orchestration.
*   **Provider Cards:** Grid layout to enable/disable **6 major providers** (OpenAI, Anthropic Claude, Google Gemini, Groq LPU, Cerebras, SambaNova) and configure private API endpoints.
*   **Phase-Specific Model Routing:** Maps different models to operational roles:
    *   *Chat Phase:* Fast, cheap conversational models (e.g., `gpt-4o-mini`).
    *   *Reason Phase:* Large reasoning models (e.g., `Claude 3.5 Sonnet` or `o1-preview`).
    *   *Heal Phase:* Action-oriented models with solid tool-calling capabilities.
*   **Priority Failover Chains:** Drag-to-reorder list defining provider failover order. If a primary provider experiences rate limits or timeouts, requests seamlessly route to the next active provider.
*   **Usage & Health Graphs:** Tracks latency, requests count, token consumption, and real-time API health states.

### 🚨 Human-in-the-Loop Approval Panel
A dedicated UI stream showing pending operations. Operators can inspect the proposed patch, view the calculated blast radius, check the dry-run output, and click **Approve** or **Reject**.

### 📊 System Status Dashboard
A highly polished visualizer showing Kubernetes topology, active agents, current auto-healing operations, and structural logs.

---

## 🔀 5. Orchestration & Routing Pipeline

Every incoming user request or system event triggers a multi-stage routing loop:

```
User Query / Alert
  │
  ▼
[Intent Router] ──────► Classifies intent (11 types, e.g., Diagnostic, Healing, Info)
  │
  ▼
[Agent Router] ───────► Spawns specialized agents (16 available types, e.g., Healer, Coder)
  │
  ▼
[Model Router] ───────► Dynamically selects optimal model (resolving 2024 cutoff limitations)
  │
  ▼
[Safety Scan] ────────► Validates input context and tool rules
  │
  ▼
[Tool Execution] ─────► Runs commands inside Docker Sandboxes or K8s API
  │
  ▼
[Audit Logging] ──────► Saves state, updates Memory & Temporal Graph
```

### 🧠 Dynamic Model Switcher
Indrajāla solves the AI knowledge cutoff problem by dynamically evaluating queries:
*   Queries needing **current knowledge** are routed to models with the latest knowledge databases (e.g., `gpt-4o` with 2026 cutoffs).
*   Complex coding/reasoning tasks are sent to `Claude 3.5 Sonnet`.
*   Triage and quick checks are routed to low-latency edge systems like `Groq` or local `braincore` GGUF models.
