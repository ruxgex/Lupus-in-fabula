import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ALL_ROLE_IDS, ROLE_DEFINITIONS, type Faction } from '../game/roles';
import { BevelButton, GothicCardShell, OrnamentDivider, ParchmentPanel, RibbonBanner, RolePortrait } from './GothicPrimitives';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  const [filter, setFilter] = useState<'all' | Faction>('all');

  const filteredRoles = ALL_ROLE_IDS.filter((id) => {
    if (filter === 'all') return true;
    return ROLE_DEFINITIONS[id].faction === filter;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Come si gioca e Personaggi"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
    >
      <GothicCardShell className="w-full max-w-5xl max-h-[92vh] flex flex-col my-auto animate-scroll-in">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6 pt-4 pb-2 border-b border-[#3a4060]/60">
          <div className="flex-1">
            <RibbonBanner title="Personaggi e Regole" subtitle="Lupus in Fabula — Guida al Tavolo" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi guida"
            className="min-w-[44px] min-h-[44px] rounded-md border border-[#5a628a] bg-[#1e233b] text-[#f3e4c6] flex items-center justify-center hover:bg-[#2a3152] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable grimoire body */}
        <div className="overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
          {/* Quick 4-step table rules */}
          <ParchmentPanel>
            <h2 className="font-heading text-lg font-bold text-[#22150c] mb-2">
              Come si gioca dal vivo attorno al tavolo
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[15px] leading-snug text-[#2c1d13]">
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-sm text-[#6b1e20]">1. Stanza senza account</p>
                <p className="mt-1">
                  L&apos;host crea la partita e mostra il QR Code o condivide il link. Gli altri entrano in pochi secondi col proprio nome.
                </p>
              </div>
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-sm text-[#6b1e20]">2. Ruoli segreti</p>
                <p className="mt-1">
                  Ogni smartphone riceve in segreto il proprio personaggio. Nessun narratore esterno: anche l&apos;host gioca normalmente.
                </p>
              </div>
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-sm text-[#6b1e20]">3. Notte automatica</p>
                <p className="mt-1">
                  Di notte tutti confermano sullo schermo (anche i Contadini con un tocco di riposo), così nessuno intuisce i poteri altrui.
                </p>
              </div>
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-sm text-[#6b1e20]">4. Giorno a voce e Rogo</p>
                <p className="mt-1">
                  All&apos;alba si discute liberamente a voce senza chat digitali: bluff, accuse e difesa. Poi si vota il sospettato sullo smartphone.
                </p>
              </div>
            </div>

            <OrnamentDivider />

            {/* Factions legend matching Sheet 2 bottom */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-start gap-3 p-3 rounded border border-[#7c613d]/60 bg-[#f4e7c9]/70">
                <span
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full border-2 border-[#2a1c12] bg-[#f7f2e6] shrink-0 mt-0.5 shadow-inner"
                />
                <div>
                  <p className="font-heading font-bold text-sm text-[#1f140d]">
                    Villager (Anima Bianca)
                  </p>
                  <p className="text-sm text-[#3c2a1d] leading-snug mt-0.5">
                    Lo scopo è scoprire ed eliminare tutti i Lupi Mannari e le minacce oscure del villaggio.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded border border-[#7c613d]/60 bg-[#f4e7c9]/70">
                <span
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full border-2 border-[#2a1c12] bg-[#8b1e22] shrink-0 mt-0.5 shadow-inner"
                />
                <div>
                  <p className="font-heading font-bold text-sm text-[#6e1619]">
                    Lupi (Anima Nera)
                  </p>
                  <p className="text-sm text-[#3c2a1d] leading-snug mt-0.5">
                    Lupi Mannari, Assassino e Vampiro. Vincono appena eguagliano in numero i Villager rimasti in vita.
                  </p>
                </div>
              </div>
            </div>
          </ParchmentPanel>

          {/* Filter controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-[#f2dfb6]">
              Personaggi e Poteri ({filteredRoles.length})
            </h2>
            <div className="flex items-center gap-1.5 bg-[#1b2038] p-1 rounded border border-[#444c72]">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`min-h-[38px] px-3 py-1 text-sm font-heading font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'all'
                    ? 'bg-[#e3c898] text-[#1f140d]'
                    : 'text-[#d9cbb0] hover:text-white'
                }`}
              >
                Tutti (20)
              </button>
              <button
                type="button"
                onClick={() => setFilter('villager')}
                className={`min-h-[38px] px-3 py-1 text-sm font-heading font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'villager'
                    ? 'bg-[#e3c898] text-[#1f140d]'
                    : 'text-[#d9cbb0] hover:text-white'
                }`}
              >
                Villaggio (17)
              </button>
              <button
                type="button"
                onClick={() => setFilter('wolves')}
                className={`min-h-[38px] px-3 py-1 text-sm font-heading font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'wolves'
                    ? 'bg-[#8d2427] text-[#f9ebd0]'
                    : 'text-[#d9cbb0] hover:text-white'
                }`}
              >
                Lupi (3)
              </button>
            </div>
          </div>

          {/* 20 Illustrated Role Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pb-2">
            {filteredRoles.map((roleId) => {
              const role = ROLE_DEFINITIONS[roleId];
              return (
                <article
                  key={roleId}
                  className="parchment-surface rounded-md p-3 flex flex-col"
                >
                  <RolePortrait roleId={roleId} className="w-full h-28 mb-2" />
                  <h3 className="font-heading text-base font-extrabold text-[#1f140d] text-center leading-tight">
                    {role.name}
                  </h3>
                  <p className="text-xs font-semibold text-center text-[#5c3e26] mt-0.5 mb-1.5">
                    {role.faction === 'wolves' ? 'Fazione Lupi · Anima Nera' : 'Villaggio · Anima Bianca'}
                  </p>
                  <p className="text-sm text-[#2c1e14] leading-snug text-center flex-1">
                    {role.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#3a4060]/60 bg-[#121526]/90 flex justify-center">
          <BevelButton variant="moss" size="md" onClick={onClose}>
            Ho Capito
          </BevelButton>
        </div>
      </GothicCardShell>
    </div>
  );
}
