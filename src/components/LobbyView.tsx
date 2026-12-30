import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Share2, SlidersHorizontal, UserMinus, LogOut, BookOpen } from 'lucide-react';
import { ALL_ROLE_IDS, ROLE_DEFINITIONS, type PresetMode, type RoleId } from '../game/roles';
import type { ClientGameView } from '../game/types';
import {
  BevelButton,
  GothicCardShell,
  HostCrownIcon,
  OrnamentDivider,
  ParchmentPanel,
  RibbonBanner,
  RolePortrait,
  VillagerAvatar,
} from './GothicPrimitives';
import { playClickSound, playConfirmSound } from '../lib/sound';

interface LobbyViewProps {
  game: ClientGameView;
  onStartGame: () => void;
  onSetPreset: (preset: PresetMode) => void;
  onSetCustomDeck: (deck: RoleId[]) => void;
  onKickPlayer: (playerId: string) => void;
  onLeaveRoom: () => void;
  onOpenRules: () => void;
}

const PRESET_META: Array<{ id: PresetMode; label: string; desc: string }> = [
  { id: 'classic', label: 'Classica', desc: 'Lupi, Veggente, Guardia, Cacciatore, Mitomane e Contadini.' },
  { id: 'mistero', label: 'Mistero', desc: 'Aggiunge Assassino, Druido, Prostituta, Civetta, Fenice e Kamikaze.' },
  { id: 'caos', label: 'Oscura', desc: 'Include Vampiro, Veggente Supremo, Immortale e Sosia.' },
];

