# Panduan Setup Neon Database & Deploy ke Vercel

Aplikasi **Sistem Perizinan Santri TPQ / Pesantren Ulul Albab** dirancang untuk berjalan dengan **Neon Serverless PostgreSQL** (`@neondatabase/serverless`) dan siap di-deploy ke **Vercel** maupun AI Studio.

## 1. Membuat Database di Neon
1. Masuk ke [console.neon.tech](https://console.neon.tech) dan buat project baru (misal: `ulul-albab-perizinan`, region `Singapore / ap-southeast-1`).
2. Buka menu **SQL Editor** di dashboard Neon.
3. Salin dan jalankan seluruh isi file `schema.sql` untuk membuat 4 tabel (`users`, `santri`, `perizinan`, `log_perizinan`) beserta index dan constraint.
4. Salin dan jalankan seluruh isi file `seed.sql` untuk mengisi 5 akun role, 6 santri, dan 8 transaksi izin awal.
5. Buka tab **Connection Details**, pilih *Connection string* (Pooled / Direct), lalu salin URL PostgreSQL Anda.

> **Catatan Password Seed SQL:** Hash pada `seed.sql` adalah contoh; setelah men-deploy, Anda dapat mendaftarkan password admin baru lewat endpoint `/api/auth/bootstrap-admin` atau memperbarui `password_hash` via API Admin.

## 2. Konfigurasi Environment Variable
Tambahkan environment variable berikut **hanya di server** (jangan pernah memakai prefix `VITE_` atau `NEXT_PUBLIC_`):
- `DATABASE_URL`: Connection string Neon PostgreSQL (`postgresql://...?sslmode=require`)
- `SESSION_SECRET`: String acak minimal 32 karakter untuk menandatangani token sesi Bearer.

## 3. Deploy ke Vercel
1. Hubungkan repository project ke **Vercel Dashboard**.
2. Pada menu **Settings -> Environment Variables**, masukkan `DATABASE_URL` dan `SESSION_SECRET`.
3. Pastikan Build Command adalah `npm run build` dan Output Directory adalah `dist` (atau gunakan `server.ts` / Vercel Serverless Functions pada folder `api/`).
4. Klik **Deploy**. Aplikasi siap diakses secara mobile-first oleh Orang Tua, Musyrif, Satpam Gerbang, Kepala Sekolah, dan Admin.
