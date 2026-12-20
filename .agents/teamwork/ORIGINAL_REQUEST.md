# Original User Request

## 2026-10-02T04:19:13Z

Implement Voucher Scheme V.2: a configurable, pool-based voucher deduction and affiliate commission allocation system for the tm-web platform based on the approved PRD (`voucher-scheme-v2-prd.md`).

Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web
Integrity mode: development

## Requirements

### R1. Financial Pool Model & Pricing Extension
Extend product pricing to support configurable financial pools (`marketing_pool`, `campaign_pool`, `license_pool`, `transaction_fee_pool`) alongside `base_price`. Margin must be computed as `base_price - Σ(pools) ≥ 0`. Provide validation rules and APIs to manage pool configurations per product variant, ensuring commission rules do not exceed corresponding pool ceilings.

### R2. Unified Voucher Management with Pool Allocation Snapshots
Create a unified voucher creation and management system (merging general and affiliate vouchers) supporting multi-affiliate codes via `voucher_affiliates`. Each voucher stores frozen `pool_allocations` snapshots per variant, supports `any` / `all` match conditions, and provides real-time simulation with severity warnings when deducting from sensitive pools (like License Pool).

### R3. Checkout Engine & Commission Deduction Cascade
Refactor checkout orchestration (`PrepareCheckoutAction`) to read pool allocation snapshots. Deductions reduce pool budgets directly (`marketing_pool` deduction reduces referral commission; `license_pool` deduction reduces practitioner fee). Persist `pool_deduction_breakdown` in `voucher_redemptions`. Safely deactivate and isolate legacy non-pool vouchers.

### R4. Non-Destructive Environment & Database Safety
All migrations, testing, and script executions must preserve existing database data. Automated tests and verification runs must NEVER use `migrate:fresh`, `db:wipe`, or commands that reset the active database.

## Verification Resources & Constraints

- Reference Specification: `voucher-scheme-v2-prd.md` in the working directory.
- Test runner: `php artisan test` targeting newly developed tests or scoped test suites.
- Safety rule: Tests must run without wiping or refreshing the database (use database transactions or mocks where appropriate).

## Acceptance Criteria

### Pool Constraints & Commission Integrity
- [ ] Product price pool validation enforces `marketing_pool + campaign_pool + license_pool + transaction_fee_pool <= base_price` (computed margin >= 0).
- [ ] Saving a product price pool triggers cross-validation warnings if active `CommissionRule` values exceed the corresponding pool ceiling.
- [ ] Existing price rows and historical transactions remain intact and unaffected by the migration.

### Unified Voucher & Real-Time Simulation
- [ ] Single unified administrative form handles both general and affiliate-linked vouchers.
- [ ] Voucher pool allocation snapshot is frozen at creation time and immune to future pool configuration edits on the product.
- [ ] Simulation endpoint computes deductions in real-time and surfaces visual warnings when the License Pool is affected.
- [ ] Multi-product match condition (`any` vs `all`) evaluates correctly based on items present in the checkout cart.

### Checkout & Payout Verification
- [ ] In checkout, referral commission payout is reduced by the marketing pool deduction (`max(0, raw_commission - marketing_pool_deducted)`).
- [ ] In checkout, practitioner/session commission payout is reduced by the license pool deduction (`max(0, raw_commission - license_pool_deducted)`).
- [ ] `voucher_redemptions` records the exact `pool_deduction_breakdown` JSON for each redemption.
- [ ] Legacy vouchers (created before V.2) are marked inactive, cannot be reactivated via the admin UI, and are safely skipped or flagged in checkout.
- [ ] Scoped automated tests (unit and feature tests) pass without refreshing or wiping the database.

## 2026-10-14T12:07:30Z

Implementasi fitur **Practitioner-Restricted Voucher** pada platform Talents Mapping (`tm-web`), memungkinkan admin menerbitkan voucher khusus sesi konsultasi yang secara otomatis mengunci dan mewajibkan pemilihan satu praktisi tertentu saat pembeli melakukan checkout atau memilih jadwal konsultasi.

Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web
Integrity mode: development

