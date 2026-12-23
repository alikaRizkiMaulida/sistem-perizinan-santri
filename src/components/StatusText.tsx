import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DoorOpen,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { StatusIzin } from '../types/perizinan';
import { STATUS_IZIN_META } from '../utils/format';

interface StatusTextProps {
  status: StatusIzin;
  isOverdue?: boolean;
  compact?: boolean;
}

export function StatusText({ status, isOverdue = false, compact = false }: StatusTextProps) {
  const effectiveStatus: StatusIzin =
    isOverdue && status === 'sedang_keluar' ? 'terlambat' : status;
  const meta = STATUS_IZIN_META[effectiveStatus];

  const Icon = (() => {
    switch (effectiveStatus) {
      case 'menunggu':
        return Clock;
      case 'disetujui':
        return ShieldCheck;
      case 'sedang_keluar':
        return DoorOpen;
      case 'selesai':
        return CheckCircle2;
      case 'terlambat':
        return AlertTriangle;
      case 'ditolak':
        return XCircle;
    }
  })();

  const displayLabel =
    isOverdue && status === 'sedang_keluar'
      ? compact
        ? 'Terlambat (Di Luar)'
        : 'Terlambat Kembali (Belum Check-In)'
      : compact
      ? meta.shortLabel
      : meta.label;

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
      style={{ color: meta.color }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{displayLabel}</span>
    </span>
  );
}
