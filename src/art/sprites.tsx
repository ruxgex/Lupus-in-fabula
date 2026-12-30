import React from 'react';
import { SUIT_OF } from '../game/lore';
import type { RoleId } from '../game/roles';
import sizes from './sprites.json';

/**
 * Gli sprite nascono da art/estrai.py e art/disegna.py. Un ritratto nuovo basta
 * salvarlo come `ruolo-<id>.png` (o `volto-<n>.png` per i giocatori): qui viene
 * preso da solo al posto dello stendardo o dello stemma.
 */
const FILES = import.meta.glob<string>('../assets/pixel/*.png', { eager: true, query: '?url', import: 'default' });
const SIZES = sizes as unknown as Record<string, [number, number]>;

export function Sprite({
  name,
  scale = 3,
  className = '',
}: {
  name: string;
  /** Quanti px CSS è grande un pixel. Anche una variabile CSS. */
  scale?: number | string;
  className?: string;
}) {
  const [w, h] = SIZES[name];
  return (
    <img
      src={FILES[`../assets/pixel/${name}.png`]}
      alt=""
      width={w}
      height={h}
      draggable={false}
      className={`px ${className}`}
      style={{ width: `calc(${w}px * ${scale})` }}
    />
  );
}

export function RoleArt({ role, ...rest }: { role: RoleId; scale?: number | string; className?: string }) {
  const own = `ruolo-${role}`;
  return <Sprite name={own in SIZES ? own : `stendardo-${SUIT_OF[role]}`} {...rest} />;
}

export function PlayerArt({ index, ...rest }: { index: number; scale?: number | string; className?: string }) {
  const n = ((index - 1) % 15) + 1;
  const face = `volto-${n}`;
  return <Sprite name={face in SIZES ? face : `stemma-${n}`} {...rest} />;
}

/* Icone d'interfaccia nella stessa griglia degli sprite */
const ICONS = {
  menu: '#########|#########|.........|#########|#########|.........|#########|#########',
  x: '##.....##|###...###|.###.###.|..#####..|...###...|..#####..|.###.###.|###...###|##.....##',
  check: '........##|.......###|......###.|##...###..|###.###...|.#####....|..###.....|...#......',
  plus: '...###...|...###...|...###...|#########|#########|#########|...###...|...###...|...###...',
  minus: '#########|#########|#########',
  back: '....##....|...###....|..###.....|.#########|##########|.#########|..###.....|...###....|....##....',
  copy: '#######...|#.....#...|#.#######.|#.#######.|#.#######.|#.#######.|###.######|..#######.|..#######.',
  share: '.....#....|....###...|...#####..|.....#....|.....#....|##...#...#|##.......#|##.......#|##########|##########',
} as const;

export function Ic({ name, size = 2, className = '' }: { name: keyof typeof ICONS; size?: number; className?: string }) {
  const rows = ICONS[name].split('|');
  const w = Math.max(...rows.map((r) => r.length));
  let d = '';
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`;
  });
  return (
    <svg viewBox={`0 0 ${w} ${rows.length}`} width={w * size} height={rows.length * size} className={`shrink-0 ${className}`} shapeRendering="crispEdges" aria-hidden="true">
      <path d={d} fill="currentColor" />
    </svg>
  );
}