## Requirements

### R1. Ekstensi Skema Database & Relasi Model Voucher
Menambahkan relasi praktisi spesifik pada entitas voucher:
- Menambahkan kolom `practitioner_id` (nullable, foreign key ke `users.id`) pada tabel `vouchers` dengan migrasi non-destruktif.
- Menambahkan relasi `practitioner(): BelongsTo` pada model `Voucher`.
- Menjaga integritas data voucher lama sehingga nilai default adalah `NULL` (berlaku untuk semua praktisi / umum).

### R2. Antarmuka Manajemen Voucher Admin (Unified Voucher Form)
Memperluas form pembuatan & edit voucher di dashboard admin (`AdminVoucherController` & Blade views):
- Menyediakan dropdown pemilihan praktisi spesifik (*"Kunci Praktisi Tertentu (Opsional)"*) yang dinamis muncul ketika produk yang dipilih mencakup kategori/varian sesi konsultasi.
- Menyimpan dan menampilkan praktisi terkait pada form edit dan datatable voucher admin.

### R3. Engine Validasi Voucher & Checkout Safeguard (Backend)
Memperbarui logika validasi voucher (`VoucherService@checkVoucher`) dan orkestrasi checkout (`PrepareCheckoutAction`):
- Jika voucher memiliki `practitioner_id`:
  - Memvalidasi bahwa keranjang transaksi berisi produk konsultasi dengan praktisi yang sesuai.
  - Jika pembeli mencoba checkout dengan praktisi lain, tolak transaksi dengan pesan ramah: *"Voucher ini khusus untuk sesi konsultasi bersama Praktisi [Nama Praktisi]"*.
  - Menghubungkan assignment praktisi pada `transaction_practitioner_assignments` secara konsisten.
- Sinkronisasi `license_pool` pemotongan beban fee praktisi langsung teratribusi ke akun praktisi tersebut.

### R4. Penguncian Otomatis pada Antarmuka Pemilihan Praktisi (Frontend/Catalog)
Pada antarmuka pemilihan jadwal/praktisi (`select-practitioner` / alur checkout konsultasi):
- Jika voucher terkunci praktisi diaplikasikan, sistem secara otomatis memilih (*auto-select*) praktisi tersebut dan menonaktifkan (*lock/disable*) pemilihan praktisi lainnya, dengan badge penjelas *"Terkunci oleh Voucher [KODE]"*.
- Jika voucher dilepas/dihapus, pilihan praktisi kembali terbuka normal (*unlocked*).

### R5. Keamanan Database & Automated QA Verification
- Semua migrasi dan eksekusi skrip wajib mempertahankan data existing (dilarang menggunakan `migrate:fresh`, `db:wipe`, atau truncate).
- Menyusun automated test suite komprehensif (`VoucherPractitionerRestrictionTest.php`) mencakup kasus positif (checkout berhasil dengan praktisi yang ditentukan) dan negatif (penolakan saat praktisi berbeda atau tidak dipilih).

## Acceptance Criteria

### Admin & Model Configuration
- [ ] Kolom `practitioner_id` berhasil ditambahkan ke tabel `vouchers` tanpa merusak record voucher yang sudah ada.
- [ ] Admin dapat memilih 1 praktisi spesifik saat membuat atau mengedit voucher konsultasi.
- [ ] Voucher yang tidak mengunci praktisi (`practitioner_id = NULL`) tetap berfungsi bebas untuk semua praktisi seperti semula.

### Checkout Validation & Auto-Lock
- [ ] Memasukkan voucher praktisi pada halaman pemilihan konsultasi/checkout otomatis mengunci pilihan ke praktisi yang bersangkutan.
- [ ] Percobaan memodifikasi atau mengirim `practitioner_id` yang berbeda melalui API/form saat menggunakan voucher tersebut ditolak dengan respons validasi error.
- [ ] Transaksi berhasil tercatat di `transactions` dan `transaction_practitioner_assignments` dengan `practitioner_id` yang benar.
- [ ] Komisi referral (marketing pool) dan fee praktisi (license pool) teralokasi akurat sesuai skema pool V.2.

