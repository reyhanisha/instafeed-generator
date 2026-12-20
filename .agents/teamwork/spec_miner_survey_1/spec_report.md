# Technical Specification Mining Report: Voucher Scheme V.2

> **Document Type:** Specification Mining & Requirements Inventory  
> **Target Subsystem:** Voucher Scheme V.2 — Pool-Based Deduction & Affiliate Commission Allocation  
> **Source Documents:** `voucher-scheme-v2-prd.md` & `ORIGINAL_REQUEST.md`  
> **Codebase Context:** `tm-web` (Laravel 11, PHP 8.2+, MySQL / MariaDB)  
> **Author:** `spec_miner_survey_1`  
> **Date:** 2026-10-02  

---

## 1. Executive Summary & Core Mission

Voucher Scheme V.2 replaces the platform's legacy hardcoded voucher deduction waterfall (`referral_commission → feedback_session_commission → margin`) with a **configurable, multi-pool financial allocation architecture**. Under V.2:

1. **Product Pricing as Financial Source of Truth:** Every product variant price defines financial pool budgets: `marketing_pool`, `campaign_pool`, `license_pool`, and `transaction_fee_pool`. The platform margin is strictly computed as `base_price - Σ(pools) ≥ 0`.
2. **Unified Voucher Management:** General vouchers and affiliate vouchers are consolidated into a single administrative workflow with optional multi-affiliate suffix code generation via a new pivot table (`voucher_affiliates`).
3. **Frozen Pool Allocation Snapshots:** Each voucher captures an immutable snapshot of per-variant pool allocations (`nominal` IDR or `percent`) at creation time, insulating active vouchers from subsequent pricing changes.
4. **Deterministic Checkout Cascade:** During checkout orchestration in `PrepareCheckoutAction`, deductions reduce pool budgets directly. Marketing pool deductions reduce referral commission payouts (`max(0, raw_commission - marketing_pool_deducted)`), while license pool deductions reduce practitioner/session commission payouts (`max(0, raw_commission - license_pool_deducted)`). The full deduction breakdown is persisted in `voucher_redemptions`.
5. **Non-Destructive Migration & Strict Safety:** Historical transactions and existing redemptions are preserved. Pre-V.2 legacy vouchers are deactivated (`status = inactive`, `is_pool_based = false`) and forbidden from reactivation. Production/staging databases must never be wiped or reset.

---

## 2. Authoritative Specification Source Mapping

| Source Document | Role / Scope | Key Sections Referenced |
|---|---|---|
| `voucher-scheme-v2-prd.md` | Primary Architectural & Functional Specification | §§ 1–12: Executive summary, schema DDL, mathematical invariants, UI wireframes, API contracts, implementation phases, glossary |
| `ORIGINAL_REQUEST.md` | Business Objectives & Acceptance Criteria | R1–R4, Acceptance Criteria for pools, simulation, checkout cascade, safety rules |
| `app/Domain/Commerce/Models/ProductPrice.php` | Existing Model Architecture | Primary key: UUID (`HasUuids`), soft deletes, `base_price`, `dpp_amount`, `ppn_amount` |
| `app/Models/Voucher.php` | Existing Voucher Model | UUID primary key, Spatie ActivityLog, `products()` pivot, `redemptions()` relation |
| `app/Domain/Commerce/Actions/PrepareCheckoutAction.php` | Existing Checkout Orchestrator | Lines 890–950: voucher redemption record creation, referral and feedback session commission initialization |
| `app/Domain/Commission/Actions/ResolveCommissionRuleValueAction.php` | Commission Rule Engine | Rule resolution hierarchy (User Specific > Tier Specific > Product/Global), net profit vs gross price calculation |

---

## 3. Database Schema Additions & Data Model Extensions

### 3.1 `product_prices` Table Alteration

Add 4 new integer pool columns immediately after `ppn_amount`:

```sql
ALTER TABLE product_prices
    ADD COLUMN marketing_pool       INTEGER NOT NULL DEFAULT 0 AFTER ppn_amount,
    ADD COLUMN campaign_pool        INTEGER NOT NULL DEFAULT 0 AFTER marketing_pool,
    ADD COLUMN license_pool         INTEGER NOT NULL DEFAULT 0 AFTER campaign_pool,
    ADD COLUMN transaction_fee_pool INTEGER NOT NULL DEFAULT 0 AFTER license_pool;
```

#### Eloquent Attributes & Accessors (`ProductPrice.php`):
- **Casts:**
  ```php
  'marketing_pool'       => 'integer',
  'campaign_pool'        => 'integer',
  'license_pool'         => 'integer',
  'transaction_fee_pool' => 'integer',
  ```
