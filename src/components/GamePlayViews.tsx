import React, { useEffect, useState } from 'react';
import { CardBack } from '../art/emblems';
import { RoleFigure } from '../art/figures';
import { PROVERB } from '../game/lore';
import { isPassiveAtNight, ROLE_DEFINITIONS, type RoleId } from '../game/roles';
import type { ClientGameView, PublicPlayer } from '../game/types';
import { fxConfirm, fxElimination, fxSelect, fxTap } from '../lib/feedback';
import { SecretCard } from './SecretCard';
import { Button, ChoiceGrid, joinNames, Proverb, Seat, TopBar, Village, type Choice } from './ui';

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
  /** Vero mentre la carta di fase sta ancora girando sopra la schermata. */
  covered: boolean;
}

const hostName = (game: ClientGameView) => game.players.find((p) => p.isHost)?.name ?? 'chi conduce';

/** Testo al centro del banco quando non tocca a te. */
function Waiting({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex min-h-14 flex-1 items-center leading-tight font-semibold">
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

/* ------------------------------------------------------------------ Le carte */

function DealtView({ game, act, onOpenMenu }: PhaseProps) {
  const [peeked, setPeeked] = useState(false);
  const { me } = game;
  const late = game.players.filter((p) => !p.roleConfirmed);

  return (
    <main className="schermata" data-tone="tavolo">
      <TopBar title={me.roleConfirmed ? 'In bocca al lupo' : 'La tua carta'} onMenu={onOpenMenu} />
      <p className="mt-2 text-[var(--su-campo-2)]">
        {me.roleConfirmed ? 'La carta resta qui sotto: puoi riguardarla quando vuoi.' : 'Copri lo schermo con la mano, poi guardala.'}
      </p>

      {me.roleConfirmed ? (
        <div className="mt-5 pb-6">
          <Village players={game.players} meId={me.id} noteFor={(p) => (p.roleConfirmed ? 'ha guardato' : 'sta guardando')} />
        </div>
      ) : (
        <div className="grid flex-1 place-items-center py-6 text-center">
          <SecretCard big game={game} onPeeked={() => setPeeked(true)} />
        </div>
      )}

      <div className="banco">
        {me.roleConfirmed ? (
          <>
            <SecretCard game={game} />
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
            {peeked ? 'So chi sono' : 'Prima guarda la carta'}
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
    <main className="schermata relative" data-tone="notte">
      <CardBack className="fixed inset-0 h-full w-full" />
      <div className="relative z-10 -mx-[1.125rem] -mt-4 bg-[var(--campo)] px-[1.125rem] pt-4 pb-2">
        <TopBar title={`Notte ${game.round}`} onMenu={onOpenMenu} />
      </div>
      <div className="relative z-10 grid flex-1 place-items-end pb-8">
        <div className="w-full rounded-xl bg-[var(--campo)] p-6 text-center">
          <h2 data-testid="night-waiting-title" className="titolo text-[2.75rem]">
            {me.alive ? 'Chiudi gli occhi' : 'Occhi aperti, bocca chiusa'}
          </h2>
          <p className="mt-2 text-[var(--su-campo-2)]">
            {me.alive
              ? 'Posa il telefono a faccia in giù.'
              : 'Non sei più tra i vivi: puoi guardare tutto, ma non puoi dire niente.'}
          </p>
          <p className="mt-4 text-xl font-bold" role="status">
            {progress.readyCount} su {progress.totalCount} hanno finito
          </p>
          <HostSkip game={game} act={act} label="Chiudi la notte adesso" />
        </div>
      </div>
      <div className="banco">
        <SecretCard game={game} />
        <Waiting>Silenzio fino all’alba.</Waiting>
      </div>
    </main>
  );
}

function nightNote(role: RoleId, passive: boolean): string {
  if (passive) return 'Non succede niente, ma a fine partita vedrai se avevi fiuto.';
  switch (ROLE_DEFINITIONS[role].nightAction) {
    case 'wolf_kill':
      return 'Se siete più Lupi, conta la scelta con più voti. Sulle carte vedi chi punta chi.';
    case 'hunter_shoot':
      return 'Se spari, morirai anche tu.';
    case 'inspect_soul':
    case 'inspect_identity':
    case 'ask_role_presence':
    case 'visit_target':
      return "All'alba la risposta sarà sulla tua carta.";
    case 'protect':
      return 'Mai la stessa persona per due notti di fila.';
    default:
      return 'Ricontrolla la tua carta se hai un dubbio.';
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
              <RoleFigure role={id} className="posto-volto" />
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
          const note = inPack ? 'con te' : guarded ? 'già ieri' : pack ? `${joinNames(pack)} ${pack.length > 1 ? 'puntano' : 'punta'} qui` : undefined;
          return { id: p.id, disabled: inPack || guarded, content: <Seat player={p} meId={me.id} note={note} /> };
        });

  const skipLabel = passive ? 'Non sospetto di nessuno' : def.allowSkip ? 'Stanotte non faccio nulla' : null;

  return (
    <main className="schermata" data-tone="notte">
      <TopBar title={`Notte ${game.round}`} onMenu={onOpenMenu} />
      <p className="mt-2 text-xl font-semibold">{passive ? 'Di chi sospetti?' : def.nightPrompt}</p>
      {/* Due righe per tutti: la griglia parte alla stessa altezza qualunque sia il ruolo */}
      <p className="min-h-[2lh] text-[var(--su-campo-2)]">{nightNote(role, passive)}</p>
      <div className="mt-4 pb-6">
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
        <SecretCard game={game} />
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

  let headline = 'Il villaggio si sveglia';
  if (revealed) {
    if (itsMe) headline = names.length ? `Tu e ${joinNames(names)} non aprite gli occhi` : 'Tu non apri gli occhi';
    else if (names.length) headline = `${joinNames(names)} non ${names.length > 1 ? 'aprono' : 'apre'} gli occhi`;
    else headline = 'Stanotte non è morto nessuno';
  }

  return (
    <main className="schermata" data-tone="giorno">
      <TopBar quiet title={`Giorno ${game.round}`} onMenu={onOpenMenu} />
      <div className="mt-1 min-h-[9.5rem]" aria-live="polite">
        <p
          className={`titolo text-balance ${headline.length > 32 ? 'text-[2.5rem]' : 'text-[3.5rem]'}`}
          data-testid={revealed && deadTonight.size > 0 ? 'dawn-victims' : undefined}>
          {headline}
        </p>
        {revealed && (
          <>
            <Proverb className="mt-2">{deadTonight.size > 0 ? PROVERB.dawnDeath : PROVERB.dawnQuiet}</Proverb>
            {report?.draggedByKamikaze && <p className="mt-2 font-semibold">Il Kamikaze ha trascinato con sé {report.draggedByKamikaze}.</p>}
            {report && report.revivedNames.length > 0 && (
              <p className="mt-2 font-semibold">La Fenice rinasce: {joinNames(report.revivedNames)} torna in gioco.</p>
            )}
            {report?.mattoCancelledNight && <p className="mt-2 font-semibold">È morto il Matto: stanotte nessun altro potere ha funzionato.</p>}
          </>
        )}
      </div>

      <div className="mt-4 pb-6">
        <Village
          players={game.players}
          meId={me.id}
          coveredIds={coveredIds}
          noteFor={(p) => (p.alive && p.dayReady ? 'vuole votare' : undefined)}
        />
      </div>

      <div className="banco">
        <SecretCard game={game} />
        {me.isHost ? (
          <div className="flex-1">
            <p className="mb-2 text-base leading-tight">
              {ready > 0 ? `Vogliono votare in ${ready} su ${others.length}.` : 'Parlatene. Il voto lo apri tu.'}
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

function VoteView({ game, act, onOpenMenu }: PhaseProps) {
  const { me, progress } = game;
  const [picked, setPicked] = useState('');
  const [power, setPower] = useState<MayorPower>('none');
  const [showPower, setShowPower] = useState(false);

  if (!me.alive || me.hasActed) {
    const late = game.players.filter((p) => p.alive && !p.hasActed);
    return (
      <main className="schermata" data-tone="rogo">
        <TopBar title="Al rogo" onMenu={onOpenMenu} />
        <p className="mt-2 text-xl font-semibold" role="status">
          {me.alive ? 'Hai votato.' : 'I vivi stanno votando.'} {progress.readyCount} voti su {progress.totalCount}.
        </p>
        <div className="mt-4 pb-6">
          <Village
            players={game.players}
            meId={me.id}
            noteFor={(p) => (p.alive ? (p.hasActed ? 'ha votato' : 'ci pensa') : undefined)}
          />
        </div>
        <div className="banco">
          <SecretCard game={game} />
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
      <TopBar title="Al rogo" onMenu={onOpenMenu} />
      <p className="mt-2 text-xl font-semibold">{veto ? 'Oggi non brucia nessuno.' : 'Chi mandi al rogo?'}</p>

      <div className="mt-4 pb-6">
        {!veto && (
          <ChoiceGrid
            label="Chi mandi al rogo?"
            choices={game.players
              .filter((p) => p.alive && p.id !== me.id)
              .map((p) => ({ id: p.id, content: <Seat player={p} meId={me.id} note={p.hasActed ? 'ha votato' : undefined} /> }))}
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
                  <label key={o.id} className="flex min-h-12 items-center gap-3">
                    <input
                      type="radio"
                      name="potere"
                      className="size-6 accent-[var(--i-oro)]"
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
        <SecretCard game={game} />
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

/** I voti come fiammiferi: si contano a colpo d'occhio, senza barre né percentuali. */
function Matches({ n }: { n: number }) {
  return (
    <span className="flex flex-wrap gap-x-1.5" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 10 34" className="h-8 w-2.5" style={{ transform: `rotate(${((i * 37) % 13) - 6}deg)` }}>
          <path d="M5 8V33" stroke="var(--su-carta)" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="5" cy="6" rx="3.800" ry="5.500" fill="var(--i-rosso)" />
        </svg>
      ))}
    </span>
  );
}

function VerdictView({ game, act, onOpenMenu }: PhaseProps) {
  const { me, lastVoteReport: report } = game;
  const burnedId = report?.eliminatedId ?? null;
  const [turned, setTurned] = useState(false);

  // Prima si leggono i voti, poi la carta si gira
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
      ? 'Il villaggio brucia te'
      : `Il villaggio brucia ${report.eliminatedName}`
    : report.mayorVetoed
      ? 'Il Sindaco spegne il rogo'
      : report.isTie
        ? 'Parità: non brucia nessuno'
        : 'Nessun voto, nessun rogo';

  return (
    <main className="schermata" data-tone="rogo">
      <TopBar quiet title="Il verdetto" onMenu={onOpenMenu} />
      <h2
        className={`titolo mt-1 ${headline.length > 32 ? 'text-[2.75rem]' : 'text-[3.5rem]'}`}
        data-testid={report.eliminatedName ? 'vote-eliminated-name' : undefined}>
        {headline}
      </h2>
      {(report.eliminatedName || report.mayorVetoed || report.isTie) && (
        <Proverb className="mt-2">{report.eliminatedName ? PROVERB.burned : report.mayorVetoed ? PROVERB.veto : PROVERB.tie}</Proverb>
      )}
      {report.draggedByKamikaze && (
        <p className="mt-4 text-xl font-semibold">Era il Kamikaze, e ha trascinato con sé {report.draggedByKamikaze}.</p>
      )}

      {report.tally.length > 0 && (
        <ul className="carta mt-5 px-4 py-2" aria-label="Voti">
          {report.tally.map((row) => (
            <li key={row.playerId} className="flex items-center gap-3 border-b border-[#d9d4c6] py-2 last:border-0">
              <span className="w-28 shrink-0 leading-tight font-bold [overflow-wrap:anywhere]">{row.playerName}</span>
              <span className="flex-1">
                <Matches n={row.votes} />
              </span>
              <span className="text-xl font-bold">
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
        <SecretCard game={game} />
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
      <TopBar title={mine ? 'Non da solo' : 'Il Kamikaze'} onMenu={onOpenMenu} />
      {mine ? (
        <>
          <p className="mt-2 text-xl font-semibold">Sei fuori. Chi porti con te?</p>
          <div className="mt-4 pb-6">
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
        <div className="grid flex-1 place-items-center py-6 text-center">
          <div>
            <RoleFigure role="kamikaze" className="carta mx-auto w-56 p-3" />
            <p className="mt-5 text-2xl leading-snug font-semibold" role="status">
              {ctx.kamikazePlayerName} era il Kamikaze, e sta scegliendo chi portare con sé.
            </p>
          </div>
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
      <TopBar title={wolvesWon ? 'Vincono i Lupi' : 'Vince il villaggio'} onMenu={onOpenMenu} />
      <Proverb className="mt-2 text-xl">{wolvesWon ? PROVERB.wolvesWin : PROVERB.villageWins}</Proverb>

      <div className="carta mt-5 flex items-center gap-4 p-4">
        {me.role && <RoleFigure role={me.role} className="w-28 shrink-0" />}
        <div>
          <p className="titolo text-[2.25rem]" data-testid="victory-banner">
            {iWon ? 'Hai vinto' : 'Hai perso'}
          </p>
          <p className="leading-snug">
            {me.role && `La tua carta: ${ROLE_DEFINITIONS[me.role].name}. `}
            {me.alive ? 'E sei ancora in piedi.' : iWon ? 'Anche se non l’hai visto coi tuoi occhi.' : ''}
          </p>
        </div>
      </div>

      {noses.length > 0 && (
        <p className="mt-5 text-xl leading-snug">
          <strong>Il miglior fiuto è di {joinNames(noses.map((p) => p.name))}:</strong>{' '}
          {best === 1 ? 'un sospetto giusto' : `${best} sospetti giusti`} durante la notte.
        </p>
      )}

      <h2 className="mt-6 mb-3 text-2xl font-bold">Chi era chi</h2>
      <ul className="posti pb-6" data-testid="gameover-roles-list">
        {sorted.map((p) => (
          <li key={p.id} className="posto-faccia posto">
            {p.revealedRole && <RoleFigure role={p.revealedRole} className="w-[82%]" />}
            <span className="posto-nome">{p.name}</span>
            <span className={`posto-nota ${p.revealedFaction === 'wolves' ? 'font-bold text-[#a81f11]' : ''}`}>{finalRoleName(p)}</span>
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
