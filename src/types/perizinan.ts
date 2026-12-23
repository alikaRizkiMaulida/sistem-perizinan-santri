export type UserRole = 'admin' | 'musyrif' | 'keamanan' | 'kepsek' | 'ortu';

export type StatusPosisi = 'di_pondok' | 'izin_keluar' | 'pulang';

export type JenisIzin =
  | 'keluar_sebentar'
  | 'pulang_menginap'
  | 'berobat'
  | 'kegiatan_luar';

export type StatusIzin =
  | 'menunggu'
  | 'disetujui'
  | 'sedang_keluar'
  | 'selesai'
  | 'terlambat'
  | 'ditolak';

export interface AuthUser {
  id: number;
  username: string;
  nama_lengkap: string;
  role: UserRole;
  created_at: string;
}

export interface Santri {
  id: number;
  nis: string;
  nama_lengkap: string;
  kelas_kamar: string;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
  status_posisi: StatusPosisi;
  created_at: string;
}

export interface Perizinan {
  id: number;
  kode_izin: string;
  santri_id: number;
  santri_nama: string;
  santri_nis: string;
  kelas_kamar: string;
  nama_wali: string;
  no_wa_wali: string;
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
  disetujui_oleh_nama: string | null;
  petugas_gerbang_id: number | null;
  petugas_gerbang_nama: string | null;
  catatan_pembina: string | null;
  created_at: string;
  is_overdue?: boolean;
}

export interface LogPerizinan {
  id: number;
  perizinan_id: number;
  status_lama: string | null;
  status_baru: string;
  diubah_oleh: number | null;
  diubah_oleh_nama: string | null;
  keterangan: string | null;
  waktu_ubah: string;
}

export interface JenisDistribusi {
  jenis_izin: JenisIzin;
  label: string;
  total: number;
}

export interface DashboardStats {
  sedang_di_luar: number;
  menunggu_acc: number;
  siap_keluar: number;
  terlambat_kembali: number;
  selesai_bulan_ini: number;
  total_santri: number;
  distribusi_jenis: JenisDistribusi[];
  overdue_permits: Perizinan[];
}
