# Antigravity Product Requirements Document (PRD)

> **Document Status:** Approved  
> **Target Release:** v1.2.0  
> **Author:** Antigravity Product Architect  
> **Integrated Workflows:** `/grill-me` · `/boost` · `/ui-ux-pro-max` · `/hallmark` · `/plan` · `/teamwork` · `/goal`

---

## 1. Executive Summary & Problem Statement

### 1.1 Objective
Build an asynchronous Program Practitioner Analytics Export pipeline in the TM Web portal, allowing data analysts to generate and download comprehensive CSV/XLSX performance datasets with real-time status notifications.

### 1.2 The Problem
- **Current State:** Exporting analyst performance metrics runs synchronously in HTTP request threads, resulting in gateway 504 timeouts when datasets exceed 20,000 rows.
- **Negative Impact:** Analysts experience broken downloads, duplicate execution attempts, and high server memory consumption.
- **Success Criteria:** 100% of exports complete in background workers without HTTP timeouts; analysts can monitor progress in a persistent drawer with zero browser lockup.

---

## 2. Target Users & Personas

| Persona | Core Needs | Technical Literacy | Frequency of Use | Primary Device |
| :--- | :--- | :--- | :--- | :--- |
| **Performance Analyst** | Filtered dataset exports, audit trails | Intermediate | Daily (Batch work) | Desktop (1920x1080) |
| **Program Lead** | High-level summary report download | Low | Weekly | Laptop / Tablet |

---

## 3. Functional Requirements & User Stories

### 3.1 User Stories & Acceptance Criteria
- **US-01: Trigger Background Export**
  - **As a** Performance Analyst
  - **I want to** select filter dates and click "Export Dataset"
  - **So that** the export executes asynchronously without keeping my browser tab busy.
  - **Acceptance Criteria:**
    - `Given` active filters on the Analytics page
    - `When` the analyst submits the export modal
    - `Then` an export job is dispatched to Redis queue, returning a 202 Accepted status with a unique job ID, and a toast appears.

- **US-02: Export Progress Drawer**
  - **As a** Performance Analyst
  - **I want to** see live progress percentages and download links in an exports drawer
  - **So that** I know exactly when my report is ready.
  - **Acceptance Criteria:**
    - `Given` a dispatched export job
    - `When` polling or SSE pushes a status update
    - `Then` the progress bar updates smoothly, and a "Download" button activates upon 100% completion.

### 3.2 Scope Boundaries
- **In-Scope (MVP):**
  - Background queue dispatching via Laravel queues.
  - CSV & XLSX file generation stored in secure private storage.
  - Temporary signed download URLs expiring in 15 minutes.
- **Out-of-Scope (Deferred to v2):**
  - Scheduled automated recurring weekly email deliveries.
  - Custom column reordering builder.

---

## 4. UI/UX & Design Specification

### 4.1 Visual System & Archetype
- **Hallmark Macrostructure:** Workbench (Side-drawer activity pane + high-density data filters).
- **Genre & Theme:** Modern-Minimal · Theme: Cobalt (Dark-accent, mono-paired data tables).
- **UI/UX Pro Max Stack:** `laravel` + `html-tailwind`.

### 4.2 Design Tokens
```css
:root {
  --color-paper: oklch(0.98 0.005 240);
  --color-ink: oklch(0.18 0.02 240);
  --color-accent: oklch(0.55 0.18 245);
  --color-focus: oklch(0.60 0.22 250);
  --font-display: 'Inter', -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
  --space-unit: 4px;
}
```

### 4.3 Component Interactive States (Strict 8 States)
For the primary "Export Dataset" button:
1. `default`: Cobalt background, white text, 6px rounded.
2. `hover`: Background brightness +8%, box-shadow: 0 2px 4px rgba(0,0,0,0.1).
3. `:focus-visible`: 2px solid `--color-focus` outline with 2px offset.
4. `:active`: `transform: translateY(1px)`.
5. `disabled`: Opacity 40%, cursor: not-allowed, `aria-disabled="true"`.
6. `loading`: Spinner replacing icon, label: "Dispatching...", `data-state="loading"`.
7. `error`: Red outline, toast warning: "Export queue full. Retry in 1m."
8. `success`: Green badge with checkmark, drawer slides in.

