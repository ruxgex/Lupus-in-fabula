import React, { useId } from 'react';
import type { SuitId } from '../game/lore';
import { circle, Fill, Line, Mirror, Shape } from './ink';

/** I quattro segni del mazzo, 40x40. */
export function SuitMark({ suit, className = '' }: { suit: SuitId; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {suit === 'zanne' && <path d="M4 6Q20 12 36 6L31 34L25 15Q20 17 15 15L9 34Z" fill="var(--i-rosso)" />}
      {suit === 'occhi' && (
        <>
          <path d="M1 20Q20 0 39 20Q20 40 1 20Z" fill="var(--i-blu)" />
          <circle cx="20" cy="20" r="7.500" fill="var(--i-carta)" />
          <circle cx="20" cy="20" r="3.600" fill="var(--i-nero)" />
        </>
      )}
      {suit === 'scudi' && (
        <>
          <path d="M5 4H35V20Q35 32 20 38Q5 32 5 20Z" fill="var(--i-verde)" />
          <path d="M20 4V38M5 18H35" stroke="var(--i-carta)" strokeWidth="3" />
        </>
      )}
      {suit === 'forche' && (
        <path d="M6 3V15Q6 23 17 23V38H23V23Q34 23 34 15V3H29V15Q29 18 23 18V3H17V18Q11 18 11 15V3Z" fill="var(--i-nero)" />
      )}
    </svg>
  );
}

const SLEEPING = 'M-13 -2Q0 12 13 -2M-8 4L-11 9M0 6.500V12M8 4L11 9';

/**
 * Il dorso: un reticolo di occhi chiusi. Tutto il villaggio dorme, tranne uno.
 */
export function CardBack({ className = '', awake = true }: { className?: string; awake?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 320" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <pattern id={id} width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M25 0L50 25L25 50L0 25Z" fill="none" stroke="var(--dorso-segno)" strokeWidth="1.600" />
          <path d={SLEEPING} transform="translate(25 23) scale(.8)" fill="none" stroke="var(--dorso-segno)" strokeWidth="2.600" strokeLinecap="round" />
        </pattern>
      </defs>
      <rect width="200" height="320" fill="var(--dorso)" />
      <rect width="200" height="320" fill={`url(#${id})`} />
      {awake && (
        <g transform="translate(125 173)">
          <path d="M0 -23L23 0L0 23L-23 0Z" fill="var(--dorso)" />
          <g className="occhio-sveglio">
            <path d="M-15 0Q0 -13 15 0Q0 13 -15 0Z" fill="var(--i-oro)" />
            <ellipse rx="2.600" ry="6.500" fill="var(--dorso)" />
          </g>
        </g>
      )}
    </svg>
  );
}

/** La Luna, il Sole e il Rogo: le tre carte che girano a ogni cambio di fase. */
export function Emblem({ kind, className = '' }: { kind: 'luna' | 'sole' | 'rogo'; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      {kind === 'luna' && (
        <>
          <Shape ink="blu" d={circle(100, 100, 92)} />
          <Fill ink="carta" d={`${circle(52, 58, 3)} ${circle(40, 112, 2.4)} ${circle(76, 34, 2.4)} ${circle(66, 158, 3)}`} />
          <Shape ink="giallo" d="M104 22Q162 30 162 100Q162 170 104 178Q128 152 126 130L104 124L114 112L94 100L122 88Q130 48 104 22Z" />
          <Line d="M128 84Q138 92 148 82" w={4} />
          <Fill ink="rosso" d={circle(142, 112, 7)} />
        </>
      )}
      {kind === 'sole' && (
        <>
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 30} 100 100)`}>
              <Shape ink={i % 2 ? 'rosso' : 'giallo'} d={i % 2 ? 'M90 42L100 4L110 42Z' : 'M88 42Q96 26 88 14Q106 16 112 42Z'} w={3} />
            </g>
          ))}
          <Shape d={circle(100, 100, 56)} />
          <Fill ink="giallo" d="M102 46A54 54 0 0 1 102 154Z" />
          <Mirror>
            <Shape d="M70 90Q80 80 90 90Q80 98 70 90Z" w={2.8} />
            <Fill d={circle(80, 90, 3.6)} />
            <Line d="M68 79L90 77" w={3.4} />
            <Fill ink="rosso" d={circle(70, 112, 7)} />
          </Mirror>
          <Line d="M100 84L108 112H98M86 126Q100 136 114 126" w={3.4} />
        </>
      )}
      {kind === 'rogo' && (
        <>
          <Shape ink="rosso" d="M100 6Q112 40 138 56Q136 36 148 26Q152 62 172 84Q184 128 148 156H52Q16 128 28 84Q42 74 44 50Q58 58 62 76Q88 52 100 6Z" />
          <Shape ink="giallo" d="M102 58Q108 84 126 94Q130 84 130 76Q148 100 140 128Q134 150 100 156Q66 150 60 128Q56 106 70 92Q76 104 82 104Q100 88 102 58Z" />
          <Shape d="M100 104Q118 122 114 138Q110 152 100 156Q90 152 86 138Q82 122 100 104Z" />
          <Mirror>
            <Shape ink="nero" d="M22 190L16 176L128 142L134 156Z" />
          </Mirror>
          <Line ink="carta" d="M40 181L62 174M138 174L160 181" w={3} />
        </>
      )}
    </svg>
  );
}
