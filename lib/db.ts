import crypto from 'node:crypto';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedSchemaPromise: Promise<void> | null = null;
let cachedDbSessionSecret: string | null = null;

function resolveDatabaseUrl(): string | null {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.NEON_DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL_UNPOOLED,
    process.env.POSTGRES_URL_NON_POOLING,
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
    CREATE TABLE IF NOT EXISTS app_settings (
      key VARCHAR(64) PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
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
  await sql`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_santri_wali_user_id ON santri(wali_user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_perizinan_kode_izin ON perizinan(kode_izin)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_perizinan_santri_id ON perizinan(santri_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_perizinan_status ON perizinan(status)`;
}

export async function ensureNeonSchemaOnce(): Promise<void> {
  if (!isNeonConfigured()) return;
  if (!cachedSchemaPromise) {
    cachedSchemaPromise = ensureNeonSchema().catch((err) => {
      cachedSchemaPromise = null;
      throw err;
    });
  }
  await cachedSchemaPromise;
}

export async function getPersistedSessionSecret(): Promise<string | null> {
  if (!isNeonConfigured()) return null;
  if (cachedDbSessionSecret) return cachedDbSessionSecret;
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const generated = crypto.randomBytes(32).toString('hex');
  await sql`
    INSERT INTO app_settings (key, value)
    VALUES ('session_secret', ${generated})
    ON CONFLICT (key) DO NOTHING
  `;
  const rows = await sql`
    SELECT value FROM app_settings WHERE key = 'session_secret' LIMIT 1
  `;
  const val = rows[0]?.value ? String(rows[0].value) : generated;
  cachedDbSessionSecret = val;
  return val;
}
