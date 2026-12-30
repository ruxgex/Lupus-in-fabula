import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, ArrowLeft, Smartphone, QrCode, Mic, Sparkles, ChevronRight } from 'lucide-react';
import { ROLE_DEFINITIONS, type RoleId } from '../game/roles';
import { BevelButton, GothicCardShell, ParchmentPanel, RolePortrait } from './GothicPrimitives';
import {
  fxCardFlip,
  fxError,
  fxTap,
  isHapticsEnabled,
  isSoundEnabled,
  setHapticsEnabled,
  setSoundEnabled,
} from '../lib/feedback';

interface HomeViewProps {
  initialRoomCode?: string;
  loading: boolean;
  errorMessage: string | null;
  onCreateRoom: (playerName: string) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onOpenRules: () => void;
  onClearError: () => void;
}

const SPOTLIGHT_ROLES: RoleId[] = ['veggente', 'lupo_mannaro', 'guardia', 'vampiro', 'kamikaze'];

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
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState(initialRoomCode.toUpperCase());
  const [localError, setLocalError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [muted, setMuted] = useState(!isSoundEnabled());
  const [hapticsOn, setHapticsOn] = useState(isHapticsEnabled());
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode.toUpperCase());
      setMode('join');
    }
  }, [initialRoomCode]);

  const toggleSound = () => {
    const next = muted;
    setSoundEnabled(next);
    setMuted(!next);
    if (next) fxTap();
  };

  const toggleHaptics = () => {
    const next = !hapticsOn;
    setHapticsEnabled(next);
    setHapticsOn(next);
    fxTap();
  };

  const triggerError = (msg: string) => {
    setLocalError(msg);
    setShakeKey((k) => k + 1);
    fxError();
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = playerName.trim();
    if (cleaned.length < 2) {
      triggerError('Inserisci almeno 2 caratteri.');
      return;
    }
    setLocalError(null);
    fxTap();
    onCreateRoom(cleaned);
  };

  const handleSubmitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = playerName.trim();
    const cleanedCode = roomCode.trim().toUpperCase();
    if (cleanedCode.length < 4) {
      triggerError('Codice non valido.');
      return;
    }
    if (cleanedName.length < 2) {
      triggerError('Inserisci almeno 2 caratteri.');
      return;
    }
    setLocalError(null);
    fxTap();
    onJoinRoom(cleanedCode, cleanedName);
  };

  const activeError = localError || errorMessage;
  const spotlightRole = ROLE_DEFINITIONS[SPOTLIGHT_ROLES[spotlightIdx]];

  return (
    <main className="relative z-10 min-h-screen flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Primary Gothic Title Screen */}
        <section className="lg:col-span-6 flex">
          <GothicCardShell className="w-full flex flex-col justify-between min-h-[600px] sm:min-h-[640px]">
            <div className="relative pt-6 px-5 pb-3 flex flex-col items-center">
              {/* Subtle Audio + Haptics controls */}
              <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-20">
                <button
                  type="button"
                  onClick={toggleHaptics}
                  aria-label={hapticsOn ? 'Disattiva vibrazione' : 'Attiva vibrazione'}
                  title={hapticsOn ? 'Vibrazione attiva' : 'Vibrazione disattivata'}
                  className={`min-w-[40px] min-h-[40px] rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                    hapticsOn
                      ? 'border-[#5a638e] bg-[#1b2038]/90 text-[#eed8a6]'
                      : 'border-[#3a4060] bg-[#131628]/80 text-[#757c9e]'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={muted ? 'Attiva suoni' : 'Disattiva suoni'}
                  title={muted ? 'Audio disattivato' : 'Audio attivo'}
                  className={`min-w-[40px] min-h-[40px] rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                    !muted
                      ? 'border-[#5a638e] bg-[#1b2038]/90 text-[#eed8a6]'
                      : 'border-[#3a4060] bg-[#131628]/80 text-[#757c9e]'
                  }`}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>

              {/* Title Lockup */}
              <div className="text-center select-none z-10 mt-2">
                <h1 className="font-display text-4xl sm:text-[42px] font-black leading-[1.06] text-[#f3d48c] drop-shadow-[0_4px_0_#19100a] tracking-wide">
                  Lupus
                  <span className="block text-[34px] sm:text-[38px]">in Fabula</span>
                </h1>
                <p className="font-heading text-xl sm:text-2xl font-bold text-[#f6deb0] drop-shadow-[0_2px_0_#19100a] -mt-0.5">
                  Online
                </p>
                <div className="inline-block mt-1 px-4 py-0.5 bg-gradient-to-b from-[#eed49b] to-[#c99e57] border-2 border-[#26170c] rounded-xs shadow-md -rotate-1">
                  <span className="font-heading text-sm font-extrabold text-[#23150b] tracking-wider">
                    Slim
                  </span>
                </div>
              </div>

              {/* Howling wolf + moon illustration */}
              <div className="relative w-full mt-4 rounded-md overflow-hidden border-2 border-[#2d3250] shadow-[0_12px_30px_rgba(0,0,0,0.68)]">
                <img
                  src="/assets/scenes/wolf-moon-victory.png"
                  alt="Lupo che ulula alla luna piena"
                  referrerPolicy="no-referrer"
                  className="w-full h-44 sm:h-48 object-cover object-center scale-[1.18] translate-y-1"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#121526] via-transparent to-[#121526]/45 pointer-events-none"
                />
              </div>
            </div>

            {/* Menu / Forms */}
            <div className="px-5 pb-6 pt-2 flex-1 flex flex-col justify-end">
              {mode === 'menu' && (
                <div className="space-y-3 animate-scroll-in">
                  <BevelButton
                    variant="crimson"
                    fullWidth
                    data-start="true"
                    onClick={() => {
                      fxTap();
                      onClearError();
                      setLocalError(null);
                      setMode('create');
                    }}
                  >
                    Crea Partita
                  </BevelButton>

                  <BevelButton
                    variant="stone"
                    fullWidth
                    onClick={() => {
                      fxTap();
                      onClearError();
                      setLocalError(null);
                      setMode('join');
                    }}
                  >
                    Entra con Codice
                  </BevelButton>

                  <BevelButton
                    variant="stone"
                    fullWidth
                    onClick={() => {
                      fxTap();
                      onOpenRules();
                    }}
                  >
                    Come si Gioca
                  </BevelButton>
                </div>
              )}

              {mode === 'create' && (
                <ParchmentPanel key={`create-${shakeKey}`} className={`animate-scroll-in ${activeError ? 'animate-shake' : ''}`}>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-heading text-lg font-extrabold text-[#1f140d]">
                      Nuova Partita
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        fxTap();
                        setMode('menu');
                        setLocalError(null);
                        onClearError();
                      }}
                      className="min-h-[36px] px-2 text-sm font-heading font-bold text-[#4f3622] hover:text-[#1f140d] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Indietro
                    </button>
                  </div>
                  <form onSubmit={handleSubmitCreate} className="space-y-3">
                    <div>
                      <label htmlFor="create-name" className="block font-heading text-xs font-bold text-[#3f2b1b] mb-1">
                        Il tuo nome
                      </label>
                      <input
                        id="create-name"
                        type="text"
                        maxLength={20}
                        autoFocus
                        placeholder="Es. Ruggero"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="w-full min-h-[48px] px-3.5 rounded border-2 border-[#4e3824] bg-[#f8edd7] text-[#1d120a] placeholder:text-[#866d53] font-body text-lg font-semibold focus:outline-none focus:border-[#7a2022]"
                      />
                    </div>
                    {activeError && (
                      <p role="alert" className="text-sm font-bold text-[#8a1a1d] bg-[#f5d5ce] border border-[#8a1a1d]/40 rounded px-3 py-2">
                        {activeError}
                      </p>
                    )}
                    <BevelButton type="submit" variant="crimson" fullWidth disabled={loading}>
                      {loading ? 'Apertura...' : 'Apri la Lobby'}
                    </BevelButton>
                  </form>
                </ParchmentPanel>
              )}

              {mode === 'join' && (
                <ParchmentPanel key={`join-${shakeKey}`} className={`animate-scroll-in ${activeError ? 'animate-shake' : ''}`}>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-heading text-lg font-extrabold text-[#1f140d]">
                      Entra con Codice
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        fxTap();
                        setMode('menu');
                        setLocalError(null);
                        onClearError();
                      }}
                      className="min-h-[36px] px-2 text-sm font-heading font-bold text-[#4f3622] hover:text-[#1f140d] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Indietro
                    </button>
                  </div>
                  <form onSubmit={handleSubmitJoin} className="space-y-3">
                    <div>
                      <label htmlFor="join-code" className="block font-heading text-xs font-bold text-[#3f2b1b] mb-1">
                        Codice Stanza
                      </label>
                      <input
                        id="join-code"
                        type="text"
                        maxLength={6}
                        placeholder="AB7K92"
                        value={roomCode}
                        onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        className="w-full min-h-[48px] px-3.5 rounded border-2 border-[#4e3824] bg-[#f8edd7] text-[#1d120a] placeholder:text-[#866d53] font-code text-xl tracking-[0.22em] uppercase text-center focus:outline-none focus:border-[#4e692c]"
                      />
                    </div>
                    <div>
                      <label htmlFor="join-name" className="block font-heading text-xs font-bold text-[#3f2b1b] mb-1">
                        Il tuo nome
                      </label>
                      <input
                        id="join-name"
                        type="text"
                        maxLength={20}
                        autoFocus={Boolean(initialRoomCode)}
                        placeholder="Es. Rosy"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="w-full min-h-[48px] px-3.5 rounded border-2 border-[#4e3824] bg-[#f8edd7] text-[#1d120a] placeholder:text-[#866d53] font-body text-lg font-semibold focus:outline-none focus:border-[#4e692c]"
                      />
                    </div>
                    {activeError && (
                      <p role="alert" className="text-sm font-bold text-[#8a1a1d] bg-[#f5d5ce] border border-[#8a1a1d]/40 rounded px-3 py-2">
                        {activeError}
                      </p>
                    )}
                    <BevelButton type="submit" variant="moss" fullWidth disabled={loading}>
                      {loading ? 'Accesso...' : 'Entra'}
                    </BevelButton>
                  </form>
                </ParchmentPanel>
              )}
            </div>
          </GothicCardShell>
        </section>

        {/* Quiet, High-Craft Desktop Companion (distilled copy + interactive role spotlight) */}
        <aside className="hidden lg:flex lg:col-span-6">
          <GothicCardShell className="w-full p-6 flex flex-col justify-between">
            <div className="space-y-4">
              {/* Atmospheric vignette */}
              <div className="rounded-md overflow-hidden border-2 border-[#2e3454] relative">
                <img
                  src="/assets/scenes/village-night-windows.png"
                  alt="Villaggio notturno"
                  referrerPolicy="no-referrer"
                  className="w-full h-40 object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111424] via-[#111424]/25 to-transparent flex items-end justify-between p-4">
                  <p className="font-heading text-lg font-extrabold text-[#f4dfae]">
                    Dal vivo, attorno al tavolo
                  </p>
                  <span className="font-code text-xs text-[#cfd5ec]">4–15 giocatori</span>
                </div>
              </div>

              {/* Minimal 3-pillar strip (zero prose walls) */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded border border-[#3a4164] bg-[#161a2e]/85">
                  <QrCode className="w-5 h-5 text-[#e8cb8b] mx-auto mb-1.5" />
                  <p className="font-heading text-xs font-bold text-[#f3e3c2]">QR Istantaneo</p>
                </div>
                <div className="p-3 rounded border border-[#3a4164] bg-[#161a2e]/85">
                  <Sparkles className="w-5 h-5 text-[#e8cb8b] mx-auto mb-1.5" />
                  <p className="font-heading text-xs font-bold text-[#f3e3c2]">Zero Narratore</p>
                </div>
                <div className="p-3 rounded border border-[#3a4164] bg-[#161a2e]/85">
                  <Mic className="w-5 h-5 text-[#e8cb8b] mx-auto mb-1.5" />
                  <p className="font-heading text-xs font-bold text-[#f3e3c2]">Solo a Voce</p>
                </div>
              </div>

              {/* Interactive Role Spotlight Card */}
              <ParchmentPanel>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="font-heading text-xs font-extrabold text-[#5a3f26] tracking-wide">
                    20 Personaggi Illustrati
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      fxCardFlip();
                      setSpotlightIdx((i) => (i + 1) % SPOTLIGHT_ROLES.length);
                    }}
                    className="min-h-[34px] px-2.5 rounded border border-[#725535]/60 bg-[#f4e5c5] text-xs font-heading font-bold text-[#2b1b0f] hover:brightness-105 inline-flex items-center gap-1 cursor-pointer"
                  >
                    Prossimo
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div
                  key={spotlightRole.id}
                  className="flex items-center gap-4 animate-scroll-in"
                >
                  <RolePortrait roleId={spotlightRole.id} className="w-28 h-24 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="font-heading text-xl font-extrabold text-[#1f130b]">
                      {spotlightRole.name}
                    </h2>
                    <p
                      className={`font-heading text-xs font-bold mt-0.5 ${
                        spotlightRole.faction === 'wolves' ? 'text-[#821a1d]' : 'text-[#3c571e]'
                      }`}
                    >
                      {spotlightRole.faction === 'wolves' ? 'Lupi · Anima Nera' : 'Villaggio · Anima Bianca'}
                    </p>
                    <p className="text-sm text-[#2e1f14] leading-snug mt-1.5">
                      {spotlightRole.description}
                    </p>
                  </div>
                </div>
              </ParchmentPanel>
            </div>

            <div className="mt-4 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  fxTap();
                  onOpenRules();
                }}
                className="min-h-[40px] px-3 font-heading text-sm font-bold text-[#ecd299] hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Apri tutti i 20 personaggi
              </button>
            </div>
          </GothicCardShell>
        </aside>
      </div>
    </main>
  );
}
