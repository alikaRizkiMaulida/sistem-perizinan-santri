import { useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';
import type { AuthUser, JenisIzin, Perizinan, Santri } from '../types/perizinan';
import { apiFetch } from '../utils/api';
import { formatDateTimeLocalInput } from '../utils/format';

interface PermitFormModalProps {
  user: AuthUser;
  token: string;
  santriList: Santri[];
  onClose: () => void;
  onCreated: (created: Perizinan) => void;
}

export function PermitFormModal({
  user,
  token,
  santriList,
  onClose,
  onCreated,
}: PermitFormModalProps) {
  const defaultStart = new Date(Date.now() + 30 * 60 * 1000);
  const defaultEnd = new Date(Date.now() + 4 * 60 * 60 * 1000);

  const [santriId, setSantriId] = useState<number>(santriList[0]?.id ?? 0);
  const [jenisIzin, setJenisIzin] = useState<JenisIzin>('keluar_sebentar');
  const [alasan, setAlasan] = useState('');
  const [penjemputNama, setPenjemputNama] = useState(
    santriList[0]?.nama_wali ?? user.nama_lengkap
  );
  const [penjemputRelasi, setPenjemputRelasi] = useState('Orang Tua / Wali');
  const [waktuMulai, setWaktuMulai] = useState(formatDateTimeLocalInput(defaultStart));
  const [batasKembali, setBatasKembali] = useState(formatDateTimeLocalInput(defaultEnd));
  const [langsungSetujui, setLangsungSetujui] = useState(false);
  const [catatanPembina, setCatatanPembina] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canInstantApprove = user.role === 'admin' || user.role === 'musyrif';

  function handleSantriChange(nextId: number) {
    setSantriId(nextId);
    const chosen = santriList.find((s) => s.id === nextId);
    if (chosen) {
      setPenjemputNama(chosen.nama_wali);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ perizinan: Perizinan }>('/api/izin', {
        method: 'POST',
        token,
        body: {
          santri_id: santriId,
          jenis_izin: jenisIzin,
          alasan,
          penjemput_nama: penjemputNama,
          penjemput_relasi: penjemputRelasi,
          waktu_mulai: new Date(waktuMulai).toISOString(),
          batas_kembali: new Date(batasKembali).toISOString(),
          langsung_setujui: canInstantApprove ? langsungSetujui : false,
          catatan_pembina: canInstantApprove && langsungSetujui ? catatanPembina : null,
        },
      });
      onCreated(res.perizinan);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permit-form-title"
    >
      <div className="w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          <div>
            <h2 id="permit-form-title" className="text-base font-bold">
              {canInstantApprove ? 'Buat Izin Santri / Darurat' : 'Ajukan Izin Santri Online'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              TPQ &amp; Pesantren Ulul Albab · Cileungsi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center hover:bg-[var(--border-subtle)]/40"
            aria-label="Tutup formulir"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 text-xs font-medium text-[#DC2626]"
            >
              {error}
            </div>
          )}

          {santriList.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Belum ada data santri yang terhubung dengan akun Anda. Hubungi Admin pesantren.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="form-santri" className="block text-xs font-semibold mb-1.5">
                    Nama Santri
                  </label>
                  <select
                    id="form-santri"
                    value={santriId}
                    onChange={(e) => handleSantriChange(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                  >
                    {santriList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama_lengkap} ({s.kelas_kamar})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="form-jenis" className="block text-xs font-semibold mb-1.5">
                    Jenis Izin
                  </label>
                  <select
                    id="form-jenis"
                    value={jenisIzin}
                    onChange={(e) => setJenisIzin(e.target.value as JenisIzin)}
                    className="w-full h-11 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                  >
                    <option value="keluar_sebentar">Keluar Sebentar</option>
                    <option value="pulang_menginap">Pulang Menginap</option>
                    <option value="berobat">Berobat / Sakit</option>
                    <option value="kegiatan_luar">Kegiatan Luar</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="form-alasan" className="block text-xs font-semibold mb-1.5">
                  Keperluan / Alasan Izin
                </label>
                <textarea
                  id="form-alasan"
                  required
                  rows={2}
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  placeholder="Contoh: Kontrol dokter gigi di Klinik Cileungsi atau keperluan keluarga mendesak."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="form-penjemput" className="block text-xs font-semibold mb-1.5">
                    Nama Penjemput
                  </label>
                  <input
                    id="form-penjemput"
                    type="text"
                    required
                    value={penjemputNama}
                    onChange={(e) => setPenjemputNama(e.target.value)}
                    placeholder="Nama lengkap penjemput"
                    className="w-full h-11 px-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                  />
                </div>
                <div>
                  <label htmlFor="form-relasi" className="block text-xs font-semibold mb-1.5">
                    Relasi Penjemput
                  </label>
                  <input
                    id="form-relasi"
                    type="text"
                    required
                    value={penjemputRelasi}
                    onChange={(e) => setPenjemputRelasi(e.target.value)}
                    placeholder="Ayah / Ibu / Paman / Pembina"
                    className="w-full h-11 px-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="form-mulai" className="block text-xs font-semibold mb-1.5">
                    Rencana Waktu Keluar
                  </label>
                  <input
                    id="form-mulai"
                    type="datetime-local"
                    required
                    value={waktuMulai}
                    onChange={(e) => setWaktuMulai(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                  />
                </div>
                <div>
                  <label htmlFor="form-batas" className="block text-xs font-semibold mb-1.5">
                    Batas Waktu Kembali
                  </label>
                  <input
                    id="form-batas"
                    type="datetime-local"
                    required
                    value={batasKembali}
                    onChange={(e) => setBatasKembali(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                  />
                </div>
              </div>

              {canInstantApprove && (
                <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={langsungSetujui}
                      onChange={(e) => setLangsungSetujui(e.target.checked)}
                      className="w-4 h-4 accent-[#2F5D7C]"
                    />
                    <span>Terbitkan sebagai Izin Darurat / Disetujui Langsung (Siap Keluar)</span>
                  </label>
                  {langsungSetujui && (
                    <input
                      type="text"
                      value={catatanPembina}
                      onChange={(e) => setCatatanPembina(e.target.value)}
                      placeholder="Catatan pembina (opsional)"
                      className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                    />
                  )}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Mengirim...' : 'Kirim Pengajuan Izin'}</span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
