import type { Faction, PresetMode, RoleId, Soul } from './roles';

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'NIGHT'
  | 'DAWN_DAY'
  | 'VOTING'
  | 'VOTE_RESULT'
  | 'KAMIKAZE_REVENGE'
  | 'GAME_OVER';

export interface Player {
  id: string;
  token: string;
  name: string;
  avatarIndex: number; // 1..6
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  role: RoleId | null;
  originalRole: RoleId | null; // Tracks Mitomane original role for end-game reveal
  faction: Faction | null;
  soul: Soul | null;
  roleConfirmed: boolean;
  dayReady: boolean;
  mayorPowerUsed: boolean;
  phoenixUsed: boolean;
  phoenixRevivePending: boolean;
  lastGuardedTargetId: string | null;
  transformedByVampire: boolean;
}

export interface NightSubmission {
  playerId: string;
  targetPlayerId?: string | null;
  targetRoleId?: RoleId | null;
  skip?: boolean;
}

export interface VoteSubmission {
  voterId: string;
  targetId: string;
  mayorPower?: 'none' | 'veto' | 'double';
}

export interface PrivateNotice {
  id: string;
  round: number;
  title: string;
  message: string;
  tone: 'info' | 'danger' | 'success';
}

export interface DawnReport {
  round: number;
  eliminatedIds: string[];
  eliminatedNames: string[];
  revivedNames: string[];
  mattoCancelledNight: boolean;
  summaryText: string;
}

export interface VoteReport {
  round: number;
  eliminatedId: string | null;
  eliminatedName: string | null;
  mayorVetoed: boolean;
  isTie: boolean;
  tally: Array<{ playerId: string; playerName: string; votes: number }>;
  summaryText: string;
}

export interface KamikazeContext {
  kamikazePlayerId: string;
  kamikazePlayerName: string;
  returnPhase: 'DAWN_DAY' | 'NIGHT';
}

export interface GameRoom {
  code: string;
  createdAt: number;
  phase: GamePhase;
  round: number;
  preset: PresetMode;
  customDeck: RoleId[];
  players: Player[];
  nightSubmissions: Record<string, NightSubmission>;
  dayVotes: Record<string, VoteSubmission>;
  privateNotices: Record<string, PrivateNotice[]>; // playerId -> notices
  lastDawnReport: DawnReport | null;
  lastVoteReport: VoteReport | null;
  kamikazeContext: KamikazeContext | null;
  winner: Faction | null;
  winReason: string | null;
}

// Public / Safe player projection sent to clients (NEVER leaks secret roles before GAME_OVER)
export interface PublicPlayer {
  id: string;
  name: string;
  avatarIndex: number;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  roleConfirmed: boolean;
  dayReady: boolean;
  hasActed: boolean;
  // Revealed ONLY on GAME_OVER
  revealedRole?: RoleId | null;
  revealedOriginalRole?: RoleId | null;
  revealedFaction?: Faction | null;
  transformedByVampire?: boolean;
}

export interface ClientGameView {
  roomCode: string;
  phase: GamePhase;
  round: number;
  preset: PresetMode;
  activeDeck: RoleId[];
  players: PublicPlayer[];
  me: {
    id: string;
    name: string;
    isHost: boolean;
    alive: boolean;
    role: RoleId | null;
    originalRole: RoleId | null;
    faction: Faction | null;
    soul: Soul | null;
    roleConfirmed: boolean;
    dayReady: boolean;
    hasActed: boolean;
    mayorPowerUsed: boolean;
    lastGuardedTargetId: string | null;
    fellowWolves: Array<{ id: string; name: string; alive: boolean; role: RoleId }>;
    privateNotices: PrivateNotice[];
    currentSubmissionTargetId: string | null;
    currentSubmissionRoleId: RoleId | null;
    currentVoteTargetId: string | null;
  };
  progress: {
    readyCount: number;
    totalCount: number;
  };
  lastDawnReport: DawnReport | null;
  lastVoteReport: VoteReport | null;
  kamikazeContext: KamikazeContext | null;
  winner: Faction | null;
  winReason: string | null;
}
