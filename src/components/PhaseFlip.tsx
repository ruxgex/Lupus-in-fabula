import React, { useEffect } from 'react';
import { CardBack, Emblem } from '../art/emblems';
import { Proverb, type Tone } from './ui';

export interface PhaseCue {
  key: number;
  tone: Tone;
  emblem: 'luna' | 'sole' | 'rogo';
  title: string;
  proverb: string;
}

/** A ogni cambio di fase tutti i telefoni girano la stessa carta, nello stesso momento. */
export function PhaseFlip({ cue, onDone }: { cue: PhaseCue; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 2210);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="giro" data-tone={cue.tone} role="status" onClick={onDone}>
      <div className="gira">
        <div className="gira-dentro">
          <div className="carta carta-filetto gira-faccia grid h-full place-items-center p-6">
            <Emblem kind={cue.emblem} className="w-full" />
          </div>
          <div className="gira-dorso gira-faccia rounded-xl border-[6px] border-[var(--i-carta)]">
            <CardBack className="h-full w-full" />
          </div>
        </div>
      </div>
      <div className="giro-testo">
        <p className="titolo text-[4rem]">{cue.title}</p>
        <Proverb className="mt-3 text-xl">{cue.proverb}</Proverb>
      </div>
    </div>
  );
}
