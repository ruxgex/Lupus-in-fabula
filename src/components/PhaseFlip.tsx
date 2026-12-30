import React, { useEffect } from 'react';
import { Sprite } from '../art/sprites';
import { Proverb, type Scene } from './ui';

export interface PhaseCue {
  key: number;
  scene: Scene;
  title: string;
  proverb: string;
}

/** Lo stacco tra una fase e l'altra: buio, scena, titolo. Parte su tutti i telefoni insieme. */
export function PhaseFlip({ cue, onDone }: { cue: PhaseCue; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 2450);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="stacco" role="status" onClick={onDone}>
      <div className="stacco-scena relative">
        <Sprite name={`scena-${cue.scene}`} className="!w-full" />
        {cue.scene === 'rogo' && (
          <span className="absolute inset-x-0 -bottom-4 grid justify-center">
            <Sprite name="fuoco" scale={5} className="fiamma" />
          </span>
        )}
      </div>
      <div className="stacco-testo">
        <p className="titolo oro text-[4.5rem]">{cue.title}</p>
        <Proverb className="mt-3 text-2xl">{cue.proverb}</Proverb>
      </div>
    </div>
  );
}
