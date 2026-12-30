import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { RoleFigure } from '../art/figures';
import { SuitMark } from '../art/emblems';
import { PROVERB } from '../game/lore';
import { fxCardFlip, fxError, fxTap } from '../lib/feedback';
import { Button } from './ui';

interface HomeViewProps {
  initialRoomCode?: string;
  loading: boolean;
  errorMessage: string | null;
  onCreateRoom: (playerName: string) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onOpenRules: () => void;
  onClearError: () => void;
}

const NAME_KEY = 'lupus_player_name';
const CODE_LENGTH = 6;

function rememberedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/** La carta di copertina: un contadino, finché non la giri. */
function CoverCard() {
  const [turned, setTurned] = useState(false);
  const [touched, setTouched] = useState(false);

  // Un solo giro spontaneo, per far capire che la carta ha due versi
  useEffect(() => {
    if (touched) return;
    const t = window.setTimeout(() => setTurned(true), 1500);
    return () => clearTimeout(t);
  }, [touched]);

  return (
    <button
      type="button"
      onClick={() => {
        fxCardFlip();
        setTouched(true);
        setTurned((v) => !v);
      }}
      aria-label="Gira la carta: da un verso è un contadino, dall'altro un lupo"
      className="girevole carta carta-filetto mx-auto block w-[min(56vw,17rem,calc(46dvh-11rem))] overflow-hidden p-3 lg:w-[min(24rem,48dvh)]"
      style={{ transform: `rotate(${turned ? 177 : -3}deg)` }}
    >
      <SuitMark suit="forche" className="absolute top-4 left-4 w-[11%]" />
      <SuitMark suit="zanne" className="absolute right-4 bottom-4 w-[11%] rotate-180" />
      <RoleFigure role="contadino" className="mx-auto block w-[76%]" />
      <span className="relative z-10 -mx-3 block border-y-[3px] border-[var(--i-nero)] bg-[var(--i-giallo)] px-3 py-1.5 text-center text-[clamp(0.875rem,2.2dvh,1.25rem)] leading-tight font-semibold text-balance italic">
        <span
          className="block"
          style={{ transform: `rotate(${turned ? 180 : 0}deg)`, transition: 'transform 1ms 450ms' }}
        >
          {PROVERB.home}
        </span>
      </span>
      <RoleFigure role="lupo_mannaro" className="mx-auto block w-[76%] rotate-180" />
    </button>
  );
}

export function HomeView({
  initialRoomCode = '',
  loading,
  errorMessage,
  onCreateRoom,
  onJoinRoom,
  onOpenRules,
  onClearError,
}: HomeViewProps) {
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>(initialRoomCode ? 'join' : 'menu');
  const [playerName, setPlayerName] = useState(rememberedName);
  const [roomCode, setRoomCode] = useState(initialRoomCode.toUpperCase());
  const [fieldError, setFieldError] = useState<{ field: 'name' | 'code'; text: string } | null>(null);
  const [shake, setShake] = useState(0);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode.toUpperCase());
      setMode('join');
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (errorMessage) setShake((n) => n + 1);
  }, [errorMessage]);

  const go = (next: typeof mode) => {
    fxTap();
    onClearError();
    setFieldError(null);
    setMode(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = playerName.trim();
    const code = roomCode.trim();
    const problem =
      mode === 'join' && code.length !== CODE_LENGTH
        ? { field: 'code' as const, text: `Il codice ha ${CODE_LENGTH} caratteri: ne mancano ${CODE_LENGTH - code.length}.` }
        : name.length < 2
          ? { field: 'name' as const, text: 'Scrivi un nome di almeno 2 lettere.' }
          : null;
    setFieldError(problem);
    if (problem) {
      setShake((n) => n + 1);
      fxError();
      document.getElementById(problem.field === 'code' ? 'join-code' : 'player-name')?.focus();
      return;
    }
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      // Pazienza: lo riscriverà
    }
    fxTap();
    if (mode === 'join') onJoinRoom(code, name);
    else onCreateRoom(name);
  };

  const error = fieldError?.text ?? errorMessage;

  if (mode !== 'menu') {
    const invited = Boolean(initialRoomCode) && mode === 'join';
    return (
      <main className="schermata pb-6">
        <button type="button" onClick={() => go('menu')} className="bottone-testo self-start no-underline">
          <ArrowLeft className="size-5" strokeWidth={2.6} />
          Indietro
        </button>
        <h1 className="titolo mt-4 text-[3.25rem]">
          {mode === 'create' ? 'Apri un tavolo' : invited ? 'Ti aspettano al tavolo' : 'Siediti al tavolo'}
        </h1>

        <form onSubmit={submit} noValidate className="mt-6">
          <div key={shake} className={`carta grid gap-5 p-5 ${shake > 0 && error ? 'trema' : ''}`}>
            {mode === 'join' && (
              <div>
                <label htmlFor="join-code" className="mb-1.5 block font-bold">
                  Codice del tavolo
                </label>
                <input
                  id="join-code"
                  className="campo-testo text-center tracking-[0.2em] uppercase"
                  maxLength={CODE_LENGTH}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  autoFocus={!invited}
                  aria-invalid={fieldError?.field === 'code'}
                  aria-describedby="form-error"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                />
              </div>
            )}
            <div>
              <label htmlFor="player-name" className="mb-1.5 block font-bold">
                Come ti chiamano al tavolo?
              </label>
              <input
                id="player-name"
                className="campo-testo"
                maxLength={20}
                autoComplete="nickname"
                autoFocus={mode === 'create' || invited}
                aria-invalid={fieldError?.field === 'name'}
                aria-describedby="form-error"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
              />
            </div>
            <p id="form-error" role="alert" className="font-semibold text-[#a81f11] empty:hidden">
              {error}
            </p>
          </div>
          <Button type="submit" disabled={loading} className="mt-5 w-full">
            {loading ? 'Un momento…' : mode === 'create' ? 'Apri il tavolo' : 'Siediti'}
          </Button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-[30rem] grid-rows-[auto_1fr_auto] gap-y-5 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:max-w-5xl lg:grid-cols-[1fr_auto] lg:grid-rows-[1fr_1fr] lg:gap-x-20 lg:py-10">
      <div className="lg:self-end">
        <h1 className="titolo text-[clamp(3.25rem,min(21vw,10.5dvh),6rem)] leading-[0.8] lg:text-[8.5rem]">
          Lupus
          <br />
          in Fabula
        </h1>
        <p className="mt-3 max-w-[24rem] text-balance text-[var(--su-campo-2)] lg:mt-6 lg:text-2xl">
          Dal vivo, da 4 a 15 persone. Senza carte e senza narratore.
        </p>
      </div>
      <div className="self-center lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <CoverCard />
      </div>
      <div className="grid content-start gap-3 lg:max-w-sm">
        <Button data-start="true" onClick={() => go('create')}>
          Crea una partita
        </Button>
        <button type="button" className="bottone-vuoto" onClick={() => go('join')}>
          Entra con un codice
        </button>
        <button
          type="button"
          className="bottone-testo justify-self-center lg:justify-self-start"
          onClick={() => {
            fxTap();
            onOpenRules();
          }}
        >
          Come si gioca
        </button>
      </div>
    </main>
  );
}
