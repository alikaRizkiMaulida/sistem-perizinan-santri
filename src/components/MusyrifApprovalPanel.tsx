import { useState } from 'react';
import { Check, MessageCircle, QrCode, XCircle } from 'lucide-react';
import type { Perizinan } from '../types/perizinan';
import { apiFetch } from '../utils/api';
import {
  buildWhatsAppUrl,
  formatDateTimeId,
  formatDateTimeLocalInput,
  JENIS_IZIN_LABEL,
} from '../utils/format';
import { StatusText } from './StatusText';

interface MusyrifApprovalPanelProps {
  token: string;
  permits: Perizinan[];
  onRefresh: () => Promise<void>;
  onOpenPermitModal: (permit: Perizinan) => void;
}

export function MusyrifApprovalPanel({
  token,
  permits,
  onRefresh,
  onOpenPermitModal,
}: MusyrifApprovalPanelProps) {
  const pendingList = permits.filter((p) => p.status === 'menunggu');
  const [activeRejectId, setActiveRejectId] = useState<number | null>(null);
  const [activeApproveId, setActiveApproveId] = useState<number | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [batasInput, setBatasInput] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function openApproveEditor(permit: Perizinan) {
    setError(null);
    setActiveRejectId(null);
    setActiveApproveId(permit.id);
    setBatasInput(formatDateTimeLocalInput(new Date(permit.batas_kembali)));
    setNoteInput(permit.catatan_pembina ?? '');
  }

  function openRejectEditor(permit: Perizinan) {
    setError(null);
    setActiveApproveId(null);
    setActiveRejectId(permit.id);
    setNoteInput('');
  }

  async function submitDecision(permitId: number, keputusan: 'disetujui' | 'ditolak') {
    setError(null);
    if (keputusan === 'ditolak' && !noteInput.trim()) {
      setError('Catatan alasan penolakan wajib diisi.');
      return;
    }
    setBusyId(permitId);
    try {
      await apiFetch(`/api/izin/${permitId}/approval`, {
        method: 'PATCH',
        token,
        body: {
          keputusan,
          catatan_pembina: noteInput.trim() || null,
          batas_kembali:
            keputusan === 'disetujui' && batasInput ? new Date(batasInput).toISOString() : undefined,
        },
      });
      setActiveApproveId(null);
      setActiveRejectId(null);
      setNoteInput('');
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--text-main)]">
            Antrean Persetujuan Musyrif
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {pendingList.length} pengajuan menunggu verifikasi pembina asrama
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 text-xs font-medium text-[#DC2626]"
        >
          {error}
        </div>
      )}

      {pendingList.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-main)]">
            Tidak ada antrean pengajuan izin yang menunggu.
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Seluruh permohonan izin santri saat ini telah diproses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pendingList.map((permit) => (
            <article
              key={permit.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span className="font-mono-tabular font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
                      {permit.kode_izin}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{JENIS_IZIN_LABEL[permit.jenis_izin]}</span>
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-main)] mt-1">
                    {permit.santri_nama}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {permit.kelas_kamar} · Wali: {permit.nama_wali}
                  </p>
                </div>
                <StatusText status={permit.status} compact />
              </div>

              <p className="text-sm text-[var(--text-main)] leading-relaxed">{permit.alasan}</p>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
                <div>
                  <p className="text-[var(--text-muted)]">Rencana Keluar</p>
                  <p className="font-mono-tabular font-semibold mt-0.5">
                    {formatDateTimeId(permit.waktu_mulai)}
                  </p>
                </div>
                <div>
                  <p className="text-[var(--text-muted)]">Batas Kembali</p>
                  <p className="font-mono-tabular font-semibold mt-0.5">
                    {formatDateTimeId(permit.batas_kembali)}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-[var(--text-muted)]">Penjemput: </span>
                  <span className="font-semibold">{permit.penjemput_nama}</span>
                  <span className="text-[var(--text-muted)]"> ({permit.penjemput_relasi})</span>
                </div>
              </div>

              {activeApproveId === permit.id && (
                <div className="p-3.5 rounded-xl border border-[#2563EB]/30 bg-[#2563EB]/5 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Tetapkan Batas Waktu Kembali
                    </label>
                    <input
                      type="datetime-local"
                      value={batasInput}
                      onChange={(e) => setBatasInput(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Catatan Pembina (Opsional)
                    </label>
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Pesan untuk santri / petugas gerbang"
                      className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveApproveId(null)}
                      className="min-h-[40px] px-3 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={busyId === permit.id}
                      onClick={() => submitDecision(permit.id, 'disetujui')}
                      className="min-h-[40px] px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold"
                    >
                      {busyId === permit.id ? 'Menyimpan...' : 'Konfirmasi Setujui'}
                    </button>
                  </div>
                </div>
              )}

              {activeRejectId === permit.id && (
                <div className="p-3.5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/5 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#DC2626] mb-1">
                      Alasan Penolakan (Wajib Diisi)
                    </label>
                    <textarea
                      rows={2}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Contoh: Jadwal ujian tasmi' hafalan pekan ini."
                      className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveRejectId(null)}
                      className="min-h-[40px] px-3 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={busyId === permit.id}
                      onClick={() => submitDecision(permit.id, 'ditolak')}
                      className="min-h-[40px] px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
                    >
                      {busyId === permit.id ? 'Menyimpan...' : 'Konfirmasi Tolak'}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openApproveEditor(permit)}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  <span>Setujui</span>
                </button>
                <button
                  type="button"
                  onClick={() => openRejectEditor(permit)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#DC2626]/40 text-[#DC2626] hover:bg-[#DC2626]/10 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Tolak</span>
                </button>
                <a
                  href={buildWhatsAppUrl(permit)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#16A34A]/40 text-[#16A34A] hover:bg-[#16A34A]/10 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Kabari Ortu</span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenPermitModal(permit)}
                  className="min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ml-auto"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Detail</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
