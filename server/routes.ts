import express, { type Request, type Response } from 'express';
import { isNeonConfigured } from '../lib/db.js';
import {
  hashPassword,
  requireAuth,
  requireRoles,
  signSessionToken,
  verifyAdminPasscodeOverride,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.js';
import {
  approveOrRejectPerizinan,
  checkinPerizinan,
  checkoutPerizinan,
  createPerizinan,
  createSantri,
  createUser,
  deletePerizinan,
  deleteSantri,
  findOrCreateRoleProfile,
  findUserByRoleForPreview,
  findUserByUsername,
  getDashboardStats,
  getDatabaseStatus,
  getPerizinanById,
  getSantriById,
  hasAnyAdminPasswordSet,
  listLogsForPerizinan,
  listPerizinan,
  listSantri,
  listUsers,
  seedSampleSantriAndPermits,
  setAdminPasswordClaim,
} from './store.js';
import type { JenisIzin, UserRole } from '../src/types/perizinan.js';

export const apiRouter = express.Router();

const VALID_ROLES: UserRole[] = ['admin', 'musyrif', 'keamanan', 'kepsek', 'ortu'];
const VALID_JENIS: JenisIzin[] = [
  'keluar_sebentar',
  'pulang_menginap',
  'berobat',
  'kegiatan_luar',
];

function isQuickLoginEnabled(): boolean {
  return !isNeonConfigured() || process.env.ENABLE_DEMO_LOGIN?.trim() === 'true';
}

apiRouter.get('/health', async (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const neonReady = isNeonConfigured();
  const dbStatus = await getDatabaseStatus();
  res.json({
    ok: true,
    databaseMode: neonReady ? 'neon_postgresql' : 'preview_sandbox',
    schemaReady: dbStatus.schemaReady,
    userCount: dbStatus.userCount,
    schemaError: dbStatus.schemaError ?? null,
    previewRoleSwitcherEnabled: isQuickLoginEnabled(),
    needsAdminSetup:
      (!dbStatus.schemaReady || !dbStatus.adminClaimed) &&
      !process.env.ADMIN_PASSCODE?.trim(),
  });
});

apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const user = await findUserByUsername(username.trim());
    if (!user) {
      res.status(401).json({ error: 'Username atau password tidak sesuai.' });
      return;
    }

    const adminOverrideValid = user.role === 'admin' && verifyAdminPasscodeOverride(password);
    const hashValid = verifyPassword(password, user.password_hash);

    if (!adminOverrideValid && !hashValid) {
      res.status(401).json({ error: 'Username atau password tidak sesuai.' });
      return;
    }

    const { password_hash: _ignored, ...safeUser } = user;
    const canSwitchRole = safeUser.role === 'admin';
    const token = await signSessionToken(safeUser, canSwitchRole);
    res.json({ token, user: safeUser, canSwitchRole });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post('/auth/bootstrap-admin', async (req: Request, res: Response) => {
  try {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(403).json({ error: 'Password admin dikelola melalui environment variable.' });
      return;
    }
    const alreadyClaimed = await hasAnyAdminPasswordSet();
    if (alreadyClaimed) {
      res.status(409).json({ error: 'Akun admin sudah diinisialisasi sebelumnya.' });
      return;
    }
    const { password, seedSample } = req.body ?? {};
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Password admin minimal 8 karakter.' });
      return;
    }
    const hashed = hashPassword(password);
    const adminUser = await setAdminPasswordClaim(hashed);
    if (!adminUser) {
      res.status(404).json({ error: 'Akun admin tidak ditemukan.' });
      return;
    }
    if (seedSample !== false && isNeonConfigured()) {
      await seedSampleSantriAndPermits();
    }
    const token = await signSessionToken(adminUser, true);
    res.status(201).json({ token, user: adminUser, canSwitchRole: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post('/auth/preview-role', async (req: Request, res: Response) => {
  try {
    if (!isQuickLoginEnabled()) {
      res.status(403).json({ error: 'Mode akses cepat belum diaktifkan pada server produksi.' });
      return;
    }
    const { role } = req.body ?? {};
    if (typeof role !== 'string' || !VALID_ROLES.includes(role as UserRole)) {
      res.status(400).json({ error: 'Role tidak valid.' });
      return;
    }
    const user = await findUserByRoleForPreview(role as UserRole);
    if (!user) {
      res.status(404).json({ error: 'Akun role tidak ditemukan.' });
      return;
    }
    const token = await signSessionToken(user, true);
    res.json({ token, user, canSwitchRole: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post('/auth/switch-role', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.canSwitchRole && req.authUser?.role !== 'admin') {
      res.status(403).json({ error: 'Hanya sesi Administrator yang dapat berpindah peran cepat.' });
      return;
    }
    const { role } = req.body ?? {};
    if (typeof role !== 'string' || !VALID_ROLES.includes(role as UserRole)) {
      res.status(400).json({ error: 'Role tidak valid.' });
      return;
    }
    const targetUser = await findOrCreateRoleProfile(role as UserRole);
    if (!targetUser) {
      res.status(404).json({ error: 'Akun role tidak ditemukan.' });
      return;
    }
    const token = await signSessionToken(targetUser, true);
    res.json({ token, user: targetUser, canSwitchRole: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post(
  '/admin/seed-sample',
  requireAuth,
  requireRoles('admin'),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await seedSampleSantriAndPermits();
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }
);

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser, canSwitchRole: Boolean(req.canSwitchRole) });
});

apiRouter.get(
  '/users',
  requireAuth,
  requireRoles('admin'),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const users = await listUsers();
      res.json({ users });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }
);

apiRouter.post(
  '/users',
  requireAuth,
  requireRoles('admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { username, password, nama_lengkap, role } = req.body ?? {};
      if (
        typeof username !== 'string' ||
        typeof password !== 'string' ||
        typeof nama_lengkap !== 'string' ||
        typeof role !== 'string' ||
        !username.trim() ||
        password.length < 8 ||
        !nama_lengkap.trim() ||
        !VALID_ROLES.includes(role as UserRole)
      ) {
        res.status(400).json({
          error: 'Data user tidak lengkap (password minimal 8 karakter dan role harus valid).',
        });
        return;
      }
      const user = await createUser({
        username: username.trim(),
        password_hash: hashPassword(password),
        nama_lengkap: nama_lengkap.trim(),
        role: role as UserRole,
      });
      res.status(201).json({ user });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  }
);

apiRouter.get('/santri', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const santri = await listSantri(req.authUser!);
    res.json({ santri });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post(
  '/santri',
  requireAuth,
  requireRoles('admin', 'musyrif'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id } =
        req.body ?? {};
      if (
        typeof nis !== 'string' ||
        typeof nama_lengkap !== 'string' ||
        typeof kelas_kamar !== 'string' ||
        typeof nama_wali !== 'string' ||
        typeof no_wa_wali !== 'string' ||
        !nis.trim() ||
        !nama_lengkap.trim() ||
        !kelas_kamar.trim() ||
        !nama_wali.trim() ||
        !no_wa_wali.trim()
      ) {
        res.status(400).json({ error: 'Seluruh data wajib santri & wali harus diisi.' });
        return;
      }
      const normalizedWa = no_wa_wali.replace(/\D/g, '').replace(/^0/, '62');
      const created = await createSantri({
        nis: nis.trim(),
        nama_lengkap: nama_lengkap.trim(),
        kelas_kamar: kelas_kamar.trim(),
        nama_wali: nama_wali.trim(),
        no_wa_wali: normalizedWa,
        wali_user_id: typeof wali_user_id === 'number' ? wali_user_id : null,
      });
      res.status(201).json({ santri: created });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  }
);

apiRouter.delete(
  '/santri/:id',
  requireAuth,
  requireRoles('admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID santri tidak valid.' });
        return;
      }
      const ok = await deleteSantri(id);
      if (!ok) {
        res.status(404).json({ error: 'Data santri tidak ditemukan.' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }
);

apiRouter.get('/izin', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
    const santriIdRaw =
      typeof req.query.santri_id === 'string' && req.query.santri_id.trim()
        ? Number(req.query.santri_id)
        : null;
    const jenis = typeof req.query.jenis === 'string' ? req.query.jenis.trim() : undefined;
    const kodeIzin =
      typeof req.query.kode_izin === 'string' ? req.query.kode_izin.trim() : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;

    const perizinan = await listPerizinan(req.authUser!, {
      status,
      santri_id: santriIdRaw && Number.isInteger(santriIdRaw) ? santriIdRaw : null,
      jenis,
      kode_izin: kodeIzin,
      q,
    });
    res.json({ perizinan });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.get('/izin/:id/logs', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID izin tidak valid.' });
      return;
    }
    const izin = await getPerizinanById(id);
    if (!izin) {
      res.status(404).json({ error: 'Data izin tidak ditemukan.' });
      return;
    }
    if (req.authUser!.role === 'ortu') {
      const santri = await getSantriById(izin.santri_id);
      if (!santri || santri.wali_user_id !== req.authUser!.id) {
        res.status(403).json({ error: 'Anda hanya dapat melihat riwayat izin anak Anda sendiri.' });
        return;
      }
    }
    const logs = await listLogsForPerizinan(id);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post(
  '/izin',
  requireAuth,
  requireRoles('admin', 'musyrif', 'ortu'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        santri_id,
        jenis_izin,
        alasan,
        penjemput_nama,
        penjemput_relasi,
        waktu_mulai,
        batas_kembali,
        catatan_pembina,
        langsung_setujui,
      } = req.body ?? {};

      const santriIdNum = Number(santri_id);
      if (
        !Number.isInteger(santriIdNum) ||
        santriIdNum <= 0 ||
        typeof jenis_izin !== 'string' ||
        !VALID_JENIS.includes(jenis_izin as JenisIzin) ||
        typeof alasan !== 'string' ||
        !alasan.trim() ||
        typeof penjemput_nama !== 'string' ||
        !penjemput_nama.trim() ||
        typeof penjemput_relasi !== 'string' ||
        !penjemput_relasi.trim() ||
        typeof waktu_mulai !== 'string' ||
        typeof batas_kembali !== 'string'
      ) {
        res.status(400).json({ error: 'Mohon lengkapi seluruh formulir pengajuan izin.' });
        return;
      }

      const startMs = Date.parse(waktu_mulai);
      const endMs = Date.parse(batas_kembali);
      if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
        res.status(400).json({ error: 'Batas waktu kembali harus lebih akhir dari waktu mulai.' });
        return;
      }

      const santri = await getSantriById(santriIdNum);
      if (!santri) {
        res.status(404).json({ error: 'Data santri tidak ditemukan.' });
        return;
      }

      if (req.authUser!.role === 'ortu' && santri.wali_user_id !== req.authUser!.id) {
        res.status(403).json({ error: 'Anda hanya dapat mengajukan izin untuk anak Anda sendiri.' });
        return;
      }

      const canInstantApprove =
        Boolean(langsung_setujui) &&
        (req.authUser!.role === 'admin' || req.authUser!.role === 'musyrif');

      const created = await createPerizinan({
        santri_id: santriIdNum,
        jenis_izin: jenis_izin as JenisIzin,
        alasan: alasan.trim(),
        penjemput_nama: penjemput_nama.trim(),
        penjemput_relasi: penjemput_relasi.trim(),
        waktu_mulai: new Date(startMs).toISOString(),
        batas_kembali: new Date(endMs).toISOString(),
        catatan_pembina:
          canInstantApprove && typeof catatan_pembina === 'string' && catatan_pembina.trim()
            ? catatan_pembina.trim()
            : null,
        langsung_setujui: canInstantApprove,
        actor: req.authUser!,
      });
      res.status(201).json({ perizinan: created });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  }
);

apiRouter.patch(
  '/izin/:id/approval',
  requireAuth,
  requireRoles('admin', 'musyrif'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID izin tidak valid.' });
        return;
      }
      const { keputusan, catatan_pembina, batas_kembali } = req.body ?? {};
      if (keputusan !== 'disetujui' && keputusan !== 'ditolak') {
        res.status(400).json({ error: 'Keputusan harus berupa disetujui atau ditolak.' });
        return;
      }
      const catatan = typeof catatan_pembina === 'string' ? catatan_pembina.trim() : '';
      if (keputusan === 'ditolak' && !catatan) {
        res.status(400).json({ error: 'Catatan alasan wajib diisi saat menolak pengajuan izin.' });
        return;
      }
      let nextBatasIso: string | undefined;
      if (typeof batas_kembali === 'string' && batas_kembali.trim()) {
        const ms = Date.parse(batas_kembali);
        if (Number.isNaN(ms)) {
          res.status(400).json({ error: 'Format batas waktu kembali tidak valid.' });
          return;
        }
        nextBatasIso = new Date(ms).toISOString();
      }

      const updated = await approveOrRejectPerizinan({
        id,
        keputusan,
        catatan_pembina: catatan || null,
        batas_kembali: nextBatasIso,
        actor: req.authUser!,
      });
      res.json({ perizinan: updated });
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg === 'NOT_FOUND' ? 404 : 400).json({
        error: msg === 'NOT_FOUND' ? 'Data izin tidak ditemukan.' : msg,
      });
    }
  }
);

apiRouter.patch(
  '/izin/:id/checkout',
  requireAuth,
  requireRoles('admin', 'keamanan'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID izin tidak valid.' });
        return;
      }
      const updated = await checkoutPerizinan({ id, actor: req.authUser! });
      res.json({ perizinan: updated });
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg === 'NOT_FOUND' ? 404 : 400).json({
        error: msg === 'NOT_FOUND' ? 'Data izin tidak ditemukan.' : msg,
      });
    }
  }
);

apiRouter.patch(
  '/izin/:id/checkin',
  requireAuth,
  requireRoles('admin', 'keamanan'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID izin tidak valid.' });
        return;
      }
      const updated = await checkinPerizinan({ id, actor: req.authUser! });
      res.json({ perizinan: updated });
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg === 'NOT_FOUND' ? 404 : 400).json({
        error: msg === 'NOT_FOUND' ? 'Data izin tidak ditemukan.' : msg,
      });
    }
  }
);

apiRouter.delete(
  '/izin/:id',
  requireAuth,
  requireRoles('admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID izin tidak valid.' });
        return;
      }
      const deleted = await deletePerizinan(id);
      if (!deleted) {
        res.status(404).json({ error: 'Data izin tidak ditemukan.' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }
);

apiRouter.get('/stats', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await getDashboardStats(req.authUser!);
    res.json({ stats });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
