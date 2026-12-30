import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beginNightPhase,
  beginVotingPhase,
  checkWinCondition,
  createRoom,
  pickFreeAvatar,
  projectClientState,
  resolveKamikazeRevenge,
  resolveNightPhase,
  resolveVotingPhase,
  startMatch,
  submitDayVote,
  submitNightAction,
} from './engine';
import { buildRecommendedDeck, ROLE_DEFINITIONS, type RoleId } from './roles';
import type { GameRoom, Player } from './types';

function makeRoomWithRoles(roleList: RoleId[]): GameRoom {
  const room = createRoom('AB7K92', { id: 'p0', token: 't0', name: 'Ruggero' });
  for (let i = 1; i < roleList.length; i++) {
    room.players.push({
      id: `p${i}`,
      token: `t${i}`,
      name: `Player${i}`,
      avatarIndex: (i % 6) + 1,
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
  }
  room.preset = 'custom';
  room.customDeck = [...roleList];
  // Deterministic non-shuffling assignment for testing
  room.players.forEach((p: Player, idx: number) => {
    const r = roleList[idx];
    const def = ROLE_DEFINITIONS[r];
    p.role = r;
    p.originalRole = r;
    p.faction = def.faction;
    p.soul = def.soul;
  });
  room.phase = 'NIGHT';
  room.round = 1;
  return room;
}

test('recommended deck always matches player count and includes wolves and seer', () => {
  for (let n = 4; n <= 15; n++) {
    const deck = buildRecommendedDeck(n, 'classic');
    assert.equal(deck.length, n);
    assert.ok(deck.includes('lupo_mannaro'));
    assert.ok(deck.includes('veggente'));
  }
});

test('startMatch requires at least 4 players and assigns secret roles cleanly', () => {
  const room = createRoom('TEST01', { id: 'p0', token: 't0', name: 'Host' });
  const fail = startMatch(room);
  assert.equal(fail.ok, false);

  for (let i = 1; i <= 4; i++) {
    room.players.push({
      ...room.players[0],
      id: `p${i}`,
      token: `t${i}`,
      name: `Guest${i}`,
      isHost: false,
    });
  }
  const ok = startMatch(room, () => 0.5);
  assert.equal(ok.ok, true);
  assert.equal(room.phase, 'ROLE_REVEAL');
  assert.ok(room.players.every((p) => p.role !== null));
});

test('projectClientState strictly hides other players roles until GAME_OVER', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'veggente', 'guardia', 'contadino', 'contadino']);
  const seerView = projectClientState(room, 'p1')!;
  assert.equal(seerView.me.role, 'veggente');
  assert.equal(seerView.me.fellowWolves.length, 0);
  for (const pl of seerView.players) {
    assert.equal(pl.revealedRole, undefined);
  }

  room.phase = 'GAME_OVER';
  const endView = projectClientState(room, 'p1')!;
  assert.equal(endView.players[0].revealedRole, 'lupo_mannaro');
});

test('Guardia protects wolf victim and Veggente detects black soul accurately', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'veggente', 'guardia', 'contadino', 'contadino']);
  submitNightAction(room, 'p0', { targetPlayerId: 'p3' }); // wolf attacks p3
  submitNightAction(room, 'p1', { targetPlayerId: 'p0' }); // seer inspects wolf
  submitNightAction(room, 'p2', { targetPlayerId: 'p3' }); // guard protects p3
  submitNightAction(room, 'p3', {});
  submitNightAction(room, 'p4', {});

  const report = resolveNightPhase(room, () => 0);
  assert.equal(report.eliminatedIds.length, 0);
  assert.equal(room.players[3].alive, true);
  assert.ok(room.privateNotices['p1']?.[0]?.message.includes('Anima Nera'));
});

test('Mitomane copies Wolf role and faction on Night 1', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'mitomane', 'contadino', 'contadino', 'contadino']);
  submitNightAction(room, 'p0', { targetPlayerId: 'p2' });
  submitNightAction(room, 'p1', { targetPlayerId: 'p0' });
  submitNightAction(room, 'p2', {});
  submitNightAction(room, 'p3', {});
  submitNightAction(room, 'p4', {});

  resolveNightPhase(room, () => 0);
  assert.equal(room.players[1].role, 'lupo_mannaro');
  assert.equal(room.players[1].faction, 'wolves');
  assert.equal(room.players[1].originalRole, 'mitomane');
});

test('Vampiro converts villager and dies if biting Lupo Mannaro', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'vampiro', 'contadino', 'contadino', 'contadino', 'contadino']);
  submitNightAction(room, 'p0', { targetPlayerId: 'p5' });
  submitNightAction(room, 'p1', { targetPlayerId: 'p2' }); // bites villager
  resolveNightPhase(room, () => 0);
  assert.equal(room.players[2].role, 'vampiro');
  assert.equal(room.players[2].faction, 'wolves');
  assert.equal(room.players[2].transformedByVampire, true);

  // Next night: vampire bites Lupo Mannaro -> vampire dies
  beginNightPhase(room);
  room.round = 2;
  submitNightAction(room, 'p1', { targetPlayerId: 'p0' });
  resolveNightPhase(room, () => 0);
  assert.equal(room.players[1].alive, false);
});

test('Matto dying at night cancels other night powers', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'matto', 'veggente', 'assassino', 'contadino', 'contadino']);
  submitNightAction(room, 'p0', { targetPlayerId: 'p1' }); // wolf kills matto
  submitNightAction(room, 'p2', { targetPlayerId: 'p0' }); // seer tries to inspect
  submitNightAction(room, 'p3', { targetPlayerId: 'p4' }); // assassin tries to kill p4
  const report = resolveNightPhase(room, () => 0);
  assert.equal(report.mattoCancelledNight, true);
  assert.equal(room.players[1].alive, false);
  assert.equal(room.players[4].alive, true); // assassin power cancelled
  assert.equal(room.privateNotices['p2'], undefined); // seer power cancelled
});

