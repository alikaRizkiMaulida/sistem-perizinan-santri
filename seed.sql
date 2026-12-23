-- ============================================================================
-- Seed Data: Sistem Perizinan Santri TPQ / Pesantren Ulul Albab
-- Yayasan Adrikma Ulul Albab, Cileungsi - Bogor
-- Password default untuk semua akun seed di bawah: "ululalbab2026"
-- Format hash: scrypt$<16-byte-hex-salt>$<64-byte-hex-derived-key>
-- Segera ganti password akun produksi setelah login pertama.
-- ============================================================================

INSERT INTO users (id, username, password_hash, nama_lengkap, role) VALUES
  (1, 'admin',         'scrypt$7a4f2c91e0b84d12a6c3f8e19b2d4a70$9ebcfcf14cfa47bbb3e6757703dd25e85b3e55546541236473b17bc26cf076e98fcc7286d23ffb17756f810962e0c10e2c6a1fe305d3ca1c179710d0f648158f', 'Ustadz Ahmad Fauzi (Admin)', 'admin'),
  (2, 'ustadz.hanif',  'scrypt$7a4f2c91e0b84d12a6c3f8e19b2d4a70$9ebcfcf14cfa47bbb3e6757703dd25e85b3e55546541236473b17bc26cf076e98fcc7286d23ffb17756f810962e0c10e2c6a1fe305d3ca1c179710d0f648158f', 'Ustadz Hanif Abdurrahman', 'musyrif'),
  (3, 'pak.bambang',   'scrypt$7a4f2c91e0b84d12a6c3f8e19b2d4a70$9ebcfcf14cfa47bbb3e6757703dd25e85b3e55546541236473b17bc26cf076e98fcc7286d23ffb17756f810962e0c10e2c6a1fe305d3ca1c179710d0f648158f', 'Bapak Bambang Sutrisno (Gerbang)', 'keamanan'),
  (4, 'kiai.mansyur',  'scrypt$7a4f2c91e0b84d12a6c3f8e19b2d4a70$9ebcfcf14cfa47bbb3e6757703dd25e85b3e55546541236473b17bc26cf076e98fcc7286d23ffb17756f810962e0c10e2c6a1fe305d3ca1c179710d0f648158f', 'KH. Mansyur Hidayatullah', 'kepsek'),
  (5, 'ibu.fatimah',   'scrypt$7a4f2c91e0b84d12a6c3f8e19b2d4a70$9ebcfcf14cfa47bbb3e6757703dd25e85b3e55546541236473b17bc26cf076e98fcc7286d23ffb17756f810962e0c10e2c6a1fe305d3ca1c179710d0f648158f', 'Ibu Fatimah Az-Zahra (Wali Santri)', 'ortu')
ON CONFLICT (username) DO NOTHING;

SELECT setval('users_id_seq', (SELECT COALESCE(MAX(id), 1) FROM users));

-- 6 Data Santri
INSERT INTO santri (id, nis, nama_lengkap, kelas_kamar, nama_wali, no_wa_wali, wali_user_id, status_posisi) VALUES
  (1, 'UA-2026-0101', 'Aisyah Putri Ramadhani', 'Asrama Putri 1 · Tahfidz A', 'Ibu Fatimah Az-Zahra', '6281288990011', 5, 'di_pondok'),
  (2, 'UA-2026-0102', 'Muhammad Rizky Pratama', 'Asrama Putra 1 · Tahfidz A', 'Bapak Hendra Pratama', '6281377665544', NULL, 'izin_keluar'),
  (3, 'UA-2026-0103', 'Nabila Azzahra',         'Asrama Putri 2 · Iqro'' 5',  'Ibu Fatimah Az-Zahra', '6281288990011', 5, 'di_pondok'),
  (4, 'UA-2026-0104', 'Fajar Sidik Maulana',    'Asrama Putra 2 · Tahfidz B', 'Bapak Ridwan Maulana', '6281599887766', NULL, 'pulang'),
  (5, 'UA-2026-0105', 'Siti Khadijah',          'Asrama Putri 1 · Tahfidz B', 'Ibu Aminah Kusuma',    '6281722334455', NULL, 'di_pondok'),
  (6, 'UA-2026-0106', 'Zaidan Al-Farizi',       'Asrama Putra 1 · Iqro'' 6',  'Bapak Syahrul Al-Farizi', '6281911223344', NULL, 'di_pondok')
ON CONFLICT (nis) DO NOTHING;

SELECT setval('santri_id_seq', (SELECT COALESCE(MAX(id), 1) FROM santri));

