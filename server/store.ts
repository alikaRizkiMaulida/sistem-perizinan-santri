import { ensureNeonSchemaOnce, getSql, isNeonConfigured } from '../lib/db.js';
import type {
  AuthUser,
  DashboardStats,
  JenisDistribusi,
  JenisIzin,
  LogPerizinan,
  Perizinan,
  Santri,
  StatusIzin,
  StatusPosisi,
  UserRole,
} from '../src/types/perizinan.js';

interface StoredUser extends AuthUser {
  password_hash: string | null;
}

interface MemoryPerizinanRow {
  id: number;
  kode_izin: string;
  santri_id: number;
  jenis_izin: JenisIzin;
  alasan: string;
  penjemput_nama: string;
  penjemput_relasi: string;
  waktu_mulai: string;
  batas_kembali: string;
  waktu_keluar_aktual: string | null;
  waktu_kembali_aktual: string | null;
  status: StatusIzin;
  disetujui_oleh: number | null;
  petugas_gerbang_id: number | null;
  catatan_pembina: string | null;
  created_at: string;
}

const JENIS_LABELS: Record<JenisIzin, string> = {
  keluar_sebentar: 'Keluar Sebentar',
  pulang_menginap: 'Pulang Menginap',
  berobat: 'Berobat / Sakit',
  kegiatan_luar: 'Kegiatan Luar',
};

