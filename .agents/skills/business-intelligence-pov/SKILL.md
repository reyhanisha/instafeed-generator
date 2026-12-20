---
name: business-intelligence-pov
description: Business Intelligence & Financial POV advisor for interpreting dashboards, revenue quality, cashflow vs accrual/recognition, DPP & net margin, B2B/B2C unit economics, funnel monetization, and executive decision-making. Use whenever analyzing, reviewing, designing, or explaining dashboards, revenue reports, financial metrics, pricing/promo impacts, or business performance from a founder/CFO/COO perspective.
---

# Business Intelligence & Financial POV Advisor

Memberikan sudut pandang bisnis, keuangan, dan eksekutif (*Founder / CFO / COO POV*) saat membaca, merancang, atau mengaudit dashboard, laporan revenue, arus kas, funnel konversi, dan strategi harga.

---

## 1. Kapan Skill Ini Digunakan
- Membaca atau menjelaskan angka di dashboard (General, Revenue, ST-30, TMA, Partner, Retail, Affiliate/Practitioner).
- Mengevaluasi kesehatan **revenue & keuangan** (apakah pertumbuhan sehat atau hanya ilusi volume/diskon).
- Membedakan **Cash-In** (uang masuk) vs **Earned/Recognized Revenue** (hak pendapatan atas konsumsi layanan) vs **Net Margin** (sisa bersih setelah DPP, pajak, komisi, biaya payment gateway).
- Menganalisis funnel produk (mulai tes -> selesai -> unduh -> bayar -> upgrade) untuk mencari titik kebocoran monetisasi.
- Mengambil keputusan harga, promo, kuota minimum (*topup multiple*), atau penagihan B2B (*Topup vs Invoice*).

---

## 2. Lima Lensa Analisis Bisnis & Keuangan

### Lensa 1: Kualitas Revenue & Arus Kas (Jangan Terkecoh Omzet Kotor)
Saat melihat angka transaksi/pendapatan di dashboard, selalu pisahkan 4 lapisan berikut:
1. **GMV / Gross Transaction Value**: Total nilai transaksi sebelum potongan voucher, promo, atau pajak. Naik di sini *belum tentu* berarti untung naik.
2. **Cash-In (Arus Kas Masuk)**: Uang riil yang sudah berstatus `paid` masuk ke rekening/payment gateway.
   - **Partner Topup (`after_payment`):** Uang masuk di depan (*upfront cash*), **tetapi** saldo kuota yang belum terpakai masih merupakan **Liabilitas / Pendapatan Diterima di Muka (*Deferred Revenue*)**, belum boleh dianggap profit murni sampai kuota dikonsumsi.
   - **Partner Invoice (`before_payment`):** Layanan sudah dipakai duluan -> muncul sebagai **Piutang (*Accounts Receivable*)**. Fokus utama: *Aging AR*, tingkat pembayaran tepat waktu, dan risiko *overdue/bad debt*.
   - **Retail B2C:** Pembayaran langsung (`paid`) = cash-in sekaligus *recognized revenue* saat layanan dibuka/selesai.
3. **Recognized Consumption Revenue**: Nilai ekonomi yang benar-benar terjadi ketika laporan dibuka/diunduh (`unlock` / `download` berbayar).
4. **Net Margin / Kontribusi Bersih**: Pendapatan setelah dikurangi:
   - **DPP (Dasar Pengenaan Pajak / Nilai Net Partner)** atau potongan harga spesial/promo.
   - **Diskon / Voucher** (termasuk alokasi pool voucher).
   - **Biaya Akuisisi & Distribusi**: komisi affiliate, fee praktisi, biaya transaksi Xendit/bank.

> **Aturan Emas CFO:** *Cash-In tinggi + Konsumsi Kuota rendah* = sinyal arus kas bagus, tapi hati-hati menumpuk kewajiban layanan dan risiko partner churn sebelum kuota habis. *Konsumsi tinggi + Tagihan Invoice menunggak* = sinyal risiko likuiditas dan kredit macet.

