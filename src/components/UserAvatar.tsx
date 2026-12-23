import { useState } from 'react';
import type { UserRole } from '../types/perizinan';

interface UserAvatarProps {
  role: UserRole;
  name: string;
  sizeClass?: string;
}

export function UserAvatar({ role, name, sizeClass = 'w-10 h-10' }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const src =
    role === 'ortu'
      ? '/src/assets/images/avatar_ibu_wali_1798008654515.jpg'
      : '/src/assets/images/avatar_ustadz_pembina_1798008652305.jpg';

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (failed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#2F5D7C] text-white text-xs font-bold flex items-center justify-center shrink-0`}
        aria-label={name}
      >
        {initials || 'UA'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Foto profil ${name}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-full object-cover border border-[var(--border-subtle)] shrink-0`}
    />
  );
}
