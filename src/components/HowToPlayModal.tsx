import React from 'react';
import { RoleArt, Sprite } from '../art/sprites';
import { ROLE_PROVERB, SUIT_ORDER, SUITS } from '../game/lore';
import { ROLE_DEFINITIONS, type RoleId } from '../game/roles';
import { Sheet } from './ui';

const STEPS: Array<[string, string, string]> = [
  ['lettera', 'Apri la lettera', 'Dentro c’è il tuo ruolo. Tieni premuto per leggerla, lascia per chiuderla. Non mostrarla a nessuno.'],
  ['lanterna', 'Scende la notte', 'In silenzio, tutti scelgono qualcuno sul telefono. Chi ha un potere lo usa, chi non ce l’ha indica un sospetto: da fuori il gesto è lo stesso.'],
  ['fumetto-esclama', 'Arriva il giorno', 'Si scopre chi non apre gli occhi. Poi si parla, si accusa, si mente. A voce.'],
  ['fuoco', 'Si vota il rogo', 'Chi riceve più voti esce dal gioco. In parità non esce nessuno. Poi torna la notte.'],
];

export function HowToPlayModal({ inPlay, onClose }: { inPlay?: Set<RoleId>; onClose: () => void }) {
  return (
    <Sheet title="Come si gioca" full onClose={onClose}>
      <p className="max-w-[36rem] text-[1.5rem] leading-tight">
        Tra voi si nascondono dei Lupi. Il villaggio vince se li elimina tutti. I Lupi vincono quando sono tanti quanti gli
        altri.
      </p>
      <ol className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {STEPS.map(([sprite, title, text]) => (
          <li key={title} className="flex gap-3">
            <span className="grid w-[4.75rem] shrink-0 justify-items-center self-start">
              <Sprite name={sprite} />
            </span>
            <div>
              <h3 className="oro text-[1.5rem] leading-tight">{title}</h3>
              <p className="text-[var(--su-campo-2)]">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="titolo oro mt-9 text-[2.75rem]">I venti personaggi</h3>
      {SUIT_ORDER.map((suit) => (
        <section key={suit} className="mt-5">
          <div className="flex items-center gap-3">
            <span className="grid w-12 shrink-0 justify-items-center">
              <Sprite name={`gruppo-${suit}`} />
            </span>
            <div>
              <h4 className="text-[1.75rem] leading-none">{SUITS[suit].name}</h4>
              <p className="leading-tight text-[var(--su-campo-2)]">{SUITS[suit].meaning}</p>
            </div>
          </div>
          <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {SUITS[suit].roles.map((id) => (
              <li key={id} className="flex items-start gap-3 border-t-3 border-[var(--riga)] py-3">
                <span className="casella grid size-[5.25rem] shrink-0 place-items-end justify-center overflow-hidden">
                  <RoleArt role={id} scale={2} />
                </span>
                <div className="min-w-0 leading-tight">
                  <h5 className="oro text-[1.5rem] leading-none">{ROLE_DEFINITIONS[id].name}</h5>
                  <p className="mt-0.5 text-[1.125rem] text-[var(--su-campo-2)]">«{ROLE_PROVERB[id]}»</p>
                  <p className="mt-1">{ROLE_DEFINITIONS[id].description}</p>
                  {inPlay?.has(id) && <p className="mt-1 text-[#a9d17c]">È in questa partita</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}
