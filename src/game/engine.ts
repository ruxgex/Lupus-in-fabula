import { buildRecommendedDeck, isPassiveAtNight, ROLE_DEFINITIONS, type Faction, type PresetMode, type RoleId } from './roles';
import type {
  ClientGameView,
  DawnReport,
  GameRoom,
  NightSubmission,
  Player,
  PrivateNotice,
  PublicPlayer,
  VoteReport,
  VoteSubmission,
} from './types';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  }
  return code;
}

export function createRoom(code: string, hostPlayer: Pick<Player, 'id' | 'token' | 'name'>): GameRoom {
  return {
    code,
    createdAt: Date.now(),
    phase: 'LOBBY',
    round: 0,
    preset: 'classic',
    customDeck: [],
    players: [
      {
        id: hostPlayer.id,
        token: hostPlayer.token,
        name: hostPlayer.name.trim(),
        avatarIndex: 1,
        isHost: true,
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
      },
    ],
    nightSubmissions: {},
    dayVotes: {},
    privateNotices: {},
    lastDawnReport: null,
    lastVoteReport: null,
    kamikazeContext: null,
    suspicions: [],
    winner: null,
    winReason: null,
  };
}

export function getActiveDeck(room: GameRoom): RoleId[] {
  const count = Math.max(4, room.players.length);
  if (room.preset === 'custom' && room.customDeck.length === room.players.length && room.players.length >= 4) {
    return [...room.customDeck];
  }
  return buildRecommendedDeck(count, room.preset === 'custom' ? 'classic' : room.preset);
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function startMatch(room: GameRoom, rng: () => number = Math.random): { ok: true } | { ok: false; error: string } {
  if (room.players.length < 4) {
    return { ok: false, error: 'Servono almeno 4 giocatori per iniziare la partita.' };
  }
  if (room.players.length > 15) {
    return { ok: false, error: 'Il limite massimo è di 15 giocatori.' };
  }

  const deck = getActiveDeck(room);
  const hasDarkRole = deck.some((r) => ROLE_DEFINITIONS[r].faction === 'wolves');
  if (!hasDarkRole) {
    return { ok: false, error: 'Inserisci almeno un Lupo Mannaro o un ruolo dei Lupi tra i personaggi.' };
  }

  const shuffled = shuffleArray(deck.slice(0, room.players.length), rng);
  room.players.forEach((p, idx) => {
    const assigned = shuffled[idx];
    const def = ROLE_DEFINITIONS[assigned];
    p.alive = true;
    p.role = assigned;
    p.originalRole = assigned;
    p.faction = def.faction;
    p.soul = def.soul;
    p.roleConfirmed = false;
    p.dayReady = false;
    p.mayorPowerUsed = false;
    p.phoenixUsed = false;
    p.phoenixRevivePending = false;
    p.lastGuardedTargetId = null;
    p.transformedByVampire = false;
  });

  room.phase = 'ROLE_REVEAL';
  room.round = 1;
  room.nightSubmissions = {};
  room.dayVotes = {};
  room.privateNotices = {};
  room.lastDawnReport = null;
  room.lastVoteReport = null;
  room.kamikazeContext = null;
  room.suspicions = [];
  room.winner = null;
  room.winReason = null;

  return { ok: true };
}

export function resetToLobby(room: GameRoom): void {
  room.phase = 'LOBBY';
  room.round = 0;
  room.nightSubmissions = {};
  room.dayVotes = {};
  room.privateNotices = {};
  room.lastDawnReport = null;
  room.lastVoteReport = null;
  room.kamikazeContext = null;
  room.suspicions = [];
  room.winner = null;
  room.winReason = null;
  for (const p of room.players) {
    p.alive = true;
    p.role = null;
    p.originalRole = null;
    p.faction = null;
    p.soul = null;
    p.roleConfirmed = false;
    p.dayReady = false;
    p.mayorPowerUsed = false;
    p.phoenixUsed = false;
    p.phoenixRevivePending = false;
    p.lastGuardedTargetId = null;
    p.transformedByVampire = false;
  }
}

export function beginNightPhase(room: GameRoom): void {
  room.phase = 'NIGHT';
  room.nightSubmissions = {};
  room.dayVotes = {};
  for (const p of room.players) {
    p.dayReady = false;
  }
}

function pushNotice(room: GameRoom, playerId: string, notice: Omit<PrivateNotice, 'id' | 'round'>) {
  if (!room.privateNotices[playerId]) {
    room.privateNotices[playerId] = [];
  }
  room.privateNotices[playerId].push({
    id: `${room.round}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    round: room.round,
    ...notice,
  });
}

export function checkWinCondition(players: Player[]): { winner: Faction; reason: string } | null {
  const alive = players.filter((p) => p.alive);
  const darkAlive = alive.filter((p) => p.faction === 'wolves');
  const villageAlive = alive.filter((p) => p.faction === 'villager');

  if (darkAlive.length === 0) {
    return {
      winner: 'villager',
      reason: 'Tutte le minacce della notte sono state sconfitte. Il villaggio è salvo!',
    };
  }
  if (darkAlive.length >= villageAlive.length) {
    return {
      winner: 'wolves',
      reason: 'Le forze oscure hanno raggiunto la parità e conquistato il villaggio.',
    };
  }
  return null;
}

/** Un sospetto per notte: rimandarlo sostituisce il precedente. */
function recordSuspicion(room: GameRoom, playerId: string, targetId: string | null | undefined): void {
  room.suspicions = room.suspicions.filter((s) => s.playerId !== playerId || s.round !== room.round);
  const target = room.players.find((p) => p.id === targetId && p.alive && p.id !== playerId);
  if (target) {
    room.suspicions.push({ round: room.round, playerId, correct: target.faction === 'wolves' });
  }
}

/** Il primo volto libero tra i quindici, così al tavolo non ci sono due facce uguali. */
export function pickFreeAvatar(players: Player[]): number {
  const taken = new Set(players.map((p) => p.avatarIndex));
  for (let i = 1; i <= 15; i++) {
    if (!taken.has(i)) return i;
  }
  return (players.length % 15) + 1;
}

export function submitNightAction(
  room: GameRoom,
  playerId: string,
  submission: Omit<NightSubmission, 'playerId'>
): { ok: true; allDone: boolean } | { ok: false; error: string } {
  if (room.phase !== 'NIGHT') {
    return { ok: false, error: 'Non siamo nella fase notturna.' };
  }
  const actor = room.players.find((p) => p.id === playerId && p.alive);
  if (!actor || !actor.role) {
    return { ok: false, error: 'Giocatore non attivo.' };
  }

  const def = ROLE_DEFINITIONS[actor.role];
  const isPassive = isPassiveAtNight(actor.role, room.round);
  const needsTarget = !isPassive && def.nightAction !== 'ask_role_presence';

  if (needsTarget && !submission.skip) {
    if (!submission.targetPlayerId) {
      return { ok: false, error: 'Seleziona un bersaglio prima di confermare.' };
    }
    const target = room.players.find((p) => p.id === submission.targetPlayerId && p.alive);
    if (!target) {
      return { ok: false, error: 'Il bersaglio selezionato non è valido.' };
    }
    if (!def.allowSelf && target.id === actor.id) {
      return { ok: false, error: 'Non puoi selezionare te stesso per questa abilità.' };
    }
    if (def.nightAction === 'protect' && actor.lastGuardedTargetId === target.id) {
      return { ok: false, error: 'La Guardia non può proteggere lo stesso giocatore per due notti consecutive.' };
    }
  }

  if (def.nightAction === 'ask_role_presence' && !submission.targetRoleId) {
    return { ok: false, error: 'Seleziona un personaggio su cui indagare.' };
  }

  if (isPassive) {
    recordSuspicion(room, actor.id, submission.skip ? null : submission.targetPlayerId);
  }

  room.nightSubmissions[playerId] = {
    playerId,
    targetPlayerId: isPassive ? null : submission.targetPlayerId ?? null,
    targetRoleId: submission.targetRoleId ?? null,
    skip: Boolean(submission.skip),
  };

  const aliveCount = room.players.filter((p) => p.alive).length;
  const submittedCount = Object.keys(room.nightSubmissions).filter((id) =>
    room.players.some((p) => p.id === id && p.alive)
  ).length;

  return { ok: true, allDone: submittedCount >= aliveCount };
}

export function resolveNightPhase(room: GameRoom, rng: () => number = Math.random): DawnReport {
  const byId = new Map(room.players.map((p) => [p.id, p]));
  const alivePlayers = room.players.filter((p) => p.alive);
  const subs = room.nightSubmissions;

  // 1. Veggente Supremo silences one player (their night power does not activate)
  const silencedIds = new Set<string>();
  for (const p of alivePlayers) {
    if (p.role === 'veggente_supremo') {
      const sub = subs[p.id];
      if (sub?.targetPlayerId && byId.get(sub.targetPlayerId)?.alive) {
        silencedIds.add(sub.targetPlayerId);
        pushNotice(room, sub.targetPlayerId, {
          title: 'Occhi Sigillati',
          message: 'Il Veggente Supremo ti ha impedito di usare il tuo potere questa notte.',
          tone: 'danger',
        });
      }
    }
  }

  // 2. Sosia reflection map: actions aimed at Sosia bounce to chosen target
  const reflectMap = new Map<string, string>();
  for (const p of alivePlayers) {
    if (p.role === 'sosia' && !silencedIds.has(p.id)) {
      const sub = subs[p.id];
      if (sub?.targetPlayerId && byId.get(sub.targetPlayerId)?.alive) {
        reflectMap.set(p.id, sub.targetPlayerId);
      }
    }
  }
  const resolveTarget = (targetId: string | null | undefined): string | null => {
    if (!targetId) return null;
    return reflectMap.get(targetId) ?? targetId;
  };

  // 3. Protections (Guardia full night protection, Druido absorbs 1st attack)
  const guardedIds = new Set<string>();
  const druidShieldCount = new Map<string, number>();

  for (const p of alivePlayers) {
    if (silencedIds.has(p.id)) continue;
    const sub = subs[p.id];
    if (p.role === 'guardia' && sub?.targetPlayerId) {
      const finalTarget = resolveTarget(sub.targetPlayerId);
      if (finalTarget) {
        guardedIds.add(finalTarget);
        p.lastGuardedTargetId = sub.targetPlayerId;
      }
    }
    if (p.role === 'druido' && sub?.targetPlayerId) {
      const finalTarget = resolveTarget(sub.targetPlayerId);
      if (finalTarget) {
        druidShieldCount.set(finalTarget, (druidShieldCount.get(finalTarget) ?? 0) + 1);
      }
    }
  }

  // 4. Wolf pack consensus vote
  const wolfVotes = new Map<string, number>();
  for (const p of alivePlayers) {
    if (p.role === 'lupo_mannaro' && !silencedIds.has(p.id)) {
      const sub = subs[p.id];
      if (sub?.targetPlayerId && byId.get(sub.targetPlayerId)?.alive) {
        wolfVotes.set(sub.targetPlayerId, (wolfVotes.get(sub.targetPlayerId) ?? 0) + 1);
      }
    }
  }

  let wolfVictimRawId: string | null = null;
  if (wolfVotes.size > 0) {
    let maxVotes = 0;
    const topTargets: string[] = [];
    for (const [tid, count] of wolfVotes.entries()) {
      if (count > maxVotes) {
        maxVotes = count;
        topTargets.length = 0;
        topTargets.push(tid);
      } else if (count === maxVotes) {
        topTargets.push(tid);
      }
    }
    wolfVictimRawId = topTargets[Math.floor(rng() * topTargets.length)] ?? null;
  }

  // Helper to attempt killing a target (respects Guardia & Druido)
  const pendingDeaths = new Set<string>();
  const tryAttack = (targetId: string | null, source: 'wolves' | 'assassin' | 'hunter' | 'prostitute') => {
    if (!targetId) return false;
    const target = byId.get(targetId);
    if (!target || !target.alive) return false;

    if (source === 'wolves' && (target.role === 'immortale' || target.role === 'figlio_dei_lupi')) {
      return false;
    }
    if (source !== 'prostitute' && guardedIds.has(targetId)) {
      return false;
    }
    if (source !== 'prostitute') {
      const shields = druidShieldCount.get(targetId) ?? 0;
      if (shields > 0) {
        druidShieldCount.set(targetId, shields - 1);
        return false;
      }
    }
    pendingDeaths.add(targetId);
    return true;
  };

  // Resolve wolf attack
  const wolfTargetFinal = resolveTarget(wolfVictimRawId);
  tryAttack(wolfTargetFinal, 'wolves');

  // Check if Matto is killed tonight -> cancels ALL other night powers!
  const mattoKilled = Array.from(pendingDeaths).some((id) => byId.get(id)?.role === 'matto');

  if (!mattoKilled) {
    // 5. Assassino attack
    for (const p of alivePlayers) {
      if (p.role === 'assassino' && !silencedIds.has(p.id)) {
        const sub = subs[p.id];
        if (sub && !sub.skip && sub.targetPlayerId) {
          tryAttack(resolveTarget(sub.targetPlayerId), 'assassin');
        }
      }
    }

    // 6. Cacciatore shot (if choosing to fire, both target and hunter die!)
    for (const p of alivePlayers) {
      if (p.role === 'cacciatore' && !silencedIds.has(p.id)) {
        const sub = subs[p.id];
        if (sub && !sub.skip && sub.targetPlayerId) {
          const finalTarget = resolveTarget(sub.targetPlayerId);
          if (finalTarget) {
            tryAttack(finalTarget, 'hunter');
            pendingDeaths.add(p.id);
          }
        }
      }
    }

    // 7. Prostituta visits a player: dies if target is a Lupo Mannaro (or dark wolf threat)
    for (const p of alivePlayers) {
      if (p.role === 'prostituta' && !silencedIds.has(p.id)) {
        const sub = subs[p.id];
        if (sub?.targetPlayerId) {
          const visited = byId.get(resolveTarget(sub.targetPlayerId) ?? '');
          if (visited) {
            if (visited.role === 'lupo_mannaro' || visited.faction === 'wolves') {
              tryAttack(p.id, 'prostitute');
            } else {
              pushNotice(room, p.id, {
                title: 'Notte Sicura',
                message: `Hai trascorso la notte con ${visited.name} e sei rimasta viva: non è un Lupo.`,
                tone: 'success',
              });
            }
          }
        }
      }
    }

    // 8. Vampiro bites a player: converts Villager to Vampiro, or dies if biting Lupo Mannaro
    for (const p of alivePlayers) {
      if (p.role === 'vampiro' && !silencedIds.has(p.id)) {
        const sub = subs[p.id];
        if (sub && !sub.skip && sub.targetPlayerId) {
          const finalTargetId = resolveTarget(sub.targetPlayerId);
          const victim = finalTargetId ? byId.get(finalTargetId) : undefined;
          if (victim && victim.alive) {
            if (victim.role === 'lupo_mannaro') {
              pendingDeaths.add(p.id);
            } else if (victim.faction === 'villager' && !guardedIds.has(victim.id)) {
              const shields = druidShieldCount.get(victim.id) ?? 0;
              if (shields > 0) {
                druidShieldCount.set(victim.id, shields - 1);
              } else {
                victim.role = 'vampiro';
                victim.faction = 'wolves';
                victim.soul = 'black';
                victim.transformedByVampire = true;
                pushNotice(room, victim.id, {
                  title: 'Morso del Vampiro',
                  message: 'Sei stato morso durante la notte! Ora sei un Vampiro (Anima Nera) e giochi con i Lupi.',
                  tone: 'danger',
                });
                pushNotice(room, p.id, {
                  title: 'Trasformazione Riuscita',
                  message: `${victim.name} è stato trasformato in Vampiro e ora è dalla tua parte.`,
                  tone: 'success',
                });
              }
            }
          }
        }
      }
    }

    // 9. Mitomane Night 1 copy
    if (room.round === 1) {
      for (const p of alivePlayers) {
        if (p.role === 'mitomane' && !silencedIds.has(p.id)) {
          const sub = subs[p.id];
          if (sub?.targetPlayerId) {
            const copied = byId.get(resolveTarget(sub.targetPlayerId) ?? '');
            if (copied && copied.role) {
              const copiedDef = ROLE_DEFINITIONS[copied.role];
              p.role = copied.role;
              p.faction = copied.faction ?? copiedDef.faction;
              p.soul = copied.soul ?? copiedDef.soul;
              pushNotice(room, p.id, {
                title: 'Identità Copiata',
                message: `Hai imitato ${copied.name}! Da ora sei ${copiedDef.name} (${p.faction === 'wolves' ? 'Fazione Lupi' : 'Fazione Villaggio'}).`,
                tone: p.faction === 'wolves' ? 'danger' : 'info',
              });
            }
          }
        }
      }
    }

    // 10. Information roles: Veggente, Civetta, Bardo
    for (const p of alivePlayers) {
      if (silencedIds.has(p.id)) continue;
      const sub = subs[p.id];
      if (!sub) continue;

      if (p.role === 'veggente' && sub.targetPlayerId) {
        const inspected = byId.get(resolveTarget(sub.targetPlayerId) ?? '');
        if (inspected) {
          if (inspected.role === 'matto') {
            pushNotice(room, p.id, {
              title: 'Visione del Veggente',
              message: `La sfera si oscura: l'anima di ${inspected.name} è nascosta e illeggibile.`,
              tone: 'info',
            });
          } else {
            const isBlack = inspected.soul === 'black';
            pushNotice(room, p.id, {
              title: 'Visione del Veggente',
              message: `${inspected.name} ha l'${isBlack ? 'Anima Nera (Lupi)' : 'Anima Bianca (Villaggio)'}.`,
              tone: isBlack ? 'danger' : 'success',
            });
          }
        }
      }

      if (p.role === 'civetta' && sub.targetRoleId) {
        const exists = room.players.some((pl) => pl.alive && pl.role === sub.targetRoleId);
        const roleName = ROLE_DEFINITIONS[sub.targetRoleId].name;
        pushNotice(room, p.id, {
          title: 'Richiamo della Civetta',
          message: exists
            ? `Sì: il personaggio ${roleName} è presente tra i giocatori vivi.`
            : `No: nessun giocatore vivo ha il ruolo di ${roleName}.`,
          tone: exists ? 'info' : 'success',
        });
      }

      if (p.role === 'bardo' && sub.targetPlayerId) {
        const inspected = byId.get(resolveTarget(sub.targetPlayerId) ?? '');
        if (inspected && inspected.role) {
          const roleName = ROLE_DEFINITIONS[inspected.role].name;
          pushNotice(room, p.id, {
            title: 'Canto del Bardo',
            message: `Hai svegliato ${inspected.name}: la sua vera identità è ${roleName}.`,
            tone: inspected.faction === 'wolves' ? 'danger' : 'info',
          });
        }
      }
    }
  }

  // 11. Apply deaths and check Phoenix resurrection from previous day's stake
  const revivedNames: string[] = [];
  for (const p of room.players) {
    if (p.phoenixRevivePending && !p.alive) {
      p.alive = true;
      p.phoenixRevivePending = false;
      p.phoenixUsed = true;
      revivedNames.push(p.name);
    }
  }

  const eliminatedIds: string[] = [];
  const eliminatedNames: string[] = [];
  let triggeredKamikaze: Player | null = null;

  for (const deadId of pendingDeaths) {
    const victim = byId.get(deadId);
    if (victim && victim.alive) {
      victim.alive = false;
      eliminatedIds.push(victim.id);
      eliminatedNames.push(victim.name);
      if (victim.role === 'kamikaze') {
        triggeredKamikaze = victim;
      }
    }
  }

  const summaryParts: string[] = [];
  if (eliminatedNames.length === 0) {
    summaryParts.push('Nessuno è stato eliminato durante la notte!');
  } else if (eliminatedNames.length === 1) {
    summaryParts.push(`Durante la notte è stato eliminato: ${eliminatedNames[0]}.`);
  } else {
    summaryParts.push(`Durante la notte sono stati eliminati: ${eliminatedNames.join(', ')}.`);
  }
  if (revivedNames.length > 0) {
    summaryParts.push(`La Fenice ${revivedNames.join(', ')} è rinata dalle ceneri!`);
  }
  if (mattoKilled) {
    summaryParts.push('La morte del Matto ha annullato tutti gli altri poteri notturni.');
  }

  const report: DawnReport = {
    round: room.round,
    eliminatedIds,
    eliminatedNames,
    revivedNames,
    mattoCancelledNight: mattoKilled,
    summaryText: summaryParts.join(' '),
  };
  room.lastDawnReport = report;

  if (triggeredKamikaze && room.players.some((p) => p.alive)) {
    room.kamikazeContext = {
      kamikazePlayerId: triggeredKamikaze.id,
      kamikazePlayerName: triggeredKamikaze.name,
      returnPhase: 'DAWN_DAY',
    };
    room.phase = 'KAMIKAZE_REVENGE';
    return report;
  }

  const win = checkWinCondition(room.players);
  if (win) {
    room.winner = win.winner;
    room.winReason = win.reason;
    room.phase = 'GAME_OVER';
  } else {
    room.phase = 'DAWN_DAY';
  }

  return report;
}

