import { MessageCircle, QrCode, Search, Trash2 } from 'lucide-react';
import type { AuthUser, JenisIzin, Perizinan, StatusIzin } from '../types/perizinan';
import {
  buildWhatsAppUrl,
  formatDateTimeId,
  formatTimeShort,
  JENIS_IZIN_LABEL,
} from '../utils/format';
import { StatusText } from './StatusText';

interface PermitLedgerViewProps {
  user: AuthUser;
  permits: Perizinan[];
  searchQuery: string;
  statusFilter: string;
  jenisFilter: string;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onJenisFilterChange: (val: string) => void;
  onOpenPermitModal: (permit: Perizinan) => void;
  onDeletePermit?: (id: number) => void;
}

const STATUS_TABS: { value: string; label: string }[] = [
  { value: '', label: 'Semua' },
  { value: 'menunggu', label: 'Menunggu' },
  { value: 'disetujui', label: 'Siap Keluar' },
  { value: 'sedang_keluar', label: 'Di Luar' },
  { value: 'terlambat', label: 'Terlambat' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'ditolak', label: 'Ditolak' },
];

export function PermitLedgerView({
  user,
  permits,
  searchQuery,
  statusFilter,
  jenisFilter,
  onSearchChange,
  onStatusFilterChange,
  onJenisFilterChange,
  onOpenPermitModal,
  onDeletePermit,
}: PermitLedgerViewProps) {
  return (
    <section className="space-y-4">
      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari kode izin, nama santri, alasan, atau penjemput..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
            />
          </div>
          <select
            aria-label="Filter jenis izin"
            value={jenisFilter}
            onChange={(e) => onJenisFilterChange(e.target.value)}
            className="h-11 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
          >
            <option value="">Semua Jenis Izin</option>
            {(Object.keys(JENIS_IZIN_LABEL) as JenisIzin[]).map((k) => (
              <option key={k} value={k}>
                {JENIS_IZIN_LABEL[k]}
              </option>
            ))}
          </select>
        </div>

        {/* Interactive Segmented Status Filter */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => onStatusFilterChange(tab.value)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#2F5D7C] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {permits.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
          <p className="text-sm font-semibold">Tidak ada data perizinan yang cocok.</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Ubah kata kunci pencarian atau filter status untuk melihat data lainnya.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Touch Card List (< md) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {permits.map((p) => (
              <article
                key={p.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <span className="font-mono-tabular font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
                        {p.kode_izin}
                      </span>
                      <span>·</span>
                      <span>{JENIS_IZIN_LABEL[p.jenis_izin]}</span>
                    </div>
                    <h3 className="text-sm font-bold mt-0.5">{p.santri_nama}</h3>
                    <p className="text-xs text-[var(--text-muted)]">{p.kelas_kamar}</p>
                  </div>
                  <StatusText status={p.status} isOverdue={p.is_overdue} compact />
                </div>

                <p className="text-xs text-[var(--text-main)] line-clamp-2">{p.alasan}</p>

                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
                  <span>
                    Mulai: <strong className="font-mono-tabular">{formatTimeShort(p.waktu_mulai)}</strong>
                  </span>
                  <span>
                    Batas: <strong className="font-mono-tabular">{formatTimeShort(p.batas_kembali)}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenPermitModal(p)}
                    className="flex-1 min-h-[44px] px-3 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>{p.status === 'disetujui' || p.status === 'sedang_keluar' ? 'Kartu Izin QR' : 'Detail Surat'}</span>
                  </button>
                  {user.role !== 'ortu' && (
                    <a
                      href={buildWhatsAppUrl(p)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-3 rounded-lg border border-[#16A34A]/40 text-[#16A34A] text-xs font-semibold flex items-center justify-center gap-1.5"
                      aria-label={`Kirim WhatsApp ke wali ${p.santri_nama}`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WA</span>
                    </a>
                  )}
                  {user.role === 'admin' && onDeletePermit && (
                    <button
                      type="button"
                      onClick={() => onDeletePermit(p.id)}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-[var(--border-subtle)] text-[#DC2626] flex items-center justify-center"
                      aria-label={`Hapus izin ${p.kode_izin}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Desktop High-Density Table (md+) */}
          <div className="hidden md:block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                    <th className="py-3 px-4 font-semibold">Kode Izin</th>
                    <th className="py-3 px-4 font-semibold">Santri &amp; Asrama</th>
                    <th className="py-3 px-4 font-semibold">Jenis &amp; Alasan</th>
                    <th className="py-3 px-4 font-semibold">Jadwal Keluar / Batas</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {permits.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                      <td className="py-3.5 px-4 align-top">
                        <span className="font-mono-tabular font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
                          {p.kode_izin}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <p className="font-bold text-sm text-[var(--text-main)]">{p.santri_nama}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {p.kelas_kamar} · Penjemput: {p.penjemput_nama}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 align-top max-w-xs">
                        <p className="font-semibold text-[var(--text-main)]">
                          {JENIS_IZIN_LABEL[p.jenis_izin]}
                        </p>
                        <p className="text-[var(--text-muted)] line-clamp-2 mt-0.5">{p.alasan}</p>
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <p className="font-mono-tabular">
                          <span className="text-[var(--text-muted)]">Keluar: </span>
                          {formatDateTimeId(p.waktu_mulai)}
                        </p>
                        <p className="font-mono-tabular mt-0.5">
                          <span className="text-[var(--text-muted)]">Batas: </span>
                          <span className={p.is_overdue ? 'text-[#DC2626] font-semibold' : ''}>
                            {formatDateTimeId(p.batas_kembali)}
                          </span>
                        </p>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <StatusText status={p.status as StatusIzin} isOverdue={p.is_overdue} />
                      </td>
                      <td className="py-3.5 px-4 align-top text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenPermitModal(p)}
                            className="min-h-[36px] px-3 rounded-lg border border-[var(--border-subtle)] hover:border-[#2F5D7C] hover:bg-[#2F5D7C]/5 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <QrCode className="w-3.5 h-3.5 text-[#2F5D7C] dark:text-[#E89B5B]" />
                            <span>
                              {p.status === 'disetujui' || p.status === 'sedang_keluar'
                                ? 'Surat QR'
                                : 'Detail'}
                            </span>
                          </button>
                          {user.role !== 'ortu' && (
                            <a
                              href={buildWhatsAppUrl(p)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] px-2.5 rounded-lg border border-[#16A34A]/40 text-[#16A34A] hover:bg-[#16A34A]/10 font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                              title="Kirim notifikasi WhatsApp ke Orang Tua"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WA</span>
                            </a>
                          )}
                          {user.role === 'admin' && onDeletePermit && (
                            <button
                              type="button"
                              onClick={() => onDeletePermit(p.id)}
                              className="min-h-[36px] min-w-[36px] rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[#DC2626] hover:border-[#DC2626]/40 inline-flex items-center justify-center"
                              aria-label={`Hapus izin ${p.kode_izin}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
