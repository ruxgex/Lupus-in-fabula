/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PresetMode, RoleId } from './game/roles';
import type { ClientGameView } from './game/types';
import {
  apiCreateRoom,
  apiJoinRoom,
  clearSession,
  GameSocketClient,
  loadSession,
  saveSession,
  type SavedSession,
} from './lib/clientSocket';
import { fxDawnBreak, fxElimination, fxError, fxNightFall, fxVictory, fxVoteOpen, setHushed } from './lib/feedback';
import { PROVERB } from './game/lore';
import { HomeView } from './components/HomeView';
import { LobbyView } from './components/LobbyView';
import { GamePlayViews } from './components/GamePlayViews';
import { HowToPlayModal } from './components/HowToPlayModal';
import { MenuSheet } from './components/MenuSheet';
import { PhaseFlip, type PhaseCue } from './components/PhaseFlip';
import type { Tone } from './components/ui';

// Il colore del campo per ogni fase, usato anche dalla barra del browser
const TONE_COLOR: Record<Tone, string> = {
  tavolo: '#0e4a3a',
  notte: '#121b3e',
  giorno: '#f4b322',
  rogo: '#b52715',
};

function toneOf(game: ClientGameView | null): Tone {
  switch (game?.phase) {
    case 'NIGHT':
      return 'notte';
    case 'DAWN_DAY':
      return 'giorno';
    case 'VOTING':
    case 'VOTE_RESULT':
    case 'KAMIKAZE_REVENGE':
      return 'rogo';
    case 'GAME_OVER':
      return game.winner === 'wolves' ? 'rogo' : 'giorno';
    default:
      return 'tavolo';
  }
}

