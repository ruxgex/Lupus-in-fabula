import React, { useEffect, useRef, useState } from 'react';
import { RoleArt, Sprite } from '../art/sprites';
import { ROLE_PROVERB } from '../game/lore';
import { ROLE_DEFINITIONS, type Faction } from '../game/roles';
import type { ClientGameView } from '../game/types';
import { fxCardFlip } from '../lib/feedback';
import { joinNames, type Tone } from './ui';

const TAP_KEY = 'lupus_card_tap';

export function isTapToReveal(): boolean {
  try {
    return localStorage.getItem(TAP_KEY) === 'on';
  } catch {
    return false;
  }
}

export function setTapToReveal(on: boolean): void {
  try {
    localStorage.setItem(TAP_KEY, on ? 'on' : 'off');
  } catch {
    // Vale solo per questa visita
  }
}

export function factionLine(faction: Faction | null): string {
  return faction === 'wolves' ? 'Anima nera. Stai coi Lupi.' : 'Anima bianca. Stai col villaggio.';
}

function SecretContents({ game }: { game: ClientGameView }) {
  const { me } = game;
  if (!me.role) return null;
  const last = me.privateNotices.filter((n) => n.round === game.round);
  const older = me.privateNotices.filter((n) => n.round !== game.round);
  const showNight = game.phase !== 'ROLE_REVEAL' && game.phase !== 'NIGHT';

  return (
    <div className="lettera-aperta carta w-full max-w-sm text-left">
      <div className="grid justify-items-center text-center">
        <span className="casella notturno grid h-[9.5rem] w-[11rem] place-items-end justify-center">
          <RoleArt role={me.role} scale={4} />
        </span>
        <h2 className="titolo mt-3 text-[3rem]">{ROLE_DEFINITIONS[me.role].name}</h2>
        <p className="mt-1 leading-tight text-balance text-[var(--su-carta-2)]">«{ROLE_PROVERB[me.role]}»</p>
      </div>
      <div className="mt-3 space-y-2.5 leading-tight">
        {/* Tutti hanno questa riga, anche chi ha solo dormito: la sua presenza non rivela niente. */}
        {showNight && (
          <div className="border-y-3 border-[var(--riga)] py-2 text-[1.5rem]">
            {last.length > 0 ? last.map((n) => <p key={n.id}>{n.message}</p>) : <p>Stanotte non hai scoperto nulla.</p>}
          </div>
        )}
        <p className="flex items-center gap-3">
          <Sprite name={me.faction === 'wolves' ? 'stendardo-lupi' : 'stendardo-villaggio'} scale={1.5} className="notturno shrink-0" />
          <span>{factionLine(me.faction)}</span>
        </p>
        <p>{ROLE_DEFINITIONS[me.role].description}</p>
        {me.fellowWolves.length > 0 && (
          <p>Con te: {joinNames(me.fellowWolves.map((w) => `${w.name} (${ROLE_DEFINITIONS[w.role].name})`))}.</p>
        )}
        {older.map((n) => (
          <p key={n.id} className="text-[1.125rem] text-[var(--su-carta-2)]">
            Notte {n.round}: {n.message}
          </p>
        ))}
      </div>
    </div>
  );
}

/**
 * Il ruolo è una lettera sigillata, da sbirciare con la mano davanti. Finché tieni
 * premuto è aperta, appena lasci si richiude. Da tastiera, con lettore di
 * schermo o con la preferenza "un tocco", apre e chiude come un normale bottone.
 */
export function SecretCard({
  game,
  tone,
  big = false,
  onPeeked,
}: {
  game: ClientGameView;
  tone: Tone;
  big?: boolean;
  onPeeked?: () => void;
}) {
  const [open, setOpen] = useState<false | 'hold' | 'toggle'>(false);
  const [hint, setHint] = useState(false);
  const pressedAt = useRef(0);
  const hintTimer = useRef(0);

  const show = (mode: 'hold' | 'toggle') => {
    fxCardFlip();
    setHint(false);
    setOpen(mode);
    onPeeked?.();
  };

  useEffect(() => () => clearTimeout(hintTimer.current), []);

  // Se il telefono si blocca o si cambia app, la lettera si chiude da sola
  useEffect(() => {
    if (!open) return;
    const hide = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide();
    window.addEventListener('blur', hide);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', hide);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [open]);

  const release = () => {
    if (open !== 'hold') return;
    setOpen(false);
    if (Date.now() - pressedAt.current < 280) {
      setHint(true);
      clearTimeout(hintTimer.current);
      hintTimer.current = window.setTimeout(() => setHint(false), 2200);
    }
  };

  const handlers: React.ButtonHTMLAttributes<HTMLButtonElement> = {
    onPointerDown: (e) => {
      if (isTapToReveal() || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pressedAt.current = Date.now();
      show('hold');
    },
    onPointerUp: release,
    onPointerCancel: release,
    onContextMenu: (e) => e.preventDefault(),
    onClick: (e) => {
      // detail 0 = tastiera o tecnologia assistiva
      if (isTapToReveal() || e.detail === 0) {
        if (open) setOpen(false);
        else show('toggle');
      }
    },
  };

  const instruction = isTapToReveal() ? 'Tocca per aprirla' : 'Tieni premuto per aprirla';

  return (
    <>
      {big ? (
        <button type="button" data-testid="secret-card" className="lettera-tasto" aria-expanded={Boolean(open)} {...handlers}>
          <Sprite name="lettera" scale={8} />
          <span className="mt-5 text-[1.625rem]">{instruction}</span>
        </button>
      ) : (
        <button
          type="button"
          data-testid="secret-card"
          className="lettera-tasto relative"
          aria-label={`Il tuo ruolo. ${instruction}`}
          aria-expanded={Boolean(open)}
          {...handlers}
        >
          <Sprite name="lettera" scale={2.5} />
          Il tuo ruolo
          {hint && (
            <span role="status" className="finestra absolute bottom-full left-0 mb-2 w-max text-[1.25rem]">
              Tieni premuto
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          className="lettera-velo"
          data-tone={tone}
          role="status"
          data-testid="secret-open"
          style={open === 'hold' ? { pointerEvents: 'none' } : undefined}
          onClick={() => setOpen(false)}
        >
          <SecretContents game={game} />
          {open === 'toggle' && <p className="oro mt-4">Tocca per chiuderla</p>}
        </div>
      )}
    </>
  );
}
