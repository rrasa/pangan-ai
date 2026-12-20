# Pangan.AI
Dashboard harga pangan Indonesia buatan Muhammad Rasya Samrid Pratama. React + Vite, pipeline Python terpisah. Tidak memerlukan akun atau kunci API.

[Notebook Kaggle](https://www.kaggle.com/code/rasyasamrid/pangan-ai-can-ml-beat-the-last-food-price) · [Analisis di GitHub](analysis-check.ipynb) · [Buka dashboard](https://rrasa-pangan-ai.vercel.app) · [Status pembaruan](https://github.com/rrasa/pangan-ai/actions/workflows/refresh.yml)

## Membuka aplikasi
Unduh artefak pangan-offline dari Actions atau jalankan build lalu buka PANGAN-AI.html di browser modern untuk versi offline. Alternatif pengembangan dengan Node 22.12+ dari direktori ini

```sh
npm ci
npm run dev
npm run build
node portable.cjs
```

Folder dist bisa dihosting sebagai situs statis. Pilihan wilayah, keranjang, dan tema hanya disimpan selama halaman terbuka. Di Lab Model, unduh CSV untuk memeriksa histori seri aktif dan keluaran model. Harga kosong tidak dicatat sebagai nol di CSV.

## Data
- [PIHPS Bank Indonesia](https://www.bi.go.id/hargapangan/Website/), pasar tradisional, harga nominal rupiah per kg kecuali minyak curah per liter. Edisi pertama memakai data 1 Januari 2025 sampai 18 Desember 2026. Kode komoditas dipetakan dari [referensi PIHPS](https://www.bi.go.id/hargapangan/WebSite/TabelHarga/GetRefCommodity). Nasional memakai baris Semua Provinsi. Batas data mengikuti tanggal pada sumber, bukan kalender waktu nyata.
- [Peta Indonesia](https://github.com/ans-4175/peta-indonesia-geojson) 34 wilayah, bersumber dari peta dasar BAKOSURTANAL. Batas ini dipakai untuk mencocokkan referensi historis PIHPS, bukan batas administratif terbaru.
- Berkas raw adalah respons API bertanggal. public/prices.json menyimpan histori dan prediksi. Kode 0 pada histori berarti data kosong. Seri membutuhkan setidaknya 100 laporan dan harga pada tanggal akhir bersama. Snapshot mencakup 302 seri, meliputi nasional dan 33 provinsi dengan setidaknya satu harga. Sumatera Barat kosong pada tanggal akhir. Peta hanya menampilkan seri yang memenuhi kriteria. Jika data tidak lengkap, cek ulang sumber.
- Ikon Lucide, font Plus Jakarta Sans, ilustrasi pangan dibuat untuk proyek ini.

## Memperbarui dan melatih ulang
Gunakan Python 3.13, sebaiknya dalam virtual environment. Data terbaru diminta hanya saat menjalankan fetch. Jalankan train secara terpisah untuk mereproduksi hasil dari raw tanpa koneksi jaringan. Pengambilan ulang memerlukan layanan BI yang tersedia. Periksa hasil dan tanggal sebelum menerbitkan.

```sh
python -m pip install -r requirements.txt
python fetch.py
python train.py
npm run build
node portable.cjs
```

## Metode
- Satu model gabungan per horizon dan algoritma, menargetkan perubahan harga relatif terhadap harga asal. Data masukan hanya dari tanggal asal atau sebelumnya. Nilai terakhir dibawa maksimal tiga hari kerja untuk membentuk fitur. Target yang hilang tidak diisi. Perubahan target latih dibatasi dari −80% sampai +150%.
- Model pohon LightGBM dan XGBoost mempelajari lag, rata-rata, volatilitas, wilayah, jenis pangan, rasio harga nasional, siklus tahunan dan hari dalam pekan. Kontribusi lokal dihitung melalui TreeSHAP model pemenang, dikalikan harga asal, dan ditampilkan untuk empat fitur terbesar. Ini bukan estimasi kausal.
- Pembagian waktu maju dengan dua batas waktu, 180 dan 90 hari sebelum tanggal akhir. Model pertama dilatih memakai target sampai batas pertama, memilih AI ber-MAE terendah per komoditas dan horizon pada 90 hari berikutnya. Model kedua dilatih dengan data sampai batas kedua, diuji pada 90 hari terakhir. Tanggal asal dan tanggal target harus berada di dalam jendela evaluasi. Model akhir dilatih kembali sampai tanggal terakhir. Jendela saling berurutan, bukan pemisahan acak. Harga terakhir dan rata-rata lima hari kerja menjadi pembanding. AI tidak selalu menang. MAE dan RMSE dalam rupiah, WAPE dalam persen.
- Proyeksi langsung pada hari 1, 3, 5, 7, 10, 14, 17, 21, 25, 30. Segmen grafik menghubungkan titik tersebut dan laporan yang tersedia. Target akhir pekan memakai Jumat sebelumnya. Perkiraan dibulatkan ke Rp50. Rentang memakai persentil ke-80 galat absolut relatif terhadap prediksi pada jendela uji seluruh wilayah dalam satu komoditas. Ini rentang empiris tanpa jaminan cakupan. Ambang risiko 5%, 10%, dan 15% adalah heuristik.
- Belum mencakup prediktor cuaca, pasokan, kalender keagamaan, atau perubahan kebijakan. Harga daerah tidak selalu mewakili pasar tertentu. Jangan menganggap estimasi sebagai jaminan biaya.

## Uji
`npm test` memeriksa integritas snapshot. Untuk pemeriksaan browser lokal, jalankan server pengembangan lalu jalankan `node qa.cjs` dengan playwright-core dan Microsoft Edge terpasang.

## Hasil uji edisi Desember 2026
Pada 5 dari 27 pasangan komoditas dan horizon (7, 14, 30 hari), MAE AI terpilih lebih rendah daripada harga terakhir. Untuk cabai rawit merah 14 hari lintas wilayah, MAE XGBoost Rp11.086/kg sedangkan harga terakhir Rp9.408/kg. Gunakan baseline sebagai pembanding utama. Penjelasan fitur merupakan atribusi model, bukan perkiraan dampak kebijakan.

## Pembaruan mingguan
GitHub Actions dijadwalkan setiap Jumat pukul 21.15 WIB. Setelah pengambilan data, pelatihan, pengujian, dan build berhasil, workflow memperbarui public/prices.json pada main bila berubah. Situs produksi membaca snapshot dari GitHub ketika dibuka, dengan salinan bawaan sebagai cadangan jika jaringan gagal. Muat ulang untuk melihat tanggal data terbaru. Jadwal dan cache dapat menyebabkan jeda. Folder raw di repo berisi arsip awal, jalankan fetch.py untuk data baru. Offline HTML tersedia di artefak workflow selama 14 hari.

Grafik portofolio memakai public/portfolio.json. Perintah node preview.cjs mengekspor 45 tanggal laporan terakhir cabai rawit merah nasional dan titik proyeksi hingga hari ke-14. Workflow menerbitkan kedua JSON dalam satu commit setelah validasi.