export function beginVotingPhase(room: GameRoom): void {
  room.phase = 'VOTING';
  room.dayVotes = {};
}

export function submitDayVote(
  room: GameRoom,
  voterId: string,
  targetId: string,
  mayorPower: 'none' | 'veto' | 'double' = 'none'
): { ok: true; allVoted: boolean } | { ok: false; error: string } {
  if (room.phase !== 'VOTING') {
    return { ok: false, error: 'Le votazioni non sono aperte.' };
  }
  const voter = room.players.find((p) => p.id === voterId && p.alive);
  if (!voter) {
    return { ok: false, error: 'Solo i giocatori vivi possono votare.' };
  }

  const useMayorPower = voter.role === 'sindaco' && !voter.mayorPowerUsed ? mayorPower : 'none';

  if (useMayorPower !== 'veto') {
    const target = room.players.find((p) => p.id === targetId && p.alive);
    if (!target) {
      return { ok: false, error: 'Seleziona un giocatore vivo da votare.' };
    }
    if (target.id === voter.id) {
      return { ok: false, error: 'Non puoi votare te stesso.' };
    }
  }

  room.dayVotes[voterId] = {
    voterId,
    targetId: useMayorPower === 'veto' ? '' : targetId,
    mayorPower: useMayorPower,
  };

  const aliveCount = room.players.filter((p) => p.alive).length;
  const voteCount = Object.keys(room.dayVotes).filter((id) =>
    room.players.some((p) => p.id === id && p.alive)
  ).length;

  return { ok: true, allVoted: voteCount >= aliveCount };
}

