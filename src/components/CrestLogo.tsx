import { useState } from 'react';

interface CrestLogoProps {
  sizeClass?: string;
}

export function CrestLogo({ sizeClass = 'w-10 h-10' }: CrestLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${sizeClass} rounded-lg flex items-center justify-center bg-[#2F5D7C]/10 border border-[#C9A24B]/40 shrink-0`}
        aria-label="Lambang Yayasan Adrikma Ulul Albab"
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6 text-[#2F5D7C]" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M16 3L19.5 8.5L26 9L24 15.5L28 20.5L22 23.5L21 29L16 26L11 29L10 23.5L4 20.5L8 15.5L6 9L12.5 8.5L16 3Z" stroke="#C9A24B" />
          <path d="M10 13.5C12 12.5 14 12.5 16 14C18 12.5 20 12.5 22 13.5V21C20 20 18 20 16 21.5C14 20 12 20 10 21V13.5Z" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src="/src/assets/images/ulul_albab_crest_1798007103843.jpg"
      alt="Lambang Yayasan Adrikma Ulul Albab"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-lg object-cover border border-[var(--border-subtle)] bg-white shrink-0`}
    />
  );
}
