import React, { useEffect, useState } from 'react';
import { RoleArt, Sprite } from '../art/sprites';
import { PROVERB } from '../game/lore';
import { isPassiveAtNight, ROLE_DEFINITIONS, type RoleId } from '../game/roles';
import type { ClientGameView, PublicPlayer } from '../game/types';
import { fxConfirm, fxElimination, fxSelect, fxTap } from '../lib/feedback';
import { SecretCard } from './SecretCard';
import { Button, ChoiceGrid, Dialogue, joinNames, Seat, Stage, Village, type Choice } from './ui';

export interface GameActions {
  confirmRole: () => void;
  nightAction: (payload: { targetPlayerId?: string | null; targetRoleId?: RoleId | null; skip?: boolean }) => void;
  dayReady: () => void;
  vote: (targetId: string, mayorPower?: MayorPower) => void;
  kamikazeTarget: (targetId: string) => void;
  advancePhase: () => void;
  rematch: () => void;
}

type MayorPower = 'none' | 'veto' | 'double';

interface PhaseProps {
  game: ClientGameView;
  act: GameActions;
  onOpenMenu: () => void;
  /** Vero mentre lo stacco di fase copre ancora la schermata. */
  covered: boolean;
}

const hostName = (game: ClientGameView) => game.players.find((p) => p.isHost)?.name ?? 'chi conduce';

/** Testo al centro del banco quando non tocca a te. */
function Waiting({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex min-h-14 flex-1 items-center leading-tight">
      {children}
    </p>
  );
}

function HostSkip({ game, act, label }: { game: ClientGameView; act: GameActions; label: string }) {
  if (!game.me.isHost) return null;
  return (
    <button
      type="button"
      className="bottone-testo"
      onClick={() => {
        fxTap();
        act.advancePhase();
      }}
    >
      {label}
    </button>
  );
}

/* ---------------------------------------------------------------- La lettera */

