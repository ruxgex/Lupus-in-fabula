import React from 'react';
import { circle, Fill, Line, Mirror, Shape, type Ink } from './ink';

/**
 * Quindici paesani, uno per posto al tavolo. Si distinguono per sagoma (capelli,
 * cappello, barba) prima che per colore, così restano riconoscibili di notte.
 * Nessuno somiglia alle figure dei ruoli: una faccia non deve mai far pensare a una carta.
 */

interface Look {
  shirt: Ink;
  behind?: React.ReactNode;
  top: React.ReactNode;
  face?: React.ReactNode;
}

const Glasses = () => (
  <>
    <Mirror>
      <Shape d={circle(85, 81, 9.5)} w={3} />
      <Fill d={circle(86, 81, 3)} />
    </Mirror>
    <Line d="M94.500 80H105.500" w={3} />
  </>
);

const Beard = ({ ink }: { ink: Ink }) => (
  <>
    <Shape ink={ink} d="M71 84L84 100H116L129 84L126 114L112 130H88L74 114Z" />
    <Line d="M93 109H107" w={3} />
  </>
);

const Long = ({ ink }: { ink: Ink }) => <Shape ink={ink} d="M100 20Q148 20 146 74L150 136H50L54 74Q52 20 100 20Z" />;

const LOOKS: Look[] = [
  // 1. ciuffo
  { shirt: 'rosso', top: <Shape ink="nero" d="M68 62Q58 26 92 24Q120 4 144 20Q138 32 142 42Q134 50 132 62L122 50H82Z" /> },
  // 2. frangia e capelli lunghi
  { shirt: 'verde', behind: <Long ink="giallo" />, top: <Shape ink="giallo" d="M66 72Q58 24 100 22Q142 24 134 72L124 60H76Z" /> },
  // 3. pelato con barba
  { shirt: 'blu', face: <Beard ink="nero" />, top: <Shape d="M71 58Q70 26 100 25Q130 26 129 58Q100 50 71 58Z" /> },
  // 4. foulard
  {
    shirt: 'giallo',
    top: (
      <>
        <Shape ink="rosso" d="M62 72Q56 18 100 18Q144 18 138 72L124 52Q100 40 76 52Z" />
        <Fill ink="carta" d={`${circle(80, 38, 3.4)} ${circle(100, 30, 3.4)} ${circle(120, 38, 3.4)}`} />
        <Shape ink="rosso" d="M92 122L74 140L90 142L100 128L110 142L126 140L108 122Z" />
      </>
    ),
  },
  // 5. coppola
  {
    shirt: 'verde',
    top: (
      <>
        <Shape ink="blu" d="M62 58Q58 22 108 22Q146 24 138 56Z" />
        <Shape ink="blu" d="M62 56H142L160 66Q120 70 64 64Z" />
        <Line d="M100 24V54M76 32V54M124 30V54" w={2} />
      </>
    ),
  },
  // 6. ricci
  {
    shirt: 'blu',
    top: (
      <Shape
        ink="rosso"
        d="M70 78Q54 80 56 66Q42 60 52 46Q46 30 64 28Q68 12 84 18Q98 4 112 18Q130 10 136 28Q154 30 148 46Q158 60 144 66Q146 80 130 78L126 58Q100 48 74 58Z"
      />
    ),
  },
  // 7. occhiali e riga in mezzo
  { shirt: 'rosso', face: <Glasses />, top: <Shape ink="giallo" d="M100 34Q74 42 68 76Q54 26 98 22L100 28L102 22Q146 26 132 76Q126 42 100 34Z" /> },
  // 8. crocchia
  {
    shirt: 'giallo',
    behind: <Shape ink="nero" d={circle(100, 10, 17)} />,
    top: <Shape ink="nero" d="M66 74Q58 24 100 24Q142 24 134 74Q126 48 100 46Q74 48 66 74Z" />,
  },
  // 9. berretto di lana
  {
    shirt: 'verde',
    top: (
      <>
        <Shape ink="rosso" d="M70 48Q72 6 100 4Q128 6 130 48Z" />
        <Shape ink="giallo" d="M64 44H136V60H64Z" />
        <Line d="M78 46V58M92 46V58M108 46V58M122 46V58" w={2} />
        <Shape ink="giallo" d={circle(100, 0, 9)} />
      </>
    ),
  },
  // 10. trecce
  {
    shirt: 'rosso',
    behind: (
      <Mirror>
        <Shape ink="blu" d="M62 74L48 88L60 100L46 114L58 126L50 142L68 138L72 120L64 108L76 96Z" />
      </Mirror>
    ),
    top: <Shape ink="blu" d="M64 82Q56 22 100 22Q144 22 136 82Q130 50 100 36Q70 50 64 82Z" />,
  },
  // 11. bandana e baffi
  {
    shirt: 'blu',
    face: <Fill d="M100 100L76 110Q74 100 86 98ZM100 100L124 110Q126 100 114 98Z" />,
    top: (
      <>
        <Shape ink="verde" d="M66 60Q68 22 100 22Q132 22 134 60Q100 46 66 60Z" />
        <Shape ink="verde" d="M134 54L158 44L154 60L162 72L134 62Z" />
      </>
    ),
  },
  // 12. caschetto
  { shirt: 'verde', top: <Shape ink="nero" d="M54 104Q48 20 100 18Q152 20 146 104H128V66H72V104Z" /> },
  // 13. cresta
  { shirt: 'giallo', top: <Shape ink="verde" d="M80 54L74 22L88 30L90 4L102 20L112 -2L116 24L132 14L122 54Q100 46 80 54Z" /> },
  // 14. basco e capelli lunghi
  {
    shirt: 'blu',
    behind: <Long ink="nero" />,
    top: (
      <>
        <Shape ink="nero" d="M68 74Q66 46 100 44Q134 46 132 74L122 58H78Z" />
        <Shape ink="giallo" d="M52 50Q42 24 84 18Q144 8 148 36Q146 50 100 48Q70 48 52 50Z" />
        <Line d="M94 16L98 6" w={4} />
      </>
    ),
  },
  // 15. barba rossa e capelli corti
  { shirt: 'giallo', face: <Beard ink="rosso" />, top: <Shape ink="rosso" d="M68 66L66 34L82 22H118L134 34L132 66L122 48H78Z" /> },
];

export function VillagerFace({ index, className = '' }: { index: number; className?: string }) {
  const look = LOOKS[(Math.max(1, index) - 1) % LOOKS.length];
  return (
    <svg viewBox="42 -14 116 160" className={className} aria-hidden="true">
      {look.behind}
      <Shape ink={look.shirt} d="M24 190L42 144L82 126H118L158 144L176 190Z" />
      <Shape d="M88 104H112V128L100 140L88 128Z" />
      <Shape d="M72 50H128V92L114 119H86L72 92Z" />
      <Fill ink="giallo" d="M102 52H126.400V91.600L113 117.400H102Z" />
      <Mirror>
        <Fill ink="rosso" d={circle(80, 97, 4.6)} />
        <Fill d={circle(86, 81, 3.8)} />
        <Line d="M78 71L92 70" w={3} />
      </Mirror>
      <Line d="M100 76L107 96H98" w={2.8} />
      <Line d="M92 108H108" w={3} />
      {look.face}
      {look.top}
    </svg>
  );
}
