# 2027 Planner ✦

**A personal space to organize your life, build better habits, and make every day count.**

2027 Planner adalah aplikasi perencanaan pribadi berbasis web yang dirancang untuk membantu mengelola aktivitas, membangun kebiasaan, memantau keuangan, dan menyusun tujuan dalam satu tempat.

## ✨ Fitur Utama

- **Personal Dashboard** — Ringkasan aktivitas dan progres harian.
- **Daily Planning** — Mengatur jadwal dan aktivitas.
- **Calendar** — Melihat dan mengelola agenda.
- **Habit Tracker** — Membangun serta memantau kebiasaan.
- **Money Management** — Mencatat dan mengelola keuangan.
- **Personal Profile** — Mengelola informasi akun.
- **12 Integrated Modules** — Berbagai modul perencanaan dalam satu aplikasi.

## 🛠️ Teknologi

| Teknologi | Penggunaan |
|---|---|
| Node.js | Runtime |
| Express.js | Backend framework |
| SQLite | Database |
| better-sqlite3 | Database integration |
| HTML5 & CSS3 | User interface |
| JavaScript | Frontend interaction |
| bcrypt | Password hashing |

## 🚀 Menjalankan Proyek

**1. Clone repository**
```bash
git clone https://github.com/gitaacahyaaa/2027planner.git
cd 2027planner
```

**2. Install dependencies**
```bash
npm install
```

**3. Jalankan aplikasi**
```bash
npm start
```

Atau gunakan mode development:
```bash
npm run dev
```

Buka `http://localhost:3000` di browser.

**Persyaratan:** Node.js versi 18 atau lebih baru.

## 📁 Struktur Proyek

```text
2027planner/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── modules.js
├── db.js
├── server.js
├── package.json
└── README.md
```

## 🔐 Keamanan Data

- Password disimpan menggunakan bcrypt.
- Autentikasi menggunakan token sesi.
- Cookie sesi menggunakan httpOnly dan SameSite.
- Data setiap pengguna dipisahkan berdasarkan kepemilikan akun.
- Akses file dibatasi untuk pemilik data.

## 🎯 Tujuan Pengembangan

Proyek ini dikembangkan sebagai eksplorasi dalam membangun aplikasi web full-stack, mulai dari perancangan antarmuka, pengelolaan database, autentikasi pengguna, hingga implementasi fitur CRUD.

---

**Developed by [gitaacahyaaa](https://github.com/gitaacahyaaa)**

*Organize your days. Track your growth. Make 2027 count.* ♡
