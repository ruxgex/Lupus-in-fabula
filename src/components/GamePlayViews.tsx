import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, BookOpen, Shield, Skull, Flame, LogOut, RotateCcw, FastForward, Sparkles } from 'lucide-react';
import { ALL_ROLE_IDS, ROLE_DEFINITIONS, type RoleId } from '../game/roles';
import type { ClientGameView, PublicPlayer } from '../game/types';
import {
  BevelButton,
  GothicCardShell,
  HostCrownIcon,
  MoonEmblem,
  OrnamentDivider,
  ParchmentPanel,
  ProgressTrack,
  RadioCircle,
  RibbonBanner,
  RolePortrait,
  SunEmblem,
  VillagerAvatar,
  WaxSealRoleCard,
  WoodenSignBanner,
} from './GothicPrimitives';
import { fxCardFlip, fxConfirm, fxRevealSecret, fxSelect, fxTap } from '../lib/feedback';

interface GamePlayViewsProps {
  game: ClientGameView;
  onConfirmRole: () => void;
  onSubmitNightAction: (payload: {
    targetPlayerId?: string | null;
    targetRoleId?: RoleId | null;
    skip?: boolean;
  }) => void;
  onDayReady: () => void;
  onSubmitVote: (targetId: string, mayorPower?: 'none' | 'veto' | 'double') => void;
  onKamikazeTarget: (targetId: string) => void;
  onHostAdvancePhase: () => void;
  onHostRematch: () => void;
  onLeaveRoom: () => void;
  onOpenRules: () => void;
}

function formatRevealedRoleLabel(pl: PublicPlayer): string {
  if (!pl.revealedRole) return 'Sconosciuto';
  const currentDef = ROLE_DEFINITIONS[pl.revealedRole];
  if (pl.revealedOriginalRole === 'mitomane' && pl.revealedRole !== 'mitomane') {
    const suffix = pl.revealedFaction === 'wolves' ? 'Lupo' : currentDef.name;
    return `Mitomane (${suffix})`;
  }
  if (pl.transformedByVampire && pl.revealedOriginalRole && pl.revealedOriginalRole !== 'vampiro') {
    return `${ROLE_DEFINITIONS[pl.revealedOriginalRole].name} → Vampiro`;
  }
  return currentDef.name;
}

