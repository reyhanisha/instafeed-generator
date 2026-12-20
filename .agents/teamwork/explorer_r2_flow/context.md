# Context for Explorer R2 Flow Auditor

Target: End-to-End Business Flow Audit (flow-auditor skill)
Scope:
- Alur Pool Deduction: Verifikasi rumus deduksi pool (marketing_pool, license_pool, campaign_pool, margin, transaction_fee_pool) pada single product, bundle, dan upgrade fee. Pastikan margin tidak pernah bernilai negatif.
- Alur Komisi Affiliator & Praktisi: Pastikan pemotongan marketing_pool terisolasi hanya pada voucher milik affiliator tersebut (Attribution Guard), dan pemotongan license_pool terisolasi ke praktisi terkait.
- Alur Practitioner Restriction: Verifikasi auto-lock pilihan praktisi di checkout saat voucher terkunci praktisi digunakan, serta penolakan validasi jika mencoba checkout dengan praktisi yang tidak diizinkan.
- Alur Line Items Payment Gateway: Verifikasi Xendit session payload line items mengirimkan potongan voucher sebagai negative fee (type: FEE, net_unit_amount: -xxx) dan subtotal catalog normal tanpa memicu error 400 INVALID_URL atau amount mismatch.
- Alur Transparansi Detail Transaksi: Verifikasi rincian komisi awal, potongan pool, komisi diterima, dan badge penjelas Terpotong penuh oleh voucher pada detail transaksi retail.
Parent Directory: d:/01_WORK/_Active/IAM/TM/development/tm-web/.agents/teamwork/orchestrator_5
