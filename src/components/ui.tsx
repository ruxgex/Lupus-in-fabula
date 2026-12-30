import React, { useEffect, useRef, useState } from 'react';
import { Ic, PlayerArt, Sprite } from '../art/sprites';
import type { PublicPlayer } from '../game/types';
import { fxSelect, fxTap } from '../lib/feedback';

export type Tone = 'tavolo' | 'notte' | 'giorno' | 'rogo';
export type Scene = 'portone' | 'notte' | 'giorno' | 'rogo' | 'lupo';

/** Il gesto principale della schermata: uno solo, rosso, sempre in basso. */
export function Button({ className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`bottone ${className}`} {...props} />;
}

/** La scena in testa a ogni schermata: dice a colpo d'occhio in che momento siamo. */
export function Stage({
  scene,
  title,
  onMenu,
  className = '',
  children,
}: {
  scene: Scene;
  title: string;
  onMenu: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className={`scena ${className}`}>
      <Sprite name={`scena-${scene}`} className="scena-fondo" />
      {children}
      <div className="scena-testa">
        <h1 className="titolo rilievo text-[clamp(2.375rem,11.8vw,3rem)]">{title}</h1>
        <button
          type="button"
          className="bottone-vuoto bottone-quadro"
          aria-label="Menu"
          onClick={() => {
            fxTap();
            onMenu();
          }}
        >
          <Ic name="menu" />
        </button>
      </div>
    </header>
  );
}

const stillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Testo che si scrive da solo. Lo spazio è già tutto occupato: niente salti, e un tocco lo completa. */
export function Typed({ text, testId }: { text: string; testId?: string }) {
  const [n, setN] = useState(() => (stillness() ? text.length : 0));

  useEffect(() => {
    if (stillness()) return setN(text.length);
    setN(0);
    const t = window.setInterval(() => setN((v) => v + 1), 24);
    const stop = window.setTimeout(() => clearInterval(t), 24 * (text.length + 2));
    return () => {
      clearInterval(t);
      clearTimeout(stop);
    };
  }, [text]);

  return (
    <span onClick={() => setN(text.length)}>
      <span className="sr-only" data-testid={testId}>
        {text}
      </span>
      <span aria-hidden="true">
        {text.slice(0, n)}
        <span className="invisible">{text.slice(n)}</span>
      </span>
    </span>
  );
}

/** La finestra di dialogo: la voce del narratore che al tavolo non c'è. */
export function Dialogue({ text, testId, children }: { text: string; testId?: string; children?: React.ReactNode }) {
  return (
    <div className="finestra dialogo" aria-live="polite">
      <p>
        <Typed text={text} testId={testId} />
      </p>
      {children && <div className="mt-1.5 text-[1.25rem] leading-tight text-[var(--su-campo-2)]">{children}</div>}
    </div>
  );
}

export function Proverb({ children, className = '' }: { children: string; className?: string }) {
  return <p className={`proverbio ${className}`}>«{children}»</p>;
}

/** Finestra basata su <dialog>: focus, Esc e sfondo inerte li gestisce il browser. */
export function Sheet({
  title,
  full = false,
  onClose,
  children,
}: {
  title: string;
  full?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`foglio ${full ? 'foglio-intero' : ''}`}
    >
      <div className="finestra">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="titolo oro pt-1 text-[2.75rem]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Chiudi" className="bottone-vuoto bottone-quadro">
            <Ic name="x" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmSheet({
  title,
  body,
  confirmLabel,
  cancelLabel = 'No, torna indietro',
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="mb-4">{body}</p>
      <div className="grid gap-2">
        <button type="button" className="bottone-vuoto" onClick={onClose}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className="bottone-testo justify-center"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}

export type Emote = 'si' | 'no' | 'dubbio' | 'esclama';

/** Un giocatore: il suo stemma se è in gioco, una lapide se non lo è più. */
export function Seat({
  player,
  meId,
  covered = !player.alive,
  note,
  emote,
}: {
  player: PublicPlayer;
  meId: string;
  covered?: boolean;
  note?: React.ReactNode;
  emote?: Emote;
}) {
  // Il colpo si vede solo se cade mentre guardi, non riaprendo la schermata
  const first = useRef(covered);
  return (
    <div className={`posto-faccia ${covered ? 'posto-morto' : ''}`}>
      <span className={`posto-volto ${covered && !first.current ? 'colpo' : ''}`}>
        {covered ? <Sprite name="lapide" scale="var(--volto)" /> : <PlayerArt index={player.avatarIndex} scale="var(--volto)" />}
      </span>
      <span className="posto-nome">{player.name}</span>
      <span className="posto-nota">{covered ? 'fuori' : (note ?? (player.id === meId ? 'tu' : null))}</span>
      {emote && !covered && (
        <span className="posto-emote" key={emote}>
          <Sprite name={`fumetto-${emote}`} scale={2} />
        </span>
      )}
    </div>
  );
}

/** Il villaggio come griglia, di sola lettura. */
export function Village({
  players,
  meId,
  coveredIds,
  noteFor,
  emoteFor,
}: {
  players: PublicPlayer[];
  meId: string;
  coveredIds?: Set<string>;
  noteFor?: (p: PublicPlayer) => React.ReactNode;
  emoteFor?: (p: PublicPlayer) => Emote | undefined;
}) {
  return (
    <ul className="posti">
      {players.map((p) => (
        <li key={p.id} className="posto">
          <Seat player={p} meId={meId} covered={coveredIds?.has(p.id)} note={noteFor?.(p)} emote={emoteFor?.(p)} />
        </li>
      ))}
    </ul>
  );
}

export interface Choice {
  id: string;
  content: React.ReactNode;
  disabled?: boolean;
}

/**
 * Scelta singola in griglia. Notte, voto e kamikaze usano questa stessa forma:
 * visto da un metro, ogni telefono sta facendo la stessa cosa.
 */
export function ChoiceGrid({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: Choice[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="posti">
      <legend className="sr-only">{label}</legend>
      {choices.map((c) => (
        <label key={c.id} className="posto">
          <input
            type="radio"
            name="scelta"
            value={c.id}
            checked={value === c.id}
            disabled={c.disabled}
            onChange={() => {
              fxSelect();
              onChange(c.id);
            }}
          />
          {c.content}
          <span className="posto-manina">
            <Sprite name="cursore" scale={2} />
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function joinNames(names: string[]): string {
  if (names.length < 2) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}