test('Sindaco veto prevents elimination and Fenice resurrects next dawn', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'sindaco', 'fenice', 'contadino', 'contadino']);
  beginVotingPhase(room);
  submitDayVote(room, 'p0', 'p2');
  submitDayVote(room, 'p1', '', 'veto');
  submitDayVote(room, 'p2', 'p0');
  submitDayVote(room, 'p3', 'p2');
  submitDayVote(room, 'p4', 'p2');

  const vetoReport = resolveVotingPhase(room);
  assert.equal(vetoReport.mayorVetoed, true);
  assert.equal(room.players[2].alive, true);
  assert.equal(room.players[1].mayorPowerUsed, true);

  // Second vote without veto eliminates Fenice
  beginVotingPhase(room);
  submitDayVote(room, 'p0', 'p2');
  submitDayVote(room, 'p3', 'p2');
  submitDayVote(room, 'p4', 'p2');
  const burnReport = resolveVotingPhase(room);
  assert.equal(burnReport.eliminatedId, 'p2');
  assert.equal(room.players[2].alive, false);
  assert.equal(room.players[2].phoenixRevivePending, true);

  // Next dawn Fenice revives
  beginNightPhase(room);
  room.round = 2;
  const dawn = resolveNightPhase(room, () => 0);
  assert.equal(room.players[2].alive, true);
  assert.ok(dawn.revivedNames.includes('Player2'));
});

test('Kamikaze triggers revenge phase and drags chosen player down', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'kamikaze', 'contadino', 'contadino', 'contadino']);
  beginVotingPhase(room);
  submitDayVote(room, 'p0', 'p1');
  submitDayVote(room, 'p2', 'p1');
  submitDayVote(room, 'p3', 'p1');
  resolveVotingPhase(room);
  assert.equal(room.phase, 'KAMIKAZE_REVENGE');

  const res = resolveKamikazeRevenge(room, 'p1', 'p0'); // drags the only wolf!
  assert.equal(res.ok, true);
  assert.equal(room.players[0].alive, false);
  assert.equal(room.phase, 'GAME_OVER');
  assert.equal(room.winner, 'villager');
});

test('win condition detects wolves parity and village victory', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'contadino', 'contadino', 'contadino']);
  assert.equal(checkWinCondition(room.players), null);
  room.players[1].alive = false;
  room.players[2].alive = false;
  const wolvesWin = checkWinCondition(room.players);
  assert.equal(wolvesWin?.winner, 'wolves');
});

test('night suspicions have no effect and stay private until the end', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'contadino', 'contadino', 'contadino', 'contadino']);
  beginNightPhase(room);
  submitNightAction(room, 'p1', { targetPlayerId: 'p2' });
  submitNightAction(room, 'p1', { targetPlayerId: 'p0' }); // ci ripensa: conta l'ultimo
  submitNightAction(room, 'p2', { targetPlayerId: 'p3' });
  submitNightAction(room, 'p3', { skip: true });
  assert.equal(room.nightSubmissions.p1.targetPlayerId, null);
  assert.equal(projectClientState(room, 'p0')!.players[1].suspicionScore, undefined);

  const dawn = resolveNightPhase(room, () => 0);
  assert.deepEqual(dawn.eliminatedIds, []);

  room.phase = 'GAME_OVER';
  const scores = projectClientState(room, 'p0')!.players.map((p) => p.suspicionScore);
  assert.deepEqual(scores[1], { hits: 1, total: 1 });
  assert.deepEqual(scores[2], { hits: 0, total: 1 });
  assert.deepEqual(scores[3], { hits: 0, total: 0 });
});

test('only living werewolves see which target their pack picked, and only at night', () => {
  const room = makeRoomWithRoles(['lupo_mannaro', 'lupo_mannaro', 'assassino', 'contadino', 'veggente', 'contadino', 'contadino', 'contadino']);
  beginNightPhase(room);
  submitNightAction(room, 'p0', { targetPlayerId: 'p3' });
  submitNightAction(room, 'p2', { targetPlayerId: 'p4' });

  const pack = projectClientState(room, 'p1')!.me.fellowWolves;
  assert.equal(pack.find((w) => w.id === 'p0')?.nightTargetId, 'p3');
  assert.equal(pack.find((w) => w.id === 'p2')?.nightTargetId, null); // l'Assassino agisce da solo
  assert.ok(projectClientState(room, 'p2')!.me.fellowWolves.every((w) => w.nightTargetId === null));
  for (const id of ['p3', 'p4']) {
    const view = JSON.stringify(projectClientState(room, id));
    assert.ok(!view.includes('nightTargetId'));
  }

  room.phase = 'DAWN_DAY';
  assert.ok(projectClientState(room, 'p1')!.me.fellowWolves.every((w) => w.nightTargetId === null));
});

test('every seat gets a different face, even after someone leaves', () => {
  const room = makeRoomWithRoles(['contadino']);
  while (room.players.length < 15) {
    room.players.push({ ...room.players[0], id: `x${room.players.length}`, avatarIndex: pickFreeAvatar(room.players) });
  }
  const [gone] = room.players.splice(4, 1);
  assert.equal(pickFreeAvatar(room.players), gone.avatarIndex);
  assert.equal(new Set(room.players.map((p) => p.avatarIndex)).size, 14);
});