- **Virtual / Computed Margin Accessor:**
  ```php
  public function getMarginAttribute(): int
  {
      return (int) ($this->base_price - (
          $this->marketing_pool +
          $this->campaign_pool +
          $this->license_pool +
          $this->transaction_fee_pool
      ));
  }
  ```
  *(Note: Margin is not stored physically in the database; it is strictly computed on read).*

---

### 3.2 `vouchers` Table Alteration

Add `pool_allocations`, `match_condition`, and `is_pool_based`:

```sql
ALTER TABLE vouchers
    ADD COLUMN pool_allocations JSON NULL AFTER discount_amount,
    ADD COLUMN match_condition VARCHAR(10) NOT NULL DEFAULT 'any' AFTER pool_allocations,
    ADD COLUMN is_pool_based BOOLEAN NOT NULL DEFAULT FALSE AFTER match_condition;
```

#### Eloquent Casts & Relationships (`Voucher.php`):
- **Casts:**
  ```php
  'pool_allocations' => 'array', // or 'json'
  'is_pool_based'    => 'boolean',
  ```
- **New Relationships:**
  ```php
  public function affiliates(): HasMany
  {
      return $this->hasMany(VoucherAffiliate::class);
  }
  ```

#### `pool_allocations` JSON Snapshot Structure:
```json
{
  "<variant-uuid-1>": {
    "marketing_pool":       { "type": "nominal", "value": 30000 },
    "campaign_pool":        { "type": "percent", "value": 100 },
    "license_pool":         { "type": "nominal", "value": 0 },
    "transaction_fee_pool": { "type": "nominal", "value": 0 },
    "margin":               { "type": "nominal", "value": 20000 }
  },
  "<variant-uuid-2>": {
    "marketing_pool":       { "type": "nominal", "value": 0 },
    "campaign_pool":        { "type": "nominal", "value": 15000 },
    "license_pool":         { "type": "nominal", "value": 40000 },
    "transaction_fee_pool": { "type": "nominal", "value": 0 },
    "margin":               { "type": "nominal", "value": 5000 }
  }
}
```

---

### 3.3 New `voucher_affiliates` Pivot Table

Enables one voucher to be distributed to multiple affiliates, each receiving a dedicated suffix code (e.g., base code `PROMO-OCT`, affiliate code `PROMO-OCT-JOHN`):

```sql
CREATE TABLE voucher_affiliates (
    id             CHAR(36) PRIMARY KEY, -- UUID
    voucher_id     CHAR(36) NOT NULL,
    user_id        CHAR(36) NOT NULL,
    affiliate_code VARCHAR(100) NOT NULL,
    usage_count    INTEGER NOT NULL DEFAULT 0,
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP NULL,
    updated_at     TIMESTAMP NULL,

    CONSTRAINT fk_va_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE CASCADE,
    CONSTRAINT fk_va_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uq_va_affiliate_code UNIQUE (affiliate_code),
    CONSTRAINT uq_va_voucher_user UNIQUE (voucher_id, user_id),
    INDEX idx_va_voucher (voucher_id),
    INDEX idx_va_user (user_id)
);
```

#### New Model: `App\Models\VoucherAffiliate`:
- Traits: `HasFactory`, `HasUuids`
- Relationships: `belongsTo(Voucher::class)`, `belongsTo(User::class)`
- Fillable: `voucher_id`, `user_id`, `affiliate_code`, `usage_count`, `is_active`

---

### 3.4 `voucher_redemptions` Table Alteration

Persist the exact deduction breakdown applied during checkout for immutable auditing:

```sql
ALTER TABLE voucher_redemptions
    ADD COLUMN pool_deduction_breakdown JSON NULL AFTER amount;
```

#### `pool_deduction_breakdown` JSON Structure:
```json
{
  "marketing_pool":       15000,
  "campaign_pool":        30000,
  "license_pool":         0,
  "transaction_fee_pool": 0,
  "margin":               5000
}
```

---

## 4. Strict Business Rules & Mathematical Invariants

### 4.1 Pool Sum Constraint & Computed Margin Invariant

For every `product_prices` row, the sum of all individual pools cannot exceed the variant's base price:

$$\sum (\text{marketing\_pool} + \text{campaign\_pool} + \text{license\_pool} + \text{transaction\_fee\_pool}) \le \text{base\_price}$$

The computed margin is:

$$\text{margin} = \text{base\_price} - (\text{marketing\_pool} + \text{campaign\_pool} + \text{license\_pool} + \text{transaction\_fee\_pool})$$

**Invariants:**
1. $\text{margin} \ge 0$ must be strictly satisfied at price save time. If $\sum \text{pools} > \text{base\_price}$, the backend must reject the request with a `422 Unprocessable Entity` or validation failure ("Total pool allocation exceeds base price by Rp X").
2. Negative values are forbidden: each pool budget must be $\ge 0$.

---

### 4.2 CommissionRule Ceiling Cross-Validation

The pricing pools establish the absolute upper budget boundary for commissions:

