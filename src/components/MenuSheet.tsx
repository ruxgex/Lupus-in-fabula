import React, { useState } from 'react';
import type { ClientGameView } from '../game/types';
import { fxTap, isHapticsEnabled, isSoundEnabled, setHapticsEnabled, setSoundEnabled } from '../lib/feedback';
import { isTapToReveal, setTapToReveal } from './SecretCard';
import { Sheet } from './ui';

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-14 items-center justify-between gap-4 border-b-3 border-[var(--riga)] py-2">
      <span className="leading-tight">
        <strong className="block text-[1.375rem]">{label}</strong>
        {hint && <span className="text-[var(--su-campo-2)]">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="interruttore"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

const SKIP_LABEL: Partial<Record<ClientGameView['phase'], string>> = {
  ROLE_REVEAL: 'Fai scendere la notte adesso',
  NIGHT: 'Chiudi la notte adesso',
  VOTING: 'Chiudi il voto adesso',
};

export function MenuSheet({
  game,
  onOpenRules,
  onAdvance,
  onLeave,
  onClose,
}: {
  game: ClientGameView;
  onOpenRules: () => void;
  onAdvance: () => void;
  onLeave: () => void;
  onClose: () => void;
}) {
  const [sound, setSound] = useState(isSoundEnabled);
  const [haptics, setHaptics] = useState(isHapticsEnabled);
  const [tap, setTap] = useState(isTapToReveal);
  const [leaving, setLeaving] = useState(false);

  const playing = game.phase !== 'LOBBY' && game.phase !== 'GAME_OVER';
  const skip = game.me.isHost ? SKIP_LABEL[game.phase] : undefined;

  if (leaving) {
    return (
      <Sheet title="Lasci la partita?" onClose={onClose}>
        <p className="mb-5">
          {!playing
            ? 'Potrai rientrare col codice finché la partita non comincia.'
            : game.me.isHost
              ? 'Conduci tu: se esci, gli altri non possono più andare avanti. E a partita iniziata non si rientra.'
              : 'A partita iniziata non si rientra, e gli altri dovranno giocare senza di te.'}
        </p>
        <div className="grid gap-2">
          <button type="button" className="bottone-vuoto" onClick={onClose}>
            Resto
          </button>
          <button type="button" className="bottone-testo justify-center" onClick={onLeave}>
            Sì, lascio la partita
          </button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title="Menu" onClose={onClose}>
      <p className="mb-3 text-[var(--su-campo-2)]">
        Codice della partita: <span className="text-[1.625rem] tracking-[0.04em] text-[var(--crema)]">{game.roomCode}</span>
      </p>
      <div className="grid gap-2">
        <button type="button" className="bottone-vuoto" onClick={onOpenRules}>
          Come si gioca
        </button>
        {skip && (
          <button
            type="button"
            className="bottone-vuoto"
            onClick={() => {
              onAdvance();
              onClose();
            }}
          >
            {skip} ({game.progress.readyCount} su {game.progress.totalCount})
          </button>
        )}
      </div>
      <div className="mt-4">
        <Toggle
          label="Suoni"
          hint="Di notte i tocchi sono sempre muti"
          on={sound}
          onChange={(on) => {
            setSoundEnabled(on);
            setSound(on);
            fxTap();
          }}
        />
        <Toggle
          label="Vibrazione"
          on={haptics}
          onChange={(on) => {
            setHapticsEnabled(on);
            setHaptics(on);
            fxTap();
          }}
        />
        <Toggle
          label="Apri la lettera con un tocco"
          hint="Se tenere premuto ti è scomodo"
          on={tap}
          onChange={(on) => {
            setTapToReveal(on);
            setTap(on);
          }}
        />
      </div>
      <button type="button" className="bottone-testo mt-3" onClick={() => setLeaving(true)}>
        Lascia la partita
      </button>
    </Sheet>
  );
}