### 4.4 Responsive Verification Gates
- [ ] **320px (Narrow Mobile):** Drawer collapses to full-screen modal; single-column filters.
- [ ] **375px (Standard Mobile):** Minimum touch target 48x48px on download buttons.
- [ ] **768px (Tablet):** Drawer docks to bottom sheet.
- [ ] **1024px+ (Desktop):** Drawer docks smoothly to right side (380px width) without overlaying main grid.

---

## 5. Technical Architecture & Invariant Spikes

### 5.1 Architecture & Data Flow
```mermaid
flowchart LR
    User["Analyst UI"] --> ExportCtrl["AnalystExportController"]
    ExportCtrl --> JobQueue["Redis Queue (Job: ProcessAnalystExport)"]
    JobQueue --> Worker["Worker Daemon"]
    Worker --> Storage[("Encrypted S3 / Local Storage")]
    Worker --> DB[("Database: export_batches")]
    User --> StatusCheck["GET /api/exports/{id}/status"]
```

### 5.2 Technical Spikes & Causal Proof (`/boost`)
- **Investigation:** Chunked cursors vs ChunkById to prevent memory exhaustion on 100k+ row exports.
- **Track A (Cursor):** Uses Eloquent lazy collection cursor.
- **Track B (Adversarial):** Tests memory leakage during large relation hydration; discovered PDO driver buffers entire result sets if unbuffered queries are not explicitly configured.
- **Synthesis:** Implemented `chunkById(1000)` with eager loading of practitioner relations and automatic garbage collection cycle flush (`gc_collect_cycles()`) every 5,000 rows. Tested with 150,000 mock rows; memory usage remains strictly bounded at < 48MB.

### 5.3 Data Schema & Contracts
- **Table:** `export_jobs`
  - `id`: UUID (Primary Key)
  - `user_id`: Foreign Key (`users.id`)
  - `status`: Enum (`queued`, `processing`, `completed`, `failed`)
  - `progress_percentage`: Integer (0–100)
  - `file_path`: String (Nullable)
  - `expires_at`: Timestamp
  - `created_at`, `updated_at`

---

## 6. Edge Cases, Security & Non-Functional Requirements

### 6.1 Edge Cases
- **Worker Crash Mid-Execution:** Job configured with `tries = 3`; failure triggers status update to `failed` and notifies analyst.
- **Expired Download Links:** Accessing expired signed URLs returns friendly 410 Gone page with "Regenerate Link" action.

### 6.2 Security & Permissions
- **Authorization:** `Gate::authorize('export-analyst-data')` enforced on controller and file streaming route.
- **Storage Isolation:** Export files stored outside public root; streamed via signed, temporary streaming controllers.

### 6.3 Performance Budgets
- **Worker Memory:** Strict max cap of 64MB per worker process.
- **Dispatch Latency:** Initial POST dispatch returns 202 Accepted in < 80ms.

---

## 7. Execution Plan & Multi-Agent Delegation

### 7.1 Role Allocation & Model Tiers
| Task Package | Primary Role | Model Tier | Target Scope |
| :--- | :--- | :--- | :--- |
| **Phase 1: DB & Queue Jobs** | `deep-reasoner` | Gemini Pro (`'pro'`) | `app/Jobs/ProcessAnalystExport.php`, migrations |
| **Phase 2: Controller & Endpoints** | `fast-worker` | Flash (`'flash'`) | `app/Http/Controllers/ExportController.php` |
| **Phase 3: Drawer UI & Blade Views** | `fast-worker` | Flash (`'flash'`) | `resources/views/pages/analyst-performing/...` |
| **Phase 4: Acceptance Audit** | `gatekeeper` | Flash / Pro (`'flash'`) | Full test suite execution & UI state audit |

### 7.2 Verification Commands
```bash
# Test export job processing
php artisan test --filter=AnalystExportJobTest

# Test signed download authorization
php artisan test --filter=ExportAuthorizationTest

# Validate PRD consistency
python .agents/skills/prd-creator/scripts/validate_prd.py .agents/skills/prd-creator/examples/sample-prd.md
```

### 7.3 Definition of Done (DoD)
- [ ] Unit & feature tests pass with exit code 0.
- [ ] Export drawer supports all 8 component interactive states.
- [ ] Worker memory verified under 64MB on 100k row benchmark.
- [ ] Gatekeeper verified zero regression on existing analyst dashboard.
