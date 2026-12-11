# 2027 Planner

Personal planner 12 modul. Stack: Node.js + Express + SQLite (better-sqlite3) + vanilla JS.

## Menjalankan
```bash
npm install
npm start          # atau: npm run dev (auto-reload)
```
Buka http://localhost:3000, daftar akun, lalu pakai. Perlu Node 18+.

## Struktur
- `modules.js` — **sumber tunggal** semua modul/tabel/field. Tabel DB, API CRUD, validasi server, dan form UI dibuat dari sini.
- `db.js` — membuat tabel (SQLite, foreign key aktif, `ON DELETE CASCADE` dari users).
- `server.js` — auth, sesi, CRUD generik `/api/r/:resource`, upload foto, dashboard.
- `public/` — `index.html`, `style.css` (UI polos, silakan ganti), `app.js` (router, view generik, kalender, habit, money, dashboard, profil).

## Keamanan & kepemilikan data
- Password: bcrypt. Sesi: token acak di cookie httpOnly + SameSite=Lax, disimpan hash-nya di DB.
- Semua query memfilter `user_id` dari sesi; referensi antar tabel (`ref`/`image`) diverifikasi milik user yang sama.
- Foto di `uploads/<user_id>/`, hanya bisa diakses lewat `/api/files/:id` oleh pemiliknya.
- Reset password: link dicetak di console server (belum ada SMTP). Saat `NODE_ENV!=production` link juga tampil di UI. Sambungkan pengirim email di `/api/auth/forgot` sebelum deploy.
- Produksi: set `NODE_ENV=production`, pakai HTTPS, simpan `data/` dan `uploads/` di volume persisten, backup berkala.

## Menambah / mengubah field
Edit `modules.js`. Untuk DB yang sudah ada, tabel tidak otomatis berubah: jalankan `ALTER TABLE ... ADD COLUMN` atau hapus `data/planner.db` saat masih development.
