import React from 'react';
import { RoleFigure } from '../art/figures';
import { SuitMark } from '../art/emblems';
import { ROLE_PROVERB, SUIT_ORDER, SUITS } from '../game/lore';
import { ROLE_DEFINITIONS, type RoleId } from '../game/roles';
import { Sheet } from './ui';

const STEPS: Array<[string, string]> = [
  ['Guarda la tua carta', 'Tieni premuto per alzarla, lascia per coprirla. Non mostrarla a nessuno.'],
  ['Scende la notte', 'In silenzio, tutti scelgono qualcuno sul telefono. Chi ha un potere lo usa, chi non ce l’ha indica un sospetto: da fuori il gesto è lo stesso.'],
  ['Arriva il giorno', 'Si scopre chi non apre gli occhi. Poi si parla, si accusa, si mente. A voce.'],
  ['Si vota il rogo', 'Chi riceve più voti esce dal gioco. In parità non esce nessuno. Poi torna la notte.'],
];

export function HowToPlayModal({ inPlay, onClose }: { inPlay?: Set<RoleId>; onClose: () => void }) {
  return (
    <Sheet title="Come si gioca" full onClose={onClose}>
      <p className="max-w-[34rem] text-xl">
        Tra voi si nascondono dei Lupi. Il villaggio vince se li elimina tutti. I Lupi vincono quando sono tanti quanti gli
        altri.
      </p>
      <ol className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-4">
            <span className="titolo w-8 shrink-0 text-[2.75rem] text-[var(--i-oro)]" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="text-[var(--su-campo-2)]">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="titolo mt-10 text-[2.5rem]">Le venti carte</h3>
      {SUIT_ORDER.map((suit) => (
        <section key={suit} className="mt-5">
          <div className="flex items-center gap-3">
            <span className="carta grid size-12 shrink-0 place-items-center rounded-lg">
              <SuitMark suit={suit} className="w-7" />
            </span>
            <div>
              <h4 className="text-2xl leading-tight font-bold">{SUITS[suit].name}</h4>
              <p className="leading-tight text-[var(--su-campo-2)]">{SUITS[suit].meaning}</p>
            </div>
          </div>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {SUITS[suit].roles.map((id) => (
              <li key={id} className="carta flex items-start gap-3 p-3">
                <RoleFigure role={id} className="w-[5.5rem] shrink-0" />
                <div className="min-w-0">
                  <h5 className="text-xl leading-tight font-bold">{ROLE_DEFINITIONS[id].name}</h5>
                  <p className="text-base leading-snug text-[var(--su-carta-2)] italic">«{ROLE_PROVERB[id]}»</p>
                  <p className="mt-1 text-[1.0625rem] leading-snug">{ROLE_DEFINITIONS[id].description}</p>
                  {inPlay?.has(id) && <p className="mt-1 text-base font-bold text-[#17694b]">In questo mazzo</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}