export function resolveVotingPhase(room: GameRoom): VoteReport {
  const byId = new Map(room.players.map((p) => [p.id, p]));
  const counts = new Map<string, number>();
  let mayorVetoed = false;

  for (const vote of Object.values(room.dayVotes)) {
    const voter = byId.get(vote.voterId);
    if (!voter || !voter.alive) continue;

    if (voter.role === 'sindaco' && !voter.mayorPowerUsed && vote.mayorPower === 'veto') {
      mayorVetoed = true;
      voter.mayorPowerUsed = true;
      break;
    }

    let weight = 1;
    if (voter.role === 'sindaco' && !voter.mayorPowerUsed && vote.mayorPower === 'double') {
      weight = 2;
      voter.mayorPowerUsed = true;
    }

    if (vote.targetId && byId.get(vote.targetId)?.alive) {
      counts.set(vote.targetId, (counts.get(vote.targetId) ?? 0) + weight);
    }
  }

  const tally = Array.from(counts.entries())
    .map(([playerId, votes]) => ({
      playerId,
      playerName: byId.get(playerId)?.name ?? 'Sconosciuto',
      votes,
    }))
    .sort((a, b) => b.votes - a.votes);

  let eliminatedId: string | null = null;
  let eliminatedName: string | null = null;
  let isTie = false;

  if (!mayorVetoed && tally.length > 0) {
    const topVotes = tally[0].votes;
    const leaders = tally.filter((t) => t.votes === topVotes);
    if (leaders.length === 1) {
      eliminatedId = leaders[0].playerId;
      eliminatedName = leaders[0].playerName;
    } else {
      isTie = true;
    }
  }

  let triggeredKamikaze: Player | null = null;

  if (eliminatedId) {
    const victim = byId.get(eliminatedId);
    if (victim && victim.alive) {
      victim.alive = false;
      if (victim.role === 'fenice' && !victim.phoenixUsed) {
        victim.phoenixRevivePending = true;
      }
      if (victim.role === 'kamikaze') {
        triggeredKamikaze = victim;
      }
    }
  }

  let summaryText = '';
  if (mayorVetoed) {
    summaryText = 'Il Sindaco ha usato il suo potere per annullare il rogo di oggi! Nessuno viene eliminato.';
  } else if (isTie || !eliminatedName) {
    summaryText = 'Votazione in parità o nessun voto valido: nessuno viene mandato al rogo.';
  } else {
    summaryText = `Il villaggio ha deciso: ${eliminatedName} viene mandato al rogo.`;
  }

  const report: VoteReport = {
    round: room.round,
    eliminatedId,
    eliminatedName,
    mayorVetoed,
    isTie,
    tally,
    summaryText,
  };
  room.lastVoteReport = report;

  if (triggeredKamikaze && room.players.some((p) => p.alive)) {
    room.kamikazeContext = {
      kamikazePlayerId: triggeredKamikaze.id,
      kamikazePlayerName: triggeredKamikaze.name,
      returnPhase: 'NIGHT',
    };
    room.phase = 'KAMIKAZE_REVENGE';
    return report;
  }

  const win = checkWinCondition(room.players);
  if (win) {
    room.winner = win.winner;
    room.winReason = win.reason;
    room.phase = 'GAME_OVER';
  } else {
    room.phase = 'VOTE_RESULT';
  }

  return report;
}

