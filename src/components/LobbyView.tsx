import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Minus, Plus, Share2, X } from 'lucide-react';
import { RoleFigure } from '../art/figures';
import { SuitMark } from '../art/emblems';
import { PROVERB, SUIT_ORDER, SUITS } from '../game/lore';
import { ROLE_DEFINITIONS, type PresetMode, type RoleId } from '../game/roles';
import type { ClientGameView, PublicPlayer } from '../game/types';
import { fxConfirm, fxCopy, fxSelect, fxTap } from '../lib/feedback';
import { Button, ConfirmSheet, Proverb, Seat, Sheet, TopBar } from './ui';

interface LobbyViewProps {
  game: ClientGameView;
  onStartGame: () => void;
  onSetPreset: (preset: PresetMode) => void;
  onSetCustomDeck: (deck: RoleId[]) => void;
  onKickPlayer: (playerId: string) => void;
  onOpenMenu: () => void;
}

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 15;

const PRESETS: Array<{ id: PresetMode; label: string; hint: string }> = [
  { id: 'classic', label: 'Classico', hint: 'Lupi, Veggente, Guardia. Per chi comincia.' },
  { id: 'mistero', label: 'Mistero', hint: 'Più indizi e più bugie da incrociare.' },
  { id: 'caos', label: 'Oscuro', hint: 'Vampiro e Sosia: chi era con te può cambiare.' },
];

function countRoles(deck: RoleId[]): Array<[RoleId, number]> {
  const counts = new Map<RoleId, number>();
  for (const id of deck) counts.set(id, (counts.get(id) ?? 0) + 1);
  return SUIT_ORDER.flatMap((s) => SUITS[s].roles)
    .filter((id) => counts.has(id))
    .map((id) => [id, counts.get(id)!]);
}

const persone = (n: number) => (n === 1 ? '1 persona' : `${n} persone`);
const carte = (n: number) => (n === 1 ? '1 carta' : `${n} carte`);

