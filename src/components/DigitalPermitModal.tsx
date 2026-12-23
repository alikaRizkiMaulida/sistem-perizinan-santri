import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { MessageCircle, Printer, X } from 'lucide-react';
import type { LogPerizinan, Perizinan } from '../types/perizinan';
import { apiFetch } from '../utils/api';
import { buildWhatsAppUrl, formatDateTimeId, JENIS_IZIN_LABEL } from '../utils/format';
import { CrestLogo } from './CrestLogo';
import { StatusText } from './StatusText';

interface DigitalPermitModalProps {
  permit: Perizinan;
  token: string;
  onClose: () => void;
}

export function DigitalPermitModal({ permit, token, onClose }: DigitalPermitModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [logs, setLogs] = useState<LogPerizinan[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    let active = true;
    const payload = JSON.stringify({
      kode_izin: permit.kode_izin,
      nis: permit.santri_nis,
      santri: permit.santri_nama,
      batas: permit.batas_kembali,
      lembaga: 'TPQ-Pesantren-Ulul-Albab',
    });
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 1,
      color: {
        dark: '#1E3A52',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    apiFetch<{ logs: LogPerizinan[] }>(`/api/izin/${permit.id}/logs`, { token })
      .then((res) => {
        if (active) setLogs(res.logs);
      })
      .catch(() => {
        if (active) setLogs([]);
      })
      .finally(() => {
        if (active) setLoadingLogs(false);
      });

    return () => {
      active = false;
    };
  }, [permit, token]);

  const waHref = buildWhatsAppUrl(permit);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto print-only-sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-permit-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] shadow-2xl overflow-hidden my-auto print-only-sheet">
        {/* Modal Header (Hidden on Print) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          <div className="flex items-center gap-2 min-w-0">
            <h2 id="digital-permit-title" className="text-sm font-bold truncate">
              Surat Izin Digital Santri
            </h2>
            <span className="text-xs text-[var(--text-muted)]">·</span>
            <span className="font-mono-tabular text-xs font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
              {permit.kode_izin}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center hover:bg-[var(--border-subtle)]/40 transition-colors"
            aria-label="Tutup surat izin"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Permit Document */}
        <div className="p-5 sm:p-7 space-y-5">
          {/* Official Letterhead */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-[#2F5D7C]">
            <div className="flex items-center gap-3.5">
              <CrestLogo sizeClass="w-14 h-14" />
              <div>
                <p className="font-arabic text-base text-[#C9A24B]" dir="rtl" lang="ar">
                  بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
                </p>
                <p className="text-[11px] font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
                  YAYASAN ADRIKMA ULUL ALBAB
                </p>
                <h3 className="text-base sm:text-lg font-bold tracking-tight">
                  SURAT IZIN KELUAR / PULANG SANTRI
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  TPQ &amp; Pesantren Ulul Albab · Cileungsi, Kab. Bogor
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] text-[var(--text-muted)]">Nomor Surat</p>
              <p className="font-mono-tabular text-sm font-bold text-[#1E3A52] dark:text-[#F1F5F9]">
                {permit.kode_izin}
              </p>
            </div>
          </div>

          {/* QR + Primary Santri Details */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-8 space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">Nama Santri</span>
                <span className="col-span-2 font-bold">{permit.santri_nama}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">NIS / Asrama</span>
                <span className="col-span-2 text-xs sm:text-sm">
                  <span className="font-mono-tabular font-medium">{permit.santri_nis}</span>
                  <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                  <span>{permit.kelas_kamar}</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">Jenis &amp; Status</span>
                <span className="col-span-2 flex flex-wrap items-center gap-2">
                  <span className="font-medium text-xs sm:text-sm">
                    {JENIS_IZIN_LABEL[permit.jenis_izin]}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <StatusText status={permit.status} isOverdue={permit.is_overdue} />
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">Penjemput</span>
                <span className="col-span-2 text-xs sm:text-sm">
                  <span className="font-semibold">{permit.penjemput_nama}</span>
                  <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-muted)]">{permit.penjemput_relasi}</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">Rencana Keluar</span>
                <span className="col-span-2 font-mono-tabular text-xs sm:text-sm">
                  {formatDateTimeId(permit.waktu_mulai)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">Batas Kembali</span>
                <span className="col-span-2 font-mono-tabular text-xs sm:text-sm font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
                  {formatDateTimeId(permit.batas_kembali)}
                </span>
              </div>
            </div>

            {/* Scannable QR Block */}
            <div className="sm:col-span-4 flex flex-col items-center justify-center p-4 rounded-xl border border-[var(--border-subtle)] bg-white text-slate-900">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code verifikasi surat izin ${permit.kode_izin}`}
                  className="w-36 h-36 object-contain"
                />
              ) : (
                <div className="w-36 h-36 flex items-center justify-center text-xs text-slate-500">
                  Menyiapkan QR...
                </div>
              )}
              <p className="mt-2 font-mono-tabular text-xs font-bold tracking-wide text-[#1E3A52]">
                {permit.kode_izin}
              </p>
              <p className="text-[11px] text-slate-500 text-center mt-0.5">
                Tunjukkan ke Petugas Gerbang
              </p>
            </div>
          </div>

          {/* Reason & Approver Notes */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-2 text-xs sm:text-sm">
            <div>
              <span className="font-semibold text-[var(--text-muted)]">Keperluan / Alasan: </span>
              <span>{permit.alasan}</span>
            </div>
            {permit.catatan_pembina && (
              <div>
                <span className="font-semibold text-[var(--text-muted)]">Catatan Pembina: </span>
                <span>{permit.catatan_pembina}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
              <div>
                <span className="text-[var(--text-muted)]">Disetujui Oleh: </span>
                <span className="font-semibold">{permit.disetujui_oleh_nama ?? 'Belum diproses'}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Petugas Gerbang: </span>
                <span className="font-semibold">{permit.petugas_gerbang_nama ?? 'Belum check-out'}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Keluar Aktual: </span>
                <span className="font-mono-tabular">{formatDateTimeId(permit.waktu_keluar_aktual)}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Kembali Aktual: </span>
                <span className="font-mono-tabular">{formatDateTimeId(permit.waktu_kembali_aktual)}</span>
              </div>
            </div>
          </div>

          {/* Audit Trail */}
          <div className="no-print space-y-2">
            <h4 className="text-xs font-semibold text-[var(--text-muted)]">
              Riwayat Status &amp; Audit Gerbang
            </h4>
            {loadingLogs ? (
              <p className="text-xs text-[var(--text-muted)]">Memuat jejak audit...</p>
            ) : logs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Belum ada catatan perubahan.</p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="text-xs py-1.5 border-b border-[var(--border-subtle)] flex flex-wrap items-baseline justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold">{log.status_baru}</span>
                      {log.keterangan && (
                        <span className="text-[var(--text-muted)]"> — {log.keterangan}</span>
                      )}
                      {log.diubah_oleh_nama && (
                        <span className="text-[var(--text-muted)]"> · oleh {log.diubah_oleh_nama}</span>
                      )}
                    </div>
                    <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                      {formatDateTimeId(log.waktu_ubah)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions (Hidden on Print) */}
        <div className="no-print px-5 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-3">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2 rounded-lg border border-[#16A34A]/40 bg-[#16A34A]/10 hover:bg-[#16A34A]/20 text-[#16A34A] text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Kabari Ortu (WhatsApp)</span>
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-card)] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Surat Izin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
