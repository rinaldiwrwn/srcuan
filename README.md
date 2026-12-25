# srcuan

Webapp pencarian listing jam dari Yahoo! Auctions Japan, Mercari, dan PayPay Fleamarket.

- `situs/` halaman webapp (GitHub Pages)
- `data/` pengambil dan pengolah listing; daftar merek ada di `data/merek.json`
- `server/` server Cloudflare Worker (`wrangler.jsonc`): harga langsung, favorit antarperangkat, notifikasi ntfy. Kodenya disimpan sebagai secret `KODE` di Cloudflare
- `.github/workflows/perbarui.yml` memperbarui data dan situs tiap sekitar 30 menit

Data listing tidak disimpan di riwayat git. Coba di komputer: `node data/ambil.mjs`, lalu buka folder `situs` lewat server lokal.
