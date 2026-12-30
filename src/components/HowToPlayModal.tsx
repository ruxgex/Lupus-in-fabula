import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ALL_ROLE_IDS, ROLE_DEFINITIONS, type Faction } from '../game/roles';
import { BevelButton, GothicCardShell, OrnamentDivider, ParchmentPanel, RibbonBanner, RolePortrait } from './GothicPrimitives';
import { fxTap } from '../lib/feedback';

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
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
    >
      <GothicCardShell className="w-full max-w-5xl max-h-[92vh] flex flex-col my-auto animate-scroll-in">
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6 pt-4 pb-2 border-b border-[#3a4060]/60">
          <div className="flex-1">
            <RibbonBanner title="Personaggi e Regole" />
          </div>
          <button
            type="button"
            onClick={() => {
              fxTap();
              onClose();
            }}
            aria-label="Chiudi guida"
            className="min-w-[44px] min-h-[44px] rounded-md border border-[#5a628a] bg-[#1e233b] text-[#f3e4c6] flex items-center justify-center hover:bg-[#2a3152] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
          {/* Distilled 4-step rhythm */}
          <ParchmentPanel>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-sm text-[#2c1d13]">
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-xs text-[#6b1e20]">1. Entra con QR</p>
                <p className="mt-0.5 leading-snug">Nessun account: solo nome e codice.</p>
              </div>
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-xs text-[#6b1e20]">2. Ruolo segreto</p>
                <p className="mt-0.5 leading-snug">Tocca la carta per svelarla o coprirla.</p>
              </div>
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-xs text-[#6b1e20]">3. Notte silenziosa</p>
                <p className="mt-0.5 leading-snug">Tutti confermano sullo schermo in segreto.</p>
              </div>
              <div className="p-2.5 rounded border border-[#8f7149]/50 bg-[#efe0bf]/60">
                <p className="font-heading font-bold text-xs text-[#6b1e20]">4. Giorno a voce</p>
                <p className="mt-0.5 leading-snug">Discutete dal vivo, poi votate al rogo.</p>
              </div>
            </div>

            <OrnamentDivider />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center gap-3 p-2.5 rounded border border-[#7c613d]/50 bg-[#f4e7c9]/70">
                <span aria-hidden="true" className="w-6 h-6 rounded-full border-2 border-[#2a1c12] bg-[#f7f2e6] shrink-0" />
                <p className="text-sm text-[#2c1d13]">
                  <strong className="font-heading">Villager (Anima Bianca):</strong> elimina tutti i Lupi.
                </p>
              </div>
              <div className="flex items-center gap-3 p-2.5 rounded border border-[#7c613d]/50 bg-[#f4e7c9]/70">
                <span aria-hidden="true" className="w-6 h-6 rounded-full border-2 border-[#2a1c12] bg-[#8b1e22] shrink-0" />
                <p className="text-sm text-[#2c1d13]">
                  <strong className="font-heading text-[#6e1619]">Lupi (Anima Nera):</strong> eguaglia i Villager.
                </p>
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
                onClick={() => {
                  fxTap();
                  setFilter('all');
                }}
                className={`min-h-[38px] px-3 py-1 text-sm font-heading font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'all' ? 'bg-[#e3c898] text-[#1f140d]' : 'text-[#d9cbb0] hover:text-white'
                }`}
              >
                Tutti (20)
              </button>
              <button
                type="button"
                onClick={() => {
                  fxTap();
                  setFilter('villager');
                }}
                className={`min-h-[38px] px-3 py-1 text-sm font-heading font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'villager' ? 'bg-[#e3c898] text-[#1f140d]' : 'text-[#d9cbb0] hover:text-white'
                }`}
              >
                Villaggio (17)
              </button>
              <button
                type="button"
                onClick={() => {
                  fxTap();
                  setFilter('wolves');
                }}
                className={`min-h-[38px] px-3 py-1 text-sm font-heading font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'wolves' ? 'bg-[#8d2427] text-[#f9ebd0]' : 'text-[#d9cbb0] hover:text-white'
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
                <article key={roleId} className="parchment-surface rounded-md p-3 flex flex-col">
                  <RolePortrait roleId={roleId} className="w-full h-28 mb-2" />
                  <h3 className="font-heading text-base font-extrabold text-[#1f140d] text-center leading-tight">
                    {role.name}
                  </h3>
                  <p
                    className={`text-[11px] font-heading font-bold text-center mt-0.5 mb-1.5 ${
                      role.faction === 'wolves' ? 'text-[#7c191c]' : 'text-[#4c3823]'
                    }`}
                  >
                    {role.faction === 'wolves' ? 'Lupi · Anima Nera' : 'Villaggio · Anima Bianca'}
                  </p>
                  <p className="text-sm text-[#2c1e14] leading-snug text-center flex-1">
                    {role.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        <div className="px-4 sm:px-6 py-3 border-t border-[#3a4060]/60 bg-[#121526]/90 flex justify-center">
          <BevelButton
            variant="moss"
            size="md"
            onClick={() => {
              fxTap();
              onClose();
            }}
          >
            Ho Capito
          </BevelButton>
        </div>
      </GothicCardShell>
    </div>
  );
}
