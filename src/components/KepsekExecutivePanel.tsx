import { AlertTriangle, MessageCircle, Printer } from 'lucide-react';
import type { DashboardStats, Perizinan } from '../types/perizinan';
import { buildWhatsAppUrl, formatDateTimeId, JENIS_IZIN_LABEL } from '../utils/format';
import { CrestLogo } from './CrestLogo';
import { StatusText } from './StatusText';

interface KepsekExecutivePanelProps {
  stats: DashboardStats;
  permits: Perizinan[];
  onOpenPermitModal: (permit: Perizinan) => void;
}

export function KepsekExecutivePanel({
  stats,
  permits,
  onOpenPermitModal,
}: KepsekExecutivePanelProps) {
  const maxDist = Math.max(1, ...stats.distribusi_jenis.map((d) => d.total));

  return (
    <section className="space-y-6">
      {/* Executive Action Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold">
            Dashboard Eksekutif Pengasuh &amp; Kepala Sekolah
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Pemantauan real-time perizinan santri dan keterlambatan kembali (Read-Only)
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Laporan Bulanan</span>
        </button>
      </div>

      {/* Print-only Header */}
      <div className="hidden print:flex items-center justify-between pb-4 border-b-2 border-[#2F5D7C]">
        <div className="flex items-center gap-3">
          <CrestLogo sizeClass="w-12 h-12" />
          <div>
            <p className="text-xs font-semibold text-[#2F5D7C]">YAYASAN ADRIKMA ULUL ALBAB</p>
            <h1 className="text-lg font-bold">Laporan Perizinan Santri TPQ &amp; Pesantren</h1>
            <p className="text-xs text-slate-600">Cileungsi, Kab. Bogor</p>
          </div>
        </div>
        <p className="text-xs font-mono-tabular">
          Dicetak: {formatDateTimeId(new Date().toISOString())}
        </p>
      </div>

      {/* Overdue Red Alert Panel */}
      {stats.overdue_permits.length > 0 && (
        <div className="rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/5 p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#DC2626]">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h3 className="text-sm font-bold">
              Peringatan Keterlambatan ({stats.overdue_permits.length} Santri Melewati Batas Waktu)
            </h3>
          </div>
          <div className="divide-y divide-[#DC2626]/20">
            {stats.overdue_permits.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular font-bold text-[#DC2626]">
                      {item.kode_izin}
                    </span>
                    <span className="font-bold text-[var(--text-main)] text-sm">
                      {item.santri_nama}
                    </span>
                    <span className="text-[var(--text-muted)]">· {item.kelas_kamar}</span>
                  </div>
                  <p className="text-[var(--text-muted)] mt-0.5">
                    Batas kembali: <span className="font-mono-tabular font-semibold text-[#DC2626]">{formatDateTimeId(item.batas_kembali)}</span>
                    {' · '}Wali: {item.nama_wali}
                  </p>
                </div>
                <div className="no-print flex items-center gap-2">
                  <a
                    href={buildWhatsAppUrl(item)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Hubungi Wali</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenPermitModal(item)}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold"
                  >
                    Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pure CSS Bar Chart per Jenis Izin */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">Distribusi Perizinan Berdasarkan Jenis</h3>
          <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
            Total {permits.length} izin tercatat
          </span>
        </div>
        <div className="space-y-3.5">
          {stats.distribusi_jenis.map((row) => {
            const pct = Math.round((row.total / maxDist) * 100);
            return (
              <div key={row.jenis_izin} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-main)]">{row.label}</span>
                  <span className="font-mono-tabular font-bold text-[var(--text-main)]">
                    {row.total} izin
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2F5D7C] dark:bg-[#E89B5B] transition-all duration-300"
                    style={{ width: `${Math.max(pct, row.total > 0 ? 8 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Printable Ledger Summary */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h3 className="text-sm font-bold">Rekapitulasi Laporan Perizinan Bulanan</h3>
          <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
            {permits.length} baris
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                <th className="py-3 px-4 font-semibold">Kode</th>
                <th className="py-3 px-4 font-semibold">Santri</th>
                <th className="py-3 px-4 font-semibold">Jenis</th>
                <th className="py-3 px-4 font-semibold">Mulai</th>
                <th className="py-3 px-4 font-semibold">Batas Kembali</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {permits.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/60">
                  <td className="py-3 px-4 font-mono-tabular font-semibold">{p.kode_izin}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold">{p.santri_nama}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{p.kelas_kamar}</div>
                  </td>
                  <td className="py-3 px-4">{JENIS_IZIN_LABEL[p.jenis_izin]}</td>
                  <td className="py-3 px-4 font-mono-tabular">{formatDateTimeId(p.waktu_mulai)}</td>
                  <td className="py-3 px-4 font-mono-tabular">
                    {formatDateTimeId(p.batas_kembali)}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText status={p.status} isOverdue={p.is_overdue} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
