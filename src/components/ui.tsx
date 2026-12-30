import React, { useEffect, useRef } from 'react';
import { Check, Menu, X } from 'lucide-react';
import { CardBack } from '../art/emblems';
import { VillagerFace } from '../art/villagers';
import type { PublicPlayer } from '../game/types';
import { fxSelect, fxTap } from '../lib/feedback';

export type Tone = 'tavolo' | 'notte' | 'giorno' | 'rogo';

/** Il gesto principale della schermata: uno solo, sempre pieno, sempre in basso. */
export function Button({ className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`bottone ${className}`} {...props} />;
}

/** `quiet`: quando il titolo vero è la notizia sotto (alba, verdetto). */
export function TopBar({ title, quiet = false, onMenu }: { title: string; quiet?: boolean; onMenu: () => void }) {
  return (
    <header className="flex items-start justify-between gap-3">
      <h1 className={quiet ? 'pt-2.5 text-xl font-bold' : 'titolo text-[3.25rem]'}>{title}</h1>
      <button
        type="button"
        onClick={() => {
          fxTap();
          onMenu();
        }}
        aria-label="Menu"
        className="-mr-2 grid size-12 shrink-0 place-items-center"
      >
        <Menu className="size-7" strokeWidth={2.4} />
      </button>
    </header>
  );
}

export function Proverb({ children, className = '' }: { children: string; className?: string }) {
  return <p className={`proverbio ${className}`}>«{children}»</p>;
}

/** Finestra basata su <dialog>: focus, Esc e sfondo inerte li gestisce il browser. */
export function Sheet({
  title,
  tone = 'tavolo',
  full = false,
  onClose,
  children,
}: {
  title: string;
  tone?: Tone;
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
      data-tone={tone}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`foglio ${full ? 'foglio-intero' : ''}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 className="titolo text-[2.5rem]">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Chiudi" className="-mt-1 -mr-2 grid size-12 shrink-0 place-items-center">
          <X className="size-7" strokeWidth={2.4} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function ConfirmSheet({
  title,
  body,
  confirmLabel,
  cancelLabel = 'No, torna indietro',
  tone,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: Tone;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={title} tone={tone} onClose={onClose}>
      <p className="mb-5">{body}</p>
      <div className="grid gap-3">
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

/** Una carta-giocatore. Viva: a faccia in su. Fuori dal gioco: girata. */
export function Seat({
  player,
  meId,
  covered = !player.alive,
  note,
  children,
}: {
  player: PublicPlayer;
  meId: string;
  covered?: boolean;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="gira h-full">
      <div className="gira-dentro" data-coperta={covered}>
        <div className="posto-faccia gira-faccia" aria-hidden={covered || undefined}>
          <VillagerFace index={player.avatarIndex} className="posto-volto" />
          <span className="posto-nome">{player.name}</span>
          <span className="posto-nota">{note ?? (player.id === meId ? 'tu' : null)}</span>
          {children}
        </div>
        <div className="gira-dorso gira-faccia grid place-items-center" aria-hidden={!covered || undefined}>
          <CardBack awake={false} className="absolute inset-0 h-full w-full" />
          <span className="posto-nome relative mx-1 bg-[var(--dorso)] px-1 py-1 text-center text-[#dbe1f8]">
            {player.name}
            <span className="sr-only">, fuori dal gioco</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/** Il villaggio come griglia di carte, di sola lettura. */
export function Village({
  players,
  meId,
  coveredIds,
  noteFor,
}: {
  players: PublicPlayer[];
  meId: string;
  coveredIds?: Set<string>;
  noteFor?: (p: PublicPlayer) => React.ReactNode;
}) {
  return (
    <ul className="posti">
      {players.map((p) => (
        <li key={p.id} className="posto">
          <Seat player={p} meId={meId} covered={coveredIds?.has(p.id)} note={noteFor?.(p)} />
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
          <span className="posto-segno" aria-hidden="true">
            <Check className="size-5" strokeWidth={3.5} />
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
