-- ============================================================================
-- Sistem Perizinan Santri TPQ / Pesantren Ulul Albab
-- Yayasan Adrikma Ulul Albab, Cileungsi - Bogor
-- Target Database: Neon Database (Serverless PostgreSQL 16+)
-- ============================================================================

-- 1. Tabel Users (Admin, Musyrif, Keamanan, Kepsek, Orang Tua)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  nama_lengkap VARCHAR(120) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'musyrif', 'keamanan', 'kepsek', 'ortu')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Santri
CREATE TABLE IF NOT EXISTS santri (
  id SERIAL PRIMARY KEY,
  nis VARCHAR(32) NOT NULL UNIQUE,
  nama_lengkap VARCHAR(120) NOT NULL,
  kelas_kamar VARCHAR(80) NOT NULL,
  nama_wali VARCHAR(120) NOT NULL,
  no_wa_wali VARCHAR(24) NOT NULL,
  wali_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status_posisi VARCHAR(20) NOT NULL DEFAULT 'di_pondok'
    CHECK (status_posisi IN ('di_pondok', 'izin_keluar', 'pulang')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Perizinan
CREATE TABLE IF NOT EXISTS perizinan (
  id SERIAL PRIMARY KEY,
  kode_izin VARCHAR(32) NOT NULL UNIQUE,
  santri_id INTEGER NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
  jenis_izin VARCHAR(30) NOT NULL
    CHECK (jenis_izin IN ('keluar_sebentar', 'pulang_menginap', 'berobat', 'kegiatan_luar')),
  alasan TEXT NOT NULL,
  penjemput_nama VARCHAR(120) NOT NULL,
  penjemput_relasi VARCHAR(60) NOT NULL,
  waktu_mulai TIMESTAMPTZ NOT NULL,
  batas_kembali TIMESTAMPTZ NOT NULL,
  waktu_keluar_aktual TIMESTAMPTZ,
  waktu_kembali_aktual TIMESTAMPTZ,
  status VARCHAR(24) NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu', 'disetujui', 'sedang_keluar', 'selesai', 'terlambat', 'ditolak')),
  disetujui_oleh INTEGER REFERENCES users(id) ON DELETE SET NULL,
  petugas_gerbang_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  catatan_pembina TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Log Audit Perizinan
CREATE TABLE IF NOT EXISTS log_perizinan (
  id SERIAL PRIMARY KEY,
  perizinan_id INTEGER NOT NULL REFERENCES perizinan(id) ON DELETE CASCADE,
  status_lama VARCHAR(24),
  status_baru VARCHAR(24) NOT NULL,
  diubah_oleh INTEGER REFERENCES users(id) ON DELETE SET NULL,
  keterangan TEXT,
  waktu_ubah TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes untuk performa query & gerbang
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_santri_wali_user_id ON santri(wali_user_id);
CREATE INDEX IF NOT EXISTS idx_santri_status_posisi ON santri(status_posisi);
CREATE INDEX IF NOT EXISTS idx_perizinan_kode_izin ON perizinan(kode_izin);
CREATE INDEX IF NOT EXISTS idx_perizinan_santri_id ON perizinan(santri_id);
CREATE INDEX IF NOT EXISTS idx_perizinan_status ON perizinan(status);
CREATE INDEX IF NOT EXISTS idx_perizinan_jenis ON perizinan(jenis_izin);
CREATE INDEX IF NOT EXISTS idx_perizinan_waktu_mulai ON perizinan(waktu_mulai DESC);
CREATE INDEX IF NOT EXISTS idx_log_perizinan_perizinan_id ON log_perizinan(perizinan_id);
