import React, { useEffect, useRef, useState } from 'react';
import { CardBack, SuitMark } from '../art/emblems';
import { RoleFigure } from '../art/figures';
import { ROLE_PROVERB, SUIT_OF } from '../game/lore';
import { ROLE_DEFINITIONS, type Faction, type RoleId } from '../game/roles';
import type { ClientGameView } from '../game/types';
import { fxCardFlip } from '../lib/feedback';
import { joinNames } from './ui';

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

/** La carta del ruolo: figura doppia, segno negli angoli, nome e proverbio nella fascia. */
export function RoleCard({ role, className = '' }: { role: RoleId; className?: string }) {
  const suit = SUIT_OF[role];
  return (
    <div className={`carta carta-filetto overflow-hidden p-3 ${className}`}>
      <SuitMark suit={suit} className="absolute top-4 left-4 w-[11%]" />
      <SuitMark suit={suit} className="absolute right-4 bottom-4 w-[11%] rotate-180" />
      <RoleFigure role={role} className="mx-auto block w-[74%]" />
      <div className="relative z-10 -mx-3 border-y-[3px] border-[var(--i-nero)] bg-[var(--carta)] px-4 py-2 text-center">
        <p className="titolo text-[2.25rem]">{ROLE_DEFINITIONS[role].name}</p>
        <p className="text-base leading-tight text-balance text-[var(--su-carta-2)] italic">«{ROLE_PROVERB[role]}»</p>
      </div>
      <RoleFigure role={role} className="mx-auto block w-[74%] rotate-180" />
    </div>
  );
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
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <RoleCard role={me.role} className="segreta-alzata w-[min(64vw,16rem,31dvh)]" />
      <div className="w-full space-y-2 text-center leading-snug">
        {/* Tutti hanno questa riga, anche chi ha solo dormito: la sua presenza non rivela niente. */}
        {showNight && (
          <div className="border-y-2 border-[var(--riga)] py-2 text-xl font-semibold">
            {last.length > 0 ? last.map((n) => <p key={n.id}>{n.message}</p>) : <p>Stanotte non hai scoperto nulla.</p>}
          </div>
        )}
        <p>
          <strong>{factionLine(me.faction)}</strong> {ROLE_DEFINITIONS[me.role].description}
        </p>
        {me.fellowWolves.length > 0 && (
          <p className="font-semibold">
            Con te: {joinNames(me.fellowWolves.map((w) => `${w.name} (${ROLE_DEFINITIONS[w.role].name})`))}.
          </p>
        )}
        {older.map((n) => (
          <p key={n.id} className="text-base text-[var(--su-campo-2)]">
            Notte {n.round}: {n.message}
          </p>
        ))}
      </div>
    </div>
  );
}

/**
 * Si guarda come si guarda una carta vera: alzandola quel tanto che basta. Finché
 * tieni premuto è scoperta, appena lasci torna giù. Da tastiera, con lettore di
 * schermo o con la preferenza "un tocco", apre e chiude come un normale bottone.
 */
export function SecretCard({
  game,
  big = false,
  onPeeked,
}: {
  game: ClientGameView;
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

  // Se il telefono si blocca o si cambia app, la carta si copre da sola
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

  const instruction = isTapToReveal() ? 'Tocca per guardarla' : 'Tieni premuto per guardarla';

  return (
    <>
      {big ? (
        <button
          type="button"
          data-testid="secret-card"
          className="block touch-none select-none [-webkit-touch-callout:none]"
          aria-expanded={Boolean(open)}
          {...handlers}
        >
          <span className="mx-auto block aspect-[5/8] w-[min(58vw,15rem,30dvh)] overflow-hidden rounded-xl border-[6px] border-[var(--i-carta)]">
            <CardBack className="h-full w-full" />
          </span>
          <span className="mt-4 block text-xl font-bold">{instruction}</span>
        </button>
      ) : (
        <button
          type="button"
          data-testid="secret-card"
          className="segreta-linguetta"
          aria-label={`La tua carta. ${instruction}`}
          aria-expanded={Boolean(open)}
          {...handlers}
        >
          <span className="segreta-dorso">
            <CardBack className="h-[9rem] w-full" />
          </span>
          <span className="absolute inset-x-1.5 top-3 rounded bg-[var(--dorso)] py-0.5 text-center text-[0.9375rem] leading-tight font-bold text-[#dbe1f8]">
            La tua carta
          </span>
          {hint && (
            <span
              role="status"
              className="absolute bottom-full left-0 mb-2 w-max rounded-md bg-[var(--su-campo)] px-3 py-2 text-base font-semibold text-[var(--campo)]"
            >
              Tieni premuto
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          className="segreta-velo"
          role="status"
          data-testid="secret-open"
          style={open === 'hold' ? { pointerEvents: 'none' } : undefined}
          onClick={() => setOpen(false)}
        >
          <SecretContents game={game} />
          {open === 'toggle' && <p className="mt-4 font-semibold underline underline-offset-4">Tocca per coprirla</p>}
        </div>
      )}
    </>
  );
}