function DeckSheet({
  game,
  onSetPreset,
  onSetCustomDeck,
  onClose,
}: Pick<LobbyViewProps, 'game' | 'onSetPreset' | 'onSetCustomDeck'> & { onClose: () => void }) {
  const [draft, setDraft] = useState<RoleId[]>(game.activeDeck);

  // Il mazzo arriva nuovo a ogni messaggio del server: la bozza si riallinea solo
  // se è cambiato davvero, non perché qualcuno si è seduto o riconnesso.
  const serverDeck = game.activeDeck.join();
  useEffect(() => {
    setDraft(serverDeck.split(',') as RoleId[]);
  }, [serverDeck]);

  const target = Math.max(MIN_PLAYERS, game.players.length);
  const diff = target - draft.length;
  const hasWolf = draft.some((id) => ROLE_DEFINITIONS[id].faction === 'wolves');

  const adjust = (id: RoleId, delta: 1 | -1) => {
    fxSelect();
    const next = [...draft];
    if (delta > 0) next.push(id);
    else next.splice(next.lastIndexOf(id), 1);
    setDraft(next);
    if (next.length === game.players.length && next.length >= MIN_PLAYERS && next.some((r) => ROLE_DEFINITIONS[r].faction === 'wolves')) {
      onSetCustomDeck(next);
    }
  };

  const status =
    diff > 0
      ? `Aggiungi ${carte(diff)}`
      : diff < 0
        ? `Togli ${carte(-diff)}`
        : !hasWolf
          ? 'Serve almeno una carta Zanne'
          : game.players.length < MIN_PLAYERS
            ? 'Potrai cambiarlo quando sarete in 4'
            : 'Il mazzo è a posto';

  return (
    <Sheet title="Il mazzo" onClose={onClose}>
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-bold">Parti da un mazzo pronto</legend>
        {PRESETS.map((p) => (
          <label
            key={p.id}
            className="flex min-h-14 items-center gap-3 rounded-lg border-2 border-[var(--riga)] px-3 py-2 has-checked:border-[var(--i-oro)] has-focus-visible:outline-3"
          >
            <input
              type="radio"
              name="preset"
              className="size-6 shrink-0 accent-[var(--i-oro)]"
              checked={game.preset === p.id}
              onChange={() => {
                fxSelect();
                onSetPreset(p.id);
              }}
            />
            <span className="leading-tight">
              <strong className="block text-xl">{p.label}</strong>
              <span className="text-[var(--su-campo-2)]">{p.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="sticky -top-5 z-10 -mx-5 mt-6 flex items-baseline justify-between gap-3 border-y-2 border-[var(--riga)] bg-[var(--campo)] px-5 py-2.5">
        <strong className="text-xl">
          {draft.length} carte su {target}
        </strong>
        <span role="status" className={diff === 0 && hasWolf ? 'text-[var(--su-campo-2)]' : 'font-bold text-[var(--i-oro)]'}>
          {status}
        </span>
      </div>

      {SUIT_ORDER.map((suit) => (
        <section key={suit} className="mt-4">
          <h3 className="flex items-center gap-2 text-xl font-bold">
            <span className="carta grid size-8 place-items-center rounded-md">
              <SuitMark suit={suit} className="w-5" />
            </span>
            {SUITS[suit].name}
          </h3>
          <ul>
            {SUITS[suit].roles.map((id) => {
              const qty = draft.filter((r) => r === id).length;
              const def = ROLE_DEFINITIONS[id];
              return (
                <li key={id} className="flex items-center gap-3 border-b border-[var(--riga)] py-2">
                  <span className="carta shrink-0 rounded-md p-0.5">
                    <RoleFigure role={id} className="w-12" />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight font-semibold">{def.name}</span>
                  <button
                    type="button"
                    aria-label={`Togli ${def.name}`}
                    disabled={qty === 0}
                    onClick={() => adjust(id, -1)}
                    className="grid size-11 place-items-center rounded-md border-2 border-current disabled:opacity-30"
                  >
                    <Minus className="size-5" strokeWidth={3} />
                  </button>
                  <span className="w-5 text-center text-xl font-bold">{qty}</span>
                  <button
                    type="button"
                    aria-label={`Aggiungi ${def.name}`}
                    disabled={qty >= def.maxCopies}
                    onClick={() => adjust(id, 1)}
                    className="grid size-11 place-items-center rounded-md border-2 border-current disabled:opacity-30"
                  >
                    <Plus className="size-5" strokeWidth={3} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}

export function LobbyView({ game, onStartGame, onSetPreset, onSetCustomDeck, onKickPlayer, onOpenMenu }: LobbyViewProps) {
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [editingDeck, setEditingDeck] = useState(false);
  const [kicking, setKicking] = useState<PublicPlayer | null>(null);

  const { players, me } = game;
  const shareUrl = `${window.location.origin}/?room=${game.roomCode}`;
  const missing = Math.max(0, MIN_PLAYERS - players.length);
  const host = players.find((p) => p.isHost);
  const deck = useMemo(() => countRoles(game.activeDeck), [game.activeDeck]);

  useEffect(() => {
    QRCode.toString(shareUrl, { type: 'svg', margin: 0, color: { dark: '#17131a', light: '#0000' } })
      .then((svg) => setQr(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`))
      .catch(() => {});
  }, [shareUrl]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async (what: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(what === 'code' ? game.roomCode : shareUrl);
      fxCopy();
      setCopied(what);
    } catch {
      fxTap();
    }
  };

  const share = async () => {
    if (!navigator.share) return copy('link');
    fxTap();
    try {
      await navigator.share({ title: 'Lupus in Fabula', text: `Siediti al tavolo ${game.roomCode}`, url: shareUrl });
    } catch (err) {
      // Chiudere il pannello di condivisione è una scelta, non un errore
      if (!(err instanceof DOMException && err.name === 'AbortError')) await copy('link');
    }
  };

  return (
    <main className="schermata lg:max-w-5xl">
      <TopBar title="Il tavolo" onMenu={onOpenMenu} />

      <div className="mt-4 grid items-start gap-7 pb-7 lg:grid-cols-[23rem_1fr] lg:gap-12">
        <section aria-label="Invita al tavolo" className="carta flex items-center gap-4 p-4 lg:flex-col lg:items-stretch lg:p-7">
          {qr ? (
            <img src={qr} alt="Codice QR per sedersi al tavolo" className="size-36 shrink-0 lg:size-full" />
          ) : (
            <div className="size-36 shrink-0 lg:aspect-square lg:size-full" />
          )}
          <div className="min-w-0 flex-1">
            <p className="leading-tight text-[var(--su-carta-2)]">Inquadra, oppure entra col codice</p>
            <button
              type="button"
              onClick={() => copy('code')}
              aria-label={`Copia il codice ${game.roomCode}`}
              className="mt-1 flex min-h-11 items-center gap-2"
            >
              <span data-testid="room-code" className="text-[1.75rem] leading-none font-bold tracking-[0.07em] lg:text-5xl">
                {game.roomCode}
              </span>
              {copied === 'code' ? <Check className="size-5 shrink-0" strokeWidth={3} /> : <Copy className="size-5 shrink-0" strokeWidth={2.4} />}
            </button>
            <button type="button" onClick={share} className="bottone-testo">
              <Share2 className="size-5" strokeWidth={2.4} />
              <span role="status">{copied === 'link' ? 'Link copiato' : copied === 'code' ? 'Codice copiato' : 'Manda il link'}</span>
            </button>
          </div>
        </section>

        <div className="grid gap-7">
          <section>
            <h2 className="mb-3 text-2xl font-bold">
              {players.length === 1 ? 'Per ora ci sei tu' : `Siete in ${players.length}`}
            </h2>
            <ul className="posti lg:grid-cols-5" data-testid="lobby-player-list">
              {players.map((p) => (
                <li key={p.id} className="posto">
                  <Seat player={p} meId={me.id} note={p.isHost ? (p.id === me.id ? 'tu, conduci' : 'conduce') : undefined} />
                  {me.isHost && !p.isHost && (
                    <button
                      type="button"
                      onClick={() => {
                        fxTap();
                        setKicking(p);
                      }}
                      aria-label={`Togli ${p.name} dal tavolo`}
                      className="absolute top-0 right-0 grid size-11 place-items-start justify-items-end p-1.5 text-[var(--su-carta-2)]"
                    >
                      <X className="size-5" strokeWidth={2.6} />
                    </button>
                  )}
                </li>
              ))}
              {Array.from({ length: missing }, (_, i) => (
                <li
                  key={`vuoto-${i}`}
                  className="grid min-h-28 place-items-center rounded-[9px] border-2 border-dashed border-[var(--riga)] text-center leading-tight text-[var(--su-campo-2)]"
                >
                  posto
                  <br />
                  libero
                </li>
              ))}
            </ul>
            {missing > 0 && <Proverb className="mt-4">{PROVERB.lobbyWaiting}</Proverb>}
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">Nel mazzo</h2>
              {me.isHost && (
                <button
                  type="button"
                  className="bottone-testo"
                  onClick={() => {
                    fxTap();
                    setEditingDeck(true);
                  }}
                >
                  Cambia
                </button>
              )}
            </div>
            <ul className="grid grid-cols-4 gap-2 lg:grid-cols-7">
              {deck.map(([id, qty]) => (
                <li key={id} className="text-center">
                  <span className="carta relative block rounded-lg px-1.5 pt-1.5">
                    <RoleFigure role={id} className="block w-full" />
                  </span>
                  <span className="mt-1 block text-base leading-tight">
                    {ROLE_DEFINITIONS[id].name}
                    {qty > 1 && <strong> ×{qty}</strong>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="banco">
        {me.isHost ? (
          <Button
            className="flex-1"
            disabled={missing > 0 || players.length > MAX_PLAYERS}
            onClick={() => {
              fxConfirm();
              onStartGame();
            }}
          >
            {missing > 0 ? `${missing === 1 ? 'Manca' : 'Mancano'} ancora ${persone(missing)}` : 'Dai le carte'}
          </Button>
        ) : (
          <p className="flex min-h-14 flex-1 items-center justify-center text-center leading-tight" role="status">
            {missing > 0
              ? `${missing === 1 ? 'Manca' : 'Mancano'} ancora ${persone(missing)}.`
              : `Quando ${host?.name ?? 'chi conduce'} dà le carte, si comincia.`}
          </p>
        )}
      </div>

      {editingDeck && (
        <DeckSheet game={game} onSetPreset={onSetPreset} onSetCustomDeck={onSetCustomDeck} onClose={() => setEditingDeck(false)} />
      )}
      {kicking && (
        <ConfirmSheet
          title={`Togliere ${kicking.name}?`}
          body="Dovrà rientrare col codice se vuole giocare."
          confirmLabel={`Sì, togli ${kicking.name}`}
          onConfirm={() => onKickPlayer(kicking.id)}
          onClose={() => setKicking(null)}
        />
      )}
    </main>
  );
}