-- 8 Data Perizinan dengan variasi jenis & status
INSERT INTO perizinan (
  id, kode_izin, santri_id, jenis_izin, alasan, penjemput_nama, penjemput_relasi,
  waktu_mulai, batas_kembali, waktu_keluar_aktual, waktu_kembali_aktual,
  status, disetujui_oleh, petugas_gerbang_id, catatan_pembina
) VALUES
  (
    1, 'IZN-2026-0001', 1, 'keluar_sebentar',
    'Kontrol kawat gigi di Klinik Gigi Cileungsi bersama orang tua.',
    'Ibu Fatimah Az-Zahra', 'Ibu Kandung',
    NOW() + INTERVAL '2 hours', NOW() + INTERVAL '6 hours',
    NULL, NULL,
    'menunggu', NULL, NULL, NULL
  ),
  (
    2, 'IZN-2026-0002', 3, 'pulang_menginap',
    'Menghadiri walimatul ursy kakak kandung di Cibubur.',
    'Bapak Yusuf Mansur', 'Ayah Kandung',
    NOW() + INTERVAL '1 day', NOW() + INTERVAL '3 days',
    NULL, NULL,
    'menunggu', NULL, NULL, NULL
  ),
  (
    3, 'IZN-2026-0003', 5, 'berobat',
    'Pemeriksaan mata rutin & penebusan resep kacamata.',
    'Ibu Aminah Kusuma', 'Ibu Kandung',
    NOW() - INTERVAL '30 minutes', NOW() + INTERVAL '3 hours',
    NULL, NULL,
    'disetujui', 2, NULL, 'Harap membawa surat kontrol kembali ke musyrif asrama.'
  ),
  (
    4, 'IZN-2026-0004', 1, 'kegiatan_luar',
    'Mengikuti Lomba Musabaqah Hifdzil Quran tingkat Kecamatan Cileungsi.',
    'Ustadz Hanif Abdurrahman', 'Pembina Tahfidz',
    NOW() + INTERVAL '30 minutes', NOW() + INTERVAL '5 hours',
    NULL, NULL,
    'disetujui', 2, NULL, 'Didampingi kafilah tahfidz TPQ Ulul Albab.'
  ),
  (
    5, 'IZN-2026-0005', 2, 'keluar_sebentar',
    'Mengurus pembuatan KIA & perpanjangan kartu keluarga di Kecamatan.',
    'Bapak Hendra Pratama', 'Ayah Kandung',
    NOW() - INTERVAL '2 hours', NOW() + INTERVAL '2 hours',
    NOW() - INTERVAL '1 hour 45 minutes', NULL,
    'sedang_keluar', 2, 3, 'Sudah diverifikasi KTP penjemput di pos gerbang.'
  ),
  (
    6, 'IZN-2026-0006', 4, 'pulang_menginap',
    'Menjenguk kakek yang sedang dirawat di RSUD Cileungsi (lewat batas waktu).',
    'Bapak Ridwan Maulana', 'Ayah Kandung',
    NOW() - INTERVAL '2 days', NOW() - INTERVAL '4 hours',
    NOW() - INTERVAL '2 days', NULL,
    'sedang_keluar', 2, 3, 'Batas kembali telah terlewati — mohon segera hubungi wali.'
  ),
  (
    7, 'IZN-2026-0007', 6, 'berobat',
    'Demam ringan dan periksa ke Puskesmas Cileungsi.',
    'Bapak Syahrul Al-Farizi', 'Ayah Kandung',
    NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days' + INTERVAL '4 hours',
    NOW() - INTERVAL '4 days' + INTERVAL '10 minutes', NOW() - INTERVAL '4 days' + INTERVAL '3 hours 20 minutes',
    'selesai', 2, 3, 'Alhamdulillah sudah kembali dalam kondisi membaik.'
  ),
  (
    8, 'IZN-2026-0008', 6, 'pulang_menginap',
    'Izin pulang akhir pekan di luar jadwal resmi kepulangan bulanan.',
    'Kakak Raka', 'Kakak',
    NOW() - INTERVAL '3 days', NOW() - INTERVAL '1 day',
    NULL, NULL,
    'ditolak', 2, NULL, 'Jadwal Tasmi'' Hafalan Juz 30 pekan ini; silakan ajukan pekan depan.'
  )
ON CONFLICT (kode_izin) DO NOTHING;

SELECT setval('perizinan_id_seq', (SELECT COALESCE(MAX(id), 1) FROM perizinan));

-- Log Audit Perizinan awal
INSERT INTO log_perizinan (perizinan_id, status_lama, status_baru, diubah_oleh, keterangan) VALUES
  (3, 'menunggu', 'disetujui', 2, 'Disetujui oleh Musyrif untuk keperluan berobat.'),
  (4, 'menunggu', 'disetujui', 2, 'Disetujui untuk delegasi MHQ Kecamatan.'),
  (5, 'disetujui', 'sedang_keluar', 3, 'Check-Out di Pos Gerbang Utama oleh Pak Bambang.'),
  (6, 'disetujui', 'sedang_keluar', 3, 'Check-Out di Pos Gerbang Utama oleh Pak Bambang.'),
  (7, 'sedang_keluar', 'selesai', 3, 'Check-In tepat waktu sebelum batas kembali.'),
  (8, 'menunggu', 'ditolak', 2, 'Ditolak karena bertepatan dengan jadwal Tasmi''.');
