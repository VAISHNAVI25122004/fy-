# Sentinel-DS: Enterprise Agentic Data Privacy & Observability System

## 1. Executive Summary
Sentinel-DS is a high-performance, privacy-first LLM firewall designed to prevent PII/PHI leakage while maintaining minimal latency (<200ms). It utilizes a Micro-Kernel architecture with a LangGraph-driven state-graph for complex orchestration.

## 2. System Architecture

### 2.1 Micro-Kernel Pattern
The core kernel handles request/response lifecycle, authentication, and logging. Modular plugins (Strategies) handle specific tasks like PII detection, risk scoring, and data masking.

### 2.2 Agentic Orchestration (LangGraph)
Uses a directed acyclic graph (DAG) to manage the flow:
`Gateway` -> `PII Auditor` -> `Policy Inspector` -> `Risk Evaluator` -> `Transformer` -> `Output Validator`.

### 2.3 Technology Stack
- **Backend:** Python 3.11+, FastAPI, Pydantic v2.
- **Task Queue:** Celery + Redis (Asynchronous heavy PII scanning/Retraining).
- **Persistence:** 
  - PostgreSQL (Relational logs, Policy Metadata).
  - ChromaDB/Milvus (Vector store for semantic policy matching).
- **Frontend:** Next.js 14, Tailwind CSS, Shadcn/UI, Tremor.

## 3. Module Specifications

### 3.1 Sanitization Pipeline (Strategy Pattern)
Abstract base class `PIIDetector` with concrete implementations:
- `FastDetector` (spaCy): High speed, regex-heavy.
- `DeepDetector` (Transformer/DistilBERT): Contextual awareness, higher precision.

### 3.2 Dynamic Policy Engine (DSL)
JSON-based rules:
```json
{
  "rule_id": "pol_001",
  "entity": "CREDIT_CARD",
  "action": "MASK",
  "parameters": { "visible_chars": 4, "mask_char": "*" },
  "conditions": { "risk_threshold": 0.5 }
}
```

### 3.3 Risk Scoring Algorithm
$$Risk = \sum (Entity_{weight} \times Sensitivity_{factor}) \times Context_{multiplier}$$
*Where:*
- $Entity_{weight}$: Static weight per entity type.
- $Sensitivity_{factor}$: Dynamic based on user role/scope.
- $Context_{multiplier}$: Scalar based on destination (e.g., Internal LLM vs. External API).

### 3.4 SISA Unlearning Controller
Implements **Sharded, Isolated, Sliced, and Aggregated** (SISA) training for data unlearning.
- Data is split into $K$ shards.
- Checkpoints are saved per shard.
- To "forget" a record, only the affected shard is retrained.

## 4. API Design (OpenAPI)

### `POST /v1/gateway/query`
- **Request:** `{"query": "User prompt", "metadata": {}}`
- **Response:** `{"sanitized_query": "...", "risk_score": 0.12, "audit_id": "..."}`

### `GET /v1/audit/lineage/{query_id}`
- Returns a graph of transformation steps from raw input to LLM output.

## 5. UI/UX Wireframe
- **Global Risk Heatmap:** Real-time visualization of PII density across traffic.
- **Traffic Stream:** Tabular view of Raw vs. Sanitized payloads.
- **Policy Builder:** Low-code interface for DSL management.
- **Compliance Audit:** One-click export for GDPR/CCPA.
