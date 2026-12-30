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
import { fxConfirm, fxCopy, fxSelect, fxTap } from '../lib/feedback';

interface LobbyViewProps {
  game: ClientGameView;
  onStartGame: () => void;
  onSetPreset: (preset: PresetMode) => void;
  onSetCustomDeck: (deck: RoleId[]) => void;
  onKickPlayer: (playerId: string) => void;
  onLeaveRoom: () => void;
  onOpenRules: () => void;
}

const PRESETS: Array<{ id: PresetMode; label: string }> = [
  { id: 'classic', label: 'Classica' },
  { id: 'mistero', label: 'Mistero' },
  { id: 'caos', label: 'Oscura' },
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
      fxCopy();
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      fxTap();
    }
  };

  const handleShareLink = async () => {
    fxCopy();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Lupus in Fabula',
          text: `Codice stanza: ${game.roomCode}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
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

    fxSelect();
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
  const missingPlayers = Math.max(0, 4 - game.players.length);

  return (
    <main className="relative z-10 min-h-screen flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Primary Lobby Card */}
        <section className="lg:col-span-7">
          <GothicCardShell className="p-4 sm:p-5 animate-scroll-in">
            <div className="flex items-center justify-between gap-2 mb-1">
              <button
                type="button"
                onClick={() => {
                  fxTap();
                  onLeaveRoom();
                }}
                aria-label="Esci dalla lobby"
                className="min-h-[40px] px-2.5 rounded border border-[#444b72] bg-[#171b30] text-[#d9caa8] hover:text-white inline-flex items-center gap-1.5 text-sm font-heading cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                Esci
              </button>
              <button
                type="button"
                onClick={() => {
                  fxTap();
                  onOpenRules();
                }}
                className="min-h-[40px] px-2.5 rounded border border-[#444b72] bg-[#171b30] text-[#d9caa8] hover:text-white inline-flex items-center gap-1.5 text-sm font-heading cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                Ruoli
              </button>
            </div>

            <RibbonBanner title="Lobby" />

            {/* Room Code + Scannable QR Code */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
              <div className="flex flex-col items-center sm:items-start">
                <span className="font-heading text-xs font-bold text-[#dfd0b2] tracking-wide mb-1.5">
                  Codice Partita
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label={`Copia codice partita ${game.roomCode}`}
                  className="parchment-surface w-full sm:w-auto min-w-[205px] min-h-[54px] px-4 py-2 rounded-md flex items-center justify-between gap-3 hover:brightness-105 active:scale-[0.985] transition-transform cursor-pointer"
                >
                  <span
                    data-testid="room-code"
                    className="font-code text-2xl sm:text-[28px] font-bold tracking-[0.14em] text-[#1e130c]"
                  >
                    {game.roomCode}
                  </span>
                  {copiedCode ? (
                    <Check className="w-5 h-5 text-[#2f5b1a] shrink-0 animate-pop-in" />
                  ) : (
                    <Copy className="w-5 h-5 text-[#5b4128] shrink-0" />
                  )}
                </button>
                <p className="text-xs text-[#b7bdd6] mt-1.5">
                  {copiedCode ? 'Copiato' : 'Inquadra o condividi'}
                </p>
              </div>

              <div className="flex justify-center">
                <div className="p-2 rounded-md bg-[#f4e7cb] border-2 border-[#2a1c12] shadow-lg">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code partita ${game.roomCode}`}
                      className="w-28 h-28 sm:w-32 sm:h-32 block"
                    />
                  ) : (
                    <div className="w-28 h-28 sm:w-32 sm:h-32 bg-[#e4cca0] flex items-center justify-center text-xs text-[#3b2818]">
                      QR
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Players Roster */}
            <ParchmentPanel className="mt-4">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="font-heading text-base sm:text-lg font-extrabold text-[#1f140d] tabular-nums">
                  Giocatori ({game.players.length}/15)
                </h2>
                <span className="text-xs font-semibold text-[#5b4127] tabular-nums">
                  {missingPlayers > 0 ? `+${missingPlayers} per iniziare` : 'Pronti'}
                </span>
              </div>

              <ul className="space-y-1.5" data-testid="lobby-player-list">
                {game.players.map((pl, idx) => (
                  <li
                    key={pl.id}
                    style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                    className="parchment-row animate-row-in rounded px-2.5 py-2 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <VillagerAvatar index={pl.avatarIndex} name={pl.name} size="sm" />
                      <span className="font-body text-lg font-bold text-[#1f140d] truncate">
                        {pl.name}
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
                          onClick={() => {
                            fxTap();
                            onKickPlayer(pl.id);
                          }}
                          aria-label={`Rimuovi ${pl.name}`}
                          className="min-w-[34px] min-h-[34px] rounded border border-[#7c352d]/40 text-[#7d2224] hover:bg-[#7d2224] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </ParchmentPanel>

            {game.me.isHost && (
              <div className="mt-3 lg:hidden">
                <button
                  type="button"
                  onClick={() => {
                    fxTap();
                    setShowRoleConfig((v) => !v);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded border border-[#4c557d] bg-[#1a1f36] text-[#ead9b7] font-heading text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {showRoleConfig ? 'Chiudi Mazzo' : 'Configura Mazzo'}
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <BevelButton variant="parchment" size="md" fullWidth onClick={handleShareLink}>
                {copiedLink ? <Check className="w-4 h-4 animate-pop-in" /> : <Share2 className="w-4 h-4" />}
                {copiedLink ? 'Link Copiato' : 'Condividi Link'}
              </BevelButton>

              {game.me.isHost ? (
                <BevelButton
                  variant="moss"
                  size="md"
                  fullWidth
                  disabled={!canStart}
                  onClick={() => {
                    fxConfirm();
                    onStartGame();
                  }}
                >
                  Avvia Partita
                </BevelButton>
              ) : (
                <div className="min-h-[46px] px-4 rounded-md border border-[#464e74] bg-[#191e34] flex items-center justify-center text-sm font-heading text-[#d6c8aa] text-center">
                  Attendi l&apos;Host
                </div>
              )}
            </div>
          </GothicCardShell>
        </section>

        {/* Role Deck Panel */}
        <aside className={`lg:col-span-5 ${showRoleConfig ? 'block' : 'hidden lg:block'}`}>
          <GothicCardShell className="p-4 sm:p-5 animate-scroll-in">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading text-lg font-extrabold text-[#f2dfb6]">Mazzo</h2>
              <span className="font-code text-xs text-[#c4c8df] tabular-nums">
                {game.activeDeck.length} carte
              </span>
            </div>

            {game.me.isHost && (
              <div className="grid grid-cols-3 gap-1.5 mb-3">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      fxSelect();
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
              <p className="text-[15px] leading-relaxed text-[#22140b] font-semibold">
                {Object.entries(deckSummaryCounts).map(([roleId, qty], idx) => {
                  const def = ROLE_DEFINITIONS[roleId as RoleId];
                  return (
                    <React.Fragment key={roleId}>
                      {idx > 0 && (
                        <span aria-hidden="true" className="mx-1.5 text-[#7a5b39]">
                          ·
                        </span>
                      )}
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
                    <span className="font-heading text-xs font-extrabold text-[#23150c] tabular-nums">
                      Personalizza ({draftDeck.length}/{targetDeckSize})
                    </span>
                    {draftDeck.length !== targetDeckSize && (
                      <span className="text-xs font-bold text-[#8b1e22] tabular-nums">
                        {draftDeck.length < targetDeckSize
                          ? `+${targetDeckSize - draftDeck.length}`
                          : `-${draftDeck.length - targetDeckSize}`}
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
                              className="w-8 h-8 rounded border border-[#523922] bg-[#e2c593] text-[#1f140d] font-bold disabled:opacity-35 cursor-pointer active:scale-95 transition-transform"
                            >
                              -
                            </button>
                            <span className="font-code w-6 text-center text-sm font-bold text-[#1f140d] tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Aggiungi ${def.name}`}
                              disabled={qty >= def.maxCopies}
                              onClick={() => adjustRoleCount(roleId, 1)}
                              className="w-8 h-8 rounded border border-[#523922] bg-[#e2c593] text-[#1f140d] font-bold disabled:opacity-35 cursor-pointer active:scale-95 transition-transform"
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
