import React from 'react';
import { ROLE_DEFINITIONS, type RoleId } from '../game/roles';

interface BevelButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'crimson' | 'moss' | 'stone' | 'parchment';
  size?: 'md' | 'lg' | 'sm';
  fullWidth?: boolean;
}

export function BevelButton({
  variant = 'moss',
  size = 'lg',
  fullWidth = false,
  className = '',
  children,
  ...props
}: BevelButtonProps) {
  const variantClass =
    variant === 'crimson'
      ? 'rpg-btn-crimson'
      : variant === 'stone'
        ? 'rpg-btn-stone'
        : variant === 'parchment'
          ? 'rpg-btn-parchment'
          : 'rpg-btn-moss';

  const sizeClass =
    size === 'sm'
      ? 'min-h-[40px] px-3.5 py-2 text-sm rounded'
      : size === 'md'
        ? 'min-h-[46px] px-5 py-2.5 text-base rounded-md'
        : 'min-h-[52px] px-6 py-3 text-lg rounded-md';

  return (
    <button
      type={props.type ?? 'button'}
      className={`rpg-btn ${variantClass} ${sizeClass} ${fullWidth ? 'w-full' : ''} inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2d084] ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function RibbonBanner({
  title,
  subtitle,
  variant = 'parchment',
}: {
  title: string;
  subtitle?: string;
  variant?: 'parchment' | 'crimson' | 'gold';
}) {
  const bg =
    variant === 'crimson'
      ? 'from-[#8f292b] via-[#701c1e] to-[#561415] text-[#f9ebd0] border-[#260b0b]'
      : variant === 'gold'
        ? 'from-[#f2d89f] via-[#dfbc76] to-[#c4994f] text-[#22140c] border-[#2e1c0f]'
        : 'from-[#ebd6ae] via-[#d9ba85] to-[#c49e66] text-[#22140c] border-[#2b1c11]';

  return (
    <div className="relative flex flex-col items-center justify-center my-1 select-none">
      <div
        className={`relative z-10 px-7 py-2 rounded-sm border-2 bg-gradient-to-b shadow-[0_6px_16px_rgba(0,0,0,0.5)] ${bg}`}
      >
        <span
          aria-hidden="true"
          className="absolute -left-3 top-1/2 -translate-y-1/2 w-3.5 h-7 bg-[#9e7c4c] border-2 border-[#26180e] -z-10 -skew-y-12 rounded-l-xs"
        />
        <span
          aria-hidden="true"
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-3.5 h-7 bg-[#9e7c4c] border-2 border-[#26180e] -z-10 skew-y-12 rounded-r-xs"
        />
        <h1 className="font-heading text-xl sm:text-2xl font-extrabold tracking-wide text-center leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="font-body text-xs sm:text-sm font-semibold text-center opacity-85 mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export function WoodenSignBanner({ title }: { title: string }) {
  return (
    <div className="relative flex items-center justify-center my-1 select-none">
      <div className="wooden-sign relative px-8 py-2.5 rounded-sm flex items-center gap-3">
        <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#241309] shadow-[0_1px_0_rgba(255,215,165,0.4)]" />
        <h1 className="font-heading text-xl sm:text-2xl font-extrabold tracking-wide text-[#f7e7c6]">
          {title}
        </h1>
        <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#241309] shadow-[0_1px_0_rgba(255,215,165,0.4)]" />
      </div>
    </div>
  );
}

export function ParchmentPanel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`parchment-surface rounded-md p-4 sm:p-5 relative ${className}`}>
      {children}
    </div>
  );
}

export function GothicCardShell({
  children,
  theme = 'night',
  className = '',
}: {
  children: React.ReactNode;
  theme?: 'night' | 'day';
  className?: string;
}) {
  return (
    <div
      className={`gothic-frame relative rounded-lg overflow-hidden ${
        theme === 'day' ? 'gothic-day-bg' : 'gothic-sky-bg'
      } ${className}`}
    >
      {/* Subtle illustrated corner filigree */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1.5 left-1.5 w-5 h-5 text-[#646b94] opacity-70 z-20"
      >
        <path d="M2 14V4a2 2 0 0 1 2-2h10M2 8h6M8 2v6" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1.5 right-1.5 w-5 h-5 text-[#646b94] opacity-70 z-20 -scale-x-100"
      >
        <path d="M2 14V4a2 2 0 0 1 2-2h10M2 8h6M8 2v6" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute bottom-1.5 left-1.5 w-5 h-5 text-[#646b94] opacity-70 z-20 -scale-y-100"
      >
        <path d="M2 14V4a2 2 0 0 1 2-2h10M2 8h6M8 2v6" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute bottom-1.5 right-1.5 w-5 h-5 text-[#646b94] opacity-70 z-20 -scale-100"
      >
        <path d="M2 14V4a2 2 0 0 1 2-2h10M2 8h6M8 2v6" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function VillagerAvatar({
  index,
  name,
  dead = false,
  size = 'md',
}: {
  index: number;
  name: string;
  dead?: boolean;
  size?: 'sm' | 'md';
}) {
  const safeIndex = ((Math.max(1, index) - 1) % 6) + 1;
  const dim = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  return (
    <div
      className={`${dim} rounded-sm overflow-hidden border-[1.5px] border-[#2e1e12] bg-[#d8be90] shrink-0 relative ${
        dead ? 'grayscale opacity-65' : ''
      }`}
    >
      <img
        src={`/assets/avatars/avatar-${safeIndex}.png`}
        alt={`Ritratto di ${name}`}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
}

export function RolePortrait({
  roleId,
  hero = false,
  className = '',
}: {
  roleId: RoleId;
  hero?: boolean;
  className?: string;
}) {
  const def = ROLE_DEFINITIONS[roleId];
  const src = hero && roleId === 'veggente' ? '/assets/scenes/veggente-hero.png' : def.portrait;
  return (
    <div
      className={`overflow-hidden rounded-sm border-2 border-[#2b1d12] bg-[#dcc292] shadow-[inset_0_0_16px_rgba(68,42,18,0.28)] ${className}`}
    >
      <img
        src={src}
        alt={`Illustrazione ${def.name}`}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
}

export function OrnamentDivider() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-2 my-3 text-[#6a4c2d] opacity-80">
      <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#6a4c2d] to-transparent" />
      <svg viewBox="0 0 28 12" className="w-7 h-3 fill-current">
        <path d="M14 1l3 5-3 5-3-5 3-5zm-8 5h3M19 6h3" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#6a4c2d] to-transparent" />
    </div>
  );
}

export function MoonEmblem() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="w-11 h-11 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
      <circle cx="24" cy="24" r="20" fill="#c7d0e6" stroke="#181c30" strokeWidth="2.5" />
      <circle cx="19" cy="18" r="4" fill="#9ea9c7" opacity="0.6" />
      <circle cx="30" cy="27" r="5" fill="#9ea9c7" opacity="0.5" />
      <circle cx="20" cy="31" r="2.5" fill="#9ea9c7" opacity="0.55" />
      <path d="M27 5a19 19 0 0 1 0 38 15 15 0 0 0 0-38z" fill="#7784ab" opacity="0.55" />
    </svg>
  );
}

