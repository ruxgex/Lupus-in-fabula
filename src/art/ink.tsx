import React from 'react';

/**
 * Una "stampa" a quattro inchiostri. Ogni sagoma è stesa tre volte: carta, colore
 * leggermente fuori registro, contorno nero. I colori sono variabili CSS, così la
 * notte può ristampare le stesse figure in due soli inchiostri (vedi index.css).
 */
export const INK = {
  carta: 'var(--i-carta)',
  nero: 'var(--i-nero)',
  rosso: 'var(--i-rosso)',
  giallo: 'var(--i-giallo)',
  blu: 'var(--i-blu)',
  verde: 'var(--i-verde)',
} as const;

export type Ink = keyof typeof INK;

/** Sagoma chiusa: carta + colore fuori registro + contorno. */
export function Shape({ d, ink = 'carta', w = 3.2 }: { d: string; ink?: Ink; w?: number }) {
  return (
    <>
      <path d={d} fill={INK.carta} />
      {ink !== 'carta' && <path d={d} fill={INK[ink]} transform="translate(1.6 1.4)" />}
      <path d={d} fill="none" stroke={INK.nero} strokeWidth={w} strokeLinejoin="round" />
    </>
  );
}

/** Segno a sola linea. */
export function Line({ d, w = 3.2, ink = 'nero' }: { d: string; w?: number; ink?: Ink }) {
  return <path d={d} fill="none" stroke={INK[ink]} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
}

/** Campitura piena senza contorno. */
export function Fill({ d, ink = 'nero' }: { d: string; ink?: Ink }) {
  return <path d={d} fill={INK[ink]} />;
}

/** Ripete i figli a specchio attorno all'asse x=100. */
export function Mirror({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <g transform="matrix(-1 0 0 1 200 0)">{children}</g>
    </>
  );
}

export const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