export function GamePlayViews({
  game,
  onConfirmRole,
  onSubmitNightAction,
  onDayReady,
  onSubmitVote,
  onKamikazeTarget,
  onHostAdvancePhase,
  onHostRematch,
  onLeaveRoom,
  onOpenRules,
}: GamePlayViewsProps) {
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [selectedRoleQuery, setSelectedRoleQuery] = useState<RoleId>('lupo_mannaro');
  const [mayorPower, setMayorPower] = useState<'none' | 'veto' | 'double'>('none');
  const [showRolePeek, setShowRolePeek] = useState(false);
  const [revealPrivateVision, setRevealPrivateVision] = useState(false);
  const [roleCardFlipped, setRoleCardFlipped] = useState(false);

  // Reset local state cleanly on phase/round transitions
  useEffect(() => {
    setSelectedTargetId('');
    setMayorPower('none');
    setRevealPrivateVision(false);
  }, [game.phase, game.round]);

  // Smooth deal-in 3D flip on entering ROLE_REVEAL
  useEffect(() => {
    if (game.phase !== 'ROLE_REVEAL') {
      setRoleCardFlipped(false);
      return;
    }
    setRoleCardFlipped(false);
    const t = window.setTimeout(() => {
      setRoleCardFlipped(true);
      fxCardFlip();
    }, 180);
    return () => clearTimeout(t);
  }, [game.phase]);

  const myRoleDef = game.me.role ? ROLE_DEFINITIONS[game.me.role] : null;
  const latestRoundNotices = game.me.privateNotices.filter((n) => n.round === game.round);
  const alivePlayers = game.players.filter((p) => p.alive);
  const isDayTheme = game.phase === 'DAWN_DAY' || game.phase === 'VOTE_RESULT';

  const fellowWolvesText =
    game.me.fellowWolves.length > 0
      ? game.me.fellowWolves.map((w) => `${w.name} (${ROLE_DEFINITIONS[w.role].name})`).join(' · ')
      : null;

  const nightTargets = alivePlayers.filter((p) => {
    if (!myRoleDef) return false;
    if (!myRoleDef.allowSelf && p.id === game.me.id) return false;
    if (myRoleDef.nightAction === 'wolf_kill' && game.me.fellowWolves.some((w) => w.id === p.id)) {
      return false;
    }
    if (myRoleDef.nightAction === 'protect' && game.me.lastGuardedTargetId === p.id) {
      return false;
    }
    return true;
  });

  const voteTargets = alivePlayers.filter((p) => p.id !== game.me.id);

  const hasActiveNightPower = Boolean(
    myRoleDef &&
      myRoleDef.nightAction !== 'sleep' &&
      !(myRoleDef.nightAction === 'copy_role_night1' && game.round > 1)
  );

  const handleConfirmNight = () => {
    if (!myRoleDef) return;
    fxConfirm();
    if (!hasActiveNightPower) {
      onSubmitNightAction({ skip: true });
      return;
    }
    if (myRoleDef.nightAction === 'ask_role_presence') {
      onSubmitNightAction({ targetRoleId: selectedRoleQuery });
      return;
    }
    if (selectedTargetId) {
      onSubmitNightAction({ targetPlayerId: selectedTargetId });
    }
  };

  const handleSkipNight = () => {
    fxConfirm();
    onSubmitNightAction({ skip: true });
  };

  const handleConfirmVote = () => {
    fxConfirm();
    if (mayorPower === 'veto') {
      onSubmitVote('', 'veto');
      return;
    }
    if (selectedTargetId) {
      onSubmitVote(selectedTargetId, mayorPower);
    }
  };

  const handleConfirmKamikaze = () => {
    if (!selectedTargetId) return;
    fxConfirm();
    onKamikazeTarget(selectedTargetId);
  };

  const maxTallyVotes =
    game.lastVoteReport && game.lastVoteReport.tally.length > 0
      ? Math.max(...game.lastVoteReport.tally.map((t) => t.votes), 1)
      : 1;

  return (
    <main className="relative z-10 min-h-screen flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Primary Smartphone-Optimized Gothic Screen */}
        <section className="lg:col-span-7">
          <GothicCardShell theme={isDayTheme ? 'day' : 'night'} className="p-4 sm:p-5">
            {/* Compact Single-Line Top Action Strip */}
            <div className="flex items-center justify-between gap-1.5 mb-2 flex-nowrap">
              <div className="flex items-center gap-1.5 min-w-0">
                {game.phase !== 'ROLE_REVEAL' && game.phase !== 'GAME_OVER' && myRoleDef && (
                  <button
                    type="button"
                    onClick={() => {
                      fxCardFlip();
                      setShowRolePeek(true);
                    }}
                    className="min-h-[40px] px-2.5 sm:px-3 rounded border border-[#5e4a31] bg-[#e6cda0] text-[#1f140d] font-heading text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer hover:brightness-105 active:scale-95 transition-transform whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-4 h-4 shrink-0" />
                    <span>Il mio Ruolo</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    fxTap();
                    onOpenRules();
                  }}
                  aria-label="Apri guida ai personaggi"
                  className="min-w-[40px] min-h-[40px] px-2 sm:px-2.5 rounded border border-[#495179] bg-[#171c32]/90 text-[#dfd1b5] font-heading text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:text-white whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Ruoli</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-code text-xs text-[#d6ccb4] bg-[#131729]/85 border border-[#3d4467] px-2 sm:px-2.5 py-1.5 rounded whitespace-nowrap shrink-0">
                  {game.roomCode} · G{game.round}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    fxTap();
                    onLeaveRoom();
                  }}
                  aria-label="Esci dalla partita"
                  className="min-w-[40px] min-h-[40px] rounded border border-[#495179] bg-[#171c32]/90 text-[#d8cab0] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* ================= SCREEN 3: ROLE REVEAL (3D WAX SEAL FLIP) ================= */}
            {game.phase === 'ROLE_REVEAL' && myRoleDef && (
              <div className="animate-scroll-in space-y-3.5">
                <RibbonBanner title="Il tuo Ruolo" />

                <WaxSealRoleCard
                  roleId={myRoleDef.id}
                  faction={game.me.faction}
                  revealed={roleCardFlipped}
                  fellowWolvesText={fellowWolvesText}
                  onToggleReveal={() => {
                    fxCardFlip();
                    setRoleCardFlipped((v) => !v);
                  }}
                />

                {!game.me.roleConfirmed ? (
                  <BevelButton
                    variant="moss"
                    fullWidth
                    onClick={() => {
                      fxConfirm();
                      onConfirmRole();
                    }}
                  >
                    Ho Capito
                  </BevelButton>
                ) : (
                  <ParchmentPanel className="py-3">
                    <ProgressTrack
                      current={game.progress.readyCount}
                      total={game.progress.totalCount}
                      label="Giocatori pronti"
                    />
                  </ParchmentPanel>
                )}

                {game.me.isHost && (
                  <div className="flex justify-end">
                    <BevelButton
                      variant="parchment"
                      size="sm"
                      onClick={() => {
                        fxTap();
                        onHostAdvancePhase();
                      }}
                    >
                      <FastForward className="w-4 h-4" />
                      Notte {game.round}
                    </BevelButton>
                  </div>
                )}
              </div>
            )}

            {/* ================= SCREENS 4 & 5: NIGHT PHASE ================= */}
            {game.phase === 'NIGHT' && (
              <div className="animate-scroll-in space-y-3">
                <div className="relative rounded-md overflow-hidden border border-[#2f3556]">
                  <img
                    src="/assets/scenes/village-night-windows.png"
                    alt="Villaggio notturno"
                    referrerPolicy="no-referrer"
                    className="w-full h-28 sm:h-32 object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111424] via-[#111424]/45 to-[#111424]/70 flex items-center justify-center gap-3 px-4">
                    <MoonEmblem />
                    <div>
                      <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#f5e4c2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                        Fase Notturna
                      </h1>
                      <p className="text-xs sm:text-sm text-[#c8cee6] font-heading">
                        Notte {game.round}
                      </p>
                    </div>
                  </div>
                </div>

                {!game.me.alive ? (
                  <ParchmentPanel className="text-center py-6 space-y-3">
                    <img
                      src="/assets/scenes/tombstone.png"
                      alt="Lapide"
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 object-contain mx-auto mix-blend-multiply"
                    />
                    <h2 className="font-heading text-xl font-extrabold text-[#2a1a10]">Eliminato</h2>
                    <p className="text-base text-[#3d2a1c]">Resta in silenzio fino all&apos;alba.</p>
                    <ProgressTrack
                      current={game.progress.readyCount}
                      total={game.progress.totalCount}
                      label="Notte in corso"
                    />
                  </ParchmentPanel>
                ) : game.me.hasActed ? (
                  <ParchmentPanel className="text-center py-6 space-y-4">
                    <h2
                      data-testid="night-waiting-title"
                      className="font-heading text-2xl font-extrabold text-[#1f140d]"
                    >
                      Azione registrata.
                    </h2>
                    <img
                      src="/assets/scenes/hourglass.png"
                      alt="Clessidra"
                      referrerPolicy="no-referrer"
                      className="w-20 h-24 object-contain mx-auto mix-blend-multiply animate-float-slow"
                    />
                    <ProgressTrack
                      current={game.progress.readyCount}
                      total={game.progress.totalCount}
                      label="In attesa del villaggio"
                    />
                  </ParchmentPanel>
                ) : (
                  <div className="space-y-3">
                    <p className="font-body text-lg sm:text-xl font-semibold text-[#f5e6c8] text-center leading-snug px-2">
                      {myRoleDef?.nightPrompt}
                    </p>

                    {game.me.fellowWolves.length > 0 && myRoleDef?.nightAction === 'wolf_kill' && (
                      <p className="text-xs text-center text-[#e6b4a8]">
                        Branco:{' '}
                        {game.me.fellowWolves
                          .filter((w) => w.alive)
                          .map((w) => w.name)
                          .join(', ') || 'Solo tu'}
                      </p>
                    )}

                    {myRoleDef?.nightAction === 'ask_role_presence' ? (
                      <ParchmentPanel>
                        <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                          {ALL_ROLE_IDS.filter((r) => r !== 'civetta').map((rid) => {
                            const def = ROLE_DEFINITIONS[rid];
                            const selected = selectedRoleQuery === rid;
                            return (
                              <button
                                key={rid}
                                type="button"
                                onClick={() => {
                                  fxSelect();
                                  setSelectedRoleQuery(rid);
                                }}
                                className={`min-h-[48px] px-2.5 py-2 rounded text-left flex items-center justify-between gap-2 cursor-pointer ${
                                  selected ? 'parchment-row-selected' : 'parchment-row'
                                }`}
                              >
                                <span className="font-heading text-xs sm:text-sm font-bold text-[#1f140d] truncate">
                                  {def.name}
                                </span>
                                <RadioCircle selected={selected} />
                              </button>
                            );
                          })}
                        </div>
                        <div className="mt-4">
                          <BevelButton variant="moss" fullWidth onClick={handleConfirmNight}>
                            Conferma
                          </BevelButton>
                        </div>
                      </ParchmentPanel>
                    ) : !hasActiveNightPower ? (
                      <ParchmentPanel className="text-center py-5">
                        {myRoleDef && (
                          <RolePortrait roleId={myRoleDef.id} className="w-36 h-24 mx-auto mb-3" />
                        )}
                        <p className="text-base text-[#3b291a] mb-4">
                          Tieni nascosto lo schermo e conferma.
                        </p>
                        <BevelButton variant="moss" fullWidth onClick={handleConfirmNight}>
                          Conferma
                        </BevelButton>
                      </ParchmentPanel>
                    ) : (
                      <ParchmentPanel>
                        <div
                          className="space-y-2 max-h-80 overflow-y-auto pr-0.5"
                          role="radiogroup"
                          aria-label="Seleziona un giocatore"
                        >
                          {nightTargets.map((pl, idx) => {
                            const selected = selectedTargetId === pl.id;
                            return (
                              <button
                                key={pl.id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                style={{ animationDelay: `${Math.min(idx * 35, 240)}ms` }}
                                onClick={() => {
                                  fxSelect();
                                  setSelectedTargetId(pl.id);
                                }}
                                className={`animate-row-in w-full min-h-[54px] px-3 py-2 rounded flex items-center justify-between gap-3 text-left cursor-pointer ${
                                  selected ? 'parchment-row-selected' : 'parchment-row hover:brightness-105'
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <VillagerAvatar index={pl.avatarIndex} name={pl.name} />
                                  <span className="font-body text-xl font-bold text-[#1f140d] truncate">
                                    {pl.name}
                                    {pl.id === game.me.id ? ' (Tu)' : ''}
                                  </span>
                                </div>
                                <RadioCircle selected={selected} />
                              </button>
                            );
                          })}
                        </div>

                        <div className="mt-4 space-y-2">
                          <BevelButton
                            variant="moss"
                            fullWidth
                            disabled={!selectedTargetId}
                            onClick={handleConfirmNight}
                          >
                            Conferma
                          </BevelButton>
                          {myRoleDef?.allowSkip && (
                            <BevelButton variant="stone" size="md" fullWidth onClick={handleSkipNight}>
                              Passa
                            </BevelButton>
                          )}
                        </div>
                      </ParchmentPanel>
                    )}
                  </div>
                )}

                {game.me.isHost && (
                  <div className="flex justify-end pt-1">
                    <BevelButton
                      variant="parchment"
                      size="sm"
                      onClick={() => {
                        fxTap();
                        onHostAdvancePhase();
                      }}
                    >
                      <FastForward className="w-4 h-4" />
                      Chiudi Notte ({game.progress.readyCount}/{game.progress.totalCount})
                    </BevelButton>
                  </div>
                )}
              </div>
            )}

            {/* ================= KAMIKAZE REVENGE ================= */}
            {game.phase === 'KAMIKAZE_REVENGE' && game.kamikazeContext && (
              <div className="animate-scroll-in space-y-4">
                <RibbonBanner title="Kamikaze" variant="crimson" />
                {game.me.id === game.kamikazeContext.kamikazePlayerId ? (
                  <ParchmentPanel>
                    <p className="font-heading text-base font-extrabold text-[#7d1b1e] text-center mb-3">
                      Chi trascini con te?
                    </p>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {alivePlayers.map((pl) => {
                        const selected = selectedTargetId === pl.id;
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => {
                              fxSelect();
                              setSelectedTargetId(pl.id);
                            }}
                            className={`w-full min-h-[52px] px-3 py-2 rounded flex items-center justify-between gap-3 cursor-pointer ${
                              selected ? 'parchment-row-selected' : 'parchment-row'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <VillagerAvatar index={pl.avatarIndex} name={pl.name} />
                              <span className="font-body text-xl font-bold text-[#1f140d]">{pl.name}</span>
                            </div>
                            <RadioCircle selected={selected} />
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-4">
                      <BevelButton
                        variant="crimson"
                        fullWidth
                        disabled={!selectedTargetId}
                        onClick={handleConfirmKamikaze}
                      >
                        Elimina con me
                      </BevelButton>
                    </div>
                  </ParchmentPanel>
                ) : (
                  <ParchmentPanel className="text-center py-6">
                    <Flame className="w-12 h-12 text-[#8d2022] mx-auto mb-2 animate-float-slow" />
                    <h2 className="font-heading text-xl font-extrabold text-[#1f140d]">
                      Vendetta in corso...
                    </h2>
                    <p className="mt-1.5 text-base text-[#3b281a]">
                      {game.kamikazeContext.kamikazePlayerName} sta scegliendo il suo bersaglio.
                    </p>
                  </ParchmentPanel>
                )}
              </div>
            )}

            {/* ================= SCREEN 6: DAWN & DAY DISCUSSION ================= */}
            {game.phase === 'DAWN_DAY' && (
              <div className="animate-scroll-in space-y-3">
                <div className="relative rounded-md overflow-hidden border border-[#5d709d]">
                  <img
                    src="/assets/scenes/village-day-roofs.png"
                    alt="Villaggio all'alba"
                    referrerPolicy="no-referrer"
                    className="w-full h-32 object-cover object-bottom"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#23325c]/80 via-[#23325c]/25 to-transparent flex items-start justify-center pt-3 gap-2.5 px-4">
                    <SunEmblem />
                    <div className="px-4 py-1 bg-[#ebd5aa]/95 border-2 border-[#2a1b10] rounded-xs shadow-md mt-1">
                      <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#22150c]">
                        Fase Diurna
                      </h1>
                    </div>
                  </div>
                </div>

                <ParchmentPanel className="text-center">
                  <h2 className="font-body italic text-2xl sm:text-[26px] font-bold text-[#1f140d]">
                    Il villaggio si risveglia...
                  </h2>

                  {game.lastDawnReport && game.lastDawnReport.eliminatedNames.length > 0 ? (
                    <div className="my-3 animate-pop-in">
                      <img
                        src="/assets/scenes/tombstone.png"
                        alt="Lapide"
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 object-contain mx-auto mb-2 mix-blend-multiply"
                      />
                      <p className="text-sm text-[#4a3523]">Eliminato nella notte</p>
                      <p
                        data-testid="dawn-victims"
                        className="font-heading text-2xl sm:text-3xl font-extrabold text-[#7d1c1f] mt-0.5"
                      >
                        {game.lastDawnReport.eliminatedNames.join(', ')}
                      </p>
                    </div>
                  ) : (
                    <div className="my-4 py-3.5 px-4 rounded border border-[#567031]/50 bg-[#e6efd7] animate-pop-in">
                      <Shield className="w-9 h-9 text-[#3b5b1c] mx-auto mb-1" />
                      <p className="font-heading text-lg font-extrabold text-[#253b10]">
                        Notte silenziosa · Nessuna vittima
                      </p>
                    </div>
                  )}

                  {game.lastDawnReport?.revivedNames && game.lastDawnReport.revivedNames.length > 0 && (
                    <div className="my-2 p-2.5 rounded border border-[#b57a22]/60 bg-[#f7e7be] text-sm font-bold text-[#5e3809]">
                      Fenice rinata: {game.lastDawnReport.revivedNames.join(', ')}
                    </div>
                  )}

                  {game.lastDawnReport?.mattoCancelledNight && (
                    <p className="text-sm font-bold text-[#6b3416] mt-1">
                      Il Matto ha annullato i poteri della notte.
                    </p>
                  )}

                  {/* Private Night Vision (tap-to-reveal with heartbeat haptic) */}
                  {latestRoundNotices.length > 0 && (
                    <div className="mt-3 text-left">
                      <button
                        type="button"
                        onClick={() => {
                          if (!revealPrivateVision) fxRevealSecret();
                          else fxTap();
                          setRevealPrivateVision((v) => !v);
                        }}
                        className="w-full min-h-[44px] px-3 py-2 rounded border-2 border-[#4d3520] bg-[#d8b882] text-[#1f130b] font-heading text-sm font-bold flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#741f21]" />
                          Esito segreto ({latestRoundNotices.length})
                        </span>
                        {revealPrivateVision ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      {revealPrivateVision && (
                        <div className="mt-2 space-y-2 animate-scroll-in">
                          {latestRoundNotices.map((notice) => (
                            <div
                              key={notice.id}
                              className={`p-3 rounded border text-sm ${
                                notice.tone === 'danger'
                                  ? 'bg-[#f4d7d0] border-[#8b1e22] text-[#4e1113]'
                                  : notice.tone === 'success'
                                    ? 'bg-[#e1edd1] border-[#3d5b1e] text-[#22380f]'
                                    : 'bg-[#f6ebd4] border-[#785c3a] text-[#25180e]'
                              }`}
                            >
                              <p className="font-heading font-bold text-xs">{notice.title}</p>
                              <p className="mt-0.5 text-base font-semibold">{notice.message}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <OrnamentDivider />

                  <p className="font-heading text-sm font-bold text-[#3f2b1b] mb-3.5">
                    Discutete a voce al tavolo
                  </p>

                  {game.me.isHost ? (
                    <BevelButton
                      variant="moss"
                      fullWidth
                      onClick={() => {
                        fxConfirm();
                        onHostAdvancePhase();
                      }}
                    >
                      Apri Votazione
                    </BevelButton>
                  ) : game.me.alive && !game.me.dayReady ? (
                    <BevelButton
                      variant="moss"
                      fullWidth
                      onClick={() => {
                        fxTap();
                        onDayReady();
                      }}
                    >
                      Continua
                    </BevelButton>
                  ) : (
                    <div className="p-2.5 rounded border border-[#5f4931]/50 bg-[#eedcb9] font-heading text-xs font-bold text-[#3b2919]">
                      In attesa del voto...
                    </div>
                  )}
                </ParchmentPanel>
              </div>
            )}

            {/* ================= SCREEN 7: VOTING ================= */}
            {game.phase === 'VOTING' && (
              <div className="animate-scroll-in space-y-3">
                <WoodenSignBanner title="Votazione" />

                {!game.me.alive ? (
                  <ParchmentPanel className="text-center py-6 space-y-3">
                    <Skull className="w-10 h-10 text-[#5b3d25] mx-auto" />
                    <h2 className="font-heading text-xl font-extrabold text-[#1f140d]">Rogo in corso</h2>
                    <ProgressTrack
                      current={game.progress.readyCount}
                      total={game.progress.totalCount}
                      label="Voti espressi"
                    />
                  </ParchmentPanel>
                ) : game.me.hasActed ? (
                  <ParchmentPanel className="text-center py-6 space-y-4">
                    <h2 className="font-heading text-2xl font-extrabold text-[#1f140d]">
                      Voto registrato!
                    </h2>
                    <img
                      src="/assets/scenes/hourglass.png"
                      alt="Clessidra"
                      referrerPolicy="no-referrer"
                      className="w-18 h-22 object-contain mx-auto mix-blend-multiply animate-float-slow"
                    />
                    <ProgressTrack
                      current={game.progress.readyCount}
                      total={game.progress.totalCount}
                      label="Voti espressi"
                    />
                  </ParchmentPanel>
                ) : (
                  <ParchmentPanel>
                    <h2 className="font-heading text-xl font-extrabold text-[#1f140d] text-center mb-3">
                      Chi vuoi eliminare?
                    </h2>

                    {game.me.role === 'sindaco' && !game.me.mayorPowerUsed && (
                      <div className="mb-3 p-2.5 rounded border border-[#7c5c28] bg-[#f4e4bc]">
                        <p className="font-heading text-xs font-extrabold text-[#4c300f] mb-1.5">
                          Potere Sindaco (1 uso)
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'none', label: 'Normale' },
                            { id: 'double', label: 'Voto x2' },
                            { id: 'veto', label: 'Annulla' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                fxSelect();
                                setMayorPower(opt.id as 'none' | 'veto' | 'double');
                              }}
                              className={`min-h-[38px] px-2 rounded text-xs font-heading font-bold border cursor-pointer ${
                                mayorPower === opt.id
                                  ? 'bg-[#6b1e20] text-[#f8ebd0] border-[#2e0c0d]'
                                  : 'bg-[#ead5a9] text-[#2a1b10] border-[#785c3a]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {mayorPower !== 'veto' && (
                      <div
                        className="space-y-2 max-h-80 overflow-y-auto pr-0.5"
                        role="radiogroup"
                        aria-label="Vota chi eliminare"
                      >
                        {voteTargets.map((pl, idx) => {
                          const selected = selectedTargetId === pl.id;
                          return (
                            <button
                              key={pl.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              style={{ animationDelay: `${Math.min(idx * 35, 240)}ms` }}
                              onClick={() => {
                                fxSelect();
                                setSelectedTargetId(pl.id);
                              }}
                              className={`animate-row-in w-full min-h-[54px] px-3 py-2 rounded flex items-center justify-between gap-3 text-left cursor-pointer ${
                                selected ? 'parchment-row-selected' : 'parchment-row hover:brightness-105'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <VillagerAvatar index={pl.avatarIndex} name={pl.name} />
                                <span className="font-body text-xl font-bold text-[#1f140d] truncate">
                                  {pl.name}
                                </span>
                              </div>
                              <RadioCircle selected={selected} />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-4">
                      <BevelButton
                        variant="moss"
                        fullWidth
                        disabled={mayorPower !== 'veto' && !selectedTargetId}
                        onClick={handleConfirmVote}
                      >
                        {mayorPower === 'veto' ? 'Annulla il Rogo' : 'Vota'}
                      </BevelButton>
                    </div>
                  </ParchmentPanel>
                )}

                {game.me.isHost && (
                  <div className="flex justify-end">
                    <BevelButton
                      variant="parchment"
                      size="sm"
                      onClick={() => {
                        fxTap();
                        onHostAdvancePhase();
                      }}
                    >
                      <FastForward className="w-4 h-4" />
                      Chiudi ({game.progress.readyCount}/{game.progress.totalCount})
                    </BevelButton>
                  </div>
                )}
              </div>
            )}

            {/* ================= VOTE RESULT (ROGO VERDICT) ================= */}
            {game.phase === 'VOTE_RESULT' && game.lastVoteReport && (
              <div className="animate-scroll-in space-y-3">
                <WoodenSignBanner title="Esito del Rogo" />

                <ParchmentPanel className="text-center">
                  {game.lastVoteReport.eliminatedName ? (
                    <div className="animate-pop-in">
                      <Flame className="w-11 h-11 text-[#8f2422] mx-auto mb-1" />
                      <p className="text-sm text-[#4a3523]">Mandato al rogo</p>
                      <h2
                        data-testid="vote-eliminated-name"
                        className="font-heading text-3xl font-extrabold text-[#7b1b1e] mt-0.5"
                      >
                        {game.lastVoteReport.eliminatedName}
                      </h2>
                    </div>
                  ) : (
                    <div className="animate-pop-in">
                      <Shield className="w-10 h-10 text-[#3f5b1e] mx-auto mb-1" />
                      <h2 className="font-heading text-xl font-extrabold text-[#243910]">
                        {game.lastVoteReport.mayorVetoed ? 'Rogo Annullato' : 'Parità · Nessuno al Rogo'}
                      </h2>
                    </div>
                  )}

                  {game.lastVoteReport.tally.length > 0 && (
                    <div className="mt-4 text-left space-y-2">
                      {game.lastVoteReport.tally.map((row) => (
                        <div key={row.playerId} className="parchment-row rounded px-3 py-2 space-y-1">
                          <div className="flex items-center justify-between text-base font-bold text-[#1f140d]">
                            <span>{row.playerName}</span>
                            <span className="font-code text-sm text-[#6b1e20] tabular-nums">
                              {row.votes}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-xs bg-[#cbb082] overflow-hidden">
                            <div
                              className="h-full w-full origin-left bg-[#7d2224] transition-transform duration-300"
                              style={{ transform: `scaleX(${row.votes / maxTallyVotes})` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <OrnamentDivider />

                  {game.me.isHost ? (
                    <BevelButton
                      variant="crimson"
                      fullWidth
                      onClick={() => {
                        fxConfirm();
                        onHostAdvancePhase();
                      }}
                    >
                      Inizia Notte {game.round + 1}
                    </BevelButton>
                  ) : (
                    <p className="font-heading text-xs font-bold text-[#4e3823]">
                      Attendi la prossima notte...
                    </p>
                  )}
                </ParchmentPanel>
              </div>
            )}

            {/* ================= SCREEN 8: GAME OVER ================= */}
            {game.phase === 'GAME_OVER' && (
              <div className="animate-scroll-in space-y-3">
                <RibbonBanner title="Partita Terminata" />

                <div className="relative rounded-md overflow-hidden border-2 border-[#363d60]">
                  <img
                    src={
                      game.winner === 'wolves'
                        ? '/assets/scenes/wolf-moon-victory.png'
                        : '/assets/scenes/village-day-roofs.png'
                    }
                    alt={game.winner === 'wolves' ? 'Lupo sotto la luna piena' : 'Villaggio salvo'}
                    referrerPolicy="no-referrer"
                    className={`w-full h-36 object-cover object-center ${
                      game.winner === 'wolves' ? 'scale-[1.18] translate-y-1' : ''
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111424]/85 via-transparent to-transparent flex items-end justify-center pb-2.5 px-3">
                    <div
                      className={`px-6 py-1.5 rounded-xs border-2 shadow-lg animate-pop-in ${
                        game.winner === 'wolves'
                          ? 'bg-gradient-to-b from-[#eed49d] to-[#cda35e] border-[#29190d] text-[#6d1719]'
                          : 'bg-gradient-to-b from-[#eed49d] to-[#cda35e] border-[#29190d] text-[#284512]'
                      }`}
                    >
                      <h2
                        data-testid="victory-banner"
                        className="font-heading text-xl sm:text-2xl font-extrabold text-center"
                      >
                        {game.winner === 'wolves' ? 'Vittoria dei Lupi!' : 'Vittoria del Villaggio!'}
                      </h2>
                    </div>
                  </div>
                </div>

                <ParchmentPanel>
                  <h3 className="font-heading text-base font-extrabold text-[#1f140d] text-center mb-2.5">
                    Ruoli della Partita
                  </h3>

                  <ul className="space-y-1.5" data-testid="gameover-roles-list">
                    {game.players.map((pl, idx) => (
                      <li
                        key={pl.id}
                        style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                        className="parchment-row animate-row-in rounded px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <VillagerAvatar index={pl.avatarIndex} name={pl.name} dead={!pl.alive} size="sm" />
                          <span className="font-body text-base sm:text-lg font-bold text-[#1f140d] truncate">
                            {pl.name}
                          </span>
                        </div>
                        <span
                          className={`font-heading text-xs sm:text-sm font-extrabold text-right shrink-0 ${
                            pl.revealedFaction === 'wolves' ? 'text-[#7c191c]' : 'text-[#2f4b18]'
                          }`}
                        >
                          {formatRevealedRoleLabel(pl)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <OrnamentDivider />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {game.me.isHost ? (
                      <BevelButton
                        variant="moss"
                        size="md"
                        fullWidth
                        onClick={() => {
                          fxConfirm();
                          onHostRematch();
                        }}
                      >
                        <RotateCcw className="w-4 h-4" />
                        Nuova Partita
                      </BevelButton>
                    ) : (
                      <div className="min-h-[44px] px-3 rounded border border-[#6c5133]/50 bg-[#ecd9b4] flex items-center justify-center text-xs font-heading font-bold text-[#4a3320] text-center">
                        Attendi nuova partita
                      </div>
                    )}
                    <BevelButton
                      variant="stone"
                      size="md"
                      fullWidth
                      onClick={() => {
                        fxTap();
                        onLeaveRoom();
                      }}
                    >
                      Home
                    </BevelButton>
                  </div>
                </ParchmentPanel>
              </div>
            )}
          </GothicCardShell>
        </section>

        {/* Quiet Desktop Village Overview */}
        <aside className="hidden lg:block lg:col-span-5">
          <GothicCardShell theme={isDayTheme ? 'day' : 'night'} className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading text-lg font-extrabold text-[#f2dfb6]">Villaggio</h2>
              <span className="font-code text-xs text-[#c2c8e0] tabular-nums">
                {alivePlayers.length}/{game.players.length} vivi
              </span>
            </div>

            <ParchmentPanel>
              <ul className="space-y-1.5">
                {game.players.map((pl) => (
                  <li
                    key={pl.id}
                    className={`rounded px-2.5 py-1.5 flex items-center justify-between gap-2 border ${
                      pl.alive
                        ? 'parchment-row'
                        : 'bg-[#cbb691]/60 border-[#7b6346]/40 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <VillagerAvatar index={pl.avatarIndex} name={pl.name} dead={!pl.alive} size="sm" />
                      <span
                        className={`font-body text-base font-bold truncate ${
                          pl.alive ? 'text-[#1f140d]' : 'text-[#5b4634] line-through'
                        }`}
                      >
                        {pl.name}
                      </span>
                      {pl.isHost && <HostCrownIcon className="w-4 h-4" />}
                    </div>
                    <span className="font-heading text-xs font-bold text-[#4a3520] shrink-0">
                      {!pl.alive
                        ? 'Caduto'
                        : game.phase === 'NIGHT' || game.phase === 'VOTING' || game.phase === 'ROLE_REVEAL'
                          ? pl.hasActed
                            ? 'Pronto'
                            : '···'
                          : 'Vivo'}
                    </span>
                  </li>
                ))}
              </ul>
            </ParchmentPanel>
          </GothicCardShell>
        </aside>
      </div>

      {/* Private Secret Role Peek Modal */}
      {showRolePeek && myRoleDef && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Il tuo ruolo segreto"
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <GothicCardShell className="w-full max-w-md p-4 sm:p-5 animate-scroll-in">
            <RibbonBanner title="Il tuo Ruolo" />
            <ParchmentPanel className="mt-3 text-center">
              <RolePortrait roleId={myRoleDef.id} hero className="w-full max-w-[230px] h-40 mx-auto mb-3" />
              <h2 className="font-heading text-2xl font-extrabold text-[#1f140d]">{myRoleDef.name}</h2>
              <p
                className={`text-xs font-heading font-bold mt-0.5 ${
                  game.me.faction === 'wolves' ? 'text-[#841c1f]' : 'text-[#3c571f]'
                }`}
              >
                {game.me.faction === 'wolves' ? 'Lupi · Anima Nera' : 'Villaggio · Anima Bianca'}
              </p>
              <p className="mt-2 text-base text-[#2b1d13] leading-snug">{myRoleDef.description}</p>

              {fellowWolvesText && (
                <p className="mt-2.5 p-2 rounded border border-[#7c2224]/50 bg-[#eed0c5]/70 text-sm font-bold text-[#4f1314]">
                  Branco: {fellowWolvesText}
                </p>
              )}

              {game.me.privateNotices.length > 0 && (
                <div className="mt-3 text-left space-y-1.5 max-h-40 overflow-y-auto">
                  {game.me.privateNotices.map((n) => (
                    <div key={n.id} className="p-2 rounded bg-[#f4e6c7] border border-[#846741]/50 text-xs text-[#24170e]">
                      <strong>N{n.round} · {n.title}:</strong> {n.message}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4">
                <BevelButton
                  variant="moss"
                  fullWidth
                  onClick={() => {
                    fxCardFlip();
                    setShowRolePeek(false);
                  }}
                >
                  Nascondi
                </BevelButton>
              </div>
            </ParchmentPanel>
          </GothicCardShell>
        </div>
      )}
    </main>
  );
}