function DealtView({ game, act, onOpenMenu }: PhaseProps) {
  const [peeked, setPeeked] = useState(false);
  const { me } = game;
  const late = game.players.filter((p) => !p.roleConfirmed);

  return (
    <main className="schermata" data-tone="tavolo">
      <Stage scene="portone" title="Il tuo ruolo" onMenu={onOpenMenu} />
      <Dialogue
        text={
          me.roleConfirmed
            ? 'In bocca al lupo. La lettera resta qui sotto: puoi rileggerla quando vuoi.'
            : 'È arrivata una lettera per te. Copri lo schermo con la mano, poi aprila.'
        }
      />

      {me.roleConfirmed ? (
        <div className="mt-5 pb-6">
          <Village
            players={game.players}
            meId={me.id}
            noteFor={(p) => (p.roleConfirmed ? 'ha letto' : 'sta leggendo')}
            emoteFor={(p) => (p.roleConfirmed ? 'si' : 'dubbio')}
          />
        </div>
      ) : (
        <div className="grid flex-1 place-items-center py-6 text-center">
          <SecretCard big tone="tavolo" game={game} onPeeked={() => setPeeked(true)} />
        </div>
      )}

      <div className="banco">
        {me.roleConfirmed ? (
          <>
            <SecretCard tone="tavolo" game={game} />
            <div className="flex-1">
              <Waiting>{late.length > 0 ? `Aspettiamo ${joinNames(late.slice(0, 4).map((p) => p.name))}.` : 'Ci siamo tutti.'}</Waiting>
              {late.length > 0 && <HostSkip game={game} act={act} label="Comincia lo stesso" />}
            </div>
          </>
        ) : (
          <Button
            className="flex-1"
            disabled={!peeked}
            onClick={() => {
              fxConfirm();
              act.confirmRole();
            }}
          >
            {peeked ? 'So chi sono' : 'Prima apri la lettera'}
          </Button>
        )}
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------- La notte */

/** Occhi chiusi: uguale per chi ha già scelto, qualunque cosa abbia scelto. */
function AsleepView({ game, act, onOpenMenu }: PhaseProps) {
  const { me, progress } = game;
  return (
    <main className="schermata" data-tone="notte">
      <Stage scene="notte" title={`Notte ${game.round}`} onMenu={onOpenMenu} />
      <Dialogue testId="night-waiting-title" text={me.alive ? 'Chiudi gli occhi.' : 'Occhi aperti, bocca chiusa.'}>
        {me.alive ? 'Posa il telefono a faccia in giù.' : 'Non sei più tra i vivi: puoi guardare tutto, ma non puoi dire niente.'}
      </Dialogue>
      <div className="grid flex-1 place-items-center py-6 text-center">
        <div className="grid justify-items-center">
          <Sprite name="lanterna" scale={5} className="notturno" />
          <p className="mt-5 text-[1.5rem]" role="status">
            {progress.readyCount} su {progress.totalCount} hanno finito
          </p>
          <HostSkip game={game} act={act} label="Chiudi la notte adesso" />
        </div>
      </div>
      <div className="banco">
        <SecretCard tone="notte" game={game} />
        <Waiting>Silenzio fino all’alba.</Waiting>
      </div>
    </main>
  );
}

function nightNote(role: RoleId, passive: boolean): string {
  if (passive) return 'Non succede niente, ma a fine partita vedrai se avevi fiuto.';
  switch (ROLE_DEFINITIONS[role].nightAction) {
    case 'wolf_kill':
      return 'Se siete più Lupi, conta la scelta con più voti. Sotto gli stemmi vedi chi punta chi.';
    case 'hunter_shoot':
      return 'Se spari, morirai anche tu.';
    case 'inspect_soul':
    case 'inspect_identity':
    case 'ask_role_presence':
    case 'visit_target':
      return "All'alba la risposta sarà nella tua lettera.";
    case 'protect':
      return 'Mai la stessa persona per due notti di fila.';
    default:
      return 'Rileggi la lettera se hai un dubbio.';
  }
}

function NightView(props: PhaseProps) {
  const { game, act, onOpenMenu } = props;
  const { me } = game;
  const [picked, setPicked] = useState('');
  const role = me.role;

  if (!me.alive || me.hasActed || !role) return <AsleepView {...props} />;

  const def = ROLE_DEFINITIONS[role];
  const passive = isPassiveAtNight(role, game.round);
  const asksRole = def.nightAction === 'ask_role_presence';
  const packPicks = new Map<string, string[]>();
  for (const w of me.fellowWolves) {
    if (w.nightTargetId) packPicks.set(w.nightTargetId, [...(packPicks.get(w.nightTargetId) ?? []), w.name]);
  }

  const choices: Choice[] = asksRole
    ? [...new Set(game.activeDeck)]
        .filter((id) => id !== 'civetta')
        .map((id) => ({
          id,
          content: (
            <div className="posto-faccia">
              <span className="posto-volto">
                <RoleArt role={id} scale="var(--volto) * 0.8" />
              </span>
              <span className="posto-nome">{ROLE_DEFINITIONS[id].name}</span>
              <span className="posto-nota" />
            </div>
          ),
        }))
    : game.players
        .filter((p) => p.alive && (p.id !== me.id || (def.allowSelf && !passive)))
        .map((p) => {
          const inPack = def.nightAction === 'wolf_kill' && me.fellowWolves.some((w) => w.id === p.id);
          const guarded = def.nightAction === 'protect' && me.lastGuardedTargetId === p.id;
          const pack = packPicks.get(p.id);
          const note = inPack ? 'con te' : guarded ? 'già ieri' : pack ? `${joinNames(pack)} qui` : undefined;
          return { id: p.id, disabled: inPack || guarded, content: <Seat player={p} meId={me.id} note={note} /> };
        });

  const skipLabel = passive ? 'Non sospetto di nessuno' : def.allowSkip ? 'Stanotte non faccio nulla' : null;

  return (
    <main className="schermata" data-tone="notte">
      <Stage scene="notte" title={`Notte ${game.round}`} onMenu={onOpenMenu} />
      {/* Finestra alta uguale per tutti: la griglia parte dallo stesso punto qualunque sia il ruolo */}
      <div className="grid min-h-[8.5rem]">
        <Dialogue text={passive ? 'Di chi sospetti?' : def.nightPrompt}>{nightNote(role, passive)}</Dialogue>
      </div>
      <div className="mt-6 pb-6">
        <ChoiceGrid label={passive ? 'Di chi sospetti?' : def.nightPrompt} choices={choices} value={picked} onChange={setPicked} />
        {skipLabel && (
          <button
            type="button"
            className="bottone-testo mt-3"
            onClick={() => {
              fxConfirm();
              act.nightAction({ skip: true });
            }}
          >
            {skipLabel}
          </button>
        )}
      </div>
      <div className="banco">
        <SecretCard tone="notte" game={game} />
        {/* Il bottone non dice mai cosa stai facendo: lo legge anche il vicino. */}
        <Button
          className="flex-1"
          disabled={!picked}
          onClick={() => {
            fxConfirm();
            act.nightAction(asksRole ? { targetRoleId: picked as RoleId } : { targetPlayerId: picked });
          }}
        >
          Conferma
        </Button>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ Il giorno */

function DayView({ game, act, onOpenMenu, covered }: PhaseProps) {
  const { me, lastDawnReport: report } = game;
  const [revealed, setRevealed] = useState(false);
  const deadTonight = new Set(report?.eliminatedIds ?? []);
  const names = game.players.filter((p) => deadTonight.has(p.id) && p.id !== me.id).map((p) => p.name);
  const itsMe = deadTonight.has(me.id);

  // Un respiro tra l'alba e la notizia: è il momento in cui al tavolo si alzano gli occhi
  useEffect(() => {
    if (covered || revealed) return;
    const t = window.setTimeout(() => {
      setRevealed(true);
      if (deadTonight.size > 0) fxElimination();
    }, 1100);
    return () => clearTimeout(t);
  }, [covered, revealed]);

  const coveredIds = new Set(
    game.players.filter((p) => !p.alive && (revealed || !deadTonight.has(p.id))).map((p) => p.id)
  );
  const others = game.players.filter((p) => p.alive && !p.isHost);
  const ready = others.filter((p) => p.dayReady).length;

  let headline = 'Il villaggio si sveglia…';
  if (revealed) {
    if (itsMe) headline = names.length ? `Tu e ${joinNames(names)} non aprite gli occhi.` : 'Tu non apri gli occhi.';
    else if (names.length) headline = `${joinNames(names)} non ${names.length > 1 ? 'aprono' : 'apre'} gli occhi.`;
    else headline = 'Stanotte non è morto nessuno.';
  }

  return (
    <main className="schermata" data-tone="giorno">
      <Stage scene="giorno" title={`Giorno ${game.round}`} onMenu={onOpenMenu} />
      <Dialogue text={headline} testId={revealed && deadTonight.size > 0 ? 'dawn-victims' : undefined}>
        {revealed && (
          <>
            {!report?.draggedByKamikaze && !report?.revivedNames.length && !report?.mattoCancelledNight && (
              <p>{deadTonight.size > 0 ? 'Chi è stato? Parlatene.' : 'Ma il Lupo è ancora tra voi. Parlatene.'}</p>
            )}
            {report?.draggedByKamikaze && <p>Il Kamikaze ha trascinato con sé {report.draggedByKamikaze}.</p>}
            {report && report.revivedNames.length > 0 && (
              <p>La Fenice rinasce: {joinNames(report.revivedNames)} torna in gioco.</p>
            )}
            {report?.mattoCancelledNight && <p>È morto il Matto: stanotte nessun altro potere ha funzionato.</p>}
          </>
        )}
      </Dialogue>

      <div className="mt-4 pb-6">
        <Village
          players={game.players}
          meId={me.id}
          coveredIds={coveredIds}
          noteFor={(p) => (p.alive && p.dayReady ? 'vuole votare' : undefined)}
          emoteFor={(p) => (p.alive && p.dayReady ? 'esclama' : undefined)}
        />
      </div>

      <div className="banco">
        <SecretCard tone="giorno" game={game} />
        {me.isHost ? (
          <div className="flex-1">
            <p className="mb-2 text-[1.125rem] leading-none">
              {ready > 0 ? `Vogliono votare in ${ready} su ${others.length}.` : 'Il voto lo apri tu.'}
            </p>
            <Button
              className="w-full"
              disabled={!revealed}
              onClick={() => {
                fxConfirm();
                act.advancePhase();
              }}
            >
              Apri la votazione
            </Button>
          </div>
        ) : !me.alive ? (
          <Waiting>Non sei più tra i vivi: ascolta e non dire niente.</Waiting>
        ) : me.dayReady ? (
          <Waiting>Il voto lo apre {hostName(game)}. Intanto parlatene.</Waiting>
        ) : (
          <Button
            className="flex-1"
            disabled={!revealed}
            onClick={() => {
              fxTap();
              act.dayReady();
            }}
          >
            Per me si può votare
          </Button>
        )}
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------- Il voto */

const MAYOR_OPTIONS: Array<{ id: MayorPower; label: string }> = [
  { id: 'none', label: 'Voto normale' },
  { id: 'double', label: 'Il mio voto vale doppio' },
  { id: 'veto', label: 'Annullo il rogo' },
];

function PyreStage({ title, onMenu }: { title: string; onMenu: () => void }) {
  return (
    <Stage scene="rogo" title={title} onMenu={onMenu}>
      <span className="absolute inset-x-0 bottom-7 grid justify-center">
        <Sprite name="fuoco" scale={4} className="fiamma" />
      </span>
    </Stage>
  );
}

function VoteView({ game, act, onOpenMenu }: PhaseProps) {
  const { me, progress } = game;
  const [picked, setPicked] = useState('');
  const [power, setPower] = useState<MayorPower>('none');
  const [showPower, setShowPower] = useState(false);

  if (!me.alive || me.hasActed) {
    const late = game.players.filter((p) => p.alive && !p.hasActed);
    return (
      <main className="schermata" data-tone="rogo">
        <PyreStage title="Al rogo" onMenu={onOpenMenu} />
        <Dialogue text={me.alive ? 'Hai votato. Il fuoco è già acceso.' : 'I vivi stanno votando.'}>
          {progress.readyCount} voti su {progress.totalCount}
        </Dialogue>
        <div className="mt-6 pb-6">
          <Village
            players={game.players}
            meId={me.id}
            noteFor={(p) => (p.alive ? (p.hasActed ? 'ha votato' : 'ci pensa') : undefined)}
            emoteFor={(p) => (p.alive ? (p.hasActed ? 'si' : 'dubbio') : undefined)}
          />
        </div>
        <div className="banco">
          <SecretCard tone="rogo" game={game} />
          <div className="flex-1">
            <Waiting>{late.length > 0 ? `Si aspetta ${joinNames(late.slice(0, 4).map((p) => p.name))}.` : 'Si contano i voti.'}</Waiting>
            {late.length > 0 && <HostSkip game={game} act={act} label="Chiudi il voto adesso" />}
          </div>
        </div>
      </main>
    );
  }

  const target = game.players.find((p) => p.id === picked);
  const veto = power === 'veto';

  return (
    <main className="schermata" data-tone="rogo">
      <PyreStage title="Al rogo" onMenu={onOpenMenu} />
      <Dialogue text={veto ? 'Oggi non brucia nessuno.' : 'Chi mandi al rogo?'}>
        {!veto && 'Chi prende più voti esce dal gioco. In parità, nessuno.'}
      </Dialogue>

      <div className="mt-6 pb-6">
        {!veto && (
          <ChoiceGrid
            label="Chi mandi al rogo?"
            choices={game.players
              .filter((p) => p.alive && p.id !== me.id)
              .map((p) => ({ id: p.id, content: <Seat player={p} meId={me.id} note={p.hasActed ? 'ha votato' : undefined} emote={p.hasActed ? 'si' : undefined} />,
              }))}
            value={picked}
            onChange={setPicked}
          />
        )}

        {me.role === 'sindaco' && !me.mayorPowerUsed && (
          <div className="mt-4">
            <button type="button" className="bottone-testo" aria-expanded={showPower} onClick={() => setShowPower((v) => !v)}>
              Il tuo potere, una volta sola
            </button>
            {showPower && (
              <fieldset className="grid gap-1">
                <legend className="sr-only">Potere del Sindaco</legend>
                {MAYOR_OPTIONS.map((o) => (
                  <label key={o.id} className="flex min-h-12 items-center gap-4 pl-1">
                    <input
                      type="radio"
                      name="potere"
                      className="pallino"
                      checked={power === o.id}
                      onChange={() => {
                        fxSelect();
                        setPower(o.id);
                      }}
                    />
                    {o.label}
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        )}
      </div>

      <div className="banco">
        <SecretCard tone="rogo" game={game} />
        <Button
          className="min-w-0 flex-1"
          disabled={!veto && !target}
          onClick={() => {
            fxConfirm();
            act.vote(veto ? '' : picked, power);
          }}
        >
          <span className="min-w-0 [overflow-wrap:anywhere]">{veto ? 'Annulla il rogo' : target ? `Vota ${target.name}` : 'Scegli qualcuno'}</span>
        </Button>
      </div>
    </main>
  );
}

/** I voti come torce: si contano a colpo d'occhio, senza barre né percentuali. */
function Torches({ n }: { n: number }) {
  return (
    <span className="flex flex-wrap gap-1.5" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <Sprite key={i} name="torcia" scale={2.5} />
      ))}
    </span>
  );
}

function VerdictView({ game, act, onOpenMenu }: PhaseProps) {
  const { me, lastVoteReport: report } = game;
  const burnedId = report?.eliminatedId ?? null;
  const [turned, setTurned] = useState(false);

  // Prima si leggono i voti, poi compare la lapide
  useEffect(() => {
    const t = window.setTimeout(() => {
      setTurned(true);
      if (burnedId) fxElimination();
    }, 900);
    return () => clearTimeout(t);
  }, [burnedId]);

  if (!report) return null;
  const coveredIds = new Set(game.players.filter((p) => !p.alive && (turned || p.id !== burnedId)).map((p) => p.id));
  const burnedMe = report.eliminatedId === me.id;
  const headline = report.eliminatedName
    ? burnedMe
      ? 'Il villaggio brucia te.'
      : `Il villaggio brucia ${report.eliminatedName}.`
    : report.mayorVetoed
      ? 'Il Sindaco spegne il rogo.'
      : report.isTie
        ? 'Parità: non brucia nessuno.'
        : 'Nessun voto, nessun rogo.';

  return (
    <main className="schermata" data-tone="rogo">
      <PyreStage title="Il verdetto" onMenu={onOpenMenu} />
      <Dialogue text={headline} testId={report.eliminatedName ? 'vote-eliminated-name' : undefined}>
        {report.draggedByKamikaze
          ? `Era il Kamikaze, e ha trascinato con sé ${report.draggedByKamikaze}.`
          : `«${report.eliminatedName ? PROVERB.burned : report.mayorVetoed ? PROVERB.veto : PROVERB.tie}»`}
      </Dialogue>

      {report.tally.length > 0 && (
        <ul className="carta -mx-1.5 mt-2" aria-label="Voti">
          {report.tally.map((row) => (
            <li key={row.playerId} className="flex items-center gap-3 border-b-3 border-[var(--riga)] py-1.5 last:border-0">
              <span className="w-28 shrink-0 leading-none [overflow-wrap:anywhere]">{row.playerName}</span>
              <span className="flex-1">
                <Torches n={row.votes} />
              </span>
              <span className="text-[1.625rem]">
                {row.votes}
                <span className="sr-only"> voti</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 pb-6">
        <Village players={game.players} meId={me.id} coveredIds={coveredIds} />
      </div>

      <div className="banco">
        <SecretCard tone="rogo" game={game} />
        {me.isHost ? (
          <Button
            className="flex-1"
            onClick={() => {
              fxConfirm();
              act.advancePhase();
            }}
          >
            Fai scendere la notte
          </Button>
        ) : (
          <Waiting>Tra poco {hostName(game)} fa scendere la notte.</Waiting>
        )}
      </div>
    </main>
  );
}

function KamikazeView({ game, act, onOpenMenu }: PhaseProps) {
  const [picked, setPicked] = useState('');
  const ctx = game.kamikazeContext;
  if (!ctx) return null;
  const mine = ctx.kamikazePlayerId === game.me.id;
  const target = game.players.find((p) => p.id === picked);

  return (
    <main className="schermata" data-tone="rogo">
      <PyreStage title="Il Kamikaze" onMenu={onOpenMenu} />
      <Dialogue
        text={mine ? 'Sei fuori, ma non da solo. Chi porti con te?' : `${ctx.kamikazePlayerName} era il Kamikaze, e sta scegliendo chi portare con sé.`}
      />
      {mine ? (
        <>
          <div className="mt-6 pb-6">
            <ChoiceGrid
              label="Chi porti con te?"
              choices={game.players.filter((p) => p.alive).map((p) => ({ id: p.id, content: <Seat player={p} meId={game.me.id} /> }))}
              value={picked}
              onChange={setPicked}
            />
          </div>
          <div className="banco">
            <Button
              className="flex-1"
              disabled={!target}
              onClick={() => {
                fxConfirm();
                act.kamikazeTarget(picked);
              }}
            >
              {target ? `Trascina ${target.name}` : 'Scegli qualcuno'}
            </Button>
          </div>
        </>
      ) : (
        <div className="grid flex-1 place-items-center py-6">
          <Sprite name="clessidra" scale={5} />
        </div>
      )}
    </main>
  );
}

/* ------------------------------------------------------------------- La fine */

function finalRoleName(p: PublicPlayer): string {
  if (!p.revealedRole) return 'Sconosciuto';
  const now = ROLE_DEFINITIONS[p.revealedRole].name;
  const before = p.revealedOriginalRole && ROLE_DEFINITIONS[p.revealedOriginalRole].name;
  return before && before !== now ? `${now}, prima ${before}` : now;
}

function FinaleView({ game, act, onOpenMenu }: PhaseProps) {
  const { me, winner } = game;
  const wolvesWon = winner === 'wolves';
  const iWon = me.faction === winner;
  const sorted = [...game.players].sort((a, b) => Number(b.revealedFaction === 'wolves') - Number(a.revealedFaction === 'wolves'));

  const best = Math.max(0, ...game.players.map((p) => p.suspicionScore?.hits ?? 0));
  const noses = best > 0 ? game.players.filter((p) => p.suspicionScore?.hits === best) : [];

  return (
    <main className="schermata" data-tone={wolvesWon ? 'rogo' : 'giorno'}>
      <Stage scene={wolvesWon ? 'lupo' : 'giorno'} title={wolvesWon ? 'Vincono i Lupi' : 'Vince il villaggio'} onMenu={onOpenMenu} />
      <Dialogue testId="victory-banner" text={iWon ? 'Hai vinto!' : 'Hai perso.'}>
        «{wolvesWon ? PROVERB.wolvesWin : PROVERB.villageWins}»
      </Dialogue>

      <div className="mt-3 flex items-center gap-4">
        <Sprite name={wolvesWon ? 'stendardo-lupi' : 'stendardo-villaggio'} scale={3} className="shrink-0" />
        <p className="leading-tight">
          {me.role && `Eri: ${ROLE_DEFINITIONS[me.role].name}. `}
          {me.alive ? 'E sei ancora in piedi.' : iWon ? 'Anche se non l’hai visto coi tuoi occhi.' : ''}
        </p>
      </div>

      {noses.length > 0 && (
        <p className="mt-4 leading-tight">
          <span className="oro">Il miglior fiuto è di {joinNames(noses.map((p) => p.name))}:</span>{' '}
          {best === 1 ? 'un sospetto giusto' : `${best} sospetti giusti`} durante la notte.
        </p>
      )}

      <h2 className="mt-6 mb-3 text-[1.75rem] leading-none">Chi era chi</h2>
      <ul className="posti pb-6" data-testid="gameover-roles-list">
        {sorted.map((p) => (
          <li key={p.id} className="posto-faccia posto">
            <span className="posto-volto">{p.revealedRole && <RoleArt role={p.revealedRole} scale="var(--volto) * 0.8" />}</span>
            <span className="posto-nome">{p.name}</span>
            <span className={`posto-nota ${p.revealedFaction === 'wolves' ? '!text-[#ff9d84]' : ''}`}>{finalRoleName(p)}</span>
          </li>
        ))}
      </ul>

      <div className="banco">
        {me.isHost ? (
          <Button
            className="flex-1"
            onClick={() => {
              fxConfirm();
              act.rematch();
            }}
          >
            Un’altra partita
          </Button>
        ) : (
          <Waiting>Resta qui: se {hostName(game)} riapre il tavolo, sei già dentro.</Waiting>
        )}
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */

const VIEWS: Partial<Record<ClientGameView['phase'], React.ComponentType<PhaseProps>>> = {
  ROLE_REVEAL: DealtView,
  NIGHT: NightView,
  DAWN_DAY: DayView,
  VOTING: VoteView,
  VOTE_RESULT: VerdictView,
  KAMIKAZE_REVENGE: KamikazeView,
  GAME_OVER: FinaleView,
};

export function GamePlayViews(props: PhaseProps) {
  const View = VIEWS[props.game.phase];
  // La chiave azzera le scelte locali a ogni nuova fase
  return View ? <View key={`${props.game.phase}-${props.game.round}`} {...props} /> : null;
}
