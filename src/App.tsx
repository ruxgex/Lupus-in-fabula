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
import { playDawnChime, playNightBell, playVictoryFanfare } from './lib/sound';
import { HomeView } from './components/HomeView';
import { LobbyView } from './components/LobbyView';
import { GamePlayViews } from './components/GamePlayViews';
import { HowToPlayModal } from './components/HowToPlayModal';

export default function App() {
  const [game, setGame] = useState<ClientGameView | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [initialRoomCode, setInitialRoomCode] = useState('');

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
        setErrorBanner(msg);
      },
      onKicked: (msg) => {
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

  // Mirror state to document.body.dataset.state for accessibility and verification
  useEffect(() => {
    if (!game) {
      document.body.dataset.state = 'title';
    } else if (game.phase === 'GAME_OVER') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [game]);

  // Play subtle medieval audio cues on phase transitions
  useEffect(() => {
    if (!game) {
      lastPhaseRef.current = null;
      return;
    }
    if (lastPhaseRef.current && lastPhaseRef.current !== game.phase) {
      if (game.phase === 'NIGHT') playNightBell();
      else if (game.phase === 'DAWN_DAY') playDawnChime();
      else if (game.phase === 'GAME_OVER') playVictoryFanfare(game.winner === 'wolves');
    }
    lastPhaseRef.current = game.phase;
  }, [game]);

  // Check URL query (?room=CODE) or existing session on mount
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
      setErrorBanner(err instanceof Error ? err.message : 'Errore nella creazione della partita.');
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
      setErrorBanner(err instanceof Error ? err.message : 'Impossibile unirsi alla partita.');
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

  return (
    <div className="min-h-screen relative">
      {/* Inline dismissible error toast when inside a room */}
      {game && errorBanner && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md px-4 py-3 rounded-md border-2 border-[#330b0c] bg-[#8e2224] text-[#f9ebd1] shadow-xl flex items-center justify-between gap-3"
        >
          <span className="font-body text-sm sm:text-base font-semibold">{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="px-2 py-1 text-xs font-heading font-bold border border-[#f9ebd1]/40 rounded cursor-pointer"
          >
            Chiudi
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