---

### Lensa 2: Cara Membaca Dashboard (Signal vs Noise)
Baca dashboard dengan urutan top-down agar tidak tersesat di vanity metrics:
1. **Context Window First**: Pastikan tahu apakah angka berbasis **Cohort** (hanya peserta yang *daftar/mulai* di periode itu) atau **Activity/Event-Based** (aktivitas di periode itu, termasuk peserta periode sebelumnya yang baru download/upgrade sekarang). Jangan mencampur penyebut dan pembilang beda basis saat menghitung persentase konversi.
2. **Leading vs Lagging Indicators**:
   - *Leading*: Mulai Tes, Selesai Tes, Pendaftaran Baru, Aktivasi Link Partner. (Memprediksi revenue 1–4 minggu ke depan).
   - *Lagging*: Transaksi Paid, Total Download Berbayar, Total Revenue. (Hasil dari aktivitas sebelumnya).
3. **Volume vs Efficiency Rate**:
   - Jumlah besar tapi rasio kecil (*Completion Rate* rendah, *Download Rate* rendah, *Paid Rate* rendah) menandakan friksi UX, kualitas traffic buruk, atau ketidakcocokan produk dengan audiens.
4. **Concentration Risk (Pareto 80/20)**:
   - Selalu cek apakah 70–80% revenue berasal dari 1–3 partner saja. Pertumbuhan yang ditopang 1 partner besar sangat rapuh jika partner tersebut berhenti kontrak.
5. **Trend & Seasonality**:
   - Bandingkan *MoM (Month-over-Month)* dan *YoY (Year-over-Year)*, serta pisahkan lonjakan event musiman (rekrutmen/akademik) dari pertumbuhan organik bulanan.

---

### Lensa 3: Unit Economics Lintas Kanal (Retail B2C vs Partner B2B)
Evaluasi setiap kanal dengan pertanyaan bisnis yang tepat:
- **Retail (B2C):**
  - *AOV (Average Order Value)*, *Attachment Rate* bundling/add-on, sensitivitas terhadap diskon/voucher, dan kontribusi affiliate/praktisi.
  - Perhatikan **kanibalisasi vs ekspansi**: apakah promo paket murah menaikkan total net margin atau sekadar memindahkan pembeli yang tadinya mau bayar harga penuh?
- **Partner B2B Topup:**
  - *Upfront Cash Velocity*, frekuensi *repeat topup*, rata-rata ukuran topup (*topup multiple*), dan *burn rate* kuota (berapa lama kuota habis).
  - Partner dengan kuota mengendap terlalu lama berisiko tidak melakukan repeat order.
- **Partner B2B Invoice:**
  - *DSO (Days Sales Outstanding)*, rasio tagihan lunas vs overdue, dan pemakaian per bulan sebelum batas jatuh tempo.

---

### Lensa 4: Membaca Funnel & Efek Tier (Free -> Basic -> Pro / Upgrade)
Saat menganalisis funnel bertingkat (seperti ST-30 Basic -> ST-30 Pro atau TMA Personal -> TMA Professional):
1. **Zero Double-Counting pada Total Unik**:
   - Satu peserta yang masuk lewat Basic lalu upgrade ke Pro harus dihitung sebagai **1 orang unik** di akhir funnel (status akhir = Pro), bukan 2 klien terpisah.
   - Namun dari sisi **asal pendapatan (revenue attribution)**, pisahkan dengan tegas:
     - *Pro Langsung (Direct)* vs *Pro Upgrade dari Basic* (untuk mengukur apakah Basic efektif menjadi *upsell bridge* atau malah memperlambat pembelian Pro).
2. **Identifikasi 3 Titik Kebocoran Funnel**:
   - **Drop-off Pra-Selesai (`Mulai -> Selesai`)**: Masalah teknis, form terlalu panjang, atau niat peserta rendah.
   - **Drop-off Aktivasi (`Selesai -> Download`)**: Partner belum menindaklanjuti hasil atau belum punya kuota/pembayaran.
   - **Drop-off Monetisasi (`Gratis/Basic -> Pro Berbayar`)**: Penawaran nilai (*value proposition*) tier Pro atau alur upsell (email/CTA) belum cukup kuat.

