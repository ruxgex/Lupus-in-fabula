import type { ClientGameView } from '../game/types';

export interface SavedSession {
  roomCode: string;
  playerId: string;
  token: string;
  playerName: string;
}

const SESSION_KEY = 'lupus_slim_session_v1';

export function saveSession(session: SavedSession): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function loadSession(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    if (parsed.roomCode && parsed.playerId && parsed.token && parsed.playerName) {
      return parsed as SavedSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export async function apiCreateRoom(playerName: string): Promise<{
  roomCode: string;
  playerId: string;
  token: string;
  state: ClientGameView;
}> {
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerName }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Impossibile creare la partita.');
  }
  return data;
}

export async function apiJoinRoom(
  roomCode: string,
  playerName: string,
  token?: string
): Promise<{
  roomCode: string;
  playerId: string;
  token: string;
  state: ClientGameView;
}> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomCode.trim().toUpperCase())}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerName, token }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Impossibile unirsi alla partita.');
  }
  return data;
}

export interface SocketHandlers {
  onState: (state: ClientGameView) => void;
  onError: (message: string) => void;
  onKicked: (message: string) => void;
  onRoomClosed: (message: string) => void;
  onConnectionChange: (connected: boolean) => void;
}

// Il piano gratuito di Render spegne il server dopo 15 minuti senza messaggi,
// e con lui la partita: durante le discussioni il gioco non ne manda.
const PING_MS = 60_000;

export class GameSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private closedManually = false;
  private session: SavedSession;
  private handlers: SocketHandlers;

  constructor(session: SavedSession, handlers: SocketHandlers) {
    this.session = session;
    this.handlers = handlers;
    this.connect();
  }

  private connect() {
    if (this.closedManually) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.handlers.onConnectionChange(true);
      this.send({
        type: 'auth',
        roomCode: this.session.roomCode,
        playerId: this.session.playerId,
        token: this.session.token,
      });
      this.stopPing();
      this.pingTimer = window.setInterval(() => {
        if (!this.closedManually) this.send({ type: 'ping' });
      }, PING_MS);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'state' && msg.state) {
          this.handlers.onState(msg.state as ClientGameView);
        } else if (msg.type === 'error' && msg.message) {
          this.handlers.onError(String(msg.message));
        } else if (msg.type === 'kicked') {
          this.closedManually = true;
          this.handlers.onKicked(String(msg.message || 'Rimosso dalla lobby.'));
        } else if (msg.type === 'room_closed') {
          this.closedManually = true;
          this.handlers.onRoomClosed(String(msg.message || 'La partita è terminata o non esiste più.'));
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = () => {
      this.stopPing();
      this.handlers.onConnectionChange(false);
      if (!this.closedManually) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 1500);
      }
    };

    ws.onerror = () => {
      // Handled via onclose reconnect
    };
  }

  send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private stopPing() {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  disconnect(leaveRoom = false) {
    this.closedManually = true;
    this.stopPing();
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (leaveRoom) {
      this.send({ type: 'room:leave' });
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
