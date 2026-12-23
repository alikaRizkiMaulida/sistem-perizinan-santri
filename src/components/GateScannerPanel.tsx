import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  QrCode,
  Search,
} from 'lucide-react';
import type { Perizinan } from '../types/perizinan';
import { apiFetch } from '../utils/api';
import { formatDateTimeId, JENIS_IZIN_LABEL } from '../utils/format';
import { StatusText } from './StatusText';

interface GateScannerPanelProps {
  token: string;
  permits: Perizinan[];
  onRefresh: () => Promise<void>;
  onOpenPermitModal: (permit: Perizinan) => void;
}

export function GateScannerPanel({
  token,
  permits,
  onRefresh,
  onOpenPermitModal,
}: GateScannerPanelProps) {
  const [kodeInput, setKodeInput] = useState('');
  const [verifiedPermit, setVerifiedPermit] = useState<Perizinan | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const readyToLeave = permits.filter((p) => p.status === 'disetujui');
  const currentlyOut = permits.filter((p) => p.status === 'sedang_keluar');

  async function lookupCode(codeRaw: string) {
    const clean = codeRaw.trim().toUpperCase();
    setLookupError(null);
    setActionFeedback(null);
    if (!clean) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ perizinan: Perizinan[] }>(
        `/api/izin?kode_izin=${encodeURIComponent(clean)}`,
        { token }
      );
      if (!res.perizinan.length) {
        setVerifiedPermit(null);
        setLookupError(`Kode izin "${clean}" tidak ditemukan dalam database.`);
      } else {
        setVerifiedPermit(res.perizinan[0]);
      }
    } catch (err) {
      setLookupError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    void lookupCode(kodeInput);
  }

  async function handleCheckout(permitId: number) {
    setBusy(true);
    setLookupError(null);
    setActionFeedback(null);
    try {
      const res = await apiFetch<{ perizinan: Perizinan }>(`/api/izin/${permitId}/checkout`, {
        method: 'PATCH',
        token,
      });
      setVerifiedPermit(res.perizinan);
      setActionFeedback(
        `Check-Out tercatat untuk ${res.perizinan.santri_nama}. Status kini: Sedang Keluar.`
      );
      await onRefresh();
    } catch (err) {
      setLookupError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckin(permitId: number) {
    setBusy(true);
    setLookupError(null);
    setActionFeedback(null);
    try {
      const res = await apiFetch<{ perizinan: Perizinan }>(`/api/izin/${permitId}/checkin`, {
        method: 'PATCH',
        token,
      });
      setVerifiedPermit(res.perizinan);
      setActionFeedback(
        res.perizinan.status === 'terlambat'
          ? `Check-In tercatat untuk ${res.perizinan.santri_nama}. TERDETEKSI TERLAMBAT melewati batas kembali.`
          : `Check-In tercatat tepat waktu untuk ${res.perizinan.santri_nama}. Santri kembali di pondok.`
      );
      await onRefresh();
    } catch (err) {
      setLookupError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-6">
      {/* Gate Verification Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              Pos Keamanan Gerbang — Verifikasi &amp; Check-Out / Check-In
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Masukkan kode surat izin atau pilih antrean QR untuk verifikasi keluar-masuk santri.
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
            {readyToLeave.length} Siap Keluar · {currentlyOut.length} Di Luar
          </span>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={kodeInput}
              onChange={(e) => setKodeInput(e.target.value)}
              placeholder="Ketik atau scan Kode Izin (contoh: IZN-2026-0003)"
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm font-mono-tabular uppercase focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !kodeInput.trim()}
            className="min-h-[48px] px-5 rounded-xl bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            <span>Verifikasi Kode Izin</span>
          </button>
        </form>

        {/* Quick-pick QR simulation buttons */}
        {(readyToLeave.length > 0 || currentlyOut.length > 0) && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Simulasi Scan QR Cepat (Antrean Aktif Gerbang):
            </p>
            <div className="flex flex-wrap gap-2">
              {[...readyToLeave, ...currentlyOut].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setKodeInput(item.kode_izin);
                    void lookupCode(item.kode_izin);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] hover:border-[#2F5D7C] text-xs flex items-center gap-2 transition-colors"
                >
                  <span className="font-mono-tabular font-semibold">{item.kode_izin}</span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="font-medium truncate max-w-[140px]">{item.santri_nama}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {lookupError && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 text-xs font-medium text-[#DC2626]"
          >
            {lookupError}
          </div>
        )}

        {actionFeedback && (
          <div
            role="status"
            className="px-4 py-3 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 text-xs font-medium text-[#16A34A] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Verified Result Box */}
        {verifiedPermit && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-mono-tabular font-bold text-[#2F5D7C] dark:text-[#E89B5B]">
                    {verifiedPermit.kode_izin}
                  </span>
                  <span>·</span>
                  <span>{JENIS_IZIN_LABEL[verifiedPermit.jenis_izin]}</span>
                </div>
                <h3 className="text-lg font-bold mt-0.5">{verifiedPermit.santri_nama}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {verifiedPermit.santri_nis} · {verifiedPermit.kelas_kamar}
                </p>
              </div>
              <StatusText status={verifiedPermit.status} isOverdue={verifiedPermit.is_overdue} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-3 border-t border-[var(--border-subtle)]">
              <div>
                <p className="text-[var(--text-muted)]">Penjemput Terdaftar</p>
                <p className="font-semibold mt-0.5">
                  {verifiedPermit.penjemput_nama} ({verifiedPermit.penjemput_relasi})
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Batas Waktu Kembali</p>
                <p className="font-mono-tabular font-semibold mt-0.5">
                  {formatDateTimeId(verifiedPermit.batas_kembali)}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Disetujui Oleh</p>
                <p className="font-semibold mt-0.5">
                  {verifiedPermit.disetujui_oleh_nama ?? 'Belum disetujui'}
                </p>
              </div>
            </div>

            {verifiedPermit.is_overdue && verifiedPermit.status === 'sedang_keluar' && (
              <div className="px-3.5 py-2.5 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 text-xs font-semibold text-[#DC2626] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Perhatian: Waktu saat ini sudah melewati batas kembali. Check-In akan otomatis
                  tercatat sebagai Terlambat.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {verifiedPermit.status === 'disetujui' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleCheckout(verifiedPermit.id)}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <DoorOpen className="w-4 h-4" />
                  <span>Catat Keluar (Check-Out)</span>
                </button>
              )}

              {verifiedPermit.status === 'sedang_keluar' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleCheckin(verifiedPermit.id)}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <DoorClosed className="w-4 h-4" />
                  <span>Catat Kembali (Check-In)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenPermitModal(verifiedPermit)}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-body)] text-xs font-semibold flex items-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <span>Lihat Surat Digital</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Gate Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ready to Exit */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Siap Keluar Gerbang ({readyToLeave.length})</h3>
            <span className="text-xs font-semibold text-[#2563EB]">Menunggu Check-Out</span>
          </div>
          {readyToLeave.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              Tidak ada santri yang menunggu keluar di gerbang.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {readyToLeave.map((p) => (
                <div key={p.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-xs font-semibold text-[#2563EB]">
                      {p.kode_izin}
                    </p>
                    <p className="text-sm font-bold truncate">{p.santri_nama}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      Penjemput: {p.penjemput_nama} · Batas {formatDateTimeId(p.batas_kembali)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCheckout(p.id)}
                    className="min-h-[44px] px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Check-Out
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Currently Outside */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Sedang Di Luar Pondok ({currentlyOut.length})</h3>
            <span className="text-xs font-semibold text-[#7C3AED]">Menunggu Check-In</span>
          </div>
          {currentlyOut.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              Semua santri berada di dalam lingkungan pondok.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {currentlyOut.map((p) => (
                <div key={p.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-xs font-semibold text-[#7C3AED]">
                        {p.kode_izin}
                      </span>
                      {p.is_overdue && (
                        <span className="text-xs font-bold text-[#DC2626]">
                          · TERLAMBAT
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold truncate">{p.santri_nama}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      Keluar: {formatDateTimeId(p.waktu_keluar_aktual)} · Batas:{' '}
                      {formatDateTimeId(p.batas_kembali)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCheckin(p.id)}
                    className={`min-h-[44px] px-3.5 rounded-lg text-white text-xs font-semibold whitespace-nowrap shrink-0 ${
                      p.is_overdue
                        ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                        : 'bg-[#16A34A] hover:bg-[#15803D]'
                    }`}
                  >
                    Check-In
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