export function resolveKamikazeRevenge(
  room: GameRoom,
  kamikazePlayerId: string,
  targetId: string
): { ok: true; victimName: string } | { ok: false; error: string } {
  if (room.phase !== 'KAMIKAZE_REVENGE' || !room.kamikazeContext) {
    return { ok: false, error: 'Nessuna vendetta del Kamikaze attiva.' };
  }
  if (room.kamikazeContext.kamikazePlayerId !== kamikazePlayerId) {
    return { ok: false, error: 'Solo il Kamikaze può scegliere il bersaglio.' };
  }
  const victim = room.players.find((p) => p.id === targetId && p.alive);
  if (!victim) {
    return { ok: false, error: 'Seleziona un giocatore vivo da trascinare con te.' };
  }

  victim.alive = false;
  const nextPhase = room.kamikazeContext.returnPhase;
  room.kamikazeContext = null;

  if (nextPhase === 'DAWN_DAY' && room.lastDawnReport) {
    room.lastDawnReport.eliminatedIds.push(victim.id);
    room.lastDawnReport.eliminatedNames.push(`${victim.name} (Kamikaze)`);
    room.lastDawnReport.draggedByKamikaze = victim.name;
    room.lastDawnReport.summaryText += ` Il Kamikaze ha trascinato con sé ${victim.name}!`;
  } else if (nextPhase === 'NIGHT' && room.lastVoteReport) {
    room.lastVoteReport.draggedByKamikaze = victim.name;
    room.lastVoteReport.summaryText += ` Prima di cadere, il Kamikaze ha trascinato con sé ${victim.name}!`;
  }

  const win = checkWinCondition(room.players);
  if (win) {
    room.winner = win.winner;
    room.winReason = win.reason;
    room.phase = 'GAME_OVER';
  } else if (nextPhase === 'DAWN_DAY') {
    room.phase = 'DAWN_DAY';
  } else {
    room.phase = 'VOTE_RESULT';
  }

  return { ok: true, victimName: victim.name };
}

