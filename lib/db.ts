import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;

function resolveDatabaseUrl(): string | null {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.NEON_DATABASE_URL,
  ];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed && (trimmed.startsWith('postgres://') || trimmed.startsWith('postgresql://'))) {
      return trimmed;
    }
  }
  return null;
}

export function isNeonConfigured(): boolean {
  return Boolean(resolveDatabaseUrl());
}

export function getSql(): NeonQueryFunction<false, false> {
  const url = resolveDatabaseUrl();
  if (!url) {
    throw new Error('DATABASE_URL belum dikonfigurasi pada environment server.');
  }
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}

export async function ensureNeonSchema(): Promise<void> {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(64) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      nama_lengkap VARCHAR(120) NOT NULL,
      role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'musyrif', 'keamanan', 'kepsek', 'ortu')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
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
    )
  `;
  await sql`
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
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS log_perizinan (
      id SERIAL PRIMARY KEY,
      perizinan_id INTEGER NOT NULL REFERENCES perizinan(id) ON DELETE CASCADE,
      status_lama VARCHAR(24),
      status_baru VARCHAR(24) NOT NULL,
      diubah_oleh INTEGER REFERENCES users(id) ON DELETE SET NULL,
      keterangan TEXT,
      waktu_ubah TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}
