## 2026-10-14T12:28:57Z
You are the Implementation Worker (Persona: Backend Engineer Joe & Frontend Engineer Han).
Your working directory is: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/worker_impl_1
Project root: d:/01_WORK/_Active/IAM/TM/development/tm-web

MANDATORY FIRST STEP: Read the authoritative user requirements in:
d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/ORIGINAL_REQUEST.md
specifically section ## 2026-10-14T12:07:30Z.
Also read:
- PROJECT.md: `d:/01_WORK/_Active/IAM/TM/development/tm-web/PROJECT.md`
- Survey handoffs:
  - `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_1/handoff.md`
  - `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_2/handoff.md`
  - `d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/explorer_survey_3/handoff.md`

Your mission:
Implement R1, R2, R3, and R4 in full fidelity:
1. R1: Database Schema & Voucher Model
   - Create migration `database/migrations/2026_10_14_000002_add_practitioner_id_to_vouchers_table.php` adding nullable UUID `practitioner_id` foreign key referencing `users(id)` with `nullOnDelete()`.
   - Run `php artisan migrate` (NON-DESTRUCTIVE: NEVER run migrate:fresh, db:wipe, or truncate).
   - In `app/Models/Voucher.php`, add `public function practitioner(): BelongsTo { return $this->belongsTo(User::class, 'practitioner_id'); }`.
2. R2: Admin Voucher Management
   - In `app/Http/Controllers/Admin/AdminVoucherController.php`:
     - In `create()` and `edit()`, fetch active practitioners (users with role 'practitioner' or user_type in ['practitioner', 'dev-practitioner'] active) and pass `$practitioners` to view `'pages.voucher.voucher-form'`.
     - In `$products` variant query, select `fulfillment_type` and `sku`, and `slug` on product.
     - In `add()` and `update()`, add validation rule `'practitioner_id' => 'nullable|exists:users,id'`.
   - In `app/Repositories/Voucher/VoucherRepository.php`:
     - In `create()` and `update()`, persist `practitioner_id`.
     - In `getDataTable()`, eager-load `'practitioner'`.
   - In `resources/views/pages/voucher/voucher-form.blade.php`:
     - Add `#practitioner-restriction-card` with Select2 dropdown for `practitioner_id` labeled "Kunci Praktisi Tertentu (Opsional)".
     - Implement dynamic toggle via `checkConsultationSelection()` when consultation items (`fulfillment_type === 'manual_service'` or `CONS-` SKU or consultation slug) are selected. If none selected, hide and reset.
   - In `resources/views/pages/voucher/voucher.blade.php`:
     - In datatables code column renderer, render badge `[Praktisi: {row.practitioner.name}]` when practitioner is set.
   - In `resources/views/pages/voucher/voucher-detail.blade.php`:
     - Display locked practitioner card under voucher conditions if `practitioner_id` is set.
3. R3: Backend Voucher Validation & Checkout Safeguard
   - In `app/Services/VoucherService.php` (`check` method):
     - Check if voucher has `practitioner_id`. If cart has consultation item, validate practitioner match.
     - If mismatched, reject with: `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi [Nama Praktisi]"`.
     - Include `practitioner_id` and `practitioner_name` in the check response.
   - In `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`:
     - Validate that if voucher has `practitioner_id` and cart has consultation item (`fulfillment_type === 'manual_service'`), `$dto->practitionerId` matches `$voucher->practitioner_id`.
     - Reject with exact message: `"Voucher ini khusus untuk sesi konsultasi bersama Praktisi [Nama Praktisi]"` if mismatched.
     - Ensure `TransactionPractitionerAssignments` is created with `$dto->practitionerId`.
     - Ensure license pool fee attribution flows accurately.
4. R4: Frontend Practitioner Selection & Checkout UI
   - In `checkout-v2.blade.php` / `scripts.blade.php` / `order-summary.blade.php`:
     - When restricted voucher is applied, auto-select practitioner (`TM-spesific-practitioner`), display badge `"Terkunci oleh Voucher [KODE]"`, and lock/disable "Ganti Praktisi".
     - Unlock if voucher is removed.
   - In `select-practitioner-v2.blade.php` / `list-of-practitioners-checkout.blade.php`:
     - If active voucher restricts practitioner, auto-select that practitioner, disable other practitioners, and show badge `"Terkunci oleh Voucher [KODE]"`.
5. Asset Build:
   - Run `npm run build:vue` to verify clean frontend compilation.

FILE OWNERSHIP: You exclusively own:
- `database/migrations/2026_10_14_000002_add_practitioner_id_to_vouchers_table.php`
- `app/Models/Voucher.php`
- `app/Http/Controllers/Admin/AdminVoucherController.php`
- `app/Repositories/Voucher/VoucherRepository.php`
- `resources/views/pages/voucher/voucher-form.blade.php`
- `resources/views/pages/voucher/voucher.blade.php`
- `resources/views/pages/voucher/voucher-detail.blade.php`
- `app/Services/VoucherService.php`
- `app/Domain/Commerce/Actions/PrepareCheckoutAction.php`
- `resources/views/front/pages/transaction/partials/checkout-v2/order-summary.blade.php`
- `resources/views/front/pages/transaction/partials/checkout-v2/scripts.blade.php`
- `resources/views/front/pages/transaction/select-practitioner-v2.blade.php`
- `resources/views/front/pages/transaction/partials/list-of-practitioners-checkout.blade.php`
DO NOT touch tests (owned by test writer).