### Quality Assurance & Non-Regression
- [ ] Seluruh unit/feature tests baru (`VoucherPractitionerRestrictionTest.php`) lulus 100% (*green*).
- [ ] Rangkaian tes existing (`AffiliateVoucherUsageTrackingTest` dan `PrepareCheckoutActionTest`) tetap lulus tanpa regresi.
- [ ] Aset frontend terkompilasi bersih tanpa error (`npm run build:vue` / `npm run build`).


## 2026-10-16T01:41:52Z

Audit komprehensif terhadap seluruh file kode dan alur bisnis (flow) hasil implementasi fitur Voucher Scheme V.2 dan Practitioner-Restricted Voucher pada platform Talents Mapping (`tm-web`), menggunakan panduan skills `code-auditor` dan `flow-auditor`.

Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web
Integrity mode: development

## Requirements

### R1. Static Code Analysis & Security Audit (`code-auditor`)
Lakukan audit kode statis terhadap seluruh file yang dimodifikasi dan ditambahkan pada fitur voucher:
- **Scope File**:
  - Domain & Actions: `ApplyPoolBasedVoucherDeductionAction.php`, `PrepareCheckoutAction.php`, `ValidatePoolConstraintsAction.php`, `ValidateCommissionRulePoolCeilingAction.php`, `VoucherPoolSimulationAction.php`, `GenerateAffiliateVoucherCodeAction.php`.
  - Commission: `InitializeReferralCommissionAction.php`, `InitializeFeedbackSessionCommissionAction.php`.
  - Models: `Voucher.php`, `VoucherAffiliate.php`, `VoucherPractitioner.php`, `VoucherRedemption.php`, `ProductPrice.php`, `ProductBundle.php`, `Transaction.php`.
  - Controllers: `AdminVoucherController.php`, `AdminProductPricePoolController.php`, `AdminTransactionReportController.php`.
  - Views: `resources/views/pages/voucher/*`, `retail-transaction-detail.blade.php`, Vue components di profile affiliate.
  - Payment: `XenditPaymentGateway.php`.
- **Dimensi Audit**:
  - Keamanan: Validasi input, pencegahan SQL Injection (`DB::raw`), otorisasi role admin/affiliator, IDOR pada kode affiliate.
  - Robustness & Null Safety: Verifikasi chained safe operators (`?->`), handling data null/kosong pada migrasi legacy.
  - Transaksi Database: Memastikan seluruh mutasi multi-tabel dibungkus `DB::transaction`.
  - Efisiensi Query: Pencegahan N+1 queries dengan eager loading (`with`) pada controller report dan datatable.
  - Kebersihan Kode: Tidak ada dead code, sisa debug (`dd`, `dump`, `ray`), atau inkonsistensi naming convention.

### R2. End-to-End Business Flow Audit (`flow-auditor`)
Lakukan penelusuran alur logika bisnis secara menyeluruh dari hulu ke hilir:
- **Alur Pool Deduction**: Verifikasi rumus deduksi pool (`marketing_pool`, `license_pool`, `campaign_pool`, `margin`, `transaction_fee_pool`) pada single product, bundle, dan upgrade fee. Pastikan margin tidak pernah bernilai negatif.
- **Alur Komisi Affiliator & Praktisi**: Pastikan pemotongan `marketing_pool` terisolasi hanya pada voucher milik affiliator tersebut (Attribution Guard), dan pemotongan `license_pool` terisolasi ke praktisi terkait.
- **Alur Practitioner Restriction**: Verifikasi auto-lock pilihan praktisi di checkout saat voucher terkunci praktisi digunakan, serta penolakan validasi jika mencoba checkout dengan praktisi yang tidak diizinkan.
- **Alur Line Items Payment Gateway**: Verifikasi Xendit session payload line items mengirimkan potongan voucher sebagai negative fee (`type: FEE`, `net_unit_amount: -xxx`) dan subtotal catalog normal tanpa memicu error 400 `INVALID_URL` atau amount mismatch.
- **Alur Transparansi Detail Transaksi**: Verifikasi rincian komisi awal, potongan pool, komisi diterima, dan badge penjelas `Terpotong penuh oleh voucher` pada detail transaksi retail.

