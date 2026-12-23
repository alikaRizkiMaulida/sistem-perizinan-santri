import { useEffect, useState, type FormEvent } from 'react';
import { Database, Download, Plus, Trash2, UserPlus } from 'lucide-react';
import type { AuthUser, Perizinan, Santri, UserRole } from '../types/perizinan';
import { apiFetch } from '../utils/api';
import { exportPermitsCsv, POSISI_LABEL, ROLE_LABEL } from '../utils/format';

interface AdminManagementPanelProps {
  token: string;
  santriList: Santri[];
  permits: Perizinan[];
  onRefreshAll: () => Promise<void>;
}

export function AdminManagementPanel({
  token,
  santriList,
  permits,
  onRefreshAll,
}: AdminManagementPanelProps) {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Santri form
  const [nis, setNis] = useState('');
  const [namaSantri, setNamaSantri] = useState('');
  const [kelasKamar, setKelasKamar] = useState('Asrama Putra 1 · Tahfidz A');
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [waliUserId, setWaliUserId] = useState<string>('');
  const [savingSantri, setSavingSantri] = useState(false);

  // Add User form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [namaUser, setNamaUser] = useState('');
  const [role, setRole] = useState<UserRole>('musyrif');
  const [savingUser, setSavingUser] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedNote, setSeedNote] = useState<string | null>(null);

  async function loadUsers() {
    setLoadingUsers(true);
    try {
      const res = await apiFetch<{ users: AuthUser[] }>('/api/users', { token });
      setUsers(res.users);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingUsers(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, [token]);

  async function handleAddSantri(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavingSantri(true);
    try {
      await apiFetch('/api/santri', {
        method: 'POST',
        token,
        body: {
          nis,
          nama_lengkap: namaSantri,
          kelas_kamar: kelasKamar,
          nama_wali: namaWali,
          no_wa_wali: noWaWali,
          wali_user_id: waliUserId ? Number(waliUserId) : null,
        },
      });
      setNis('');
      setNamaSantri('');
      setNamaWali('');
      setNoWaWali('');
      setWaliUserId('');
      await onRefreshAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingSantri(false);
    }
  }

  async function handleDeleteSantri(id: number) {
    setError(null);
    try {
      await apiFetch(`/api/santri/${id}`, { method: 'DELETE', token });
      await onRefreshAll();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleAddUser(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavingUser(true);
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        token,
        body: { username, password, nama_lengkap: namaUser, role },
      });
      setUsername('');
      setPassword('');
      setNamaUser('');
      await loadUsers();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingUser(false);
    }
  }

  async function handleSeedSample() {
    setError(null);
    setSeedNote(null);
    setSeeding(true);
    try {
      const res = await apiFetch<{ santriAdded: number; perizinanAdded: number }>(
        '/api/admin/seed-sample',
        { method: 'POST', token }
      );
      setSeedNote(
        `Berhasil memuat ${res.santriAdded} santri & ${res.perizinanAdded} contoh perizinan ke Neon.`
      );
      await loadUsers();
      await onRefreshAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSeeding(false);
    }
  }

  const parentUsers = users.filter((u) => u.role === 'ortu');

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold">Administrasi Santri, Akun &amp; Ekspor</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Kelola master data santri, akun pengguna RBAC, dan unduh arsip perizinan CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {santriList.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedSample()}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#2F5D7C] text-[#2F5D7C] dark:text-[#E89B5B] dark:border-[#E89B5B] hover:bg-[#2F5D7C]/5 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Memuat Data...' : 'Muat Data Contoh (6 Santri & 8 Izin)'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => exportPermitsCsv(permits)}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV Perizinan ({permits.length})</span>
          </button>
        </div>
      </div>

      {seedNote && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 text-xs font-medium text-[#16A34A]"
        >
          {seedNote}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 text-xs font-medium text-[#DC2626]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Santri Management */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5">
          <h3 className="text-sm font-bold">Data Santri ({santriList.length})</h3>

          <form onSubmit={handleAddSantri} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-[var(--border-subtle)]">
            <input
              type="text"
              required
              value={nis}
              onChange={(e) => setNis(e.target.value)}
              placeholder="NIS (misal: UA-2026-0107)"
              className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs font-mono-tabular"
            />
            <input
              type="text"
              required
              value={namaSantri}
              onChange={(e) => setNamaSantri(e.target.value)}
              placeholder="Nama Lengkap Santri"
              className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs"
            />
            <input
              type="text"
              required
              value={kelasKamar}
              onChange={(e) => setKelasKamar(e.target.value)}
              placeholder="Kelas / Asrama"
              className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs"
            />
            <input
              type="text"
              required
              value={namaWali}
              onChange={(e) => setNamaWali(e.target.value)}
              placeholder="Nama Orang Tua / Wali"
              className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs"
            />
            <input
              type="text"
              required
              value={noWaWali}
              onChange={(e) => setNoWaWali(e.target.value)}
              placeholder="No. WhatsApp Wali (62812...)"
              className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs font-mono-tabular"
            />
            <select
              value={waliUserId}
              onChange={(e) => setWaliUserId(e.target.value)}
              className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs"
            >
              <option value="">Tautkan Akun Wali (Opsional)</option>
              {parentUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama_lengkap} (@{u.username})
                </option>
              ))}
            </select>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={savingSantri}
                className="min-h-[40px] px-4 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{savingSantri ? 'Menyimpan...' : 'Tambah Santri'}</span>
              </button>
            </div>
          </form>

          <div className="divide-y divide-[var(--border-subtle)] max-h-96 overflow-y-auto">
            {santriList.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono-tabular font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
                      {s.nis}
                    </span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span
                      className="font-semibold"
                      style={{
                        color:
                          s.status_posisi === 'di_pondok'
                            ? '#16A34A'
                            : s.status_posisi === 'izin_keluar'
                            ? '#7C3AED'
                            : '#D97706',
                      }}
                    >
                      {POSISI_LABEL[s.status_posisi]}
                    </span>
                  </div>
                  <p className="text-sm font-bold truncate">{s.nama_lengkap}</p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {s.kelas_kamar} · Wali: {s.nama_wali} ({s.no_wa_wali})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSantri(s.id)}
                  className="min-h-[40px] min-w-[40px] rounded-lg text-[var(--text-muted)] hover:text-[#DC2626] hover:bg-[#DC2626]/10 flex items-center justify-center shrink-0"
                  aria-label={`Hapus ${s.nama_lengkap}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* User RBAC Management */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5">
          <h3 className="text-sm font-bold">Akun Pengguna RBAC ({users.length})</h3>

          <form onSubmit={handleAddUser} className="space-y-3 pb-4 border-b border-[var(--border-subtle)]">
            <input
              type="text"
              required
              value={namaUser}
              onChange={(e) => setNamaUser(e.target.value)}
              placeholder="Nama Lengkap"
              className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs font-mono-tabular"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs"
              >
                <option value="musyrif">Musyrif / Guru</option>
                <option value="keamanan">Keamanan Gerbang</option>
                <option value="ortu">Orang Tua / Wali</option>
                <option value="kepsek">Kepala Sekolah</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (minimal 8 karakter)"
              className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs"
            />
            <button
              type="submit"
              disabled={savingUser}
              className="w-full min-h-[40px] rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>{savingUser ? 'Menambahkan...' : 'Buat Akun Baru'}</span>
            </button>
          </form>

          {loadingUsers ? (
            <p className="text-xs text-[var(--text-muted)]">Memuat daftar akun...</p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] max-h-80 overflow-y-auto">
              {users.map((u) => (
                <div key={u.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{u.nama_lengkap}</p>
                    <p className="font-mono-tabular text-[var(--text-muted)]">@{u.username}</p>
                  </div>
                  <span className="font-semibold text-[#2F5D7C] dark:text-[#E89B5B] shrink-0">
                    {ROLE_LABEL[u.role]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
