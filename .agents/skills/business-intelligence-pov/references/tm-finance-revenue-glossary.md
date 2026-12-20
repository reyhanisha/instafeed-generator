# Business Intelligence & Finance Glossary (Dashboard, Revenue & Margin)

Referensi cepat untuk menafsirkan angka keuangan, metrik operasional, dan desain KPI dari sisi bisnis.

---

## 1. Kamus Metrik Keuangan & Revenue

| Metrik | Definisi Bisnis | Cara Membaca & Catatan Penting |
|---|---|---|
| **Gross Revenue / GMV** | Nilai bruto transaksi sebelum voucher, diskon promo, atau potongan biaya pihak ketiga. | Jangan jadikan satu-satunya KPI sukses; selalu sandingkan dengan Net Revenue & DPP. |
| **Net Revenue (Setelah Diskon)** | Nilai yang benar-benar ditagihkan ke pembeli/partner setelah potongan voucher & promo. | Mengukur daya serap harga riil pasar. Selisih besar antara Gross & Net menandakan ketergantungan diskon. |
| **DPP (Dasar Pengenaan Pajak / Net Margin Base)** | Nilai basis bersih sebelum pajak/margin setelah komponen biaya tertentu. | Pastikan pemotongan promo (`special_price`) ikut memperhitungkan `dpp_special` agar margin bersih tetap terjaga. |
| **Cash Collected (Upfront Cash)** | Uang kas yang benar-benar sudah berstatus `paid` pada periode berjalan. | Untuk **Topup**, ini kas masuk di depan; untuk **Invoice**, kas baru masuk saat pelunasan (*settlement*). |
| **Deferred Revenue (Quota Float)** | Total nilai saldo kuota partner yang sudah dibayar namun belum dikonsumsi menjadi unduhan laporan. | Secara akuntansi ini adalah kewajiban layanan (*liability*), bukan laba siap pakai sampai kuota dipakai. |
| **Accounts Receivable (Piutang Invoice)** | Nilai pemakaian layanan oleh partner pascabayar (*Invoice*) yang belum dibayar lunas. | Pantau *aging* piutang (>14 hari / >30 hari / *overdue*). Piutang macet menggerus arus kas riil meski omzet terlihat tinggi. |
| **ARPU / ARPA** | *Average Revenue Per User / Account* dalam periode tertentu (`Total Revenue / Active Paying Customers`). | Pisahkan ARPU Retail vs Partner agar tidak terdistorsi oleh transaksi B2B volume besar. |
| **Revenue Concentration (Top-N Share)** | Persentase kontribusi top 1 / top 3 / top 5 partner terhadap total revenue B2B. | Jika Top 3 > 60%, diversifikasi akuisisi partner harus jadi prioritas strategis. |

---

## 2. Checklist Membaca Dashboard dalam 5 Menit

1. **Cek Keselarasan Filter & Definisi:**
   - Apakah seluruh kartu dan grafik memakai periode dan definisi yang sama (*paid-only* vs *all transactions*, *unique client* vs *event activity*)?
2. **Cek Top-Line vs Bottom-Line:**
   - Apakah pertumbuhan *volume tes* diikuti oleh pertumbuhan *download berbayar* dan *cash-in*?
3. **Cek Mix Produk & Tier:**
   - Berapa rasio *Gratis/Basic* vs *Pro/Full*? Apakah jalur *Upgrade Basic -> Pro* benar-benar menghasilkan tambahan pendapatan atau hanya menunda pembelian Pro?
4. **Cek Anomali Antar-Periode:**
   - Jika ada lonjakan atau penurunan >20% MoM, bedakan apakah disebabkan oleh: (a) 1 partner/event besar, (b) perubahan harga/promo, atau (c) bug tracking/data ganda.
5. **Tentukan 1–2 Keputusan Nyata:**
   - Setiap pembacaan dashboard harus menghasilkan keputusan (ubah harga/kelipatan topup, follow-up partner dormant/overdue, perbaiki titik drop-off funnel, atau hentikan promo yang menggerus margin).