export function LobbyView({
  game,
  onStartGame,
  onSetPreset,
  onSetCustomDeck,
  onKickPlayer,
  onLeaveRoom,
  onOpenRules,
}: LobbyViewProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showRoleConfig, setShowRoleConfig] = useState(false);
  const [draftDeck, setDraftDeck] = useState<RoleId[]>(game.activeDeck);

  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?room=${game.roomCode}` : '';

  useEffect(() => {
    setDraftDeck(game.activeDeck);
  }, [game.activeDeck]);

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#1a120b', light: '#f4e7cb' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [shareUrl]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(game.roomCode);
      setCopiedCode(true);
      playClickSound();
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleShareLink = async () => {
    playClickSound();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Lupus in Fabula — Unisciti alla partita',
          text: `Entra nella mia stanza Lupus in Fabula! Codice: ${game.roomCode}`,
          url: shareUrl,
        });
        return;
      } catch {
        // User canceled share, fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore
    }
  };

  const countInDeck = (roleId: RoleId) => draftDeck.filter((r) => r === roleId).length;
  const targetDeckSize = Math.max(4, game.players.length);

  const adjustRoleCount = (roleId: RoleId, delta: number) => {
    const def = ROLE_DEFINITIONS[roleId];
    const current = countInDeck(roleId);
    const nextCount = Math.max(0, Math.min(def.maxCopies, current + delta));
    if (nextCount === current) return;

    const updated = [...draftDeck];
    if (delta > 0) {
      updated.push(roleId);
    } else {
      const idx = updated.lastIndexOf(roleId);
      if (idx >= 0) updated.splice(idx, 1);
    }
    setDraftDeck(updated);
    if (updated.length === game.players.length && game.players.length >= 4) {
      onSetCustomDeck(updated);
    }
  };

  const deckSummaryCounts = game.activeDeck.reduce<Record<string, number>>((acc, id) => {
    acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  const canStart = game.me.isHost && game.players.length >= 4 && game.players.length <= 15;

  return (
    <main className="min-h-screen gothic-sky-bg flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Primary Lobby Card (Matches Mockup Screen 2) */}
        <section className="lg:col-span-7">
          <GothicCardShell className="p-4 sm:p-5">
            {/* Top utility row */}
            <div className="flex items-center justify-between gap-2 mb-1">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onLeaveRoom();
                }}
                aria-label="Esci dalla lobby"
                className="min-h-[40px] px-2.5 rounded border border-[#444b72] bg-[#171b30] text-[#d9caa8] hover:text-white inline-flex items-center gap-1.5 text-sm font-heading cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Esci
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onOpenRules();
                }}
                className="min-h-[40px] px-2.5 rounded border border-[#444b72] bg-[#171b30] text-[#d9caa8] hover:text-white inline-flex items-center gap-1.5 text-sm font-heading cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                Ruoli
              </button>
            </div>

            <RibbonBanner title="Lobby" />

            {/* Room Code + Scannable QR Code row */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
              <div className="flex flex-col items-center sm:items-start">
                <span className="font-heading text-xs sm:text-sm font-bold text-[#dfd0b2] tracking-wide mb-1.5">
                  Codice Partita
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label={`Copia codice partita ${game.roomCode}`}
                  className="parchment-surface w-full sm:w-auto min-w-[205px] min-h-[54px] px-4 py-2 rounded-md flex items-center justify-between gap-3 hover:brightness-105 cursor-pointer"
                >
                  <span
                    data-testid="room-code"
                    className="font-code text-2xl sm:text-[28px] font-bold tracking-[0.14em] text-[#1e130c]"
                  >
                    {game.roomCode}
                  </span>
                  {copiedCode ? (
                    <Check className="w-5 h-5 text-[#2f5b1a] shrink-0" />
                  ) : (
                    <Copy className="w-5 h-5 text-[#5b4128] shrink-0" />
                  )}
                </button>
                <p className="text-xs text-[#b7bdd6] mt-1.5">
                  {copiedCode ? 'Codice copiato negli appunti!' : 'Fai inquadrare il QR Code o condividi il link.'}
                </p>
              </div>

              <div className="flex justify-center">
                <div className="p-2 rounded-md bg-[#f4e7cb] border-2 border-[#2a1c12] shadow-lg">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code per entrare nella partita ${game.roomCode}`}
                      className="w-28 h-28 sm:w-32 sm:h-32 block"
                    />
                  ) : (
                    <div className="w-28 h-28 sm:w-32 sm:h-32 bg-[#e4cca0] flex items-center justify-center text-xs text-[#3b2818]">
                      QR...
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Players Roster Parchment */}
            <ParchmentPanel className="mt-4">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="font-heading text-base sm:text-lg font-extrabold text-[#1f140d] tabular-nums">
                  Giocatori ({game.players.length}/15)
                </h2>
                <span className="text-xs font-semibold text-[#5b4127]">
                  Minimo 4 giocatori
                </span>
              </div>

              <ul className="space-y-1.5" data-testid="lobby-player-list">
                {game.players.map((pl) => (
                  <li
                    key={pl.id}
                    className="parchment-row rounded px-2.5 py-2 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <VillagerAvatar index={pl.avatarIndex} name={pl.name} size="sm" />
                      <span className="font-body text-lg font-bold text-[#1f140d] truncate">
                        {pl.name}
                        {pl.isHost ? ' (Host)' : ''}
                        {pl.id === game.me.id ? ' · Tu' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {pl.isHost ? (
                        <HostCrownIcon className="w-5 h-5" />
                      ) : (
                        <Check aria-label="Pronto" className="w-5 h-5 text-[#2d6219] stroke-[3]" />
                      )}
                      {game.me.isHost && !pl.isHost && (
                        <button
                          type="button"
                          onClick={() => onKickPlayer(pl.id)}
                          aria-label={`Rimuovi ${pl.name}`}
                          className="min-w-[34px] min-h-[34px] rounded border border-[#7c352d]/40 text-[#7d2224] hover:bg-[#7d2224] hover:text-white flex items-center justify-center cursor-pointer"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </ParchmentPanel>

            {/* Mobile toggle for Role Setup */}
            {game.me.isHost && (
              <div className="mt-3 lg:hidden">
                <button
                  type="button"
                  onClick={() => setShowRoleConfig((v) => !v)}
                  className="w-full min-h-[44px] px-3 py-2 rounded border border-[#4c557d] bg-[#1a1f36] text-[#ead9b7] font-heading text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {showRoleConfig ? 'Nascondi Configurazione Ruoli' : 'Configura Mazzo e Ruoli'}
                </button>
              </div>
            )}

            {/* Action Buttons Row matching Mockup 2 */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <BevelButton variant="parchment" size="md" fullWidth onClick={handleShareLink}>
                <Share2 className="w-4 h-4" />
                {copiedLink ? 'Link Copiato!' : 'Condividi Link'}
              </BevelButton>

              {game.me.isHost ? (
                <BevelButton
                  variant="moss"
                  size="md"
                  fullWidth
                  disabled={!canStart}
                  onClick={() => {
                    playConfirmSound();
                    onStartGame();
                  }}
                >
                  Avvia Partita
                </BevelButton>
              ) : (
                <div className="min-h-[46px] px-4 rounded-md border border-[#464e74] bg-[#191e34] flex items-center justify-center text-sm font-heading text-[#d6c8aa] text-center">
                  In attesa che l&apos;Host avvii...
                </div>
              )}
            </div>

            {game.me.isHost && game.players.length < 4 && (
              <p className="text-center text-xs sm:text-sm text-[#e0c790] mt-2.5">
                Mancano ancora {4 - game.players.length} giocator{4 - game.players.length === 1 ? 'e' : 'i'} per avviare la partita.
              </p>
            )}
          </GothicCardShell>
        </section>

        {/* Role Deck & Preset Panel (Always visible on desktop, toggleable on mobile) */}
        <aside className={`lg:col-span-5 ${showRoleConfig ? 'block' : 'hidden lg:block'}`}>
          <GothicCardShell className="p-4 sm:p-5">
            <h2 className="font-heading text-lg font-extrabold text-[#f2dfb6] mb-1">
              Mazzo della Partita
            </h2>
            <p className="text-sm text-[#c4c8df] mb-3">
              {game.me.isHost
                ? 'Scegli un set bilanciato o personalizza i 20 personaggi.'
                : 'Ruoli selezionati dall’Host per questa partita.'}
            </p>

            {/* Preset Tabs */}
            {game.me.isHost && (
              <div className="grid grid-cols-3 gap-1.5 mb-3">
                {PRESET_META.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      onSetPreset(p.id);
                    }}
                    className={`min-h-[42px] px-2 py-1.5 rounded border font-heading text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                      game.preset === p.id
                        ? 'bg-[#e3c898] text-[#1f140d] border-[#26180d]'
                        : 'bg-[#1a1f36] text-[#d6c9ae] border-[#434b72] hover:bg-[#232a47]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            <ParchmentPanel>
              <div className="flex items-center justify-between mb-2">
                <span className="font-heading text-sm font-extrabold text-[#23150c]">
                  Composizione attuale
                </span>
                <span className="font-code text-xs font-bold text-[#5a3e24]">
                  {game.activeDeck.length} carte
                </span>
              </div>

              <p className="text-[15px] leading-relaxed text-[#22140b] font-semibold">
                {Object.entries(deckSummaryCounts).map(([roleId, qty], idx) => {
                  const def = ROLE_DEFINITIONS[roleId as RoleId];
                  return (
                    <React.Fragment key={roleId}>
                      {idx > 0 && <span aria-hidden="true" className="mx-1.5 text-[#7a5b39]">·</span>}
                      <span>
                        {def.name}
                        {qty > 1 && <span className="font-code text-xs text-[#7c2022] ml-1">x{qty}</span>}
                      </span>
                    </React.Fragment>
                  );
                })}
              </p>

              {game.me.isHost && (
                <>
                  <OrnamentDivider />
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-heading text-xs font-extrabold text-[#23150c]">
                      Personalizza ruoli ({draftDeck.length}/{targetDeckSize})
                    </span>
                    {draftDeck.length !== targetDeckSize && (
                      <span className="text-xs font-bold text-[#8b1e22]">
                        {draftDeck.length < targetDeckSize
                          ? `Aggiungi ${targetDeckSize - draftDeck.length}`
                          : `Rimuovi ${draftDeck.length - targetDeckSize}`}
                      </span>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto pr-1 space-y-1.5">
                    {ALL_ROLE_IDS.map((roleId) => {
                      const def = ROLE_DEFINITIONS[roleId];
                      const qty = countInDeck(roleId);
                      return (
                        <div
                          key={roleId}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded border border-[#8e6f48]/45 bg-[#f2e2c2]/75"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <RolePortrait roleId={roleId} className="w-8 h-8 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-heading text-xs font-bold text-[#1f140d] truncate">
                                {def.name}
                              </p>
                              <p className="text-[11px] text-[#593f27]">
                                {def.faction === 'wolves' ? 'Lupi' : 'Villaggio'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Rimuovi ${def.name}`}
                              disabled={qty === 0}
                              onClick={() => adjustRoleCount(roleId, -1)}
                              className="w-8 h-8 rounded border border-[#523922] bg-[#e2c593] text-[#1f140d] font-bold disabled:opacity-35 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-code w-6 text-center text-sm font-bold text-[#1f140d]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Aggiungi ${def.name}`}
                              disabled={qty >= def.maxCopies}
                              onClick={() => adjustRoleCount(roleId, 1)}
                              className="w-8 h-8 rounded border border-[#523922] bg-[#e2c593] text-[#1f140d] font-bold disabled:opacity-35 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </ParchmentPanel>
          </GothicCardShell>
        </aside>
      </div>
    </main>
  );
}
