import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, ArrowLeft, BookOpen, Users, ShieldAlert } from 'lucide-react';
import { BevelButton, GothicCardShell, OrnamentDivider, ParchmentPanel, RibbonBanner } from './GothicPrimitives';
import { isSoundEnabled, playClickSound, setSoundEnabled } from '../lib/sound';

interface HomeViewProps {
  initialRoomCode?: string;
  loading: boolean;
  errorMessage: string | null;
  onCreateRoom: (playerName: string) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onOpenRules: () => void;
  onClearError: () => void;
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
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState(initialRoomCode.toUpperCase());
  const [localError, setLocalError] = useState<string | null>(null);
  const [muted, setMuted] = useState(!isSoundEnabled());

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode.toUpperCase());
      setMode('join');
    }
  }, [initialRoomCode]);

  const toggleSound = () => {
    const nextEnabled = muted;
    setSoundEnabled(nextEnabled);
    setMuted(!nextEnabled);
    if (nextEnabled) playClickSound();
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = playerName.trim();
    if (cleaned.length < 2) {
      setLocalError('Inserisci il tuo nome (almeno 2 caratteri).');
      return;
    }
    setLocalError(null);
    playClickSound();
    onCreateRoom(cleaned);
  };

  const handleSubmitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = playerName.trim();
    const cleanedCode = roomCode.trim().toUpperCase();
    if (cleanedCode.length < 4) {
      setLocalError('Inserisci il codice partita (es. AB7K92).');
      return;
    }
    if (cleanedName.length < 2) {
      setLocalError('Inserisci il tuo nome (almeno 2 caratteri).');
      return;
    }
    setLocalError(null);
    playClickSound();
    onJoinRoom(cleanedCode, cleanedName);
  };

  const activeError = localError || errorMessage;

  return (
    <main className="min-h-screen gothic-sky-bg flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main Mobile-First Gothic Title Card (matches Mockup Screen 1) */}
        <section className="lg:col-span-6 flex">
          <GothicCardShell className="w-full flex flex-col justify-between min-h-[600px] sm:min-h-[640px]">
            {/* Atmospheric Moonlit Title & Wolf Illustration */}
            <div className="relative pt-6 px-5 pb-3 flex flex-col items-center">
              {/* Sound toggle in top-right */}
              <button
                type="button"
                onClick={toggleSound}
                aria-label={muted ? 'Attiva suoni' : 'Disattiva suoni'}
                className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] rounded-md border border-[#495179] bg-[#161a2e]/85 text-[#e6d3ad] hover:text-white flex items-center justify-center cursor-pointer z-20"
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>

              {/* Bespoke Title Lockup matching Mockup 1 */}
              <div className="text-center select-none z-10 mt-1">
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

              {/* Howling wolf + moon + dark gothic village scene */}
              <div className="relative w-full mt-3 rounded-md overflow-hidden border-2 border-[#2d3250] shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
                <img
                  src="/assets/scenes/wolf-moon-victory.png"
                  alt="Lupo che ulula alla luna piena sopra un villaggio gotico"
                  referrerPolicy="no-referrer"
                  className="w-full h-44 sm:h-48 object-cover object-center scale-[1.18] translate-y-1"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#121526] via-transparent to-[#121526]/45 pointer-events-none"
                />
              </div>
            </div>

            {/* Interactive Menu or Create/Join Parchment Form */}
            <div className="px-5 pb-6 pt-2 flex-1 flex flex-col justify-end">
              {mode === 'menu' && (
                <div className="space-y-3 animate-scroll-in">
                  <BevelButton
                    variant="crimson"
                    fullWidth
                    data-start="true"
                    onClick={() => {
                      playClickSound();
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
                      playClickSound();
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
                      playClickSound();
                      onOpenRules();
                    }}
                  >
                    Come si Gioca
                  </BevelButton>
                </div>
              )}

              {mode === 'create' && (
                <ParchmentPanel className="animate-scroll-in">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="font-heading text-lg font-extrabold text-[#1f140d]">
                      Nuova Partita
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('menu');
                        setLocalError(null);
                        onClearError();
                      }}
                      className="min-h-[36px] px-2.5 text-sm font-heading font-bold text-[#4f3622] hover:text-[#1f140d] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Indietro
                    </button>
                  </div>
                  <p className="text-sm text-[#432f20] mb-3 leading-snug">
                    Giocherai normalmente come gli altri partecipanti, ma gestirai l&apos;avvio e il ritmo delle fasi.
                  </p>
                  <form onSubmit={handleSubmitCreate} className="space-y-3">
                    <div>
                      <label htmlFor="create-name" className="block font-heading text-sm font-bold text-[#25170e] mb-1">
                        Il tuo nome al tavolo
                      </label>
                      <input
                        id="create-name"
                        type="text"
                        maxLength={20}
                        autoFocus
                        placeholder="Es. Ruggero"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 rounded border-2 border-[#4e3824] bg-[#f8edd7] text-[#1d120a] placeholder:text-[#866d53] font-body text-lg font-semibold focus:outline-none focus:border-[#7a2022]"
                      />
                    </div>
                    {activeError && (
                      <p role="alert" className="text-sm font-bold text-[#8a1a1d] bg-[#f5d5ce] border border-[#8a1a1d]/40 rounded px-3 py-2">
                        {activeError}
                      </p>
                    )}
                    <BevelButton type="submit" variant="crimson" fullWidth disabled={loading}>
                      {loading ? 'Creazione stanza...' : 'Apri la Lobby'}
                    </BevelButton>
                  </form>
                </ParchmentPanel>
              )}

              {mode === 'join' && (
                <ParchmentPanel className="animate-scroll-in">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="font-heading text-lg font-extrabold text-[#1f140d]">
                      Entra nel Villaggio
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('menu');
                        setLocalError(null);
                        onClearError();
                      }}
                      className="min-h-[36px] px-2.5 text-sm font-heading font-bold text-[#4f3622] hover:text-[#1f140d] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Indietro
                    </button>
                  </div>
                  <form onSubmit={handleSubmitJoin} className="space-y-3">
                    <div>
                      <label htmlFor="join-code" className="block font-heading text-sm font-bold text-[#25170e] mb-1">
                        Codice Partita
                      </label>
                      <input
                        id="join-code"
                        type="text"
                        maxLength={6}
                        placeholder="AB7K92"
                        value={roomCode}
                        onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        className="w-full min-h-[46px] px-3.5 rounded border-2 border-[#4e3824] bg-[#f8edd7] text-[#1d120a] placeholder:text-[#866d53] font-code text-xl tracking-[0.2em] uppercase text-center focus:outline-none focus:border-[#4e692c]"
                      />
                    </div>
                    <div>
                      <label htmlFor="join-name" className="block font-heading text-sm font-bold text-[#25170e] mb-1">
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
                        className="w-full min-h-[46px] px-3.5 rounded border-2 border-[#4e3824] bg-[#f8edd7] text-[#1d120a] placeholder:text-[#866d53] font-body text-lg font-semibold focus:outline-none focus:border-[#4e692c]"
                      />
                    </div>
                    {activeError && (
                      <p role="alert" className="text-sm font-bold text-[#8a1a1d] bg-[#f5d5ce] border border-[#8a1a1d]/40 rounded px-3 py-2">
                        {activeError}
                      </p>
                    )}
                    <BevelButton type="submit" variant="moss" fullWidth disabled={loading}>
                      {loading ? 'Accesso in corso...' : 'Unisciti alla Partita'}
                    </BevelButton>
                  </form>
                </ParchmentPanel>
              )}
            </div>
          </GothicCardShell>
        </section>

        {/* Desktop Atmospheric Tabletop Companion Panel (keeps 1440px rich and balanced without cluttering mobile) */}
        <aside className="hidden lg:flex lg:col-span-6">
          <GothicCardShell className="w-full p-6 flex flex-col justify-between">
            <div>
              <RibbonBanner title="Cronache del Villaggio" subtitle="Gioco da tavolo dal vivo · 4–15 Giocatori" />

              <div className="mt-4 rounded-md overflow-hidden border-2 border-[#2e3454] relative">
                <img
                  src="/assets/scenes/village-night-windows.png"
                  alt="Case illuminate nella notte del villaggio"
                  referrerPolicy="no-referrer"
                  className="w-full h-40 object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121526]/90 via-transparent to-transparent flex items-end p-4">
                  <p className="font-body italic text-base text-[#f3e3c2]">
                    &ldquo;Quando scende la notte, ognuno chiude il proprio segreto nello smartphone. All&apos;alba, solo lo sguardo e la parola svelano il lupo.&rdquo;
                  </p>
                </div>
              </div>

              <ParchmentPanel className="mt-4">
                <h2 className="font-heading text-base font-extrabold text-[#22150c] mb-2.5">
                  Pensato per giocare insieme, dal vivo
                </h2>
                <ul className="space-y-2.5 text-[15px] text-[#2c1e14] leading-snug">
                  <li className="flex items-start gap-2.5">
                    <Users className="w-5 h-5 text-[#6d1f21] shrink-0 mt-0.5" />
                    <span>
                      <strong>Nessuna registrazione:</strong> condividi il QR Code o il link al tavolo e inizia in meno di un minuto.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-[#496328] shrink-0 mt-0.5" />
                    <span>
                      <strong>Zero narratore dedicato:</strong> il gioco gestisce in automatico i 20 ruoli, le azioni notturne, le protezioni e la vittoria.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <BookOpen className="w-5 h-5 text-[#5b4125] shrink-0 mt-0.5" />
                    <span>
                      <strong>Nessuna chat digitale:</strong> tutta la psicologia, i sospetti e i bluff restano faccia a faccia attorno al tavolo.
                    </span>
                  </li>
                </ul>
                <OrnamentDivider />
                <div className="flex items-center justify-between text-sm text-[#4a3320]">
                  <span>20 personaggi illustrati inclusi</span>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      onOpenRules();
                    }}
                    className="font-heading font-bold text-[#741f21] underline underline-offset-4 hover:text-[#4d1112] cursor-pointer"
                  >
                    Sfoglia tutti i ruoli
                  </button>
                </div>
              </ParchmentPanel>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-[#a5acc8] px-1">
              <span>Ottimizzato per smartphone al tavolo</span>
              <span>4 – 15 partecipanti</span>
            </div>
          </GothicCardShell>
        </aside>
      </div>
    </main>
  );
}