export default function App() {
  const [game, setGame] = useState<ClientGameView | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [initialRoomCode, setInitialRoomCode] = useState('');
  const [cue, setCue] = useState<PhaseCue | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [online, setOnline] = useState(true);

  const socketRef = useRef<GameSocketClient | null>(null);
  const lastPhaseRef = useRef<string | null>(null);

  const connectSession = useCallback((session: SavedSession) => {
    socketRef.current?.disconnect(false);
    socketRef.current = new GameSocketClient(session, {
      onState: (nextState) => {
        setGame(nextState);
        setErrorBanner(null);
      },
      onError: (msg) => {
        fxError();
        setErrorBanner(msg);
      },
      onKicked: (msg) => {
        fxError();
        clearSession();
        setGame(null);
        setErrorBanner(msg);
      },
      onRoomClosed: (msg) => {
        clearSession();
        setGame(null);
        setErrorBanner(msg);
      },
      onConnectionChange: setOnline,
    });
  }, []);

  // Mirror state to document.body.dataset.state
  useEffect(() => {
    if (!game) {
      document.body.dataset.state = 'title';
    } else if (game.phase === 'GAME_OVER') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [game]);

  const tone = toneOf(game);
  useEffect(() => {
    document.body.style.backgroundColor = TONE_COLOR[tone];
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', TONE_COLOR[tone]);
    setHushed(tone === 'notte');
  }, [tone]);

  // A ogni vero cambio di fase: un suono e una carta che si gira. Vale il layout
  // effect, così la nuova schermata non si intravede prima della carta.
  useLayoutEffect(() => {
    if (!game) {
      lastPhaseRef.current = null;
      setCue(null);
      return;
    }

    const prev = lastPhaseRef.current;
    lastPhaseRef.current = game.phase;
    if (!prev || prev === game.phase) return;

    setShowMenu(false);
    const next = (c: Omit<PhaseCue, 'key'>) => setCue({ key: Date.now(), ...c });
    if (game.phase === 'NIGHT') {
      fxNightFall();
      next({ tone: 'notte', emblem: 'luna', title: `Notte ${game.round}`, proverb: PROVERB.night });
    } else if (game.phase === 'DAWN_DAY') {
      fxDawnBreak();
      next({ tone: 'giorno', emblem: 'sole', title: 'È l’alba', proverb: PROVERB.dawn });
    } else if (game.phase === 'VOTING') {
      fxVoteOpen();
      next({ tone: 'rogo', emblem: 'rogo', title: 'Si vota', proverb: PROVERB.vote });
    } else if (game.phase === 'KAMIKAZE_REVENGE') {
      fxElimination();
    } else if (game.phase === 'GAME_OVER') {
      const wolves = game.winner === 'wolves';
      fxVictory(wolves);
      next({
        tone: wolves ? 'rogo' : 'giorno',
        emblem: wolves ? 'luna' : 'sole',
        title: 'È finita',
        proverb: PROVERB.end,
      });
    }
  }, [game]);

  // Restore session or read ?room=CODE on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomFromUrl = params.get('room')?.trim().toUpperCase() || '';
    const saved = loadSession();

    if (saved && (!roomFromUrl || roomFromUrl === saved.roomCode)) {
      setLoading(true);
      apiJoinRoom(saved.roomCode, saved.playerName, saved.token)
        .then((res) => {
          const updatedSession: SavedSession = {
            roomCode: res.roomCode,
            playerId: res.playerId,
            token: res.token,
            playerName: saved.playerName,
          };
          saveSession(updatedSession);
          setGame(res.state);
          connectSession(updatedSession);
        })
        .catch(() => {
          clearSession();
          if (roomFromUrl) setInitialRoomCode(roomFromUrl);
        })
        .finally(() => setLoading(false));
    } else if (roomFromUrl) {
      setInitialRoomCode(roomFromUrl);
    }

    return () => {
      socketRef.current?.disconnect(false);
    };
  }, [connectSession]);

  const handleCreateRoom = async (playerName: string) => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const res = await apiCreateRoom(playerName);
      const session: SavedSession = {
        roomCode: res.roomCode,
        playerId: res.playerId,
        token: res.token,
        playerName,
      };
      saveSession(session);
      setGame(res.state);
      connectSession(session);
      window.history.replaceState({}, '', `/?room=${res.roomCode}`);
    } catch (err) {
      fxError();
      setErrorBanner(err instanceof Error ? err.message : 'Errore nella creazione.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (roomCode: string, playerName: string) => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const res = await apiJoinRoom(roomCode, playerName);
      const session: SavedSession = {
        roomCode: res.roomCode,
        playerId: res.playerId,
        token: res.token,
        playerName,
      };
      saveSession(session);
      setGame(res.state);
      connectSession(session);
      window.history.replaceState({}, '', `/?room=${res.roomCode}`);
    } catch (err) {
      fxError();
      setErrorBanner(err instanceof Error ? err.message : 'Codice non trovato.');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveRoom = () => {
    socketRef.current?.disconnect(true);
    socketRef.current = null;
    clearSession();
    setGame(null);
    setOnline(true);
    setShowMenu(false);
    setInitialRoomCode('');
    window.history.replaceState({}, '', '/');
  };

  const sendAction = (payload: Record<string, unknown>) => {
    setErrorBanner(null);
    socketRef.current?.send(payload);
  };

  const clearCue = useCallback(() => setCue(null), []);
  const advancePhase = () => sendAction({ type: 'host:advance_phase', from: game?.phase });
  const openRules = () => {
    setShowMenu(false);
    setShowRules(true);
  };

  return (
    <div data-tone={tone} className="min-h-dvh">
      {game && !online && (
        <p role="status" className="sticky top-0 z-50 bg-[#17131a] px-4 py-2.5 text-center font-semibold text-[#fbfaf5]">
          Connessione persa. Riprovo da solo, resta qui.
        </p>
      )}

      {game && errorBanner && (
        <div
          role="alert"
          className="fixed inset-x-3 top-3 z-[70] mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg bg-[#17131a] py-2 pr-2 pl-4 leading-tight text-[#fbfaf5]"
        >
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)} className="min-h-11 shrink-0 px-3 font-bold underline underline-offset-4">
            Ho capito
          </button>
        </div>
      )}

      {!game ? (
        <HomeView
          initialRoomCode={initialRoomCode}
          loading={loading}
          errorMessage={errorBanner}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onOpenRules={openRules}
          onClearError={() => setErrorBanner(null)}
        />
      ) : game.phase === 'LOBBY' ? (
        <LobbyView
          game={game}
          onStartGame={() => sendAction({ type: 'game:start' })}
          onSetPreset={(preset: PresetMode) => sendAction({ type: 'lobby:set_preset', preset })}
          onSetCustomDeck={(deck: RoleId[]) => sendAction({ type: 'lobby:set_custom_deck', deck })}
          onKickPlayer={(targetPlayerId: string) => sendAction({ type: 'lobby:kick', targetPlayerId })}
          onOpenMenu={() => setShowMenu(true)}
        />
      ) : (
        <GamePlayViews
          game={game}
          covered={cue !== null}
          onOpenMenu={() => setShowMenu(true)}
          act={{
            confirmRole: () => sendAction({ type: 'game:confirm_role' }),
            nightAction: (payload) => sendAction({ type: 'game:night_action', ...payload }),
            dayReady: () => sendAction({ type: 'game:day_ready' }),
            vote: (targetId, mayorPower = 'none') => sendAction({ type: 'game:vote', targetId, mayorPower }),
            kamikazeTarget: (targetId) => sendAction({ type: 'game:kamikaze_target', targetId }),
            advancePhase,
            rematch: () => sendAction({ type: 'host:rematch' }),
          }}
        />
      )}

      {cue && <PhaseFlip key={cue.key} cue={cue} onDone={clearCue} />}

      {game && showMenu && (
        <MenuSheet
          game={game}
          tone={tone}
          onOpenRules={openRules}
          onAdvance={advancePhase}
          onLeave={handleLeaveRoom}
          onClose={() => setShowMenu(false)}
        />
      )}
      {showRules && <HowToPlayModal inPlay={game ? new Set(game.activeDeck) : undefined} onClose={() => setShowRules(false)} />}
    </div>
  );
}