1. **Referral Action Type:**
   $$\forall \text{ active CommissionRule with } action\_type = \text{'referral'}: \quad \text{resolved\_value}(\text{rule}) \le \text{product\_price.marketing\_pool}$$
2. **Feedback Session Action Type:**
   $$\forall \text{ active CommissionRule with } action\_type = \text{'feedback\_session'}: \quad \text{resolved\_value}(\text{rule}) \le \text{product\_price.license\_pool}$$

**Cross-Validation Behavior:**
- When an admin saves/updates a `product_price` pool configuration and a pool value is reduced below the value of an active `CommissionRule`, the system **must NOT silently modify the commission rule**.
- Instead, the API returns a structured warning list (`warnings: [...]`), and the UI displays an **acknowledgment dialog** detailing the affected rules.
- When creating or editing a `CommissionRule`, validation must cross-check the rule against the corresponding pool ceiling of the targeted variant.

---

### 4.3 Voucher Pool Allocation Snapshot Integrity

1. **Creation-Time Immutability:** When a voucher is saved, the resolved allocation per product variant is serialized into `vouchers.pool_allocations`.
2. **Snapshot Immunity:** Subsequent changes to `product_prices` (e.g., admin updates pool values for next month) **do not alter** the voucher's existing snapshot. Checkout uses solely the voucher's snapshot values.
3. **Allocation Sum Invariant:**
   $$\forall \text{ variant } v \in \text{voucher.pool\_allocations}: \quad \sum_{\text{pool } p} \text{resolved\_value}(p) = \text{effective\_discount}(v)$$
4. **Capacity Constraint:**
   $$\forall \text{ pool } p \in \{\text{marketing}, \text{campaign}, \text{license}, \text{transaction\_fee}\}: \quad \text{allocation}(p) \le \text{product\_price}.p$$
   $$\text{allocation}(\text{margin}) \le \text{product\_price.margin}$$