export function advanceToNextNight(room: GameRoom): void {
  room.round += 1;
  beginNightPhase(room);
}

export function projectClientState(room: GameRoom, viewerId: string): ClientGameView | null {
  const me = room.players.find((p) => p.id === viewerId);
  if (!me) return null;

  const isGameOver = room.phase === 'GAME_OVER';
  const alivePlayers = room.players.filter((p) => p.alive);

  let readyCount = 0;
  let totalCount = alivePlayers.length;

  if (room.phase === 'ROLE_REVEAL') {
    totalCount = room.players.length;
    readyCount = room.players.filter((p) => p.roleConfirmed).length;
  } else if (room.phase === 'NIGHT') {
    readyCount = alivePlayers.filter((p) => Boolean(room.nightSubmissions[p.id])).length;
  } else if (room.phase === 'DAWN_DAY') {
    readyCount = alivePlayers.filter((p) => p.dayReady).length;
  } else if (room.phase === 'VOTING') {
    readyCount = alivePlayers.filter((p) => Boolean(room.dayVotes[p.id])).length;
  }

  const players: PublicPlayer[] = room.players.map((p) => {
    const hasActed =
      room.phase === 'NIGHT'
        ? Boolean(room.nightSubmissions[p.id])
        : room.phase === 'VOTING'
          ? Boolean(room.dayVotes[p.id])
          : room.phase === 'ROLE_REVEAL'
            ? p.roleConfirmed
            : p.dayReady;

    const base: PublicPlayer = {
      id: p.id,
      name: p.name,
      avatarIndex: p.avatarIndex,
      isHost: p.isHost,
      connected: p.connected,
      alive: p.alive,
      roleConfirmed: p.roleConfirmed,
      dayReady: p.dayReady,
      hasActed,
    };

    if (isGameOver) {
      base.revealedRole = p.role;
      base.revealedOriginalRole = p.originalRole;
      base.revealedFaction = p.faction;
      base.transformedByVampire = p.transformedByVampire;
      const mine = room.suspicions.filter((s) => s.playerId === p.id);
      base.suspicionScore = { hits: mine.filter((s) => s.correct).length, total: mine.length };
    }

    return base;
  });

  // Only Lupo Mannaro / dark pack members see their fellow wolves
  const fellowWolves =
    me.faction === 'wolves'
      ? room.players
          .filter((p) => p.id !== me.id && p.faction === 'wolves' && p.role)
          .map((p) => ({
            id: p.id,
            name: p.name,
            alive: p.alive,
            role: p.role!,
            nightTargetId:
              room.phase === 'NIGHT' && me.alive && me.role === 'lupo_mannaro' && p.role === 'lupo_mannaro'
                ? room.nightSubmissions[p.id]?.targetPlayerId ?? null
                : null,
          }))
      : [];

  const mySub = room.nightSubmissions[me.id];
  const myVote = room.dayVotes[me.id];

  return {
    roomCode: room.code,
    phase: room.phase,
    round: room.round,
    preset: room.preset,
    activeDeck: getActiveDeck(room),
    players,
    me: {
      id: me.id,
      name: me.name,
      isHost: me.isHost,
      alive: me.alive,
      role: me.role,
      originalRole: me.originalRole,
      faction: me.faction,
      soul: me.soul,
      roleConfirmed: me.roleConfirmed,
      dayReady: me.dayReady,
      hasActed:
        room.phase === 'NIGHT'
          ? Boolean(mySub)
          : room.phase === 'VOTING'
            ? Boolean(myVote)
            : room.phase === 'ROLE_REVEAL'
              ? me.roleConfirmed
              : me.dayReady,
      mayorPowerUsed: me.mayorPowerUsed,
      lastGuardedTargetId: me.lastGuardedTargetId,
      fellowWolves,
      privateNotices: room.privateNotices[me.id] ?? [],
      currentSubmissionTargetId: mySub?.targetPlayerId ?? null,
      currentSubmissionRoleId: mySub?.targetRoleId ?? null,
      currentVoteTargetId: myVote?.targetId ?? null,
    },
    progress: {
      readyCount,
      totalCount,
    },
    lastDawnReport: room.lastDawnReport,
    lastVoteReport: room.lastVoteReport,
    kamikazeContext: room.kamikazeContext,
    winner: room.winner,
    winReason: room.winReason,
  };
}
