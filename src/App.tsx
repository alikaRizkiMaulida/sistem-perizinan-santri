import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  ClipboardList,
  LogOut,
  Moon,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { AdminManagementPanel } from './components/AdminManagementPanel';
import { CrestLogo } from './components/CrestLogo';
import { DigitalPermitModal } from './components/DigitalPermitModal';
import { GateScannerPanel } from './components/GateScannerPanel';
import { KepsekExecutivePanel } from './components/KepsekExecutivePanel';
import { LoginView } from './components/LoginView';
import { MusyrifApprovalPanel } from './components/MusyrifApprovalPanel';
import { PermitFormModal } from './components/PermitFormModal';
import { PermitLedgerView } from './components/PermitLedgerView';
import { UserAvatar } from './components/UserAvatar';
import type {
  AuthUser,
  DashboardStats,
  Perizinan,
  Santri,
  UserRole,
} from './types/perizinan';
import { apiFetch } from './utils/api';
import { POSISI_LABEL, ROLE_LABEL } from './utils/format';

type NavTab = 'overview' | 'approval' | 'gate' | 'executive' | 'admin';

interface HealthResponse {
  ok: boolean;
  databaseMode: 'neon_postgresql' | 'preview_sandbox';
  schemaReady: boolean;
  userCount: number;
  schemaError: string | null;
  previewRoleSwitcherEnabled: boolean;
  needsAdminSetup: boolean;
}

