# Sentinel-DS: Agentic Data Privacy & Observability System

## 1. System Architecture
Sentinel-DS acts as an intelligent proxy between enterprise applications and LLMs. It uses a LangGraph-orchestrated multi-agent system to ensure data privacy, compliance, and observability.

### Multi-Agent Flow (LangGraph)
1.  **Input Receiver**: Accepts the query.
2.  **PII Auditor Agent**: Detects PII entities (Hybrid SpaCy + DistilBERT).
3.  **Policy Engine Agent**: Evaluates detected entities against JSON-based rules.
4.  **Risk Scorer Agent**: Calculates sensitivity and risk category.
5.  **Transformer Agent**: Masks, blocks, or generates synthetic data for blocked fields.
6.  **LLM Gateway**: Forwards sanitized input to the target LLM.
7.  **Lineage Tracker**: Records the transformation path in PostgreSQL.

## 2. API Contract
### LLM Query Endpoint
`POST /api/v1/llm-query`
**Payload:**
```json
{
  "query": "Patient John Doe (ID: 12345) has a history of heart disease. Email: john@example.com",
  "config": {
    "policy_profile": "strict_gdpr",
    "model": "gpt-4",
    "synthetic_fallback": true
  }
}
```
**Response:**
```json
{
  "request_id": "uuid-v4",
  "sanitized_query": "Patient [PERSON] (ID: [REDACTED]) has a history of heart disease. Email: [EMAIL_MASKED]",
  "risk_score": 0.85,
  "risk_category": "HIGH",
  "llm_response": "The patient with the provided record has a history of cardiac issues...",
  "lineage_id": "lineage-uuid"
}
```

## 3. Database Schema (PostgreSQL)
### Tables:
- `audit_logs`: request_id, timestamp, user_id, raw_input_hash, risk_score.
- `data_lineage`: id, request_id, transformation_type, step_name, original_value_hash, new_value.
- `policies`: id, name, rules (JSONB), active_version.
- `unlearning_requests`: id, user_id, data_hash, status (pending/completed).

## 4. Technology Stack
- **Backend:** Python (FastAPI), LangGraph, Pydantic, Redis (Caching/Queue).
- **AI/ML:** SpaCy (NER), Transformer (DistilBERT), SDV (Synthetic Data).
- **Frontend:** React + Vite, Tailwind CSS, Recharts (Analytics).
- **Infrastructure:** Docker, PostgreSQL, Redis.

## 5. Implementation Roadmap
1. **Phase 1: Core Backend** (FastAPI structure + PII detection).
2. **Phase 2: Agent Orchestration** (LangGraph setup).
3. **Phase 3: Policy & Synthetic Data** (Rule engine + SDV integration).
4. **Phase 4: Data Lineage & Unlearning** (PostgreSQL integrations).
5. **Phase 5: UI Dashboard** (Analytics & Configuration).
6. **Phase 6: Dockerization & Performance Tuning**.
