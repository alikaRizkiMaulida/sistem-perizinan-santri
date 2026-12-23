import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Database, Eye, EyeOff, KeyRound, Lock, Moon, Shield, Sun, UserCheck } from 'lucide-react';
import type { AuthUser, UserRole } from '../types/perizinan';
import { apiFetch } from '../utils/api';
import { CrestLogo } from './CrestLogo';

interface LoginViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  healthLoaded: boolean;
  databaseMode: 'neon_postgresql' | 'preview_sandbox';
  schemaReady: boolean;
  userCount: number;
  schemaError: string | null;
  previewRoleSwitcherEnabled: boolean;
  needsAdminSetup: boolean;
  onLoginSuccess: (token: string, user: AuthUser, canSwitchRole?: boolean) => void;
}

const PREVIEW_ROLES: { role: UserRole; username: string; title: string; subtitle: string }[] = [
  { role: 'admin', username: 'admin', title: 'Administrator', subtitle: 'Ustadz Ahmad · Kelola Santri, Akun & CSV' },
  { role: 'musyrif', username: 'ustadz.hanif', title: 'Musyrif / Guru', subtitle: 'Ustadz Hanif · Antrean ACC & WA Ortu' },
  { role: 'keamanan', username: 'pak.bambang', title: 'Keamanan Gerbang', subtitle: 'Pak Bambang · Verifikasi QR & Check-In/Out' },
  { role: 'ortu', username: 'ibu.fatimah', title: 'Orang Tua / Wali', subtitle: 'Ibu Fatimah · Ajukan Izin & Kartu QR Anak' },
  { role: 'kepsek', username: 'kiai.mansyur', title: 'Kepala Sekolah', subtitle: 'KH. Mansyur · Dashboard Eksekutif & Cetak' },
];

