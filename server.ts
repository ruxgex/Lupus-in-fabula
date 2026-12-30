import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  advanceToNextNight,
  beginNightPhase,
  beginVotingPhase,
  createRoom,
  generateRoomCode,
  pickFreeAvatar,
  projectClientState,
  resetToLobby,
  resolveKamikazeRevenge,
  resolveNightPhase,
  resolveVotingPhase,
  startMatch,
  submitDayVote,
  submitNightAction,
} from './src/game/engine';
import { ROLE_DEFINITIONS, type PresetMode, type RoleId } from './src/game/roles';
import type { GameRoom } from './src/game/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const rooms = new Map<string, GameRoom>();
const roomTimers = new Map<string, NodeJS.Timeout>();

interface SocketMeta {
  roomCode: string;
  playerId: string;
}

const socketToMeta = new Map<WebSocket, SocketMeta>();
const roomSockets = new Map<string, Map<string, Set<WebSocket>>>();

function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function generateUniqueRoomCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = generateRoomCode();
    if (!rooms.has(code)) return code;
  }
  return generateRoomCode();
}

function clearRoomTimer(code: string) {
  const existing = roomTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    roomTimers.delete(code);
  }
}

function registerSocket(code: string, playerId: string, ws: WebSocket) {
  socketToMeta.set(ws, { roomCode: code, playerId });
  if (!roomSockets.has(code)) roomSockets.set(code, new Map());
  const byPlayer = roomSockets.get(code)!;
  if (!byPlayer.has(playerId)) byPlayer.set(playerId, new Set());
  byPlayer.get(playerId)!.add(ws);
}

function unregisterSocket(ws: WebSocket): SocketMeta | null {
  const meta = socketToMeta.get(ws);
  if (!meta) return null;
  socketToMeta.delete(ws);
  const byPlayer = roomSockets.get(meta.roomCode);
  if (byPlayer) {
    const set = byPlayer.get(meta.playerId);
    if (set) {
      set.delete(ws);
      if (set.size === 0) byPlayer.delete(meta.playerId);
    }
    if (byPlayer.size === 0) roomSockets.delete(meta.roomCode);
  }
  return meta;
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoomState(code: string) {
  const room = rooms.get(code);
  if (!room) return;
  const byPlayer = roomSockets.get(code);
  if (!byPlayer) return;

  for (const [playerId, sockets] of byPlayer.entries()) {
    const view = projectClientState(room, playerId);
    if (!view) continue;
    const serialized = JSON.stringify({ type: 'state', state: view });
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(serialized);
      }
    }
  }
}

function scheduleAutoTransition(code: string, delayMs: number, fn: (room: GameRoom) => void) {
  clearRoomTimer(code);
  const timer = setTimeout(() => {
    roomTimers.delete(code);
    const room = rooms.get(code);
    if (!room) return;
    fn(room);
    broadcastRoomState(code);
  }, delayMs);
  roomTimers.set(code, timer);
}