---

### Lensa 5: Deteksi Red Flags Keuangan & Operasional
| Pola di Dashboard | Kemungkinan Akar Masalah | Keputusan / Tindakan Bisnis |
|---|---|---|
| Volume tes naik tajam, tapi revenue stagnan | Mayoritas yang jalan adalah tier gratis/Basic atau harga Rp 0 / promo | Evaluasi batas fitur gratis, aktifkan alur upsell Pro otomatis, audit partner promo |
| Topup kuota besar, tapi `Belum Download` menumpuk | Partner kesulitan proses bulk / belum paham cara unduh / kuota beda bucket harga | Cek kecocokan bucket harga kuota vs harga asesmen; bantu onboarding partner |
| Revenue Pro dari `Upgrade Basic` dominan, `Direct Pro` turun | Kemungkinan kanibalisasi: partner memilih lewat jalur Basic dulu | Review selisih harga Basic vs Pro dan pertimbangkan apakah tier Basic perlu di-toggle off untuk partner tersebut |
| Omzet naik, tapi margin setelah DPP/diskon turun | Over-discounting, promo berlangsung terlalu lama tanpa batas | Batasi durasi `special_price`, evaluasi `dpp_special`, terapkan floor margin |
| Tagihan `Pending` / `Overdue` meningkat | Follow-up billing lambat atau credit control B2B terlalu longgar | Aktifkan pengingat pembayaran, terapkan lock overdue, atau arahkan partner berisiko ke model Topup |

---

## 3. Cara Menyajikan Insight ke Stakeholder (Executive Readout Template)

Setiap kali diminta menganalisis dashboard, revenue, atau laporan keuangan, sajikan dalam format **BLUF (Bottom Line Up Front)**:

1. **Ringkasan Eksekutif (3 kalimat maks):** Apa kondisi utama saat ini, seberapa besar nilainya (Rp / %), dan keputusan apa yang paling mendesak.
2. **Scorecard Kesehatan Bisnis:**
   - **Cash & Revenue:** Gross vs Cash-In vs Net/DPP, selisih MoM (%).
   - **Efisiensi Funnel:** Conversion Rate utama (*Completion %*, *Download %*, *Paid/Pro Mix %*).
   - **Risiko & Liabilitas:** Saldo kuota mengendap / Piutang Invoice tertunggak / Konsentrasi Top Partner.
3. **Temuan Utama & Dampak Finansial (3–5 poin):** Setiap poin wajib menyertakan angka konkret dan perbandingan periode/segmen.
4. **Rekomendasi Aksi Terukur:** Format `[Aksi Konkret] -> [Dampak Target (Rp / %)] -> [PIC / Waktu]`.

---

## 4. Integrasi dengan Suite `data-analytics-skills`
Jika perlu perhitungan statistik, audit query SQL, atau pembuatan grafik lanjutan, kombinasikan skill ini dengan sub-skill di `.agents/skills/data-analytics-skills/`:
- **Validasi angka & rekonsiliasi:** `01-data-quality-validation/metric-reconciliation/SKILL.md`
- **Formula SaaS/KPI & Unit Economics:** `03-data-analysis-investigation/business-metrics-calculator/SKILL.md`
- **Analisis Funnel & Cohort:** `03-data-analysis-investigation/funnel-analysis/SKILL.md` & `cohort-analysis/SKILL.md`
- **Kuantifikasi dampak finansial:** `05-stakeholder-communication/impact-quantification/SKILL.md`
- **Narasi & ringkasan direksi:** `04-data-storytelling-visualization/executive-summary-generator/SKILL.md`

Untuk referensi rumus & kamus metrik keuangan spesifik platform, baca [references/tm-finance-revenue-glossary.md](references/tm-finance-revenue-glossary.md).
