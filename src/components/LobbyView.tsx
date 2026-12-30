import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Ic, RoleArt, Sprite } from '../art/sprites';
import { SUIT_ORDER, SUITS } from '../game/lore';
import { ROLE_DEFINITIONS, type PresetMode, type RoleId } from '../game/roles';
import type { ClientGameView, PublicPlayer } from '../game/types';
import { fxConfirm, fxCopy, fxSelect, fxTap } from '../lib/feedback';
import { Button, ConfirmSheet, Dialogue, Seat, Sheet, Stage } from './ui';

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
const personaggi = (n: number) => (n === 1 ? '1 personaggio' : `${n} personaggi`);

function DeckSheet({
  game,
  onSetPreset,
  onSetCustomDeck,
  onClose,
}: Pick<LobbyViewProps, 'game' | 'onSetPreset' | 'onSetCustomDeck'> & { onClose: () => void }) {
  const [draft, setDraft] = useState<RoleId[]>(game.activeDeck);

  // L'elenco arriva nuovo a ogni messaggio del server: la bozza si riallinea solo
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
      ? `Aggiungi ${personaggi(diff)}`
      : diff < 0
        ? `Togli ${personaggi(-diff)}`
        : !hasWolf
          ? 'Serve almeno un Predatore'
          : game.players.length < MIN_PLAYERS
            ? 'Potrai cambiarli quando sarete in 4'
            : 'Ci siamo';

  return (
    <Sheet title="I personaggi" onClose={onClose}>
      <fieldset className="grid gap-2">
        <legend className="mb-2">Parti da un gruppo pronto</legend>
        {PRESETS.map((p) => (
          <label
            key={p.id}
            className="flex min-h-14 items-center gap-4 border-b-3 border-[var(--riga)] py-2 pl-1"
          >
            <input
              type="radio"
              name="preset"
              className="pallino"
              checked={game.preset === p.id}
              onChange={() => {
                fxSelect();
                onSetPreset(p.id);
              }}
            />
            <span className="leading-tight">
              <strong className="block text-[1.5rem]">{p.label}</strong>
              <span className="text-[var(--su-campo-2)]">{p.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="sticky top-0 z-10 mt-5 flex items-baseline justify-between gap-3 bg-[var(--blu)] py-2.5 leading-tight">
        <strong className="shrink-0 text-[1.5rem]">
          {draft.length} su {target}
        </strong>
        <span role="status" className={diff === 0 && hasWolf ? 'text-right text-[#a9d17c]' : 'oro text-right'}>
          {status}
        </span>
      </div>

      {SUIT_ORDER.map((suit) => (
        <section key={suit} className="mt-4">
          <h3 className="flex items-center gap-3 text-[1.625rem]">
            <Sprite name={`gruppo-${suit}`} scale={2} />
            {SUITS[suit].name}
          </h3>
          <ul>
            {SUITS[suit].roles.map((id) => {
              const qty = draft.filter((r) => r === id).length;
              const def = ROLE_DEFINITIONS[id];
              return (
                <li key={id} className="flex items-center gap-2.5 border-b-3 border-[var(--riga)] py-2">
                  <span className="grid h-14 w-[3.25rem] shrink-0 place-items-end justify-center">
                    <RoleArt role={id} scale={1.5} />
                  </span>
                  <span className="min-w-0 flex-1 leading-none">{def.name}</span>
                  <button
                    type="button"
                    aria-label={`Togli ${def.name}`}
                    disabled={qty === 0}
                    onClick={() => adjust(id, -1)}
                    className="bottone-vuoto bottone-quadro"
                  >
                    <Ic name="minus" />
                  </button>
                  <span className="w-5 text-center text-[1.625rem]">{qty}</span>
                  <button
                    type="button"
                    aria-label={`Aggiungi ${def.name}`}
                    disabled={qty >= def.maxCopies}
                    onClick={() => adjust(id, 1)}
                    className="bottone-vuoto bottone-quadro"
                  >
                    <Ic name="plus" />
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
    QRCode.toString(shareUrl, { type: 'svg', margin: 0, color: { dark: '#33202a', light: '#0000' } })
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
      await navigator.share({ title: 'Lupus in Fabula', text: `Entra nel villaggio ${game.roomCode}`, url: shareUrl });
    } catch (err) {
      // Chiudere il pannello di condivisione è una scelta, non un errore
      if (!(err instanceof DOMException && err.name === 'AbortError')) await copy('link');
    }
  };

  return (
    <main className="schermata lg:max-w-5xl">
      <div className="grid items-start gap-6 pb-8 lg:grid-cols-[27rem_1fr] lg:gap-12">
        <div>
      <Stage scene="portone" title="Alle porte" onMenu={onOpenMenu} className="lobby-scena" />
      <Dialogue text={missing > 0 ? 'Il portone è aperto. Fai entrare gli altri: inquadrano, o scrivono il codice.' : 'Ci siete. Quando entra anche l’ultimo, si chiude il portone.'} />
        <section aria-label="Invita al villaggio" className="carta -mx-1.5 mt-2">
          <div className="flex items-center gap-4">
            {qr ? (
              <img src={qr} alt="Codice QR per entrare nel villaggio" className="size-32 shrink-0 lg:size-48" />
            ) : (
              <div className="size-32 shrink-0 lg:size-48" />
            )}
            <div className="min-w-0 flex-1">
              <p className="leading-none text-[var(--su-carta-2)]">Codice</p>
              <button
                type="button"
                onClick={() => copy('code')}
                aria-label={`Copia il codice ${game.roomCode}`}
                className="flex min-h-11 items-center gap-2.5"
              >
                <span data-testid="room-code" className="text-[2.375rem] leading-none tracking-[0.04em]">
                  {game.roomCode}
                </span>
                <Ic name={copied === 'code' ? 'check' : 'copy'} />
              </button>
              <button type="button" onClick={share} className="bottone-testo">
                <Ic name="share" />
                <span role="status">{copied === 'link' ? 'Link copiato' : copied === 'code' ? 'Codice copiato' : 'Manda il link'}</span>
              </button>
            </div>
          </div>
        </section>
        </div>

        <div className="grid gap-7 lg:pt-6">
          <section>
            <h2 className="mb-4 text-[1.75rem] leading-none">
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
                      aria-label={`Togli ${p.name} dalla partita`}
                      className="absolute -top-3 -right-2 grid size-11 place-items-start justify-items-end"
                    >
                      <span className="grid size-6 place-items-center border-3 border-[var(--contorno)] bg-[#5b5f82] text-[var(--crema)]">
                        <Ic name="x" size={1.3} />
                      </span>
                    </button>
                  )}
                </li>
              ))}
              {Array.from({ length: missing }, (_, i) => (
                <li key={`vuoto-${i}`} className="posto-faccia min-h-36 justify-center opacity-60">
                  <span className="posto-nota !text-[1.25rem]">posto libero</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-[1.75rem] leading-none">In questa partita</h2>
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
            <ul className="grid grid-cols-4 gap-x-2 gap-y-3 lg:grid-cols-7">
              {deck.map(([id, qty]) => (
                <li key={id} className="text-center text-[1.125rem] leading-none">
                  <span className="mb-1.5 grid h-[4.75rem] place-items-end justify-center">
                    <RoleArt role={id} scale={2} />
                  </span>
                  {ROLE_DEFINITIONS[id].name}
                  {qty > 1 && <span className="oro"> ×{qty}</span>}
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
            {missing > 0 ? `${missing === 1 ? 'Manca' : 'Mancano'} ancora ${persone(missing)}` : 'Comincia la partita'}
          </Button>
        ) : (
          <p className="flex min-h-14 flex-1 items-center justify-center text-center leading-tight" role="status">
            {missing > 0
              ? `${missing === 1 ? 'Manca' : 'Mancano'} ancora ${persone(missing)}.`
              : `Quando ${host?.name ?? 'chi conduce'} chiude il portone, si comincia.`}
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
