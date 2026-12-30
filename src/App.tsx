/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import {
  fxDawnBreak,
  fxElimination,
  fxError,
  fxNightFall,
  fxVictory,
  fxVoteOpen,
} from './lib/feedback';
import { AtmosphereFX, PhaseCurtain } from './components/AtmosphereFX';
import { HomeView } from './components/HomeView';
import { LobbyView } from './components/LobbyView';
import { GamePlayViews } from './components/GamePlayViews';
import { HowToPlayModal } from './components/HowToPlayModal';

interface CurtainState {
  key: number;
  label: string;
  sublabel?: string;
  tone: 'night' | 'day' | 'vote' | 'end';
}

export default function App() {
  const [game, setGame] = useState<ClientGameView | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [initialRoomCode, setInitialRoomCode] = useState('');
  const [curtain, setCurtain] = useState<CurtainState | null>(null);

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
      onConnectionChange: () => {},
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

  // Trigger sensory cues & brief non-blocking phase curtain on real transitions
  useEffect(() => {
    if (!game) {
      lastPhaseRef.current = null;
      setCurtain(null);
      return;
    }

    const prev = lastPhaseRef.current;
    lastPhaseRef.current = game.phase;

    if (!prev || prev === game.phase) return;

    let nextCurtain: Omit<CurtainState, 'key'> | null = null;
    if (game.phase === 'NIGHT') {
      fxNightFall();
      nextCurtain = { label: `Notte ${game.round}`, sublabel: 'Silenzio al tavolo', tone: 'night' };
    } else if (game.phase === 'DAWN_DAY') {
      if (game.lastDawnReport && game.lastDawnReport.eliminatedIds.length > 0) {
        fxElimination();
      } else {
        fxDawnBreak();
      }
      nextCurtain = { label: 'Alba', sublabel: `Giorno ${game.round}`, tone: 'day' };
    } else if (game.phase === 'VOTING') {
      fxVoteOpen();
      nextCurtain = { label: 'Votazione', sublabel: 'Scegli il sospettato', tone: 'vote' };
    } else if (game.phase === 'KAMIKAZE_REVENGE') {
      fxElimination();
      nextCurtain = { label: 'Kamikaze', sublabel: 'Ultimo gesto', tone: 'vote' };
    } else if (game.phase === 'GAME_OVER') {
      fxVictory(game.winner === 'wolves');
      nextCurtain = {
        label: game.winner === 'wolves' ? 'Vittoria dei Lupi' : 'Vittoria del Villaggio',
        tone: 'end',
      };
    }

    if (nextCurtain) {
      const id = Date.now();
      setCurtain({ key: id, ...nextCurtain });
      const timer = window.setTimeout(() => {
        setCurtain((curr) => (curr?.key === id ? null : curr));
      }, 900);
      return () => clearTimeout(timer);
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
    setInitialRoomCode('');
    window.history.replaceState({}, '', '/');
  };

  const sendAction = (payload: Record<string, unknown>) => {
    setErrorBanner(null);
    socketRef.current?.send(payload);
  };

  const atmosphereMood: 'night' | 'day' | 'fire' =
    game?.phase === 'DAWN_DAY'
      ? 'day'
      : game?.phase === 'VOTING' || game?.phase === 'VOTE_RESULT' || game?.phase === 'KAMIKAZE_REVENGE'
        ? 'fire'
        : 'night';

  const bgClass = game?.phase === 'DAWN_DAY' ? 'gothic-day-bg' : 'gothic-sky-bg';

  return (
    <div className={`min-h-screen relative overflow-x-hidden transition-colors duration-500 ${bgClass}`}>
      <AtmosphereFX mood={atmosphereMood} />

      {curtain && (
        <PhaseCurtain
          key={curtain.key}
          label={curtain.label}
          sublabel={curtain.sublabel}
          tone={curtain.tone}
        />
      )}

      {game && errorBanner && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md px-4 py-3 rounded-md border-2 border-[#330b0c] bg-[#8e2224] text-[#f9ebd1] shadow-xl flex items-center justify-between gap-3 animate-shake"
        >
          <span className="font-body text-sm sm:text-base font-semibold">{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="px-2 py-1 text-xs font-heading font-bold border border-[#f9ebd1]/40 rounded cursor-pointer"
          >
            OK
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
          onOpenRules={() => setShowRules(true)}
          onClearError={() => setErrorBanner(null)}
        />
      ) : game.phase === 'LOBBY' ? (
        <LobbyView
          game={game}
          onStartGame={() => sendAction({ type: 'game:start' })}
          onSetPreset={(preset: PresetMode) => sendAction({ type: 'lobby:set_preset', preset })}
          onSetCustomDeck={(deck: RoleId[]) => sendAction({ type: 'lobby:set_custom_deck', deck })}
          onKickPlayer={(targetPlayerId: string) => sendAction({ type: 'lobby:kick', targetPlayerId })}
          onLeaveRoom={handleLeaveRoom}
          onOpenRules={() => setShowRules(true)}
        />
      ) : (
        <GamePlayViews
          game={game}
          onConfirmRole={() => sendAction({ type: 'game:confirm_role' })}
          onSubmitNightAction={(payload) => sendAction({ type: 'game:night_action', ...payload })}
          onDayReady={() => sendAction({ type: 'game:day_ready' })}
          onSubmitVote={(targetId, mayorPower = 'none') =>
            sendAction({ type: 'game:vote', targetId, mayorPower })
          }
          onKamikazeTarget={(targetId) => sendAction({ type: 'game:kamikaze_target', targetId })}
          onHostAdvancePhase={() => sendAction({ type: 'host:advance_phase' })}
          onHostRematch={() => sendAction({ type: 'host:rematch' })}
          onLeaveRoom={handleLeaveRoom}
          onOpenRules={() => setShowRules(true)}
        />
      )}

      {showRules && <HowToPlayModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
