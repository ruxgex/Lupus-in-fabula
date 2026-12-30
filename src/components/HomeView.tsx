import React, { useEffect, useState } from 'react';
import { Ic, Sprite } from '../art/sprites';
import { fxError, fxTap } from '../lib/feedback';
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
      <main className="schermata pt-3 pb-6">
        <button type="button" onClick={() => go('menu')} className="bottone-testo self-start no-underline">
          <Ic name="back" />
          Indietro
        </button>
        <div className="mt-3 flex items-end justify-between gap-4">
          <h1 className="titolo oro rilievo text-[3.5rem]">
            {mode === 'create' ? 'Nuova partita' : invited ? 'Il villaggio ti aspetta' : 'Entra nel villaggio'}
          </h1>
          <Sprite name={mode === 'create' ? 'libro' : 'stendardo-giglio'} scale={3} className="shrink-0" />
        </div>

        <form onSubmit={submit} noValidate className="mt-5">
          <div key={shake} className={`finestra grid gap-4 ${shake > 0 && error ? 'trema' : ''}`}>
            {mode === 'join' && (
              <div>
                <label htmlFor="join-code" className="mb-1.5 block">
                  Codice della partita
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
              <label htmlFor="player-name" className="mb-1.5 block">
                Come ti chiami?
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
            <p id="form-error" role="alert" className="text-[#ff9d84] empty:hidden">
              {error}
            </p>
          </div>
          <Button type="submit" disabled={loading} className="mt-4 w-full">
            {loading ? 'Un momento…' : mode === 'create' ? 'Crea il villaggio' : 'Entra'}
          </Button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col justify-center gap-6 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-center lg:max-w-[38rem]">
      <h1 className="titolo oro rilievo text-[clamp(4rem,min(22vw,13dvh),7.5rem)] leading-[0.72]">
        Lupus
        <br />
        in Fabula
      </h1>
      <div>
        <div className="finestra -mx-1 !p-0">
          <span className="block h-[min(48vw,30dvh,18rem)] overflow-hidden">
            <Sprite name="scena-lupo" className="!h-full !w-full object-cover object-[60%_50%]" />
          </span>
        </div>
        <p className="mt-3 text-balance">Dal vivo, da 4 a 15 persone. Senza carte e senza narratore.</p>
      </div>
      <div className="mx-auto grid w-full max-w-sm gap-2.5">
        <Button data-start="true" onClick={() => go('create')}>
          Nuova partita
        </Button>
        <button type="button" className="bottone-vuoto" onClick={() => go('join')}>
          Entra con un codice
        </button>
        <button
          type="button"
          className="bottone-testo justify-self-center"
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