const DEFAULT_TAB_BY_ROLE: Record<UserRole, NavTab> = {
  musyrif: 'approval',
  keamanan: 'gate',
  kepsek: 'executive',
  ortu: 'overview',
  admin: 'overview',
};

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ulul_albab_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Session token kept strictly in React memory (never persisted in localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [canSwitchRole, setCanSwitchRole] = useState(false);
  const [health, setHealth] = useState<HealthResponse>({
    ok: true,
    databaseMode: 'neon_postgresql',
    schemaReady: true,
    userCount: 0,
    schemaError: null,
    previewRoleSwitcherEnabled: false,
    needsAdminSetup: false,
  });
  const [healthLoaded, setHealthLoaded] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [permits, setPermits] = useState<Perizinan[]>([]);
  const [santriList, setSantriList] = useState<Santri[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Filters for ledger
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [jenisFilter, setJenisFilter] = useState('');

  // Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [selectedPermitModal, setSelectedPermitModal] = useState<Perizinan | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    try {
      localStorage.setItem('ulul_albab_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  const refreshHealth = useCallback(() => {
    apiFetch<HealthResponse>('/api/health')
      .then((res) => setHealth(res))
      .catch(() => {
        // Keep safe defaults (previewRoleSwitcherEnabled stays false on error)
      })
      .finally(() => setHealthLoaded(true));
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const refreshData = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [izinRes, santriRes, statsRes] = await Promise.all([
        apiFetch<{ perizinan: Perizinan[] }>('/api/izin', { token }),
        apiFetch<{ santri: Santri[] }>('/api/santri', { token }),
        apiFetch<{ stats: DashboardStats }>('/api/stats', { token }),
      ]);
      setPermits(izinRes.perizinan);
      setSantriList(santriRes.santri);
      setStats(statsRes.stats);
    } catch (err) {
      setDataError((err as Error).message);
    } finally {
      setLoadingData(false);
    }
  }, [token]);

  useEffect(() => {
    if (token && user) {
      void refreshData();
    }
  }, [token, user, refreshData]);

  function handleLoginSuccess(nextToken: string, nextUser: AuthUser, allowSwitch = false) {
    setToken(nextToken);
    setUser(nextUser);
    setCanSwitchRole(allowSwitch || nextUser.role === 'admin');
    setActiveTab(DEFAULT_TAB_BY_ROLE[nextUser.role]);
    setSearchQuery('');
    setStatusFilter('');
    setJenisFilter('');
    refreshHealth();
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setCanSwitchRole(false);
    setPermits([]);
    setSantriList([]);
    setStats(null);
    setSelectedPermitModal(null);
    setShowFormModal(false);
    refreshHealth();
  }

  async function handleQuickSwitchRole(role: UserRole) {
    const useAuthenticatedSwitch = Boolean(token && (canSwitchRole || user?.role === 'admin'));
    if (!useAuthenticatedSwitch && !health.previewRoleSwitcherEnabled) return;
    try {
      const endpoint = useAuthenticatedSwitch ? '/api/auth/switch-role' : '/api/auth/preview-role';
      const res = await apiFetch<{ token: string; user: AuthUser; canSwitchRole?: boolean }>(
        endpoint,
        {
          method: 'POST',
          token: useAuthenticatedSwitch ? token : undefined,
          body: { role },
        }
      );
      handleLoginSuccess(res.token, res.user, Boolean(res.canSwitchRole ?? useAuthenticatedSwitch));
    } catch (err) {
      setDataError((err as Error).message);
    }
  }

  async function handleDeletePermit(id: number) {
    if (!token) return;
    try {
      await apiFetch(`/api/izin/${id}`, { method: 'DELETE', token });
      await refreshData();
    } catch (err) {
      setDataError((err as Error).message);
    }
  }

  const filteredPermits = useMemo(() => {
    return permits.filter((p) => {
      if (statusFilter) {
        if (statusFilter === 'terlambat') {
          if (p.status !== 'terlambat' && !p.is_overdue) return false;
        } else if (p.status !== statusFilter) {
          return false;
        }
      }
      if (jenisFilter && p.jenis_izin !== jenisFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const match =
          p.kode_izin.toLowerCase().includes(q) ||
          p.santri_nama.toLowerCase().includes(q) ||
          p.alasan.toLowerCase().includes(q) ||
          p.penjemput_nama.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [permits, statusFilter, jenisFilter, searchQuery]);

  if (!token || !user) {
    return (
      <LoginView
        isDark={isDark}
        onToggleTheme={() => setIsDark((v) => !v)}
        healthLoaded={healthLoaded}
        databaseMode={health.databaseMode}
        schemaReady={health.schemaReady}
        userCount={health.userCount}
        schemaError={health.schemaError}
        previewRoleSwitcherEnabled={healthLoaded && health.previewRoleSwitcherEnabled}
        needsAdminSetup={health.needsAdminSetup}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  const navItems: { id: NavTab; label: string; icon: typeof ClipboardList; visible: boolean }[] = [
    {
      id: 'overview',
      label: user.role === 'ortu' ? 'Izin Anak' : 'Daftar Izin',
      icon: ClipboardList,
      visible: true,
    },
    {
      id: 'approval',
      label: 'ACC Musyrif',
      icon: CheckSquare,
      visible: user.role === 'musyrif' || user.role === 'admin',
    },
    {
      id: 'gate',
      label: 'Gerbang QR',
      icon: QrCode,
      visible: user.role === 'keamanan' || user.role === 'admin',
    },
    {
      id: 'executive',
      label: 'Laporan',
      icon: BarChart3,
      visible: user.role === 'kepsek' || user.role === 'admin',
    },
    {
      id: 'admin',
      label: 'Kelola Data',
      icon: Users,
      visible: user.role === 'admin',
    },
  ];

  const visibleNavItems = navItems.filter((item) => item.visible);
  const canCreatePermit = user.role === 'ortu' || user.role === 'musyrif' || user.role === 'admin';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-body)] text-[var(--text-main)]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="p-5 border-b border-[var(--border-subtle)] flex items-center gap-3">
          <CrestLogo sizeClass="w-10 h-10" />
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight truncate">Ulul Albab</p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">Perizinan Santri</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Menu utama">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#2F5D7C] text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Role Switcher (Available for Admin sessions & demo mode) */}
        {(canSwitchRole || health.previewRoleSwitcherEnabled) && (
          <div className="p-4 border-t border-[var(--border-subtle)] space-y-2">
            <label
              htmlFor="desktop-role-switch"
              className="block text-[11px] font-semibold text-[var(--text-muted)]"
            >
              Akses Cepat Semua Peran
            </label>
            <select
              id="desktop-role-switch"
              value={user.role}
              onChange={(e) => void handleQuickSwitchRole(e.target.value as UserRole)}
              className="w-full h-9 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-xs font-medium"
            >
              <option value="admin">Administrator</option>
              <option value="musyrif">Musyrif / Guru</option>
              <option value="keamanan">Keamanan Gerbang</option>
              <option value="ortu">Orang Tua / Wali</option>
              <option value="kepsek">Kepala Sekolah</option>
            </select>
          </div>
        )}

        {/* User Footer */}
        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar role={user.role} name={user.nama_lengkap} sizeClass="w-10 h-10" />
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{user.nama_lengkap}</p>
              <p className="text-[11px] text-[#C9A24B] font-semibold">{ROLE_LABEL[user.role]}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-6">
        {/* Top Bar (compact <=56px) */}
        <header className="no-print sticky top-0 z-30 h-14 px-4 sm:px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <CrestLogo sizeClass="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold tracking-tight truncate">
                {visibleNavItems.find((n) => n.id === activeTab)?.label ?? 'Sistem Perizinan'}
              </h1>
              <p className="text-[11px] text-[var(--text-muted)] truncate lg:hidden">
                {user.nama_lengkap} · {ROLE_LABEL[user.role]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(canSwitchRole || health.previewRoleSwitcherEnabled) && (
              <select
                aria-label="Akses cepat semua peran"
                value={user.role}
                onChange={(e) => void handleQuickSwitchRole(e.target.value as UserRole)}
                className="lg:hidden h-9 px-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-body)] text-[11px] font-semibold max-w-[115px]"
              >
                <option value="admin">Admin</option>
                <option value="musyrif">Musyrif</option>
                <option value="keamanan">Gerbang</option>
                <option value="ortu">Ortu</option>
                <option value="kepsek">Kepsek</option>
              </select>
            )}
            <button
              type="button"
              onClick={() => void refreshData()}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] flex items-center justify-center transition-colors"
              aria-label="Segarkan data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] flex items-center justify-center transition-colors"
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[#C9A24B]" />
              ) : (
                <Moon className="w-4 h-4 text-[#2F5D7C]" />
              )}
            </button>
            {canCreatePermit && (
              <button
                type="button"
                onClick={() => setShowFormModal(true)}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Ajukan Izin</span>
                <span className="sm:hidden">Izin</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-lg border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)]"
              aria-label="Keluar akun"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6">
          {/* Editorial Hero & Arabic Greeting for Overview */}
          {activeTab === 'overview' && (
            <div className="no-print rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-4 relative min-h-[160px] bg-[#1E3A52]">
                <img
                  src={
                    user.role === 'ortu' || user.role === 'musyrif'
                      ? '/src/assets/images/santri_learning_quran_1798008653531.jpg'
                      : '/src/assets/images/pesantren_campus_hero_1798008652750.jpg'
                  }
                  alt="Suasana belajar dan asrama TPQ Pesantren Ulul Albab"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-full h-full object-cover lg:absolute lg:inset-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-black/15" />
              </div>

              <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl text-[#2F5D7C] dark:text-[#E89B5B]"
                    >
                      السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ
                    </p>
                    <p className="text-base font-bold mt-0.5">
                      Ahlan wa Sahlan, {user.nama_lengkap}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {user.role === 'ortu'
                        ? 'Anda hanya dapat melihat riwayat dan surat izin digital milik putra/putri Anda.'
                        : 'Yayasan Adrikma Ulul Albab · Cileungsi, Kab. Bogor'}
                    </p>
                  </div>
                  <div className="hidden sm:block">
                    <UserAvatar role={user.role} name={user.nama_lengkap} sizeClass="w-11 h-11" />
                  </div>
                </div>

                {user.role === 'ortu' && santriList.length > 0 && (
                  <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-6 text-xs">
                    {santriList.map((anak) => (
                      <div key={anak.id}>
                        <p className="font-bold">{anak.nama_lengkap}</p>
                        <p className="text-[var(--text-muted)]">
                          {anak.kelas_kamar} ·{' '}
                          <span className="font-semibold text-[#2F5D7C] dark:text-[#E89B5B]">
                            {POSISI_LABEL[anak.status_posisi]}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* KPI Summary Strip */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <p className="text-xs text-[var(--text-muted)]">Sedang Di Luar</p>
                <p className="text-2xl font-bold font-mono-tabular text-[#7C3AED] mt-1">
                  {stats.sedang_di_luar}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Santri aktif keluar</p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <p className="text-xs text-[var(--text-muted)]">Menunggu ACC</p>
                <p className="text-2xl font-bold font-mono-tabular text-[#D97706] mt-1">
                  {stats.menunggu_acc}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Antrean Musyrif</p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <p className="text-xs text-[var(--text-muted)]">Terlambat Kembali</p>
                <p
                  className={`text-2xl font-bold font-mono-tabular mt-1 ${
                    stats.terlambat_kembali > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'
                  }`}
                >
                  {stats.terlambat_kembali}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {stats.terlambat_kembali > 0 ? 'Perlu tindak lanjut' : 'Semua tepat waktu'}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <p className="text-xs text-[var(--text-muted)]">Siap Keluar / Selesai</p>
                <p className="text-2xl font-bold font-mono-tabular text-[#2F5D7C] dark:text-[#E89B5B] mt-1">
                  {stats.siap_keluar} / {stats.selesai_bulan_ini}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Siap di gerbang · Selesai bulan ini
                </p>
              </div>
            </div>
          )}

          {dataError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 text-xs font-medium text-[#DC2626]"
            >
              {dataError}
            </div>
          )}

          {/* Active Workspace View */}
          {activeTab === 'overview' && (
            <PermitLedgerView
              user={user}
              permits={filteredPermits}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              jenisFilter={jenisFilter}
              onSearchChange={setSearchQuery}
              onStatusFilterChange={setStatusFilter}
              onJenisFilterChange={setJenisFilter}
              onOpenPermitModal={setSelectedPermitModal}
              onDeletePermit={user.role === 'admin' ? handleDeletePermit : undefined}
            />
          )}

          {activeTab === 'approval' && (
            <MusyrifApprovalPanel
              token={token}
              permits={permits}
              onRefresh={refreshData}
              onOpenPermitModal={setSelectedPermitModal}
            />
          )}

          {activeTab === 'gate' && (
            <GateScannerPanel
              token={token}
              permits={permits}
              onRefresh={refreshData}
              onOpenPermitModal={setSelectedPermitModal}
            />
          )}

          {activeTab === 'executive' && stats && (
            <KepsekExecutivePanel
              stats={stats}
              permits={permits}
              onOpenPermitModal={setSelectedPermitModal}
            />
          )}

          {activeTab === 'admin' && (
            <AdminManagementPanel
              token={token}
              santriList={santriList}
              permits={permits}
              onRefreshAll={refreshData}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi seluler"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md flex items-center justify-around px-2"
      >
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] flex-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active
                  ? 'text-[#2F5D7C] dark:text-[#E89B5B]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[72px]">{item.label}</span>
            </button>
          );
        })}
        {canCreatePermit && visibleNavItems.length < 3 && (
          <button
            type="button"
            onClick={() => setShowFormModal(true)}
            className="min-h-[44px] flex-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#2F5D7C] dark:text-[#E89B5B]"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>Ajukan</span>
          </button>
        )}
      </nav>

      {/* Modals */}
      {showFormModal && (
        <PermitFormModal
          user={user}
          token={token}
          santriList={santriList}
          onClose={() => setShowFormModal(false)}
          onCreated={async (created) => {
            setShowFormModal(false);
            await refreshData();
            setSelectedPermitModal(created);
          }}
        />
      )}

      {selectedPermitModal && (
        <DigitalPermitModal
          permit={selectedPermitModal}
          token={token}
          onClose={() => setSelectedPermitModal(null)}
        />
      )}
    </div>
  );
}