export function SunEmblem() {
  return (
    <svg aria-hidden="true" viewBox="0 0 56 56" className="w-12 h-12 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]">
      <g fill="#f2b830" stroke="#2a1a0d" strokeWidth="2" strokeLinejoin="round">
        <polygon points="28,2 32,12 24,12" />
        <polygon points="28,54 32,44 24,44" />
        <polygon points="2,28 12,32 12,24" />
        <polygon points="54,28 44,32 44,24" />
        <polygon points="9,9 18,14 14,18" />
        <polygon points="47,47 38,42 42,38" />
        <polygon points="47,9 42,18 38,14" />
        <polygon points="9,47 14,38 18,42" />
      </g>
      <circle cx="28" cy="28" r="13" fill="#ffd25a" stroke="#2a1a0d" strokeWidth="2.5" />
    </svg>
  );
}

export function HostCrownIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg aria-label="Host" viewBox="0 0 24 24" className={`${className} shrink-0`}>
      <path
        d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z"
        fill="#eab533"
        stroke="#2a190b"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="3" y="18" width="18" height="2.5" rx="0.8" fill="#c98e1a" stroke="#2a190b" strokeWidth="1.4" />
    </svg>
  );
}

export function RadioCircle({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
        selected
          ? 'border-[#2f4518] bg-[#d9e7bf]'
          : 'border-[#4a3523] bg-[#f3e4c6]'
      }`}
    >
      {selected && <span className="w-3 h-3 rounded-full bg-[#2f4518]" />}
    </span>
  );
}