5. **Mixed Units Support:**
   Allocations can be entered as `nominal` (fixed IDR) or `percent` (% of that pool's capacity). Percentage values are converted to nominal amounts during snapshot serialization:
   $$\text{nominal\_value} = \text{round}\left(\text{pool\_capacity} \times \frac{\text{percent}}{100}\right)$$

---

### 4.4 Match Condition Semantics (`any` vs `all`)

When a voucher is scoped to specific product variants:

1. `match_condition = 'any'`:
   - The voucher is valid and applies if the customer's cart contains **at least one** of the specified product variants.
   - For eligible cart items, deductions are applied according to their respective variant snapshot in `pool_allocations`.
2. `match_condition = 'all'`:
   - The voucher is valid **only if ALL** specified product variants are present in the checkout cart simultaneously.
   - If any required variant is missing from the cart, voucher validation fails with an explanatory message: *"Voucher ini memerlukan semua produk yang ditentukan berada dalam keranjang."*

---

### 4.5 Checkout Deduction Cascade & Commission Formulas

Checkout orchestration (`PrepareCheckoutAction`) is refactored from a waterfall cascade to explicit pool deductions:

```
[Customer applies Voucher at Checkout]
         │
         ▼
[Is Voucher Pool-Based? (is_pool_based == true)]
   ├── NO (Legacy) ──► Legacy Waterfall:
   │                   referral_comm = max(0, raw_referral - voucher_val)
   │                   remaining = max(0, voucher_val - raw_referral)
   │                   session_comm = max(0, raw_session - remaining)
   │
   └── YES (V.2) ────► Pool Deduction Engine:
                       marketing_pool_deducted = snapshot[variant].marketing_pool.value
                       license_pool_deducted   = snapshot[variant].license_pool.value
                       campaign_pool_deducted  = snapshot[variant].campaign_pool.value
                       margin_deducted         = snapshot[variant].margin.value

                       effective_referral_commission = max(0, raw_referral - marketing_pool_deducted)
                       effective_practitioner_commission = max(0, raw_session - license_pool_deducted)
```

**Commission Reduction Invariants:**
- `effective_referral_commission = max(0, raw_referral_commission - marketing_pool_deducted)`
- `effective_practitioner_commission = max(0, raw_practitioner_commission - license_pool_deducted)`
- The campaign pool and margin deductions absorb their respective shares directly without impacting practitioner or affiliate wallets.
- `voucher_redemptions.pool_deduction_breakdown` is stored as a JSON object containing the exact amounts deducted across all pools for that redemption.

---

### 4.6 Legacy Voucher Deactivation & Isolation Invariants

1. All vouchers created prior to V.2 must be updated via a non-destructive database migration/command:
   - `is_pool_based = FALSE`
   - `status = 'inactive'`
2. **Reactivation Prevention:** The admin UI and backend validator must reject any attempt to set `status = 'active'` on a voucher where `is_pool_based = FALSE`.
3. **Auditing & Past Records:** Pre-existing redemption records in `voucher_redemptions` must remain completely intact. Historical financial reports must continue to read historical data without regression.
4. **Checkout Rejection:** Any customer attempt to use a legacy voucher code in checkout must be rejected by `VoucherService::check()` with *"Oops! Voucher ini sudah tidak aktif."*

---

### 4.7 Database Integrity & Non-Destructive Safety Rules

Per `ORIGINAL_REQUEST.md` (R4):
- **NO `migrate:fresh` or `db:wipe`:** Testing suites, migration scripts, and seeders must never execute commands that truncate, wipe, or drop existing application tables.
- Migrations must strictly be additive (`ADD COLUMN`, `CREATE TABLE IF NOT EXISTS`).
- Automated tests must use Laravel database transactions (`RefreshDatabase` without dropping tables, or explicit transaction rollbacks / scoped test databases).

---

## 5. API Endpoints & Request/Response Contracts

### 5.1 Pool Configuration API
**Route:** `PUT /api/admin/product-prices/{priceId}/pools`  
**Middleware:** `auth`, `role:admin` (or existing admin middleware)

#### Request Payload:
```json
{
  "marketing_pool": 30000,
  "campaign_pool": 30000,
  "license_pool": 100000,
  "transaction_fee_pool": 0
}
```

#### Validation Rules:
- `marketing_pool`: `required|integer|min:0`
- `campaign_pool`: `required|integer|min:0`
- `license_pool`: `required|integer|min:0`
- `transaction_fee_pool`: `required|integer|min:0`
- Custom Rule: `marketing_pool + campaign_pool + license_pool + transaction_fee_pool <= base_price`

#### Success Response (`200 OK`):
```json
{
  "status": true,
  "message": "Konfigurasi pool harga varian berhasil disimpan.",
  "data": {
    "price_id": "9d8e7f6a-5b4c-3d2e-1f0a-9b8c7d6e5f4a",
    "base_price": 200000,
    "marketing_pool": 30000,
    "campaign_pool": 30000,
    "license_pool": 100000,
    "transaction_fee_pool": 0,
    "computed_margin": 40000
  },
  "warnings": [
    {
      "type": "commission_exceeds_pool",
      "rule_id": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "rule_name": "Standard Practitioner Fee",
      "action_type": "feedback_session",
      "rule_value": 120000,
      "pool_value": 100000,
      "message": "Aturan komisi 'Standard Practitioner Fee' (Rp 120.000) melebihi License Pool (Rp 100.000)."
    }
  ]
}
```

#### Error Response (`422 Unprocessable Entity`):
```json
{
  "status": false,
  "message": "Total alokasi pool (Rp 220.000) melebihi base price (Rp 200.000) sebesar Rp 20.000.",
  "errors": {
    "pools": ["Total alokasi pool melebihi base price."]
  }
}
```

---

### 5.2 Voucher Pool Simulation API
**Route:** `POST /api/admin/vouchers/simulate-pools`  
**Purpose:** Real-time simulation of deductions, remaining pool capacity, and affiliate/practitioner commission impact before voucher creation.

#### Request Payload:
```json
{
  "variant_ids": [
    "9d8e7f6a-5b4c-3d2e-1f0a-9b8c7d6e5f4a",
    "8c7d6e5f-4a3b-2c1d-0e9f-8a7b6c5d4e3f"
  ],
  "allocations": {
    "9d8e7f6a-5b4c-3d2e-1f0a-9b8c7d6e5f4a": {
      "marketing_pool":       { "type": "nominal", "value": 30000 },
      "campaign_pool":        { "type": "percent", "value": 100 },
      "license_pool":         { "type": "nominal", "value": 40000 },
      "transaction_fee_pool": { "type": "nominal", "value": 0 },
      "margin":               { "type": "nominal", "value": 20000 }
    }
  }
}
```

#### Success Response (`200 OK`):
```json
{
  "status": true,
  "data": {
    "9d8e7f6a-5b4c-3d2e-1f0a-9b8c7d6e5f4a": {
      "variant_name": "Professional Assessment Package",
      "base_price": 200000,
      "total_discount": 120000,
      "pool_breakdown": {
        "marketing_pool":       { "allocated": 30000, "available": 30000, "remaining": 0 },
        "campaign_pool":        { "allocated": 30000, "available": 30000, "remaining": 0 },
        "license_pool":         { "allocated": 40000, "available": 100000, "remaining": 60000 },
        "transaction_fee_pool": { "allocated": 0, "available": 0, "remaining": 0 },
        "margin":               { "allocated": 20000, "available": 40000, "remaining": 20000 }
      },
      "commission_impact": {
        "referral": {
          "before": 30000,
          "deducted": 30000,
          "after": 0,
          "delta": -30000
        },
        "feedback_session": {
          "before": 100000,
          "deducted": 40000,
          "after": 60000,
          "delta": -40000
        }
      },
      "warnings": [
        {
          "level": "high",
          "severity": "amber",
          "pool": "license_pool",
          "message": "License Pool terpotong Rp 40.000. Payout praktisi/LeadPro akan berkurang dari Rp 100.000 menjadi Rp 60.000."
        },
        {
          "level": "low",
          "severity": "blue",
          "pool": "marketing_pool",
          "message": "Marketing Pool terpotong Rp 30.000. Komisi affiliator akan berkurang dari Rp 30.000 menjadi Rp 0."
        }
      ],
      "is_valid": true
    }
  }
}
```

---

### 5.3 Unified Voucher Creation & Storage API
**Route:** `POST /api/admin/vouchers`  
**Purpose:** Create a single unified voucher (with optional affiliate suffix codes).

#### Request Payload:
```json
{
  "code": "PROMO-OCT-2026",
  "discount_type": "nominal",
  "discount_amount": 120000,
  "scope": "specific",
  "product_ids": ["uuid-prod-1"],
  "variant_ids": ["9d8e7f6a-5b4c-3d2e-1f0a-9b8c7d6e5f4a"],
  "pool_allocations": {
    "9d8e7f6a-5b4c-3d2e-1f0a-9b8c7d6e5f4a": {
      "marketing_pool":       { "type": "nominal", "value": 30000 },
      "campaign_pool":        { "type": "percent", "value": 100 },
      "license_pool":         { "type": "nominal", "value": 40000 },
      "transaction_fee_pool": { "type": "nominal", "value": 0 },
      "margin":               { "type": "nominal", "value": 20000 }
    }
  },
  "match_condition": "any",
  "is_pool_based": true,
  "valid_from": "2026-10-01 00:00:00",
  "valid_until": "2026-12-31 23:59:59",
  "usage_limit": 100,
  "affiliate_user_ids": [
    "user-uuid-john",
    "user-uuid-lisa"
  ]
}
```

#### Processing Logic:
1. Validates base code uniqueness in `vouchers`.
2. Validates pool allocations against current `product_prices` (sum of pools does not cause negative margin).
3. Saves `vouchers` record with `is_pool_based = true` and frozen `pool_allocations` JSON.
4. If `affiliate_user_ids` provided:
   - For each affiliate, generates an `affiliate_code` (e.g., base code + sanitized user name/slug or configured referral code: `PROMO-OCT-2026-JOHN`).
   - Inserts row in `voucher_affiliates`.
5. Logs activity in Spatie ActivityLog.

---

## 6. UI/UX Interaction Behaviors & Warning Severity Scale

### 6.1 Warning Severity Scale

| Severity Level | Pool Impacted | Visual Treatment | Description / Admin UI Message | Action Required |
|---|---|---|---|---|
| **Green** (None) | Campaign Pool | Green pill / badge | "Alokasi normal dari Campaign Pool." | Safe to proceed; no impact on practitioner or affiliate payouts. |
| **Blue** (Low) | Marketing Pool | Blue info banner | "Marketing Pool terpotong. Komisi affiliator akan berkurang." | Informational. Informs admin of affiliate commission reduction. |
| **Amber** (Medium) | Margin | Amber warning text | "Margin platform berkurang sebesar Rp X." | Informational. Informs admin that platform profit is reduced. |
| **Amber** (High) | License Pool | Amber alert card with warning icon | "License Pool dipotong! Payout praktisi/LeadPro akan berkurang dari Rp X menjadi Rp Y untuk produk ini." | High awareness required. Admin must acknowledge impact on partner earnings. |
| **Red** (Blocker) | Negative Margin ($\text{Margin} < 0$) | Red error card, disabled Save button | "Total alokasi pool melebihi harga dasar produk sebesar Rp X. Margin tidak boleh negatif!" | **Blocker.** Admin cannot submit or save until allocation is reduced. |

---

### 6.2 Product Price Management UI (Price Editor)

Located in the Product Variant edit modal (`resources/views/pages/commerce/prices/...` or variant tab):
- Displays read-only `Base Price (Rp)`.
- Input fields for:
  - `Marketing Pool (Rp)`
  - `Campaign Pool (Rp)`
  - `License Pool (DPP) (Rp)`
  - `Transaction Fee Pool (Rp)`
- Live calculation box:
  - `Margin (computed) = Base Price - (Marketing + Campaign + License + Tx Fee)`
  - If `Margin < 0`: live Red banner displays: *"Total alokasi pool melebihi base price sebesar Rp X"*, disables Submit.
  - If `Marketing Pool < active referral CommissionRule`: displays Blue warning pill indicating affected rule.
  - If `License Pool < active feedback session CommissionRule`: displays Amber warning pill indicating affected practitioner rule.

---

### 6.3 Unified Voucher Creation Form UI

Replaces separate general voucher and referral voucher forms:
1. **Header & Code:** `Voucher Code`, `Validity Period (Start & End)`, `Usage Limit`.
2. **Affiliate Association (Accordion / Checkbox):**
   - Checkbox: `[x] Associate with Affiliate(s)`
   - Searchable multi-select of active affiliates.
   - Live badge list with auto-generated code previews (e.g. `PROMO-OCT-JOHN`, `PROMO-OCT-LISA`).
3. **Scope & Match Condition:**
   - Scope: `Global (All Products)` vs `Specific Products`.
   - Match Condition: `(o) Any product (At least one item matches)` vs `(o) All products required (Bundle match)`.
4. **Per-Product Pool Allocation Cards:**
   - For each selected product variant:
     * Header: Variant Name, Base Price, Available Pool Budgets.
     * Inputs with `Rp / %` toggles:
       - Campaign Pool input
       - Marketing Pool input
       - License Pool input
       - Margin input
       - Transaction Fee Pool (greyed/disabled if not applicable)
     * Total Discount summary line.
     * Real-time info card when License Pool > 0.
     * Dynamic error display if allocated > available.
5. **Debounced Live Simulation:**
   - Form inputs debounce at 300ms, triggering `POST /api/admin/vouchers/simulate-pools` to update real-time commission impact cards.

---

## 7. Complete Feature Inventory Table

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| **F01** | Pricing | Pool Columns Migration | Add `marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool` to `product_prices` | DB Migration | Schema columns added | Fails if duplicate column; down drops columns | PRD §5.1, ORIGINAL_REQUEST R1 | Existing columns & data remain intact; default 0 |
| **F02** | Pricing | Computed Margin Accessor | Compute variant margin dynamically as `base_price - sum(pools)` | ProductPrice instance | Integer margin | Returns negative if pools exceed price | PRD §5.1, §6.1 | Accessor returns correct margin without DB persistence |
| **F03** | Pricing | Pool Sum Invariant Validation | Enforce `sum(pools) <= base_price` at price update | Pool inputs (integers) | Boolean validation status | 422 Unprocessable Entity with diff amount | PRD §6.1, ORIGINAL_REQUEST R1 | Save rejected if sum > base_price |
| **F04** | Pricing | CommissionRule Ceiling Cross-Validation | Cross-check pool updates against active CommissionRules for referral and feedback_session | PriceId, pool values | Warnings array with rule details | Returns warnings in API response (non-blocking with dialog) | PRD §6.2, §8.1 | Warnings list returned if pool < active rule value |
| **F05** | Pricing | Pool Configuration API | Dedicated endpoint `PUT /api/admin/product-prices/{priceId}/pools` | JSON with 4 pool values | JSON with computed margin and warnings | 422 on constraint violation, 404 if price not found | PRD §8.1 | Updates pools, computes margin, surfaces warnings |
| **F06** | Pricing | Product Price Admin UI Editor | Interactive pool breakdown inputs in variant pricing view | User input in Blade view | Live margin display & warnings | Disables save if margin < 0 | PRD §7.1 | UI reflects live margin calculation and warnings |
| **F07** | Voucher | Schema Extension for Pools | Add `pool_allocations` (JSON), `match_condition`, `is_pool_based` to `vouchers` | DB Migration | Schema columns added | Fails if duplicate; down drops columns | PRD §5.2, ORIGINAL_REQUEST R2 | Migration succeeds non-destructively |
| **F08** | Voucher | Multi-Affiliate Pivot Table | Create `voucher_affiliates` table for multi-affiliate suffix code assignment | DB Migration | Table created with foreign keys | Drops table on down migration | PRD §5.3, ORIGINAL_REQUEST R2 | Suffix code unique constraint, cascade delete on voucher |
| **F09** | Voucher | Redemptions Breakdown Column | Add `pool_deduction_breakdown` JSON to `voucher_redemptions` | DB Migration | Column added | Drops column on rollback | PRD §5.4, ORIGINAL_REQUEST R3 | Redemption records store pool deduction breakdown |
| **F10** | Voucher | Unified Voucher Model & Relations | Update `Voucher.php` with casts, affiliates relation, and activity logging | Model attributes | Eloquent model instance | Model throws on malformed JSON | PRD §5.2, §9.1 | Relations and casts functional in Eloquent |
| **F11** | Voucher | Voucher Pool Simulation Action | Compute real-time deduction breakdown and commission deltas | Variant IDs, allocations | Breakdown and impact DTO / array | Returns validation error if allocation > available | PRD §8.2, §9.3 | Real-time calculation matches math formulas |
| **F12** | Voucher | Voucher Simulation API Endpoint | `POST /api/admin/vouchers/simulate-pools` | JSON variant allocations | JSON breakdown, commission impacts, warnings | 422 if payload invalid | PRD §8.2 | Endpoint produces preview for UI |
| **F13** | Voucher | Unified Voucher Creation Form | Single Blade form merging general and affiliate voucher creation | Web request / form data | Rendered form | Validates required fields | PRD §7.2, §9.3 | Handles both general and affiliate-linked vouchers |
| **F14** | Voucher | Multi-Affiliate Code Generation | Automatically generate unique affiliate codes (e.g. `BASE-USER`) | Voucher base code, user IDs | Suffix code string | Generates alternate if collision | PRD §3 (D12), §8.3 | Unique suffix code per affiliate saved in pivot |
| **F15** | Voucher | Match Condition Logic (`any`/`all`) | Evaluate cart items against voucher match condition | Cart item variant IDs | Boolean is_match | Rejects voucher if 'all' condition unmet | PRD §6.6, ORIGINAL_REQUEST R2 | 'any' requires >=1, 'all' requires all targeted variants |
| **F16** | Voucher | Frozen Pool Snapshot Creation | Freeze resolved nominal pool allocations in `pool_allocations` JSON at save | Voucher create request | Frozen JSON in DB | Rejects save if total discount != sum(pools) | PRD §6.3, ORIGINAL_REQUEST R2 | Snapshot unchanged by subsequent product price updates |
| **F17** | Checkout | Pool-Based Voucher Deduction Action | Dedicated action to compute and apply pool-based deduction at checkout | Cart items, Voucher snapshot | Deduction result DTO | Falls back to legacy if non-pool voucher | PRD §4.2, §9.4 | Deductions applied per pool; records exact breakdown |
| **F18** | Checkout | Referral Commission Reduction | Reduce referral payout by `marketing_pool_deducted` (`max(0, raw - deducted)`) | Raw referral commission, marketing pool deducted | Effective referral commission | Never negative (floor 0) | PRD §6.4, ORIGINAL_REQUEST R3 | Referral commission payout reduced accurately |
| **F19** | Checkout | Practitioner Commission Reduction | Reduce feedback session payout by `license_pool_deducted` (`max(0, raw - deducted)`) | Raw practitioner fee, license pool deducted | Effective session commission | Never negative (floor 0) | PRD §6.4, ORIGINAL_REQUEST R3 | Practitioner payout reduced accurately |
| **F20** | Checkout | Redemption Breakdown Persistence | Write `pool_deduction_breakdown` JSON to `voucher_redemptions` row | Transaction, voucher, breakdown | Saved DB record | Fails transaction on DB error | PRD §5.4, ORIGINAL_REQUEST R3 | JSON stored with exact deducted rupiahs |
| **F21** | Migration | Legacy Voucher Deactivation Script | Batch update legacy vouchers to `is_pool_based = false` and `status = inactive` | Artisan command / migration | Updated vouchers table | Non-destructive update | PRD §6.5, ORIGINAL_REQUEST R3 | All pre-V.2 vouchers marked inactive and cannot reactivate |
| **F22** | Admin UI | Legacy Voucher Reactivation Guard | Admin UI & backend validation block reactivating `is_pool_based = false` vouchers | Voucher update request | Validation error if attempting activation | Returns 422: "Legacy voucher cannot be reactivated" | PRD §6.5, §9.5 | Prevents legacy vouchers from being turned on |
| **F23** | UI/UX | Warning Severity Badge & Card Renderers | Dynamic color-coded alerts (Green, Blue, Amber, Red) based on affected pool | Allocation values | UI alerts in modal/card | Disables button on Red blocker | PRD §7.4 | Proper visual treatment per warning severity |
| **F24** | Audit | Spatie ActivityLog Integration | Log all pool modifications on prices and vouchers | Price/Voucher events | Activity log records | Catches and logs errors without failing request | PRD §9.6 | Audit trail for pool updates and voucher allocations |

---

## 8. Edge Cases & Boundary Conditions

| # | Feature | Input / Scenario | Observed / Specified Behavior |
|---|---|---|---|
| **E01** | Pool Sum Invariant | All pools set to 0 (`marketing=0, campaign=0, license=0, tx=0`) | Margin equals `base_price`. Perfectly valid; product has 100% margin. |
| **E02** | Pool Sum Invariant | Sum of pools equals `base_price` exactly | Margin is `0`. Valid; 0% platform margin allowed. |
| **E03** | Pool Sum Invariant | Sum of pools exceeds `base_price` by Rp 1 | Computed margin = -1. Save rejected with validation error: *"Total alokasi pool melebihi base price sebesar Rp 1"*. |
| **E04** | Pool Update | Marketing pool reduced below an active `CommissionRule` | Save succeeds only after admin acknowledges warning modal listing affected rules. System does NOT alter the commission rule. |
| **E05** | Voucher Simulation | Pool allocation value entered in `%` (e.g. 100% of campaign pool) | Backend converts percentage to exact nominal IDR based on variant's capacity: `round(capacity * (percent / 100))`. |
| **E06** | Voucher Allocation | Pool allocation exceeds available pool on variant | Simulation surfaces validation error: *"Alokasi pool [name] melebihi batas kapasitas produk (tersedia: Rp X)"*. Save button disabled. |
| **E07** | Voucher Allocation | Variant has a pool capacity of 0 (e.g., `transaction_fee_pool = 0`) | That pool cannot be allocated (> 0). UI greys out input; validator rejects non-zero allocation. |
| **E08** | Match Condition (`all`) | Customer checks out with only 1 of 3 required variants in cart | Voucher validation fails: *"Voucher ini memerlukan semua produk yang ditentukan berada dalam keranjang"*. Voucher amount = 0. |
| **E09** | Match Condition (`any`) | Customer checks out with 2 required variants and 1 non-targeted variant | Voucher applies to the 2 matching variants using their respective pool snapshots. Non-targeted variant is untouched. |
| **E10** | Checkout Cascade | Marketing pool deduction exceeds raw referral commission (`deducted = 30k, raw = 20k`) | `effective_referral_commission = max(0, 20000 - 30000) = 0`. Commission cannot become negative. |
| **E11** | Checkout Cascade | License pool deduction exceeds raw practitioner fee (`deducted = 50k, raw = 40k`) | `effective_practitioner_commission = max(0, 40000 - 50000) = 0`. Practitioner payout floored at 0. |
| **E12** | Multi-Affiliate Suffix | Two affiliates have identical names (e.g., both named "John Doe") | Suffix generator appends incremental numeric suffix (e.g., `PROMO-OCT-JOHN` and `PROMO-OCT-JOHN-2`) or uses unique user short-code to guarantee uniqueness. |
| **E13** | Price Mutation After Voucher Creation | Product variant price pools are edited 1 month after voucher was created | Voucher continues to use frozen snapshot in `vouchers.pool_allocations`. Checkout calculations are unaffected by the product price edit. |
| **E14** | Legacy Voucher in Checkout | Customer attempts to apply a voucher with `is_pool_based = false` | `VoucherService::check()` rejects it because legacy vouchers have `status = 'inactive'`. |
| **E15** | Cart with Non-Service Variant | Checkout contains an assessment test (no manual service practitioner) | Practitioner commission is not initialized (skipped as per current logic). License pool deduction for that item does not trigger practitioner reduction. |

---

## 9. Phased Implementation Roadmap & Verification Strategy

Following PRD §9 and ORIGINAL_REQUEST R1–R4:

```
Phase 1: Foundation (Database Migrations & Models)
  ├── 1.1 Add pools to product_prices
  ├── 1.2 Add pool_allocations, match_condition, is_pool_based to vouchers
  ├── 1.3 Create voucher_affiliates pivot table
  ├── 1.4 Add pool_deduction_breakdown to voucher_redemptions
  └── 1.5 Update Models (ProductPrice, Voucher, VoucherAffiliate, VoucherRedemption)

Phase 2: Validation Actions & Pricing Pool APIs
  ├── 2.1 ValidatePoolConstraintsAction & ValidateCommissionRulePoolCeilingAction
  ├── 2.2 PUT /api/admin/product-prices/{priceId}/pools
  └── 2.3 Product price admin UI live margin computation & warning modals

Phase 3: Voucher Simulation & Unified Admin UI
  ├── 3.1 VoucherPoolSimulationAction
  ├── 3.2 POST /api/admin/vouchers/simulate-pools
  ├── 3.3 Unified Voucher Blade UI (per-variant allocation, Rp/%, affiliate multi-select)
  └── 3.4 POST /api/admin/vouchers with frozen snapshot generation

Phase 4: Checkout Engine Refactoring
  ├── 4.1 ApplyPoolBasedVoucherDeductionAction
  ├── 4.2 Branch in PrepareCheckoutAction (pool-based vs legacy fallback)
  ├── 4.3 Update InitializeReferralCommissionAction with marketing pool deduction
  ├── 4.4 Update InitializeFeedbackSessionCommissionAction with license pool deduction
  └── 4.5 Persist pool_deduction_breakdown in voucher_redemptions

Phase 5: Legacy Voucher Deactivation & Safety
  ├── 5.1 Migration/command to deactivate legacy vouchers (is_pool_based = false, status = inactive)
  └── 5.2 Reactivation guards in Admin UI and API controllers
```

### Verification Commands & Strategy:
- **Test Command:** `php artisan test --filter=VoucherPoolTest` (or scoped test classes).
- **Database Safety Guard:** Never run `migrate:fresh` or `db:wipe`. Run tests in database transactions.

---

*Report prepared and submitted to orchestrator workspace.*
