import React from 'react';

interface AtmosphereFXProps {
  mood: 'night' | 'day' | 'fire';
}

const MOTES = [
  { left: '8%', top: '18%', size: 3, delay: '0s', duration: '9s' },
  { left: '22%', top: '72%', size: 2.5, delay: '1.6s', duration: '11s' },
  { left: '38%', top: '30%', size: 2, delay: '3.1s', duration: '8.5s' },
  { left: '54%', top: '82%', size: 3.5, delay: '0.8s', duration: '10.5s' },
  { left: '71%', top: '24%', size: 2.5, delay: '2.4s', duration: '12s' },
  { left: '86%', top: '65%', size: 3, delay: '4.2s', duration: '9.5s' },
  { left: '15%', top: '48%', size: 2, delay: '5.1s', duration: '11.5s' },
  { left: '92%', top: '36%', size: 2.5, delay: '1.1s', duration: '10s' },
];

export function AtmosphereFX({ mood }: AtmosphereFXProps) {
  const colorClass =
    mood === 'fire'
      ? 'bg-[#f4a246] shadow-[0_0_8px_rgba(244,162,70,0.75)]'
      : mood === 'day'
        ? 'bg-[#fae3a0] shadow-[0_0_6px_rgba(250,227,160,0.6)]'
        : 'bg-[#b9c6f0] shadow-[0_0_7px_rgba(185,198,240,0.65)]';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Subtle radial atmosphere glow */}
      <div
        className={`absolute -top-24 left-1/2 -translate-x-1/2 w-[120vw] max-w-[960px] h-72 rounded-full blur-3xl transition-opacity duration-700 ${
          mood === 'fire'
            ? 'bg-[#942e1b]/20'
            : mood === 'day'
              ? 'bg-[#91aee0]/22'
              : 'bg-[#5664a8]/18'
        }`}
      />

      {/* Compositor-only drifting motes */}
      {MOTES.map((m, idx) => (
        <span
          key={idx}
          className={`absolute rounded-full opacity-0 animate-mote-drift ${colorClass}`}
          style={{
            left: m.left,
            top: m.top,
            width: `${m.size}px`,
            height: `${m.size}px`,
            animationDelay: m.delay,
            animationDuration: m.duration,
          }}
        />
      ))}

      {/* Soft vignette framing the tabletop */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(7,8,16,0.58)_100%)]" />
    </div>
  );
}

export function PhaseCurtain({
  label,
  sublabel,
  tone,
}: {
  label: string;
  sublabel?: string;
  tone: 'night' | 'day' | 'vote' | 'end';
}) {
  const accent =
    tone === 'day'
      ? 'text-[#f8dfa0]'
      : tone === 'vote'
        ? 'text-[#f4b378]'
        : tone === 'end'
          ? 'text-[#f3d48c]'
          : 'text-[#cad6f8]';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#090b15]/75 animate-phase-curtain"
    >
      <div className="text-center px-6">
        <p className={`font-display text-3xl sm:text-5xl font-black tracking-wide drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)] ${accent}`}>
          {label}
        </p>
        {sublabel && (
          <p className="font-heading text-sm sm:text-base font-bold text-[#e5d6b8] tracking-[0.16em] mt-2">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );
}