### R3. Automated Test Verification & Non-Destructive Integrity
Jalankan dan audit seluruh test suite terkait fitur voucher:
- Menjalankan seluruh test suite voucher, pricing, checkout, dan payment:
  - `tests/Feature/Admin/VoucherDetailAndMonitoringTest.php`
  - `tests/Feature/Admin/VoucherPoolSimulationTest.php`
  - `tests/Feature/Commerce/VoucherPractitionerRestrictionTest.php`
  - `tests/Feature/Commerce/VoucherAffiliatePractitionerBindingTest.php`
  - `tests/Feature/VoucherSchemeV2/*`
  - `tests/Unit/Domain/Commerce/Actions/ApplyPoolBasedVoucherDeductionActionTest.php`
  - `tests/Unit/Infrastructure/Payment/XenditPaymentGatewayTest.php`
- Memastikan tidak ada pengujian atau perintah yang merusak atau menghapus database existing (`migrate:fresh`, `db:wipe` dilarang keras).

### R4. Forensic Audit Report Deliverable
Susun laporan audit komprehensif tertulis (*Forensic Audit Report*) yang memuat:
- Ringkasan status kesehatan kode fitur voucher (Executive Summary).
- Temuan audit dikelompokkan berdasarkan severity (*Critical, High, Medium, Low, Informational*).
- Status kepatuhan acceptance criteria.
- Rekomendasi aksi perbaikan jika ditemukan celah atau potensi anomali.

## Acceptance Criteria

### Code Integrity & Security
- [ ] Seluruh kode pada scope fitur voucher terbebas dari unhandled null exceptions dan celah keamanan.
- [ ] Seluruh database write operations pada checkout dan voucher creation dibungkus `DB::transaction`.
- [ ] Tidak ada N+1 query pada halaman `voucher-detail.blade.php` dan `retail-transaction-detail.blade.php`.

### Flow & Business Logic
- [ ] Formula kalkulasi margin dan deduksi pool voucher V.2 terverifikasi 100% konsisten.
- [ ] Voucher practitioner-restriction terbukti mengunci praktisi yang tepat dan menolak praktisi yang tidak sesuai.
- [ ] Xendit payment session payload line items terbukti valid dan match dengan checkout net total.
- [ ] Transparansi komisi di `retail-transaction-detail.blade.php` terbukti akurat menghitung komisi awal vs potongan pool.

### Verification & Test Suite
- [ ] 100% automated test suite pada seluruh test files fitur voucher lulus (*green*).
- [ ] Laporan audit komprehensif diterbitkan lengkap dengan matriks evaluasi dan rekomendasi.

## 2026-10-17T07:48:04Z

Implementasi perbaikan perhitungan diskon mode persentase voucher pada platform Talents Mapping (`tm-web`), sehingga diskon persentase dihitung dari harga produk asli (`base_price`), bukan dari kapasitas pool secara parsial, lalu total nominal diskon tersebut didistribusikan ke budget pools terkait.

Working directory: d:/01_WORK/_Active/IAM/TM/development/tm-web
Integrity mode: development

## Requirements

### R1. Form UI & Client-Side Distribution (`_form-scripts.blade.php`)
Ketika admin memilih mode persentase (misal: 10%):
- Nilai diskon total nominal untuk varian produk dihitung dari harga produk asli:
  $$\text{Total Diskon} = \text{round}\left(\text{base\_price} \times \frac{\text{persentase}}{100}\right)$$