export function LoginView({
  isDark,
  onToggleTheme,
  healthLoaded,
  databaseMode,
  schemaReady,
  userCount,
  schemaError,
  previewRoleSwitcherEnabled,
  needsAdminSetup,
  onLoginSuccess,
}: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'claim'>('login');
  const [hasAutoOpenedSetup, setHasAutoOpenedSetup] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [seedSample, setSeedSample] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roleLoading, setRoleLoading] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (healthLoaded && needsAdminSetup && !hasAutoOpenedSetup) {
      setMode('claim');
      setHasAutoOpenedSetup(true);
    }
  }, [healthLoaded, needsAdminSetup, hasAutoOpenedSetup]);

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser; canSwitchRole?: boolean }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: { username, password },
        }
      );
      onLoginSuccess(res.token, res.user, Boolean(res.canSwitchRole));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleClaimSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser; canSwitchRole?: boolean }>(
        '/api/auth/bootstrap-admin',
        {
          method: 'POST',
          body: { password: claimPassword, seedSample },
        }
      );
      onLoginSuccess(res.token, res.user, Boolean(res.canSwitchRole));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePreviewRole(role: UserRole) {
    setError(null);
    setRoleLoading(role);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser; canSwitchRole?: boolean }>(
        '/api/auth/preview-role',
        {
          method: 'POST',
          body: { role },
        }
      );
      onLoginSuccess(res.token, res.user, Boolean(res.canSwitchRole));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRoleLoading(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg-body)] text-[var(--text-main)]">
      {/* Top minimal bar */}
      <header className="w-full border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <CrestLogo sizeClass="w-8 h-8" />
            <span className="font-semibold text-sm sm:text-base tracking-tight truncate">
              Perizinan Santri Ulul Albab
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[40px] min-w-[40px] px-3 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-2 text-xs font-medium shrink-0"
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {isDark ? <Sun className="w-4 h-4 text-[#C9A24B]" /> : <Moon className="w-4 h-4 text-[#2F5D7C]" />}
            <span className="hidden sm:inline">{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Institutional Identity & Adab Column */}
          <section className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            <div className="relative aspect-[16/9] w-full bg-[#1E3A52] overflow-hidden">
              <img
                src="/src/assets/images/pesantren_campus_hero_1798008652750.jpg"
                alt="Pelataran dan Masjid TPQ serta Pesantren Ulul Albab Cileungsi"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 flex items-end gap-3.5 text-white">
                <CrestLogo sizeClass="w-12 h-12" />
                <div>
                  <p className="text-xs font-semibold text-[#E89B5B]">
                    Yayasan Adrikma Ulul Albab
                  </p>
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight leading-snug">
                    TPQ &amp; Pesantren Ulul Albab
                  </h1>
                  <p className="text-xs text-slate-200">Cileungsi · Kabupaten Bogor</p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-2xl sm:text-[26px] leading-relaxed text-[#2F5D7C] dark:text-[#E89B5B]"
                >
                  السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ
                </p>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Portal terpadu pengajuan izin keluar-masuk santri, persetujuan berjenjang Musyrif,
                  verifikasi QR Code di pos keamanan gerbang, serta pemberitahuan resmi kepada wali santri.
                </p>
              </div>

              <blockquote className="pt-4 border-t border-[var(--border-subtle)] space-y-1.5">
                <p className="font-arabic text-lg text-[var(--text-main)]" dir="rtl" lang="ar">
                  «الِاسْتِئْذَانُ ثَلَاثٌ، فَإِنْ أُذِنَ لَكَ وَإِلَّا فَارْجِعْ»
                </p>
                <p className="text-xs text-[var(--text-muted)] italic">
                  &ldquo;Meminta izin itu tiga kali; apabila diizinkan bagimu (masuk/keluarlah), dan
                  apabila tidak maka kembalilah.&rdquo; — Adab Islami dalam menjaga amanah pesantren.
                </p>
              </blockquote>

              <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[var(--text-main)]">Surat Digital QR</p>
                  <p className="text-[var(--text-muted)] mt-0.5">Terverifikasi di gerbang</p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-main)]">Deteksi Terlambat</p>
                  <p className="text-[var(--text-muted)] mt-0.5">Otomatis saat Check-In</p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-main)]">Kabar WhatsApp</p>
                  <p className="text-[var(--text-muted)] mt-0.5">Notifikasi wali santri</p>
                </div>
              </div>
            </div>
          </section>

          {/* Login & Role Access Column */}
          <section className="lg:col-span-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-main)]">
                    {mode === 'login' ? 'Masuk Sistem Perizinan' : 'Atur Password Admin Awal'}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {mode === 'login'
                      ? 'Gunakan akun Musyrif, Keamanan, Kepsek, Admin, atau Wali Santri.'
                      : 'Tetapkan password pertama untuk akun Administrator.'}
                  </p>
                </div>
                {needsAdminSetup && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode(mode === 'login' ? 'claim' : 'login');
                    }}
                    className="text-xs font-semibold text-[#2F5D7C] dark:text-[#E89B5B] hover:underline whitespace-nowrap shrink-0"
                  >
                    {mode === 'login' ? 'Setup Admin Awal' : 'Kembali ke Login'}
                  </button>
                )}
              </div>

              {healthLoaded && databaseMode === 'neon_postgresql' && (
                <div
                  className={`mb-4 px-3.5 py-2.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                    schemaReady
                      ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]'
                      : 'border-[#D97706]/40 bg-[#D97706]/10 text-[#D97706]'
                  }`}
                >
                  {schemaReady ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <Database className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {schemaReady
                        ? 'Terhubung ke Neon PostgreSQL (Produksi)'
                        : 'Neon PostgreSQL terhubung, tabel belum siap'}
                    </p>
                    {!schemaReady && schemaError && (
                      <p className="text-[11px] opacity-90">{schemaError}</p>
                    )}
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-4 px-3.5 py-2.5 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 text-xs font-medium text-[#DC2626]"
                >
                  {error}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-xs font-semibold text-[var(--text-main)] mb-1.5"
                    >
                      Username
                    </label>
                    <input
                      id="login-username"
                      type="text"
                      required
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Contoh: admin atau ustadz.hanif"
                      className="w-full h-11 px-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[var(--text-main)] mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan password Anda"
                        className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{loading ? 'Memverifikasi...' : 'Masuk ke Portal'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleClaimSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="claim-password"
                      className="block text-xs font-semibold text-[var(--text-main)] mb-1.5"
                    >
                      Password Administrator Baru (min. 8 karakter)
                    </label>
                    <input
                      id="claim-password"
                      type="password"
                      required
                      minLength={8}
                      value={claimPassword}
                      onChange={(e) => setClaimPassword(e.target.value)}
                      placeholder="Buat password kuat untuk akun admin"
                      className="w-full h-11 px-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-sm text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                    />
                  </div>
                  <label className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={seedSample}
                      onChange={(e) => setSeedSample(e.target.checked)}
                      className="mt-0.5 rounded border-[var(--border-subtle)] text-[#2F5D7C] focus:ring-[#2F5D7C]"
                    />
                    <span>
                      Sertakan data contoh pesantren (5 peran, 6 santri &amp; 8 izin) agar gerbang &amp;
                      dasbor langsung siap dicoba.
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{loading ? 'Menyimpan...' : 'Simpan Password & Masuk sebagai Admin'}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Sandbox Preview Role Switcher (only shown when preview mode is enabled on server) */}
            {previewRoleSwitcherEnabled ? (
              <div className="pt-5 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-4 h-4 text-[#C9A24B]" />
                  <h3 className="text-xs font-semibold text-[var(--text-main)]">
                    Akses Cepat Simulasi Peran (Mode Preview Tanpa Neon DB)
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PREVIEW_ROLES.map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      disabled={roleLoading !== null}
                      onClick={() => handlePreviewRole(item.role)}
                      className="min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] hover:border-[#2F5D7C] hover:bg-[#2F5D7C]/5 text-left transition-colors flex items-center justify-between gap-2 disabled:opacity-50"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {item.subtitle}
                        </p>
                      </div>
                      <UserCheck className="w-4 h-4 text-[#2F5D7C] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ) : healthLoaded && databaseMode === 'neon_postgresql' ? (
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text-main)]">
                    Pilih Cepat Username Akun ({userCount > 1 ? `${userCount} akun` : 'Admin'})
                  </p>
                  <span className="text-[11px] text-[var(--text-muted)]">Klik untuk isi username</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PREVIEW_ROLES.map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setUsername(item.username);
                        setError(null);
                      }}
                      className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                        username === item.username
                          ? 'border-[#2F5D7C] bg-[#2F5D7C]/10'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-body)] hover:border-[#2F5D7C]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                        {item.title}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-[var(--text-muted)] truncate">
                        @{item.username}
                      </p>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  Masuk sebagai <span className="font-mono-tabular font-semibold">admin</span> untuk
                  membuka menu pindah cepat ke semua peran di dalam aplikasi, atau atur{' '}
                  <span className="font-mono-tabular">ENABLE_DEMO_LOGIN=true</span> di Vercel jika
                  ingin masuk 1-klik langsung dari halaman login.
                </p>
              </div>
            ) : null}
          </section>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)]">
        Yayasan Adrikma Ulul Albab · Cileungsi, Bogor
      </footer>
    </div>
  );
}