function hoursOffsetIso(hours: number): string {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

// Preview-mode in-memory state (only used when DATABASE_URL is not configured)
const memUsers: StoredUser[] = [
  {
    id: 1,
    username: 'admin',
    password_hash: null,
    nama_lengkap: 'Ustadz Ahmad Fauzi (Admin)',
    role: 'admin',
    created_at: hoursOffsetIso(-720),
  },
  {
    id: 2,
    username: 'ustadz.hanif',
    password_hash: null,
    nama_lengkap: 'Ustadz Hanif Abdurrahman',
    role: 'musyrif',
    created_at: hoursOffsetIso(-720),
  },
  {
    id: 3,
    username: 'pak.bambang',
    password_hash: null,
    nama_lengkap: 'Bapak Bambang Sutrisno (Gerbang)',
    role: 'keamanan',
    created_at: hoursOffsetIso(-720),
  },
  {
    id: 4,
    username: 'kiai.mansyur',
    password_hash: null,
    nama_lengkap: 'KH. Mansyur Hidayatullah',
    role: 'kepsek',
    created_at: hoursOffsetIso(-720),
  },
  {
    id: 5,
    username: 'ibu.fatimah',
    password_hash: null,
    nama_lengkap: 'Ibu Fatimah Az-Zahra (Wali Santri)',
    role: 'ortu',
    created_at: hoursOffsetIso(-720),
  },
];

const memSantri: Santri[] = [
  {
    id: 1,
    nis: 'UA-2026-0101',
    nama_lengkap: 'Aisyah Putri Ramadhani',
    kelas_kamar: 'Asrama Putri 1 · Tahfidz A',
    nama_wali: 'Ibu Fatimah Az-Zahra',
    no_wa_wali: '6281288990011',
    wali_user_id: 5,
    status_posisi: 'di_pondok',
    created_at: hoursOffsetIso(-500),
  },
  {
    id: 2,
    nis: 'UA-2026-0102',
    nama_lengkap: 'Muhammad Rizky Pratama',
    kelas_kamar: 'Asrama Putra 1 · Tahfidz A',
    nama_wali: 'Bapak Hendra Pratama',
    no_wa_wali: '6281377665544',
    wali_user_id: null,
    status_posisi: 'izin_keluar',
    created_at: hoursOffsetIso(-500),
  },
  {
    id: 3,
    nis: 'UA-2026-0103',
    nama_lengkap: 'Nabila Azzahra',
    kelas_kamar: "Asrama Putri 2 · Iqro' 5",
    nama_wali: 'Ibu Fatimah Az-Zahra',
    no_wa_wali: '6281288990011',
    wali_user_id: 5,
    status_posisi: 'di_pondok',
    created_at: hoursOffsetIso(-500),
  },
  {
    id: 4,
    nis: 'UA-2026-0104',
    nama_lengkap: 'Fajar Sidik Maulana',
    kelas_kamar: 'Asrama Putra 2 · Tahfidz B',
    nama_wali: 'Bapak Ridwan Maulana',
    no_wa_wali: '6281599887766',
    wali_user_id: null,
    status_posisi: 'pulang',
    created_at: hoursOffsetIso(-500),
  },
  {
    id: 5,
    nis: 'UA-2026-0105',
    nama_lengkap: 'Siti Khadijah',
    kelas_kamar: 'Asrama Putri 1 · Tahfidz B',
    nama_wali: 'Ibu Aminah Kusuma',
    no_wa_wali: '6281722334455',
    wali_user_id: null,
    status_posisi: 'di_pondok',
    created_at: hoursOffsetIso(-500),
  },
  {
    id: 6,
    nis: 'UA-2026-0106',
    nama_lengkap: 'Zaidan Al-Farizi',
    kelas_kamar: "Asrama Putra 1 · Iqro' 6",
    nama_wali: 'Bapak Syahrul Al-Farizi',
    no_wa_wali: '6281911223344',
    wali_user_id: null,
    status_posisi: 'di_pondok',
    created_at: hoursOffsetIso(-500),
  },
];

const memPerizinan: MemoryPerizinanRow[] = [
  {
    id: 1,
    kode_izin: 'IZN-2026-0001',
    santri_id: 1,
    jenis_izin: 'keluar_sebentar',
    alasan: 'Kontrol kawat gigi di Klinik Gigi Cileungsi bersama orang tua.',
    penjemput_nama: 'Ibu Fatimah Az-Zahra',
    penjemput_relasi: 'Ibu Kandung',
    waktu_mulai: hoursOffsetIso(2),
    batas_kembali: hoursOffsetIso(6),
    waktu_keluar_aktual: null,
    waktu_kembali_aktual: null,
    status: 'menunggu',
    disetujui_oleh: null,
    petugas_gerbang_id: null,
    catatan_pembina: null,
    created_at: hoursOffsetIso(-3),
  },
  {
    id: 2,
    kode_izin: 'IZN-2026-0002',
    santri_id: 3,
    jenis_izin: 'pulang_menginap',
    alasan: 'Menghadiri walimatul ursy kakak kandung di Cibubur.',
    penjemput_nama: 'Bapak Yusuf Mansur',
    penjemput_relasi: 'Ayah Kandung',
    waktu_mulai: hoursOffsetIso(24),
    batas_kembali: hoursOffsetIso(72),
    waktu_keluar_aktual: null,
    waktu_kembali_aktual: null,
    status: 'menunggu',
    disetujui_oleh: null,
    petugas_gerbang_id: null,
    catatan_pembina: null,
    created_at: hoursOffsetIso(-2),
  },
  {
    id: 3,
    kode_izin: 'IZN-2026-0003',
    santri_id: 5,
    jenis_izin: 'berobat',
    alasan: 'Pemeriksaan mata rutin & penebusan resep kacamata.',
    penjemput_nama: 'Ibu Aminah Kusuma',
    penjemput_relasi: 'Ibu Kandung',
    waktu_mulai: hoursOffsetIso(-0.5),
    batas_kembali: hoursOffsetIso(3),
    waktu_keluar_aktual: null,
    waktu_kembali_aktual: null,
    status: 'disetujui',
    disetujui_oleh: 2,
    petugas_gerbang_id: null,
    catatan_pembina: 'Harap membawa surat kontrol kembali ke musyrif asrama.',
    created_at: hoursOffsetIso(-5),
  },
  {
    id: 4,
    kode_izin: 'IZN-2026-0004',
    santri_id: 1,
    jenis_izin: 'kegiatan_luar',
    alasan: 'Mengikuti Lomba Musabaqah Hifdzil Quran tingkat Kecamatan Cileungsi.',
    penjemput_nama: 'Ustadz Hanif Abdurrahman',
    penjemput_relasi: 'Pembina Tahfidz',
    waktu_mulai: hoursOffsetIso(0.5),
    batas_kembali: hoursOffsetIso(5),
    waktu_keluar_aktual: null,
    waktu_kembali_aktual: null,
    status: 'disetujui',
    disetujui_oleh: 2,
    petugas_gerbang_id: null,
    catatan_pembina: 'Didampingi kafilah tahfidz TPQ Ulul Albab.',
    created_at: hoursOffsetIso(-6),
  },
  {
    id: 5,
    kode_izin: 'IZN-2026-0005',
    santri_id: 2,
    jenis_izin: 'keluar_sebentar',
    alasan: 'Mengurus pembuatan KIA & perpanjangan kartu keluarga di Kecamatan.',
    penjemput_nama: 'Bapak Hendra Pratama',
    penjemput_relasi: 'Ayah Kandung',
    waktu_mulai: hoursOffsetIso(-2),
    batas_kembali: hoursOffsetIso(2),
    waktu_keluar_aktual: hoursOffsetIso(-1.75),
    waktu_kembali_aktual: null,
    status: 'sedang_keluar',
    disetujui_oleh: 2,
    petugas_gerbang_id: 3,
    catatan_pembina: 'Sudah diverifikasi KTP penjemput di pos gerbang.',
    created_at: hoursOffsetIso(-8),
  },
  {
    id: 6,
    kode_izin: 'IZN-2026-0006',
    santri_id: 4,
    jenis_izin: 'pulang_menginap',
    alasan: 'Menjenguk kakek yang sedang dirawat di RSUD Cileungsi.',
    penjemput_nama: 'Bapak Ridwan Maulana',
    penjemput_relasi: 'Ayah Kandung',
    waktu_mulai: hoursOffsetIso(-48),
    batas_kembali: hoursOffsetIso(-4),
    waktu_keluar_aktual: hoursOffsetIso(-48),
    waktu_kembali_aktual: null,
    status: 'sedang_keluar',
    disetujui_oleh: 2,
    petugas_gerbang_id: 3,
    catatan_pembina: 'Batas kembali telah terlewati — mohon segera hubungi wali.',
    created_at: hoursOffsetIso(-52),
  },
  {
    id: 7,
    kode_izin: 'IZN-2026-0007',
    santri_id: 6,
    jenis_izin: 'berobat',
    alasan: 'Demam ringan dan periksa ke Puskesmas Cileungsi.',
    penjemput_nama: 'Bapak Syahrul Al-Farizi',
    penjemput_relasi: 'Ayah Kandung',
    waktu_mulai: hoursOffsetIso(-96),
    batas_kembali: hoursOffsetIso(-92),
    waktu_keluar_aktual: hoursOffsetIso(-95.8),
    waktu_kembali_aktual: hoursOffsetIso(-92.7),
    status: 'selesai',
    disetujui_oleh: 2,
    petugas_gerbang_id: 3,
    catatan_pembina: 'Alhamdulillah sudah kembali dalam kondisi membaik.',
    created_at: hoursOffsetIso(-98),
  },
  {
    id: 8,
    kode_izin: 'IZN-2026-0008',
    santri_id: 6,
    jenis_izin: 'pulang_menginap',
    alasan: 'Izin pulang akhir pekan di luar jadwal resmi kepulangan bulanan.',
    penjemput_nama: 'Kakak Raka',
    penjemput_relasi: 'Kakak',
    waktu_mulai: hoursOffsetIso(-72),
    batas_kembali: hoursOffsetIso(-24),
    waktu_keluar_aktual: null,
    waktu_kembali_aktual: null,
    status: 'ditolak',
    disetujui_oleh: 2,
    petugas_gerbang_id: null,
    catatan_pembina: "Jadwal Tasmi' Hafalan Juz 30 pekan ini; silakan ajukan pekan depan.",
    created_at: hoursOffsetIso(-74),
  },
];

const memLogs: LogPerizinan[] = [
  {
    id: 1,
    perizinan_id: 3,
    status_lama: 'menunggu',
    status_baru: 'disetujui',
    diubah_oleh: 2,
    diubah_oleh_nama: 'Ustadz Hanif Abdurrahman',
    keterangan: 'Disetujui oleh Musyrif untuk keperluan berobat.',
    waktu_ubah: hoursOffsetIso(-4.5),
  },
  {
    id: 2,
    perizinan_id: 5,
    status_lama: 'disetujui',
    status_baru: 'sedang_keluar',
    diubah_oleh: 3,
    diubah_oleh_nama: 'Bapak Bambang Sutrisno (Gerbang)',
    keterangan: 'Check-Out di Pos Gerbang Utama.',
    waktu_ubah: hoursOffsetIso(-1.75),
  },
  {
    id: 3,
    perizinan_id: 6,
    status_lama: 'disetujui',
    status_baru: 'sedang_keluar',
    diubah_oleh: 3,
    diubah_oleh_nama: 'Bapak Bambang Sutrisno (Gerbang)',
    keterangan: 'Check-Out di Pos Gerbang Utama.',
    waktu_ubah: hoursOffsetIso(-48),
  },
  {
    id: 4,
    perizinan_id: 7,
    status_lama: 'sedang_keluar',
    status_baru: 'selesai',
    diubah_oleh: 3,
    diubah_oleh_nama: 'Bapak Bambang Sutrisno (Gerbang)',
    keterangan: 'Check-In tepat waktu sebelum batas kembali.',
    waktu_ubah: hoursOffsetIso(-92.7),
  },
  {
    id: 5,
    perizinan_id: 8,
    status_lama: 'menunggu',
    status_baru: 'ditolak',
    diubah_oleh: 2,
    diubah_oleh_nama: 'Ustadz Hanif Abdurrahman',
    keterangan: "Ditolak karena bertepatan dengan jadwal Tasmi'.",
    waktu_ubah: hoursOffsetIso(-73),
  },
];

let memNextSantriId = 7;
let memNextUserId = 6;
let memNextPerizinanId = 9;
let memNextLogId = 6;

function hydrateMemPerizinan(row: MemoryPerizinanRow): Perizinan {
  const santri = memSantri.find((s) => s.id === row.santri_id);
  const approver = row.disetujui_oleh ? memUsers.find((u) => u.id === row.disetujui_oleh) : null;
  const gate = row.petugas_gerbang_id ? memUsers.find((u) => u.id === row.petugas_gerbang_id) : null;
  const isOverdue =
    row.status === 'terlambat' ||
    (row.status === 'sedang_keluar' && Date.now() > new Date(row.batas_kembali).getTime());
  return {
    ...row,
    santri_nama: santri?.nama_lengkap ?? 'Santri',
    santri_nis: santri?.nis ?? '-',
    kelas_kamar: santri?.kelas_kamar ?? '-',
    nama_wali: santri?.nama_wali ?? '-',
    no_wa_wali: santri?.no_wa_wali ?? '',
    disetujui_oleh_nama: approver?.nama_lengkap ?? null,
    petugas_gerbang_nama: gate?.nama_lengkap ?? null,
    is_overdue: isOverdue,
  };
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(String(value)).toISOString();
}

function hydratePgPerizinan(row: Record<string, unknown>): Perizinan {
  const status = String(row.status) as StatusIzin;
  const batas = toIso(row.batas_kembali);
  const isOverdue =
    status === 'terlambat' ||
    (status === 'sedang_keluar' && Date.now() > new Date(batas).getTime());
  return {
    id: Number(row.id),
    kode_izin: String(row.kode_izin),
    santri_id: Number(row.santri_id),
    santri_nama: String(row.santri_nama),
    santri_nis: String(row.santri_nis),
    kelas_kamar: String(row.kelas_kamar),
    nama_wali: String(row.nama_wali),
    no_wa_wali: String(row.no_wa_wali),
    jenis_izin: String(row.jenis_izin) as JenisIzin,
    alasan: String(row.alasan),
    penjemput_nama: String(row.penjemput_nama),
    penjemput_relasi: String(row.penjemput_relasi),
    waktu_mulai: toIso(row.waktu_mulai),
    batas_kembali: batas,
    waktu_keluar_aktual: row.waktu_keluar_aktual != null ? toIso(row.waktu_keluar_aktual) : null,
    waktu_kembali_aktual: row.waktu_kembali_aktual != null ? toIso(row.waktu_kembali_aktual) : null,
    status,
    disetujui_oleh: row.disetujui_oleh != null ? Number(row.disetujui_oleh) : null,
    disetujui_oleh_nama: row.disetujui_oleh_nama != null ? String(row.disetujui_oleh_nama) : null,
    petugas_gerbang_id:
      row.petugas_gerbang_id != null ? Number(row.petugas_gerbang_id) : null,
    petugas_gerbang_nama: row.petugas_gerbang_nama != null ? String(row.petugas_gerbang_nama) : null,
    catatan_pembina: row.catatan_pembina != null ? String(row.catatan_pembina) : null,
    created_at: toIso(row.created_at),
    is_overdue: isOverdue,
  };
}

export async function findUserByUsername(username: string): Promise<StoredUser | null> {
  if (!isNeonConfigured()) {
    return memUsers.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, password_hash, nama_lengkap, role, created_at
    FROM users
    WHERE LOWER(username) = LOWER(${username})
    LIMIT 1
  `;
  if (!rows.length) return null;
  const r = rows[0] as Record<string, unknown>;
  return {
    id: Number(r.id),
    username: String(r.username),
    password_hash: r.password_hash ? String(r.password_hash) : null,
    nama_lengkap: String(r.nama_lengkap),
    role: String(r.role) as UserRole,
    created_at: toIso(r.created_at),
  };
}

const DEFAULT_ROLE_PROFILES: Record<UserRole, { username: string; nama_lengkap: string }> = {
  admin: { username: 'admin', nama_lengkap: 'Ustadz Ahmad Fauzi (Admin)' },
  musyrif: { username: 'ustadz.hanif', nama_lengkap: 'Ustadz Hanif Abdurrahman' },
  keamanan: { username: 'pak.bambang', nama_lengkap: 'Bapak Bambang Sutrisno (Gerbang)' },
  kepsek: { username: 'kiai.mansyur', nama_lengkap: 'KH. Mansyur Hidayatullah' },
  ortu: { username: 'ibu.fatimah', nama_lengkap: 'Ibu Fatimah Az-Zahra (Wali Santri)' },
};

export async function findOrCreateRoleProfile(role: UserRole): Promise<AuthUser | null> {
  if (!isNeonConfigured()) {
    const found = memUsers.find((u) => u.role === role);
    if (!found) return null;
    const { password_hash: _ignored, ...safeUser } = found;
    return safeUser;
  }

  await ensureNeonSchemaOnce();
  const sql = getSql();
  const existing = await sql`
    SELECT id, username, nama_lengkap, role, created_at
    FROM users
    WHERE role = ${role}
    ORDER BY id ASC
    LIMIT 1
  `;
  if (existing.length) {
    const r = existing[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: String(r.role) as UserRole,
      created_at: toIso(r.created_at),
    };
  }

  const preset = DEFAULT_ROLE_PROFILES[role];
  const inserted = await sql`
    INSERT INTO users (username, password_hash, nama_lengkap, role)
    VALUES (${preset.username}, '', ${preset.nama_lengkap}, ${role})
    ON CONFLICT (username) DO UPDATE SET role = EXCLUDED.role
    RETURNING id, username, nama_lengkap, role, created_at
  `;
  if (!inserted.length) return null;
  const r = inserted[0] as Record<string, unknown>;
  return {
    id: Number(r.id),
    username: String(r.username),
    nama_lengkap: String(r.nama_lengkap),
    role: String(r.role) as UserRole,
    created_at: toIso(r.created_at),
  };
}

export async function findUserByRoleForPreview(role: UserRole): Promise<AuthUser | null> {
  return findOrCreateRoleProfile(role);
}

export async function seedSampleSantriAndPermits(): Promise<{
  santriAdded: number;
  perizinanAdded: number;
}> {
  if (!isNeonConfigured()) {
    return { santriAdded: 0, perizinanAdded: 0 };
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();

  const musyrif = await findOrCreateRoleProfile('musyrif');
  const keamanan = await findOrCreateRoleProfile('keamanan');
  await findOrCreateRoleProfile('kepsek');
  const ortu = await findOrCreateRoleProfile('ortu');

  const existingSantriCount = await sql`SELECT COUNT(*)::int AS total FROM santri`;
  let santriAdded = 0;
  if (Number(existingSantriCount[0]?.total ?? 0) === 0) {
    for (const s of memSantri) {
      await sql`
        INSERT INTO santri (nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id, status_posisi)
        VALUES (
          ${s.nis},
          ${s.nama_lengkap},
          ${s.kelas_kamar},
          ${s.nama_wali},
          ${s.no_wa_wali},
          ${s.wali_user_id != null ? (ortu?.id ?? null) : null},
          ${s.status_posisi}
        )
        ON CONFLICT (nis) DO NOTHING
      `;
      santriAdded++;
    }
  }

  const santriRows = await sql`SELECT id, nis FROM santri ORDER BY id ASC`;
  const nisToId = new Map<string, number>();
  for (const row of santriRows) {
    nisToId.set(String(row.nis), Number(row.id));
  }

  const existingPermitCount = await sql`SELECT COUNT(*)::int AS total FROM perizinan`;
  let perizinanAdded = 0;
  if (Number(existingPermitCount[0]?.total ?? 0) === 0) {
    for (const p of memPerizinan) {
      const memMatch = memSantri.find((ms) => ms.id === p.santri_id);
      const targetSantriId = memMatch ? nisToId.get(memMatch.nis) : undefined;
      if (!targetSantriId) continue;

      const insertedPermit = await sql`
        INSERT INTO perizinan (
          kode_izin, santri_id, jenis_izin, alasan, penjemput_nama, penjemput_relasi,
          waktu_mulai, batas_kembali, waktu_keluar_aktual, waktu_kembali_aktual,
          status, disetujui_oleh, petugas_gerbang_id, catatan_pembina
        ) VALUES (
          ${p.kode_izin},
          ${targetSantriId},
          ${p.jenis_izin},
          ${p.alasan},
          ${p.penjemput_nama},
          ${p.penjemput_relasi},
          ${p.waktu_mulai}::timestamptz,
          ${p.batas_kembali}::timestamptz,
          ${p.waktu_keluar_aktual}::timestamptz,
          ${p.waktu_kembali_aktual}::timestamptz,
          ${p.status},
          ${p.disetujui_oleh != null ? (musyrif?.id ?? null) : null},
          ${p.petugas_gerbang_id != null ? (keamanan?.id ?? null) : null},
          ${p.catatan_pembina}
        )
        ON CONFLICT (kode_izin) DO NOTHING
        RETURNING id
      `;
      if (insertedPermit.length) {
        perizinanAdded++;
        const permitId = Number(insertedPermit[0].id);
        await sql`
          INSERT INTO log_perizinan (perizinan_id, status_lama, status_baru, diubah_oleh, keterangan)
          VALUES (
            ${permitId},
            NULL,
            ${p.status},
            ${p.petugas_gerbang_id != null ? (keamanan?.id ?? null) : p.disetujui_oleh != null ? (musyrif?.id ?? null) : (ortu?.id ?? null)},
            ${p.catatan_pembina || 'Data awal sistem perizinan Ulul Albab.'}
          )
        `;
      }
    }
  }

  return { santriAdded, perizinanAdded };
}

export async function getDatabaseStatus(): Promise<{
  schemaReady: boolean;
  userCount: number;
  adminClaimed: boolean;
  schemaError?: string;
}> {
  if (!isNeonConfigured()) {
    const admin = memUsers.find((u) => u.role === 'admin');
    return {
      schemaReady: true,
      userCount: memUsers.length,
      adminClaimed: Boolean(admin?.password_hash),
    };
  }
  try {
    await ensureNeonSchemaOnce();
    const sql = getSql();
    const countRows = await sql`SELECT COUNT(*)::int AS total FROM users`;
    const userCount = Number(countRows[0]?.total ?? 0);
    const adminRows = await sql`
      SELECT id, password_hash FROM users WHERE role = 'admin' LIMIT 1
    `;
    const hash = adminRows[0]?.password_hash as string | null | undefined;
    return {
      schemaReady: true,
      userCount,
      adminClaimed: Boolean(hash && hash.startsWith('scrypt$')),
    };
  } catch (err) {
    const msg = (err as Error).message || '';
    return {
      schemaReady: false,
      userCount: 0,
      adminClaimed: false,
      schemaError: msg.includes('does not exist')
        ? 'Tabel database belum dibuat. Jalankan schema.sql atau gunakan Setup Admin Awal.'
        : `Koneksi ke database Neon gagal diperiksa: ${msg}`,
    };
  }
}

export async function hasAnyAdminPasswordSet(): Promise<boolean> {
  const status = await getDatabaseStatus();
  return status.adminClaimed;
}

export async function setAdminPasswordClaim(passwordHash: string): Promise<AuthUser | null> {
  if (!isNeonConfigured()) {
    const admin = memUsers.find((u) => u.role === 'admin');
    if (!admin) return null;
    admin.password_hash = passwordHash;
    const { password_hash: _ignored, ...safe } = admin;
    return safe;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const updatedRows = await sql`
    UPDATE users
    SET password_hash = ${passwordHash}
    WHERE role = 'admin'
    RETURNING id, username, nama_lengkap, role, created_at
  `;
  if (updatedRows.length) {
    const r = updatedRows[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: String(r.role) as UserRole,
      created_at: toIso(r.created_at),
    };
  }
  const insertedRows = await sql`
    INSERT INTO users (username, password_hash, nama_lengkap, role)
    VALUES ('admin', ${passwordHash}, 'Administrator Ulul Albab', 'admin')
    ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'
    RETURNING id, username, nama_lengkap, role, created_at
  `;
  if (!insertedRows.length) return null;
  const r = insertedRows[0] as Record<string, unknown>;
  return {
    id: Number(r.id),
    username: String(r.username),
    nama_lengkap: String(r.nama_lengkap),
    role: String(r.role) as UserRole,
    created_at: toIso(r.created_at),
  };
}

export async function listUsers(): Promise<AuthUser[]> {
  if (!isNeonConfigured()) {
    return memUsers.map(({ password_hash: _ignored, ...safe }) => safe);
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, nama_lengkap, role, created_at
    FROM users
    ORDER BY id ASC
  `;
  return rows.map((r) => ({
    id: Number(r.id),
    username: String(r.username),
    nama_lengkap: String(r.nama_lengkap),
    role: String(r.role) as UserRole,
    created_at: toIso(r.created_at),
  }));
}

export async function createUser(input: {
  username: string;
  password_hash: string;
  nama_lengkap: string;
  role: UserRole;
}): Promise<AuthUser> {
  if (!isNeonConfigured()) {
    const exists = memUsers.some((u) => u.username.toLowerCase() === input.username.toLowerCase());
    if (exists) {
      throw new Error('Username sudah terdaftar.');
    }
    const created: StoredUser = {
      id: memNextUserId++,
      username: input.username,
      password_hash: input.password_hash,
      nama_lengkap: input.nama_lengkap,
      role: input.role,
      created_at: new Date().toISOString(),
    };
    memUsers.push(created);
    const { password_hash: _ignored, ...safe } = created;
    return safe;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO users (username, password_hash, nama_lengkap, role)
    VALUES (${input.username}, ${input.password_hash}, ${input.nama_lengkap}, ${input.role})
    RETURNING id, username, nama_lengkap, role, created_at
  `;
  const r = rows[0] as Record<string, unknown>;
  return {
    id: Number(r.id),
    username: String(r.username),
    nama_lengkap: String(r.nama_lengkap),
    role: String(r.role) as UserRole,
    created_at: toIso(r.created_at),
  };
}

export async function listSantri(user: AuthUser): Promise<Santri[]> {
  if (!isNeonConfigured()) {
    const list =
      user.role === 'ortu'
        ? memSantri.filter((s) => s.wali_user_id === user.id)
        : memSantri;
    return [...list].sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap));
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const waliFilter = user.role === 'ortu' ? user.id : null;
  const rows = await sql`
    SELECT id, nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id, status_posisi, created_at
    FROM santri
    WHERE (${waliFilter}::integer IS NULL OR wali_user_id = ${waliFilter}::integer)
    ORDER BY nama_lengkap ASC
  `;
  return rows.map((r) => ({
    id: Number(r.id),
    nis: String(r.nis),
    nama_lengkap: String(r.nama_lengkap),
    kelas_kamar: String(r.kelas_kamar),
    nama_wali: String(r.nama_wali),
    no_wa_wali: String(r.no_wa_wali),
    wali_user_id: r.wali_user_id != null ? Number(r.wali_user_id) : null,
    status_posisi: String(r.status_posisi) as StatusPosisi,
    created_at: toIso(r.created_at),
  }));
}

export async function getSantriById(id: number): Promise<Santri | null> {
  if (!isNeonConfigured()) {
    return memSantri.find((s) => s.id === id) ?? null;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`
    SELECT id, nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id, status_posisi, created_at
    FROM santri WHERE id = ${id} LIMIT 1
  `;
  if (!rows.length) return null;
  const r = rows[0] as Record<string, unknown>;
  return {
    id: Number(r.id),
    nis: String(r.nis),
    nama_lengkap: String(r.nama_lengkap),
    kelas_kamar: String(r.kelas_kamar),
    nama_wali: String(r.nama_wali),
    no_wa_wali: String(r.no_wa_wali),
    wali_user_id: r.wali_user_id != null ? Number(r.wali_user_id) : null,
    status_posisi: String(r.status_posisi) as StatusPosisi,
    created_at: toIso(r.created_at),
  };
}

export async function createSantri(input: {
  nis: string;
  nama_lengkap: string;
  kelas_kamar: string;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
}): Promise<Santri> {
  if (!isNeonConfigured()) {
    if (memSantri.some((s) => s.nis.toLowerCase() === input.nis.toLowerCase())) {
      throw new Error('NIS santri sudah terdaftar.');
    }
    const created: Santri = {
      id: memNextSantriId++,
      nis: input.nis,
      nama_lengkap: input.nama_lengkap,
      kelas_kamar: input.kelas_kamar,
      nama_wali: input.nama_wali,
      no_wa_wali: input.no_wa_wali,
      wali_user_id: input.wali_user_id,
      status_posisi: 'di_pondok',
      created_at: new Date().toISOString(),
    };
    memSantri.push(created);
    return created;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO santri (nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id)
    VALUES (${input.nis}, ${input.nama_lengkap}, ${input.kelas_kamar}, ${input.nama_wali}, ${input.no_wa_wali}, ${input.wali_user_id})
    RETURNING id, nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id, status_posisi, created_at
  `;
  const r = rows[0] as Record<string, unknown>;
  return {
    id: Number(r.id),
    nis: String(r.nis),
    nama_lengkap: String(r.nama_lengkap),
    kelas_kamar: String(r.kelas_kamar),
    nama_wali: String(r.nama_wali),
    no_wa_wali: String(r.no_wa_wali),
    wali_user_id: r.wali_user_id != null ? Number(r.wali_user_id) : null,
    status_posisi: String(r.status_posisi) as StatusPosisi,
    created_at: toIso(r.created_at),
  };
}

export async function deleteSantri(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const idx = memSantri.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    memSantri.splice(idx, 1);
    return true;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`DELETE FROM santri WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function listPerizinan(
  user: AuthUser,
  filters: {
    status?: string;
    santri_id?: number | null;
    jenis?: string;
    kode_izin?: string;
    q?: string;
  }
): Promise<Perizinan[]> {
  if (!isNeonConfigured()) {
    let rows = memPerizinan.map(hydrateMemPerizinan);
    if (user.role === 'ortu') {
      const allowedIds = new Set(
        memSantri.filter((s) => s.wali_user_id === user.id).map((s) => s.id)
      );
      rows = rows.filter((p) => allowedIds.has(p.santri_id));
    }
    if (filters.status) {
      if (filters.status === 'terlambat') {
        rows = rows.filter((p) => p.status === 'terlambat' || p.is_overdue);
      } else {
        rows = rows.filter((p) => p.status === filters.status);
      }
    }
    if (filters.santri_id) {
      rows = rows.filter((p) => p.santri_id === filters.santri_id);
    }
    if (filters.jenis) {
      rows = rows.filter((p) => p.jenis_izin === filters.jenis);
    }
    if (filters.kode_izin) {
      const k = filters.kode_izin.trim().toLowerCase();
      rows = rows.filter((p) => p.kode_izin.toLowerCase() === k);
    }
    if (filters.q) {
      const q = filters.q.trim().toLowerCase();
      rows = rows.filter(
        (p) =>
          p.kode_izin.toLowerCase().includes(q) ||
          p.santri_nama.toLowerCase().includes(q) ||
          p.alasan.toLowerCase().includes(q) ||
          p.penjemput_nama.toLowerCase().includes(q)
      );
    }
    return rows.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  await ensureNeonSchemaOnce();
  const sql = getSql();
  const waliFilter = user.role === 'ortu' ? user.id : null;
  const statusFilter = filters.status || null;
  const santriFilter = filters.santri_id ?? null;
  const jenisFilter = filters.jenis || null;
  const kodeFilter = filters.kode_izin?.trim() || null;
  const queryLike = filters.q?.trim() ? `%${filters.q.trim()}%` : null;

  const rows = await sql`
    SELECT
      p.*,
      s.nama_lengkap AS santri_nama,
      s.nis AS santri_nis,
      s.kelas_kamar,
      s.nama_wali,
      s.no_wa_wali,
      u_acc.nama_lengkap AS disetujui_oleh_nama,
      u_gate.nama_lengkap AS petugas_gerbang_nama
    FROM perizinan p
    INNER JOIN santri s ON s.id = p.santri_id
    LEFT JOIN users u_acc ON u_acc.id = p.disetujui_oleh
    LEFT JOIN users u_gate ON u_gate.id = p.petugas_gerbang_id
    WHERE (${waliFilter}::integer IS NULL OR s.wali_user_id = ${waliFilter}::integer)
      AND (
        ${statusFilter}::text IS NULL
        OR (${statusFilter}::text = 'terlambat' AND (p.status = 'terlambat' OR (p.status = 'sedang_keluar' AND NOW() > p.batas_kembali)))
        OR (${statusFilter}::text <> 'terlambat' AND p.status = ${statusFilter}::text)
      )
      AND (${santriFilter}::integer IS NULL OR p.santri_id = ${santriFilter}::integer)
      AND (${jenisFilter}::text IS NULL OR p.jenis_izin = ${jenisFilter}::text)
      AND (${kodeFilter}::text IS NULL OR LOWER(p.kode_izin) = LOWER(${kodeFilter}::text))
      AND (
        ${queryLike}::text IS NULL
        OR p.kode_izin ILIKE ${queryLike}::text
        OR s.nama_lengkap ILIKE ${queryLike}::text
        OR p.alasan ILIKE ${queryLike}::text
        OR p.penjemput_nama ILIKE ${queryLike}::text
      )
    ORDER BY p.created_at DESC
  `;
  return rows.map((r) => hydratePgPerizinan(r as Record<string, unknown>));
}

export async function getPerizinanById(id: number): Promise<Perizinan | null> {
  if (!isNeonConfigured()) {
    const row = memPerizinan.find((p) => p.id === id);
    return row ? hydrateMemPerizinan(row) : null;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`
    SELECT
      p.*,
      s.nama_lengkap AS santri_nama,
      s.nis AS santri_nis,
      s.kelas_kamar,
      s.nama_wali,
      s.no_wa_wali,
      u_acc.nama_lengkap AS disetujui_oleh_nama,
      u_gate.nama_lengkap AS petugas_gerbang_nama
    FROM perizinan p
    INNER JOIN santri s ON s.id = p.santri_id
    LEFT JOIN users u_acc ON u_acc.id = p.disetujui_oleh
    LEFT JOIN users u_gate ON u_gate.id = p.petugas_gerbang_id
    WHERE p.id = ${id}
    LIMIT 1
  `;
  if (!rows.length) return null;
  return hydratePgPerizinan(rows[0] as Record<string, unknown>);
}

export async function createPerizinan(input: {
  santri_id: number;
  jenis_izin: JenisIzin;
  alasan: string;
  penjemput_nama: string;
  penjemput_relasi: string;
  waktu_mulai: string;
  batas_kembali: string;
  catatan_pembina?: string | null;
  langsung_setujui?: boolean;
  actor: AuthUser;
}): Promise<Perizinan> {
  const year = new Date().getFullYear();
  const statusAwal: StatusIzin = input.langsung_setujui ? 'disetujui' : 'menunggu';
  const disetujuiOleh = input.langsung_setujui ? input.actor.id : null;

  if (!isNeonConfigured()) {
    const id = memNextPerizinanId++;
    const kode = `IZN-${year}-${String(id).padStart(4, '0')}`;
    const created: MemoryPerizinanRow = {
      id,
      kode_izin: kode,
      santri_id: input.santri_id,
      jenis_izin: input.jenis_izin,
      alasan: input.alasan,
      penjemput_nama: input.penjemput_nama,
      penjemput_relasi: input.penjemput_relasi,
      waktu_mulai: input.waktu_mulai,
      batas_kembali: input.batas_kembali,
      waktu_keluar_aktual: null,
      waktu_kembali_aktual: null,
      status: statusAwal,
      disetujui_oleh: disetujuiOleh,
      petugas_gerbang_id: null,
      catatan_pembina: input.catatan_pembina ?? null,
      created_at: new Date().toISOString(),
    };
    memPerizinan.push(created);
    memLogs.unshift({
      id: memNextLogId++,
      perizinan_id: id,
      status_lama: null,
      status_baru: statusAwal,
      diubah_oleh: input.actor.id,
      diubah_oleh_nama: input.actor.nama_lengkap,
      keterangan: input.langsung_setujui
        ? 'Izin langsung diterbitkan & disetujui oleh Pembina/Admin.'
        : 'Pengajuan izin baru dibuat.',
      waktu_ubah: new Date().toISOString(),
    });
    return hydrateMemPerizinan(created);
  }

  await ensureNeonSchemaOnce();
  const sql = getSql();
  const seqRows = await sql`SELECT COALESCE(MAX(id), 0) + 1 AS next_num FROM perizinan`;
  const nextNum = Number(seqRows[0]?.next_num ?? 1);
  const kode = `IZN-${year}-${String(nextNum).padStart(4, '0')}-${Math.floor(10 + Math.random() * 89)}`;

  const rows = await sql`
    INSERT INTO perizinan (
      kode_izin, santri_id, jenis_izin, alasan, penjemput_nama, penjemput_relasi,
      waktu_mulai, batas_kembali, status, disetujui_oleh, catatan_pembina
    ) VALUES (
      ${kode}, ${input.santri_id}, ${input.jenis_izin}, ${input.alasan},
      ${input.penjemput_nama}, ${input.penjemput_relasi},
      ${input.waktu_mulai}::timestamptz, ${input.batas_kembali}::timestamptz, ${statusAwal},
      ${disetujuiOleh}, ${input.catatan_pembina ?? null}
    )
    RETURNING id
  `;
  const createdId = Number(rows[0].id);

  await sql`
    INSERT INTO log_perizinan (perizinan_id, status_lama, status_baru, diubah_oleh, keterangan)
    VALUES (
      ${createdId},
      NULL,
      ${statusAwal},
      ${input.actor.id},
      ${input.langsung_setujui ? 'Izin langsung diterbitkan & disetujui oleh Pembina/Admin.' : 'Pengajuan izin baru dibuat.'}
    )
  `;

  const hydrated = await getPerizinanById(createdId);
  if (!hydrated) throw new Error('Gagal membaca data izin baru.');
  return hydrated;
}

export async function approveOrRejectPerizinan(input: {
  id: number;
  keputusan: 'disetujui' | 'ditolak';
  catatan_pembina: string | null;
  batas_kembali?: string;
  actor: AuthUser;
}): Promise<Perizinan> {
  const existing = await getPerizinanById(input.id);
  if (!existing) throw new Error('NOT_FOUND');
  if (existing.status !== 'menunggu') {
    throw new Error('Hanya izin berstatus Menunggu Persetujuan yang dapat diproses.');
  }

  const nextBatas = input.batas_kembali || existing.batas_kembali;

  if (!isNeonConfigured()) {
    const row = memPerizinan.find((p) => p.id === input.id)!;
    const oldStatus = row.status;
    row.status = input.keputusan;
    row.disetujui_oleh = input.actor.id;
    row.catatan_pembina = input.catatan_pembina;
    row.batas_kembali = nextBatas;
    memLogs.unshift({
      id: memNextLogId++,
      perizinan_id: row.id,
      status_lama: oldStatus,
      status_baru: input.keputusan,
      diubah_oleh: input.actor.id,
      diubah_oleh_nama: input.actor.nama_lengkap,
      keterangan:
        input.catatan_pembina ||
        (input.keputusan === 'disetujui' ? 'Disetujui oleh Pembina.' : 'Ditolak oleh Pembina.'),
      waktu_ubah: new Date().toISOString(),
    });
    return hydrateMemPerizinan(row);
  }

  await ensureNeonSchemaOnce();
  const sql = getSql();
  await sql`
    UPDATE perizinan
    SET
      status = ${input.keputusan},
      disetujui_oleh = ${input.actor.id},
      catatan_pembina = ${input.catatan_pembina},
      batas_kembali = ${nextBatas}::timestamptz
    WHERE id = ${input.id}
  `;
  await sql`
    INSERT INTO log_perizinan (perizinan_id, status_lama, status_baru, diubah_oleh, keterangan)
    VALUES (
      ${input.id},
      ${existing.status},
      ${input.keputusan},
      ${input.actor.id},
      ${input.catatan_pembina || (input.keputusan === 'disetujui' ? 'Disetujui oleh Pembina.' : 'Ditolak oleh Pembina.')}
    )
  `;
  const updated = await getPerizinanById(input.id);
  if (!updated) throw new Error('NOT_FOUND');
  return updated;
}

export async function checkoutPerizinan(input: {
  id: number;
  actor: AuthUser;
}): Promise<Perizinan> {
  const existing = await getPerizinanById(input.id);
  if (!existing) throw new Error('NOT_FOUND');
  if (existing.status !== 'disetujui') {
    throw new Error('Surat izin belum berstatus Disetujui / Siap Keluar.');
  }

  const nextPosisi: StatusPosisi =
    existing.jenis_izin === 'pulang_menginap' ? 'pulang' : 'izin_keluar';

  if (!isNeonConfigured()) {
    const row = memPerizinan.find((p) => p.id === input.id)!;
    const santri = memSantri.find((s) => s.id === row.santri_id);
    const oldStatus = row.status;
    row.status = 'sedang_keluar';
    row.waktu_keluar_aktual = new Date().toISOString();
    row.petugas_gerbang_id = input.actor.id;
    if (santri) {
      santri.status_posisi = nextPosisi;
    }
    memLogs.unshift({
      id: memNextLogId++,
      perizinan_id: row.id,
      status_lama: oldStatus,
      status_baru: 'sedang_keluar',
      diubah_oleh: input.actor.id,
      diubah_oleh_nama: input.actor.nama_lengkap,
      keterangan: `Check-Out di Gerbang. Posisi santri diubah ke ${nextPosisi}.`,
      waktu_ubah: new Date().toISOString(),
    });
    return hydrateMemPerizinan(row);
  }

  await ensureNeonSchemaOnce();
  const sql = getSql();
  await sql`
    UPDATE perizinan
    SET
      status = 'sedang_keluar',
      waktu_keluar_aktual = NOW(),
      petugas_gerbang_id = ${input.actor.id}
    WHERE id = ${input.id}
  `;
  await sql`
    UPDATE santri
    SET status_posisi = ${nextPosisi}
    WHERE id = ${existing.santri_id}
  `;
  await sql`
    INSERT INTO log_perizinan (perizinan_id, status_lama, status_baru, diubah_oleh, keterangan)
    VALUES (
      ${input.id},
      ${existing.status},
      'sedang_keluar',
      ${input.actor.id},
      ${`Check-Out di Gerbang. Posisi santri diubah ke ${nextPosisi}.`}
    )
  `;
  const updated = await getPerizinanById(input.id);
  if (!updated) throw new Error('NOT_FOUND');
  return updated;
}

export async function checkinPerizinan(input: {
  id: number;
  actor: AuthUser;
}): Promise<Perizinan> {
  const existing = await getPerizinanById(input.id);
  if (!existing) throw new Error('NOT_FOUND');
  if (existing.status !== 'sedang_keluar') {
    throw new Error('Hanya santri berstatus Sedang Keluar yang dapat dicatat kembali (Check-In).');
  }

  const nowMs = Date.now();
  const isLate = nowMs > new Date(existing.batas_kembali).getTime();
  const finalStatus: StatusIzin = isLate ? 'terlambat' : 'selesai';

  if (!isNeonConfigured()) {
    const row = memPerizinan.find((p) => p.id === input.id)!;
    const santri = memSantri.find((s) => s.id === row.santri_id);
    const oldStatus = row.status;
    row.status = finalStatus;
    row.waktu_kembali_aktual = new Date(nowMs).toISOString();
    row.petugas_gerbang_id = input.actor.id;
    if (santri) {
      santri.status_posisi = 'di_pondok';
    }
    memLogs.unshift({
      id: memNextLogId++,
      perizinan_id: row.id,
      status_lama: oldStatus,
      status_baru: finalStatus,
      diubah_oleh: input.actor.id,
      diubah_oleh_nama: input.actor.nama_lengkap,
      keterangan: isLate
        ? 'Check-In di Gerbang: TERLAMBAT melewati batas waktu kembali.'
        : 'Check-In di Gerbang: Tepat waktu. Santri kembali di pondok.',
      waktu_ubah: new Date(nowMs).toISOString(),
    });
    return hydrateMemPerizinan(row);
  }

  await ensureNeonSchemaOnce();
  const sql = getSql();
  await sql`
    UPDATE perizinan
    SET
      status = CASE WHEN NOW() > batas_kembali THEN 'terlambat' ELSE 'selesai' END,
      waktu_kembali_aktual = NOW(),
      petugas_gerbang_id = ${input.actor.id}
    WHERE id = ${input.id}
  `;
  await sql`
    UPDATE santri
    SET status_posisi = 'di_pondok'
    WHERE id = ${existing.santri_id}
  `;
  const updated = await getPerizinanById(input.id);
  if (!updated) throw new Error('NOT_FOUND');

  await sql`
    INSERT INTO log_perizinan (perizinan_id, status_lama, status_baru, diubah_oleh, keterangan)
    VALUES (
      ${input.id},
      ${existing.status},
      ${updated.status},
      ${input.actor.id},
      ${updated.status === 'terlambat'
        ? 'Check-In di Gerbang: TERLAMBAT melewati batas waktu kembali.'
        : 'Check-In di Gerbang: Tepat waktu. Santri kembali di pondok.'}
    )
  `;
  return updated;
}

export async function deletePerizinan(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const idx = memPerizinan.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    memPerizinan.splice(idx, 1);
    return true;
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`DELETE FROM perizinan WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function listLogsForPerizinan(perizinanId: number): Promise<LogPerizinan[]> {
  if (!isNeonConfigured()) {
    return memLogs
      .filter((l) => l.perizinan_id === perizinanId)
      .sort((a, b) => new Date(b.waktu_ubah).getTime() - new Date(a.waktu_ubah).getTime());
  }
  await ensureNeonSchemaOnce();
  const sql = getSql();
  const rows = await sql`
    SELECT l.*, u.nama_lengkap AS diubah_oleh_nama
    FROM log_perizinan l
    LEFT JOIN users u ON u.id = l.diubah_oleh
    WHERE l.perizinan_id = ${perizinanId}
    ORDER BY l.waktu_ubah DESC
  `;
  return rows.map((r) => ({
    id: Number(r.id),
    perizinan_id: Number(r.perizinan_id),
    status_lama: r.status_lama != null ? String(r.status_lama) : null,
    status_baru: String(r.status_baru),
    diubah_oleh: r.diubah_oleh != null ? Number(r.diubah_oleh) : null,
    diubah_oleh_nama: r.diubah_oleh_nama != null ? String(r.diubah_oleh_nama) : null,
    keterangan: r.keterangan != null ? String(r.keterangan) : null,
    waktu_ubah: toIso(r.waktu_ubah),
  }));
}

export async function getDashboardStats(user: AuthUser): Promise<DashboardStats> {
  const permits = await listPerizinan(user, {});
  const santriList = await listSantri(user);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const sedangDiLuar = permits.filter((p) => p.status === 'sedang_keluar').length;
  const menungguAcc = permits.filter((p) => p.status === 'menunggu').length;
  const siapKeluar = permits.filter((p) => p.status === 'disetujui').length;
  const overduePermits = permits.filter(
    (p) => p.status === 'terlambat' || (p.status === 'sedang_keluar' && p.is_overdue)
  );
  const selesaiBulanIni = permits.filter(
    (p) =>
      (p.status === 'selesai' || p.status === 'terlambat') &&
      new Date(p.created_at).getTime() >= startOfMonth
  ).length;

  const jenisKeys: JenisIzin[] = [
    'keluar_sebentar',
    'pulang_menginap',
    'berobat',
    'kegiatan_luar',
  ];
  const distribusi: JenisDistribusi[] = jenisKeys.map((jenis) => ({
    jenis_izin: jenis,
    label: JENIS_LABELS[jenis],
    total: permits.filter((p) => p.jenis_izin === jenis).length,
  }));

  return {
    sedang_di_luar: sedangDiLuar,
    menunggu_acc: menungguAcc,
    siap_keluar: siapKeluar,
    terlambat_kembali: overduePermits.length,
    selesai_bulan_ini: selesaiBulanIni,
    total_santri: santriList.length,
    distribusi_jenis: distribusi,
    overdue_permits: overduePermits,
  };
}
