import type { JenisIzin, Perizinan, StatusIzin, StatusPosisi, UserRole } from '../types/perizinan';

export const JENIS_IZIN_LABEL: Record<JenisIzin, string> = {
  keluar_sebentar: 'Keluar Sebentar',
  pulang_menginap: 'Pulang Menginap',
  berobat: 'Berobat / Sakit',
  kegiatan_luar: 'Kegiatan Luar',
};

export const STATUS_IZIN_META: Record<
  StatusIzin,
  { label: string; color: string; shortLabel: string }
> = {
  menunggu: {
    label: 'Menunggu Persetujuan',
    shortLabel: 'Menunggu ACC',
    color: '#D97706',
  },
  disetujui: {
    label: 'Disetujui / Siap Keluar',
    shortLabel: 'Siap Keluar',
    color: '#2563EB',
  },
  sedang_keluar: {
    label: 'Sedang Keluar (Di Luar)',
    shortLabel: 'Di Luar Pondok',
    color: '#7C3AED',
  },
  selesai: {
    label: 'Selesai / Sudah Kembali',
    shortLabel: 'Sudah Kembali',
    color: '#16A34A',
  },
  terlambat: {
    label: 'Terlambat Kembali',
    shortLabel: 'Terlambat',
    color: '#DC2626',
  },
  ditolak: {
    label: 'Ditolak Pembina',
    shortLabel: 'Ditolak',
    color: '#DC2626',
  },
};

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Administrator',
  musyrif: 'Musyrif / Guru',
  keamanan: 'Petugas Gerbang',
  kepsek: 'Kepala Sekolah / Pengasuh',
  ortu: 'Orang Tua / Wali',
};

export const POSISI_LABEL: Record<StatusPosisi, string> = {
  di_pondok: 'Di Pondok',
  izin_keluar: 'Izin Keluar',
  pulang: 'Pulang',
};

export function formatDateTimeId(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateTimeLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function buildWhatsAppUrl(permit: Perizinan): string {
  const digits = permit.no_wa_wali.replace(/\D/g, '').replace(/^0/, '62');
  const statusText = STATUS_IZIN_META[permit.status]?.label ?? permit.status;
  const lines = [
    "Assalamu'alaikum Warahmatullahi Wabarakatuh,",
    `Bapak/Ibu ${permit.nama_wali},`,
    '',
    'Kami dari Pengasuhan TPQ / Pesantren Ulul Albab (Yayasan Adrikma Ulul Albab, Cileungsi) menginformasikan status perizinan santri:',
    `• Nama Santri: *${permit.santri_nama}* (${permit.kelas_kamar})`,
    `• Kode Izin: *${permit.kode_izin}*`,
    `• Jenis Izin: ${JENIS_IZIN_LABEL[permit.jenis_izin]}`,
    `• Status: *${statusText}*`,
    `• Rencana Keluar: ${formatDateTimeId(permit.waktu_mulai)}`,
    `• Batas Kembali: ${formatDateTimeId(permit.batas_kembali)}`,
  ];

  if (permit.catatan_pembina) {
    lines.push(`• Catatan Pembina: ${permit.catatan_pembina}`);
  }
  if (permit.is_overdue) {
    lines.push(
      '',
      '⚠️ *Mohon perhatian:* Batas waktu kembali ananda telah terlewati. Mohon segera mengonfirmasi kepulangan ananda ke pos keamanan gerbang.'
    );
  }
  lines.push('', "Jazakumullahu khairan katsiran. Wassalamu'alaikum Warahmatullahi Wabarakatuh.");

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function exportPermitsCsv(permits: Perizinan[]): void {
  const headers = [
    'Kode Izin',
    'NIS',
    'Nama Santri',
    'Kelas / Kamar',
    'Jenis Izin',
    'Status',
    'Alasan',
    'Penjemput',
    'Relasi',
    'Waktu Mulai',
    'Batas Kembali',
    'Keluar Aktual',
    'Kembali Aktual',
    'Disetujui Oleh',
    'Petugas Gerbang',
    'Catatan Pembina',
  ];

  const escapeCsv = (val: string | null | undefined): string => {
    const str = val ?? '';
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = permits.map((p) =>
    [
      p.kode_izin,
      p.santri_nis,
      p.santri_nama,
      p.kelas_kamar,
      JENIS_IZIN_LABEL[p.jenis_izin],
      p.is_overdue && p.status === 'sedang_keluar'
        ? 'Terlambat (Belum Kembali)'
        : STATUS_IZIN_META[p.status].label,
      p.alasan,
      p.penjemput_nama,
      p.penjemput_relasi,
      formatDateTimeId(p.waktu_mulai),
      formatDateTimeId(p.batas_kembali),
      formatDateTimeId(p.waktu_keluar_aktual),
      formatDateTimeId(p.waktu_kembali_aktual),
      p.disetujui_oleh_nama,
      p.petugas_gerbang_nama,
      p.catatan_pembina,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `perizinan-santri-ulul-albab-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
