<div align="center">

# ZUVVO

### Enterprise Multi-Tenant AI Warehouse & Supply Chain Management SaaS

[![Live Web App](https://img.shields.io/badge/Live_App-zevoo--amber.vercel.app-00105B?style=for-the-badge&logo=vercel&logoColor=FCF9EC)](https://zevoo-amber.vercel.app)
[![Live API](https://img.shields.io/badge/API-zuvvo--warehouse--supplychain.onrender.com-6061B6?style=for-the-badge&logo=render&logoColor=FCF9EC)](https://zuvvo-warehouse-supplychain.onrender.com/health)
[![API Docs](https://img.shields.io/badge/OpenAPI_Docs-/docs-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://zuvvo-warehouse-supplychain.onrender.com/docs)

![Next.js 15](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![PostgreSQL pgvector](https://img.shields.io/badge/PostgreSQL_%2B_pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Upstash_Redis-DC382D?style=flat-square&logo=redis&logoColor=white)
![Cloudflare R2](https://img.shields.io/badge/Cloudflare_R2-F38020?style=flat-square&logo=cloudflare&logoColor=white)

<br />

<img src="docs/screenshots/zuvvo-homepage.jpg" alt="ZUVVO Public Homepage Hero" width="100%" />

</div>

---

## Live Deployments

| Surface | URL | Status / Purpose |
|---|---|---|
| **Web Application (Vercel)** | https://zevoo-amber.vercel.app | Interactive public homepage (`Three.js` particle vortex + `Motion` + `GSAP`), registration/login, bilingual (`EN` / `বাংলা`) warehouse dashboard, and `/superadmin` console |
| **REST API (Render)** | https://zuvvo-warehouse-supplychain.onrender.com | FastAPI modular monolith (`HEAD`/`GET /`, `/health`, OpenAPI `/docs`), tenant-isolated RLS queries, Excel AI pipeline, and Hybrid RAG endpoints |
| **PostgreSQL + pgvector** | Neon (`neondb`) | Shared schema with `FORCE ROW LEVEL SECURITY` (`app.current_tenant_id`) + `1024`-dim `pgvector` HNSW indexes |
| **Encrypted Object Vault** | Cloudflare R2 | Per-tenant `AES-256-GCM` encrypted `.xlsx`/`.csv` upload storage |
| **Cache & Async Queue** | Upstash Redis (`rediss://`) | Celery broker & AI response cache over TLS |

---

## Overview

**ZUVVO** is an enterprise multi-tenant warehouse and supply chain management platform built for real-world operational accountability, strict company data isolation, and multilingual (**Bangla, English, and mixed-language**) spreadsheet intelligence. Companies choose their business sector and modules at signup, upload raw `.xlsx` or `.csv` registers (including Bengali headers and numerals `০–৯`), inspect AI-mapped schemas backed by semantic similarity before commit, print staff-verified memos, and query live stock alongside company SOPs via Hybrid RAG.

---

## Product Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Industry-Adaptive Control Center (RMG / Warehouse / Retail)</strong><br />
      <img src="docs/screenshots/zuvvo-dashboard-overview.jpg" alt="RMG Factory Store Control Center" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Bangla &amp; English Catalog with Custom Sector Fields</strong><br />
      <img src="docs/screenshots/zuvvo-catalog.jpg" alt="Bilingual RMG Catalog and Custom Fields" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>AI Spreadsheet Mapping, Validation &amp; Rollback</strong><br />
      <img src="docs/screenshots/zuvvo-excel-ai-import.jpg" alt="Excel and CSV AI Mapping with Rollback" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Hybrid RAG Business Assistant (SQL + Vector + Full-Text)</strong><br />
      <img src="docs/screenshots/zuvvo-ai-assistant.png" alt="ZUVVO Operations Assistant Hybrid RAG" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Staff-Attributed Purchase &amp; Dispatch Memo</strong><br />
      <img src="docs/screenshots/zuvvo-print-memo.jpg" alt="Official Warehouse Memo Modal" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Isolated Single-Page PDF Print Output</strong><br />
      <img src="docs/screenshots/zuvvo-print-pdf-preview.png" alt="Print Preview PDF Output" width="100%" />
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <strong>Company Settings, Corporate Mode, Staff Hierarchy &amp; RBAC</strong><br />
      <img src="docs/screenshots/zuvvo-settings-governance.jpg" alt="Company Settings, Team Hierarchy, and Corporate Governance" width="100%" />
    </td>
  </tr>
</table>

---

## Key Capabilities

### Core Warehouse & Tenant Operations
- **Database-Enforced Multi-Tenant Isolation**: Shared PostgreSQL database enforcing `FORCE ROW LEVEL SECURITY` (`app.current_tenant_id`) under the non-superuser `zuvvo_app` role (`NOSUPERUSER NOBYPASSRLS`) alongside immutable `audit_logs` and `stock_ledger` triggers.
- **Industry-Adaptive Workspaces**: Pre-tailored operational labels, starter checklists, and AI sector context for `RMG & Garments`, `Construction Materials (Cement, Rod & Hardware)`, `Supermarket & Retail Store`, `Distribution & Fulfillment`, `Retail & E-Commerce`, `FMCG & Cold Chain`, and `Manufacturing & Parts` — editable anytime in Company Settings.
- **Bilingual `EN` / `বাংলা` Workspace Converter**: Instant header toggle switching navigation, KPIs, guided checklists, forms, Bangla numerals (`০–৯`), printable memos, AI insights (`GET /api/ai/insights?lang=bn`), and assistant queries (`preferred_language: "bn"`) while preserving SKU codes, emails, and phone numbers.
- **Modular Feature Activation**: Tenants enable or disable individual operational modules (`warehouses`, `suppliers`, `procurement`, `receiving`, `inventory`, `transfers`, `dispatch`, `reporting`, `ai_import`, `ai_insights`).
- **Transactional Stock Ledger & Official Printable Memos**: Purchase orders, partial/full goods receiving, row-locked (`SELECT ... FOR UPDATE`) stock adjustments, atomic inter-warehouse transfers, customer dispatches, and print-ready **Purchase & Dispatch Memos** portaled cleanly outside `.zuvvo-app-shell` for crisp 1-page PDF output with server-stamped issuer identity (`auth_ctx`).
- **Safe Import Rollback & Re-Upload**: Admins can roll back an approved spreadsheet import (`DELETE /api/imports/{id}`) or reset imported workspace operational data (`POST /api/imports/reset-data`) to re-upload corrected registers safely.
- **Corporate Mode, Hierarchy & Maker-Checker Approvals**: Root Account Owners can activate **Corporate Mode** (`POST /api/tenant/corporate-mode`, non-reversible by tenant users) enforcing department hierarchy (`Executive`, `HR`, `IT`, `Operations`, `Warehouse`, `Sales & Orders`), 9 roles (`owner`, `admin`, `hr`, `it`, `manager`, `senior_employee`, `employee`, `operator`, `viewer`), granular per-user permissions, strict delete locks, and pending senior edit approvals (`approval_requests`).
- **Zero-Data Super Admin 30-Min Support Console (`/superadmin`)**: Platform operator view exposing registered tenant metadata only (never inventory, spreadsheets, buyers, or orders) with a 30-minute owner-approved consent window (`support_access_requests`) to resolve accidental Corporate Mode locks or workspace configuration issues.

### Multilingual AI & Hybrid RAG Architecture
- **OpenRouter + DeepSeek Flash Reasoning**: Provider-independent AI gateway supporting OpenRouter (`OPENROUTER_CHAT_MODEL` with fallback model chain, or `deepseek/deepseek-chat`) and direct DeepSeek API (`deepseek-flash`), Pydantic schema validation, SHA-256 prompt caching, per-tenant usage tracking, and a hard `$1.00` onboarding/import budget cap (`ai_usage_ledger`).
- **Bangla / English / Mixed Excel Engine**: Offset header detection, Bengali digit normalization (`০–৯` → `0–9`), duplicate/missing-value diagnostics, custom industry `JSONB` attributes preservation, `AES-256-GCM` encrypted file archiving in Cloudflare R2, and mandatory human approval before database write.
- **1024-Dim Multilingual Embeddings + `pgvector`**: Generates `1024`-dimensional embeddings (`nvidia/nemotron-3.5-embed-1b:free` via OpenRouter, `BAAI/bge-m3` service via `EMBEDDING_SERVICE_URL`, local `sentence-transformers`, or deterministic fallback) stored in PostgreSQL `embedding_records` (`vector(1024)`) with HNSW cosine indexes and `TSVECTOR` full-text indexes.
- **Hybrid RAG Business Assistant**: Routes queries dynamically across **SQL** (authorized live stock/PO/dispatch queries), **Vector + Full-Text** (company SOPs, manuals, terminology dictionaries combined via Reciprocal Rank Fusion), or **Hybrid** synthesis, respecting user RBAC permissions and treating retrieved documents strictly as untrusted data.

---

## Architecture

```mermaid
flowchart LR
    Web["Next.js 15 + TypeScript<br/>(zevoo-amber.vercel.app)"] -->|Bearer JWT| API["FastAPI Modular Monolith<br/>(Render Docker Web Service)"]
    API -->|SET LOCAL tenant_id| PG["Neon PostgreSQL + pgvector<br/>(RLS + HNSW + TSVECTOR)"]
    API -->|AES-256-GCM DEK| Store["Cloudflare R2 Vault"]
    API -->|Pydantic JSON + $1 Cap| LLM["OpenRouter / DeepSeek Flash"]
    API -->|1024-dim Vectors| BGE["OpenRouter Embeddings / BGE-M3"]
    API -->|Async Tasks & Cache| Celery["Celery + Upstash Redis (rediss://)"]
```

---

## Brand & Design System

ZUVVO maintains a four-color enterprise palette across both the marketing experience and the operational workspace:

| Token | RGB | Hex | Usage |
|---|---|---|---|
| Deep Midnight Navy | `rgb(0, 16, 91)` | `#00105B` | Primary ink, hero dark bay, active navigation, memo headers |
| Indigo Violet | `rgb(96, 97, 182)` | `#6061B6` | Interactive accents, focus rings, chart highlights |
| Lavender Mist | `rgb(201, 181, 224)` | `#C9B5E0` | Subtle tinted highlights, particle lattice nodes |
| Warm Cream Ivory | `rgb(252, 249, 236)` | `#FCF9EC` | Primary light canvas, dark-bay foreground text |

- **Typography**: `Plus Jakarta Sans` (UI), `Noto Sans Bengali` (Bangla copy & SKUs), `JetBrains Mono` (`tabular-nums` quantities & codes).
- **Motion Stack**: `Three.js` interactive particle vortex with cursor repel, `Motion` click physics, `GSAP` + `ScrollTrigger`, `Lenis` smooth scroll, 3D hover cards, and `prefers-reduced-motion` safety.

---

## Repository Structure

> The FastAPI backend source code, Alembic migrations, and AI/RAG services live in a separate **private repository** (`MahdiHassanGo/ZUVVO---Backend`). This public repository contains the **Next.js 15 frontend application**, UI component system, product screenshots, and bilingual test CSV samples.

```text
ZUVVO/
├── apps/
│   └── web/                        # Next.js 15 App Router + Tailwind CSS v4 (deployed on Vercel)
│       └── src/
│           ├── app/                # /, /login, /register, /app, /superadmin
│           ├── components/         # landing/, motion/, ui/, workspace/ (i18n EN/BN, industryProfiles, PrintMemoModal, AiAssistantChat)
│           └── lib/                # Typed API client with JWT refresh & superadmin helpers
├── docs/screenshots/               # Product UI screenshots referenced in README
├── samples/                        # Realistic mixed EN/BN test datasets (jamuna_rmg_messy_inventory.csv, padma_logistics_messy_parts.csv)
├── .env.example                    # Frontend environment template
└── package.json                    # pnpm workspace scripts
```

---

## API Endpoint Groups

The ZUVVO frontend communicates with the hosted FastAPI REST API (`https://zuvvo-warehouse-supplychain.onrender.com`):

| Group | Endpoints |
|---|---|
| **Auth, Profile & MFA** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/mfa/setup`, `POST /api/auth/mfa/enable`, `POST /api/auth/mfa/verify`, `GET/PATCH /api/auth/me` |
| **Tenant, Hierarchy & Corporate Mode** | `GET /api/tenant`, `PATCH /api/tenant/profile`, `PATCH /api/tenant/features`, `GET /api/tenant/permissions-catalog`, `POST /api/tenant/corporate-mode`, `PUT /api/dashboard/config`, `GET /api/dashboard/metrics`, `GET/POST/PATCH /api/users`, `GET /api/audit-logs` |
| **Customers, Approvals & Consent** | `GET/POST/PATCH/DELETE /api/customers`, `GET /api/approvals`, `POST /api/approvals/{id}/decision`, `GET /api/support-access`, `POST /api/support-access/{id}/decide`, `POST /api/support-access/{id}/revoke` |
| **Super Admin Console** | `POST /api/superadmin/login`, `GET /api/superadmin/tenants`, `POST /api/superadmin/tenants/{id}/request-access`, `GET /api/superadmin/tenants/{id}/support-workspace`, `POST /api/superadmin/tenants/{id}/corporate-mode`, `PATCH /api/superadmin/tenants/{id}/modules`, `PATCH /api/superadmin/tenants/{id}/users/{user_id}` |
| **Catalog & Storage Sites** | `GET/POST /api/warehouses`, `POST /api/warehouses/{id}/locations`, `GET/POST /api/suppliers`, `GET/POST/PATCH/DELETE /api/products` |
| **Operations, Memos & Reports** | `GET/POST/PATCH/DELETE /api/purchase-orders`, `POST /api/purchase-orders/{id}/receive`, `GET /api/inventory`, `POST /api/inventory/adjust`, `GET/POST /api/transfers`, `GET/POST/PATCH/DELETE /api/dispatches`, `GET /api/reports/inventory-summary`, `GET /api/reports/stock-ledger`, `GET /api/reports/export` |
| **Excel AI, Rollback & Insights** | `POST /api/imports/upload`, `GET /api/imports`, `GET /api/imports/sample-template`, `GET/DELETE /api/imports/{id}`, `POST /api/imports/{id}/approve`, `POST /api/imports/reset-data`, `POST /api/ai/dashboard-recommendations`, `GET /api/ai/insights?lang=en\|bn`, `GET /api/ai/usage` |
| **Embeddings, Knowledge & RAG (`v1`)** | `POST /api/v1/ai/embeddings/generate`, `GET /api/v1/ai/embeddings/status`, `POST /api/v1/ai/search/semantic`, `POST /api/v1/ai/search/hybrid`, `POST/GET/DELETE /api/v1/ai/knowledge`, `POST /api/v1/ai/assistant/query`, `GET /api/v1/ai/assistant/history` |

---

## Quickstart (Frontend)

### Prerequisites
- **Node.js 22+** and **pnpm 11+**

### 1. Configure Frontend Environment

```bash
cp .env.example apps/web/.env.local
```

Set `NEXT_PUBLIC_API_URL` in `apps/web/.env.local` (defaults to `http://localhost:8000` for local backend development, or point to `https://zuvvo-warehouse-supplychain.onrender.com`).

### 2. Run Development Server

```bash
pnpm install
pnpm dev:web
```

Open `http://localhost:3000`.

---

## Verification & Security Checks

```bash
# Frontend TypeScript, ESLint, and Next.js production build
cd apps/web
npm run typecheck && npm run lint && npm run build
```

### Security Notes
- `.env` / `.env.local` files and credentials are excluded in `.gitignore`.
- Backend source code, database Row-Level Security policies, KMS wrapping logic, and AI orchestration reside in the private `ZUVVO---Backend` repository.