- Nilai total nominal diskon tersebut didistribusikan ke budget pool:
  - **Mode Waterfall**: Menyerahkan penyerapan diskon secara berurutan:
    1. `campaign_pool` menyerap diskon hingga batas kapasitasnya.
    2. Jika masih bersisa, `margin` menyerap sisanya hingga batas kapasitasnya.
    3. Jika masih bersisa, `marketing_pool` menyerap sisanya (jika diizinkan).
    4. Jika masih bersisa, `license_pool` menyerap sisanya (jika diizinkan).
  - **Mode Manual/Direct Pool**: Jika admin memilih pool tertentu secara eksplisit atau menginput pembagian pool, pastikan validasi memeriksa bahwa total penyerapan pool setara dengan total diskon nominal yang dihasilkan dari persentase terhadap `base_price`.
- Sinkronisasi input form: input total diskon varian dan alokasi pool yang disubmit ke backend merefleksikan nilai yang konsisten dan akurat.

### R2. Backend Simulation Action (`VoucherPoolSimulationAction.php`)
Perbarui aksi simulasi pool di backend:
- Ketika menghitung alokasi bertipe `'percent'`, persentase dikalikan dengan `base_price` produk asli, bukan kapasitas pool individual (`$capacity`).
- Jika diskon dialokasikan ke pool tertentu atau melalui waterfall, kalkulasi sisa saldo pool (`remaining`) dan total diskon dihitung konsisten terhadap harga dasar produk asli.
- Peringatan (*warnings*) tetap dievaluasi secara presisi jika alokasi melebihi kapasitas pool yang tersedia atau menyentuh pool terkunci (*locked promo pools*).

### R3. Checkout Engine Deduction (`ApplyPoolBasedVoucherDeductionAction.php`)
Perbarui perhitungan deduksi voucher pada alur checkout:
- Jika snapshot `pool_allocations` memuat konfigurasi bertipe `'percent'`, nilai deduksinya dikalkulasikan terhadap `base_price` varian produk terkait:
  $$\text{Deduction} = \text{round}\left(\text{base\_price} \times \frac{\text{value}}{100}\right)$$
  dibatasi oleh kapasitas pool yang tersedia pada varian produk tersebut (`min(deduction, capacity)`).
- Menjamin integrasi dengan `PrepareCheckoutAction`, payout affiliator (`marketing_pool`), dan payout praktisi (`license_pool`) tetap akurat.

### R4. Automated Verification & Regression Safety
- Menyusun dan memperbarui unit & feature test suite untuk menguji skenario voucher persentase (misal diskon 10% pada produk Rp 200.000 dengan campaign pool Rp 30.000 menghasilkan diskon Rp 20.000 yang diserap 100% oleh campaign pool).
- Menjalankan seluruh test suite voucher (`tests/Feature/Admin/VoucherPoolSimulationTest.php`, `ApplyPoolBasedVoucherDeductionActionTest.php`, dsb.) untuk memastikan 100% lulus (*green*) tanpa regresi data.

## Acceptance Criteria

### Form & Calculation Integrity
- [ ] Mengatur voucher 10% pada produk seharga Rp 200.000 menghasilkan total diskon Rp 20.000 (bukan 10% dari Rp 30.000 campaign pool = Rp 3.000).
- [ ] Distribusi waterfall pada form secara otomatis mengalokasikan Rp 20.000 tersebut ke `campaign_pool` (atau berlanjut ke `margin` jika melebihi kapasitas campaign pool).
- [ ] Tampilan simulasi pool di form admin menampilkan angka diskon dan sisa pool yang akurat dan sesuai ekspektasi.

### Backend & Checkout Verification
- [ ] `VoucherPoolSimulationAction` menghitung persentase terhadap `base_price` dan mengembalikan breakdown pool yang valid.
- [ ] `ApplyPoolBasedVoucherDeductionAction` memotong total belanja checkout sebesar persentase dari `base_price` produk yang berlaku.
- [ ] Semua automated test terkait voucher scheme V.2 lulus 100% (*green*).
- [ ] Seluruh perubahan mempertahankan prinsip non-destruktif tanpa merusak data voucher yang sudah tersimpan.