function validatePlayerName(raw: unknown): { ok: true; name: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Inserisci un nome valido.' };
  }
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2) {
    return { ok: false, error: 'Il nome deve avere almeno 2 caratteri.' };
  }
  if (trimmed.length > 20) {
    return { ok: false, error: 'Il nome può avere al massimo 20 caratteri.' };
  }
  return { ok: true, name: trimmed };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // Create new room
  app.post('/api/rooms', (req, res) => {
    const parsedName = validatePlayerName(req.body?.playerName);
    if (!parsedName.ok) {
      return res.status(400).json({ error: parsedName.error });
    }

    const code = generateUniqueRoomCode();
    const playerId = randomId('pl');
    const token = randomId('tk');
    const room = createRoom(code, { id: playerId, token, name: parsedName.name });
    rooms.set(code, room);

    const view = projectClientState(room, playerId);
    return res.status(201).json({
      roomCode: code,
      playerId,
      token,
      state: view,
    });
  });

  // Join existing room (or reconnect with saved token)
  app.post('/api/rooms/:code/join', (req, res) => {
    const rawCode = String(req.params.code || '').trim().toUpperCase();
    const room = rooms.get(rawCode);
    if (!room) {
      return res.status(404).json({ error: 'Codice partita non trovato. Controlla il codice e riprova.' });
    }

    const existingToken = typeof req.body?.token === 'string' ? req.body.token : '';
    if (existingToken) {
      const returning = room.players.find((p) => p.token === existingToken);
      if (returning) {
        returning.connected = true;
        broadcastRoomState(room.code);
        return res.json({
          roomCode: room.code,
          playerId: returning.id,
          token: returning.token,
          state: projectClientState(room, returning.id),
        });
      }
    }

    if (room.phase !== 'LOBBY') {
      return res.status(409).json({ error: 'La partita è già iniziata. Attendi il termine del round.' });
    }

    if (room.players.length >= 15) {
      return res.status(409).json({ error: 'La stanza è piena (massimo 15 giocatori).' });
    }

    const parsedName = validatePlayerName(req.body?.playerName);
    if (!parsedName.ok) {
      return res.status(400).json({ error: parsedName.error });
    }

    const duplicate = room.players.some((p) => p.name.toLowerCase() === parsedName.name.toLowerCase());
    if (duplicate) {
      return res.status(409).json({ error: 'Esiste già un giocatore con questo nome nella stanza.' });
    }

    const playerId = randomId('pl');
    const token = randomId('tk');
    const avatarIndex = pickFreeAvatar(room.players);

    room.players.push({
      id: playerId,
      token,
      name: parsedName.name,
      avatarIndex,
      isHost: false,
      connected: true,
      alive: true,
      role: null,
      originalRole: null,
      faction: null,
      soul: null,
      roleConfirmed: false,
      dayReady: false,
      mayorPowerUsed: false,
      phoenixUsed: false,
      phoenixRevivePending: false,
      lastGuardedTargetId: null,
      transformedByVampire: false,
    });

    broadcastRoomState(room.code);

    return res.status(201).json({
      roomCode: room.code,
      playerId,
      token,
      state: projectClientState(room, playerId),
    });
  });

  // Check if room exists before joining
  app.get('/api/rooms/:code', (req, res) => {
    const rawCode = String(req.params.code || '').trim().toUpperCase();
    const room = rooms.get(rawCode);
    if (!room) {
      return res.status(404).json({ exists: false, error: 'Partita non trovata.' });
    }
    return res.json({
      exists: true,
      code: room.code,
      phase: room.phase,
      playerCount: room.players.length,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'error', message: 'Messaggio non valido.' });
        return;
      }

      const type = msg.type;
      // Tiene sveglio il server mentre si discute a voce (vedi clientSocket.ts)
      if (type === 'ping') return;

      if (type === 'auth') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        const token = String(msg.token || '');
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room_closed', message: 'La partita non esiste più.' });
          return;
        }
        const player = room.players.find((p) => p.token === token);
        if (!player) {
          sendJson(ws, { type: 'room_closed', message: 'Sessione non valida per questa stanza.' });
          return;
        }

        unregisterSocket(ws);
        registerSocket(code, player.id, ws);
        player.connected = true;
        broadcastRoomState(code);
        return;
      }

      const meta = socketToMeta.get(ws);
      if (!meta) {
        sendJson(ws, { type: 'error', message: 'Connessione non autenticata.' });
        return;
      }

      const room = rooms.get(meta.roomCode);
      if (!room) {
        sendJson(ws, { type: 'room_closed', message: 'Stanza chiusa.' });
        return;
      }
      const actor = room.players.find((p) => p.id === meta.playerId);
      if (!actor) return;

      switch (type) {
        case 'lobby:set_preset': {
          if (!actor.isHost || room.phase !== 'LOBBY') return;
          const preset = msg.preset as PresetMode;
          if (['classic', 'mistero', 'caos', 'custom'].includes(preset)) {
            room.preset = preset;
            broadcastRoomState(room.code);
          }
          break;
        }

        case 'lobby:set_custom_deck': {
          if (!actor.isHost || room.phase !== 'LOBBY') return;
          if (!Array.isArray(msg.deck)) return;
          const validDeck = (msg.deck as string[]).filter((id): id is RoleId => id in ROLE_DEFINITIONS);
          room.preset = 'custom';
          room.customDeck = validDeck;
          broadcastRoomState(room.code);
          break;
        }

        case 'lobby:kick': {
          if (!actor.isHost || room.phase !== 'LOBBY') return;
          const targetId = String(msg.targetPlayerId || '');
          if (!targetId || targetId === actor.id) return;
          const idx = room.players.findIndex((p) => p.id === targetId);
          if (idx >= 0) {
            room.players.splice(idx, 1);
            const targetSockets = roomSockets.get(room.code)?.get(targetId);
            if (targetSockets) {
              for (const s of targetSockets) {
                sendJson(s, { type: 'kicked', message: "Sei stato rimosso dalla lobby dall'host." });
                unregisterSocket(s);
              }
            }
            broadcastRoomState(room.code);
          }
          break;
        }

        case 'game:start': {
          if (!actor.isHost || room.phase !== 'LOBBY') return;
          clearRoomTimer(room.code);
          const result = startMatch(room);
          if (!result.ok) {
            sendJson(ws, { type: 'error', message: result.error });
            return;
          }
          broadcastRoomState(room.code);
          break;
        }

        case 'game:confirm_role': {
          if (room.phase !== 'ROLE_REVEAL') return;
          actor.roleConfirmed = true;
          const allConfirmed = room.players.every((p) => p.roleConfirmed);
          broadcastRoomState(room.code);
          if (allConfirmed) {
            scheduleAutoTransition(room.code, 750, (r) => {
              if (r.phase === 'ROLE_REVEAL') beginNightPhase(r);
            });
          }
          break;
        }

        case 'game:night_action': {
          if (room.phase !== 'NIGHT') return;
          const res = submitNightAction(room, actor.id, {
            targetPlayerId: typeof msg.targetPlayerId === 'string' ? msg.targetPlayerId : null,
            targetRoleId:
              typeof msg.targetRoleId === 'string' && msg.targetRoleId in ROLE_DEFINITIONS
                ? (msg.targetRoleId as RoleId)
                : null,
            skip: Boolean(msg.skip),
          });
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          broadcastRoomState(room.code);
          if (res.allDone) {
            scheduleAutoTransition(room.code, 950, (r) => {
              if (r.phase === 'NIGHT') resolveNightPhase(r);
            });
          }
          break;
        }

        case 'game:day_ready': {
          if (room.phase !== 'DAWN_DAY') return;
          actor.dayReady = true;
          broadcastRoomState(room.code);
          break;
        }

        case 'game:vote': {
          if (room.phase !== 'VOTING') return;
          const mayorPower =
            msg.mayorPower === 'veto' || msg.mayorPower === 'double' ? msg.mayorPower : 'none';
          const res = submitDayVote(room, actor.id, String(msg.targetId || ''), mayorPower);
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          broadcastRoomState(room.code);
          if (res.allVoted) {
            scheduleAutoTransition(room.code, 750, (r) => {
              if (r.phase === 'VOTING') resolveVotingPhase(r);
            });
          }
          break;
        }

        case 'game:kamikaze_target': {
          if (room.phase !== 'KAMIKAZE_REVENGE') return;
          const res = resolveKamikazeRevenge(room, actor.id, String(msg.targetId || ''));
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          broadcastRoomState(room.code);
          break;
        }

        case 'host:advance_phase': {
          if (!actor.isHost) return;
          // Un doppio tap non deve saltare anche la fase successiva
          if (typeof msg.from === 'string' && msg.from !== room.phase) return;
          clearRoomTimer(room.code);
          if (room.phase === 'ROLE_REVEAL') {
            beginNightPhase(room);
          } else if (room.phase === 'NIGHT') {
            resolveNightPhase(room);
          } else if (room.phase === 'DAWN_DAY') {
            beginVotingPhase(room);
          } else if (room.phase === 'VOTING') {
            resolveVotingPhase(room);
          } else if (room.phase === 'VOTE_RESULT') {
            advanceToNextNight(room);
          }
          broadcastRoomState(room.code);
          break;
        }

        case 'host:rematch': {
          if (!actor.isHost) return;
          clearRoomTimer(room.code);
          resetToLobby(room);
          broadcastRoomState(room.code);
          break;
        }

        case 'room:leave': {
          unregisterSocket(ws);
          if (room.phase === 'LOBBY') {
            room.players = room.players.filter((p) => p.id !== actor.id);
            if (room.players.length === 0) {
              clearRoomTimer(room.code);
              rooms.delete(room.code);
            } else {
              if (actor.isHost) {
                room.players[0].isHost = true;
              }
              broadcastRoomState(room.code);
            }
          } else {
            actor.connected = false;
            broadcastRoomState(room.code);
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      const meta = unregisterSocket(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const hasOtherSockets = (roomSockets.get(meta.roomCode)?.get(meta.playerId)?.size ?? 0) > 0;
      if (!hasOtherSockets) {
        const player = room.players.find((p) => p.id === meta.playerId);
        if (player) {
          player.connected = false;
          broadcastRoomState(meta.roomCode);
        }
      }
    });
  });

  // Periodic cleanup of stale rooms (> 4 hours old with no connected clients)
  setInterval(() => {
    const cutoff = Date.now() - 4 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      const activeSockets = roomSockets.get(code)?.size ?? 0;
      if (activeSockets === 0 && room.createdAt < cutoff) {
        clearRoomTimer(code);
        rooms.delete(code);
      }
    }
  }, 15 * 60 * 1000);

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Lupus in Fabula server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
