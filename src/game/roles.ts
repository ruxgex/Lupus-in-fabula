export type RoleId =
  | 'contadino'
  | 'cacciatore'
  | 'guardia'
  | 'veggente'
  | 'civetta'
  | 'bardo'
  | 'druido'
  | 'sindaco'
  | 'immortale'
  | 'fenice'
  | 'kamikaze'
  | 'matto'
  | 'mitomane'
  | 'sosia'
  | 'prostituta'
  | 'figlio_dei_lupi'
  | 'assassino'
  | 'lupo_mannaro'
  | 'vampiro'
  | 'veggente_supremo';

export type Faction = 'villager' | 'wolves';
export type Soul = 'white' | 'black';

export type NightActionKind =
  | 'sleep' // Passive villagers tap a quiet confirmation so table neighbors cannot tell
  | 'wolf_kill'
  | 'assassin_kill'
  | 'vampire_bite'
  | 'protect'
  | 'druid_shield'
  | 'inspect_soul'
  | 'ask_role_presence'
  | 'inspect_identity'
  | 'hunter_shoot'
  | 'copy_role_night1'
  | 'reflect_target'
  | 'visit_target'
  | 'silence_target';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  faction: Faction;
  soul: Soul;
  portrait: string;
  description: string;
  nightPrompt: string;
  nightAction: NightActionKind;
  allowSkip?: boolean;
  allowSelf?: boolean;
  maxCopies: number;
  category: 'base' | 'special' | 'dark';
}

export const ROLE_DEFINITIONS: Record<RoleId, RoleDefinition> = {
  contadino: {
    id: 'contadino',
    name: 'Contadino',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/contadino.png',
    description: 'Anima bianca. Nessun potere notturno: usa intuito e voto di giorno per smascherare i Lupi.',
    nightPrompt: 'Conferma il riposo.',
    nightAction: 'sleep',
    maxCopies: 10,
    category: 'base',
  },
  lupo_mannaro: {
    id: 'lupo_mannaro',
    name: 'Lupo Mannaro',
    faction: 'wolves',
    soul: 'black',
    portrait: '/assets/portraits/lupo_mannaro.png',
    description: 'Anima nera. Ogni notte sceglie con il branco un giocatore del villaggio da sbranare.',
    nightPrompt: 'Scegli la vittima del branco:',
    nightAction: 'wolf_kill',
    maxCopies: 4,
    category: 'dark',
  },
  veggente: {
    id: 'veggente',
    name: 'Veggente',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/veggente.png',
    description: "Anima bianca. Ogni notte scopre se un giocatore ha l'anima bianca o nera.",
    nightPrompt: 'Chi vuoi investigare?',
    nightAction: 'inspect_soul',
    maxCopies: 1,
    category: 'base',
  },
  guardia: {
    id: 'guardia',
    name: 'Guardia',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/guardia.png',
    description: 'Anima bianca. Ogni notte protegge un giocatore dagli attacchi notturni.',
    nightPrompt: 'Chi vuoi proteggere?',
    nightAction: 'protect',
    allowSelf: true,
    maxCopies: 1,
    category: 'base',
  },
  cacciatore: {
    id: 'cacciatore',
    name: 'Cacciatore',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/cacciatore.png',
    description: 'Anima bianca. Ogni notte può sparare a un giocatore, morendo insieme a lui.',
    nightPrompt: 'Vuoi sparare a un sospettato?',
    nightAction: 'hunter_shoot',
    allowSkip: true,
    maxCopies: 1,
    category: 'base',
  },
  mitomane: {
    id: 'mitomane',
    name: 'Mitomane',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/mitomane.png',
    description: 'La prima notte copia identità e fazione di un giocatore scelto.',
    nightPrompt: 'Prima Notte: chi vuoi imitare?',
    nightAction: 'copy_role_night1',
    maxCopies: 1,
    category: 'special',
  },
  civetta: {
    id: 'civetta',
    name: 'Civetta',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/civetta.png',
    description: 'Anima bianca. Ogni notte verifica se un determinato ruolo è vivo in partita.',
    nightPrompt: 'Quale ruolo vuoi cercare?',
    nightAction: 'ask_role_presence',
    maxCopies: 1,
    category: 'special',
  },
  bardo: {
    id: 'bardo',
    name: 'Bardo',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/bardo.png',
    description: 'Anima bianca. Ogni notte sveglia un giocatore e scopre il suo ruolo esatto.',
    nightPrompt: 'Di chi vuoi scoprire il ruolo?',
    nightAction: 'inspect_identity',
    maxCopies: 1,
    category: 'special',
  },
  druido: {
    id: 'druido',
    name: 'Druido',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/druido.png',
    description: 'Anima bianca. Ogni notte protegge un giocatore dal primo attacco subito.',
    nightPrompt: 'Su chi lanci lo scudo?',
    nightAction: 'druid_shield',
    allowSelf: true,
    maxCopies: 1,
    category: 'special',
  },
  sindaco: {
    id: 'sindaco',
    name: 'Sindaco',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/sindaco.png',
    description: 'Anima bianca. Una volta a partita può annullare il rogo o raddoppiare il proprio voto.',
    nightPrompt: 'Conferma il riposo.',
    nightAction: 'sleep',
    maxCopies: 1,
    category: 'special',
  },
  immortale: {
    id: 'immortale',
    name: 'Immortale',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/immortale.png',
    description: 'Anima bianca. Immune ai Lupi di notte; può morire solo al rogo di giorno.',
    nightPrompt: 'Conferma il riposo.',
    nightAction: 'sleep',
    maxCopies: 1,
    category: 'special',
  },
  fenice: {
    id: 'fenice',
    name: 'Fenice',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/fenice.png',
    description: "Anima bianca. Se mandata al rogo di giorno, rinasce dalle ceneri all'alba successiva.",
    nightPrompt: 'Conferma il riposo.',
    nightAction: 'sleep',
    maxCopies: 1,
    category: 'special',
  },
  kamikaze: {
    id: 'kamikaze',
    name: 'Kamikaze',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/kamikaze.png',
    description: 'Anima bianca. Quando viene eliminato, trascina con sé un altro giocatore.',
    nightPrompt: 'Conferma il riposo.',
    nightAction: 'sleep',
    maxCopies: 1,
    category: 'special',
  },
  matto: {
    id: 'matto',
    name: 'Matto',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/matto.png',
    description: "Nasconde l'anima al Veggente. Se muore di notte, annulla tutti gli altri poteri.",
    nightPrompt: 'Conferma il riposo.',
    nightAction: 'sleep',
    maxCopies: 1,
    category: 'special',
  },
  sosia: {
    id: 'sosia',
    name: 'Sosia',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/sosia.png',
    description: 'Anima bianca. Ogni notte riflette su un altro giocatore le azioni rivolte a sé.',
    nightPrompt: 'Su chi rifletti le azioni?',
    nightAction: 'reflect_target',
    maxCopies: 1,
    category: 'special',
  },
  prostituta: {
    id: 'prostituta',
    name: 'Prostituta',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/prostituta.png',
    description: 'Anima bianca. Visita un giocatore: se è un Lupo muore, se è Villager sopravvive.',
    nightPrompt: 'Chi vuoi visitare stanotte?',
    nightAction: 'visit_target',
    maxCopies: 1,
    category: 'special',
  },
  figlio_dei_lupi: {
    id: 'figlio_dei_lupi',
    name: 'Figlio dei Lupi',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/figlio_dei_lupi.png',
    description: 'Villager legato ai Lupi: il branco non può ucciderlo durante la notte.',
    nightPrompt: 'Conferma il riposo.',
    nightAction: 'sleep',
    maxCopies: 1,
    category: 'special',
  },
  assassino: {
    id: 'assassino',
    name: 'Assassino',
    faction: 'wolves',
    soul: 'black',
    portrait: '/assets/portraits/assassino.png',
    description: 'Anima nera. Gioca per i Lupi e ogni notte può eliminare una vittima a scelta.',
    nightPrompt: "Chi colpisci nell'ombra?",
    nightAction: 'assassin_kill',
    allowSkip: true,
    maxCopies: 1,
    category: 'dark',
  },
  vampiro: {
    id: 'vampiro',
    name: 'Vampiro',
    faction: 'wolves',
    soul: 'black',
    portrait: '/assets/portraits/vampiro.png',
    description: 'Anima nera. Trasforma un Villager in Vampiro; muore se morde un Lupo Mannaro.',
    nightPrompt: 'Chi vuoi mordere stanotte?',
    nightAction: 'vampire_bite',
    allowSkip: true,
    maxCopies: 1,
    category: 'dark',
  },
  veggente_supremo: {
    id: 'veggente_supremo',
    name: 'Veggente Supremo',
    faction: 'villager',
    soul: 'white',
    portrait: '/assets/portraits/veggente_supremo.png',
    description: 'Anima bianca. Ogni notte impedisce a un giocatore di usare il proprio potere.',
    nightPrompt: 'Chi vuoi bloccare stanotte?',
    nightAction: 'silence_target',
    maxCopies: 1,
    category: 'special',
  },
};

export const ALL_ROLE_IDS: RoleId[] = [
  'contadino',
  'cacciatore',
  'guardia',
  'veggente',
  'civetta',
  'bardo',
  'druido',
  'sindaco',
  'immortale',
  'fenice',
  'kamikaze',
  'matto',
  'mitomane',
  'sosia',
  'prostituta',
  'figlio_dei_lupi',
  'assassino',
  'lupo_mannaro',
  'vampiro',
  'veggente_supremo',
];

export type PresetMode = 'classic' | 'mistero' | 'caos' | 'custom';

export function buildRecommendedDeck(playerCount: number, preset: PresetMode = 'classic'): RoleId[] {
  const count = Math.max(4, Math.min(15, playerCount));
  const deck: RoleId[] = [];

  if (preset === 'classic') {
    const wolves = count >= 11 ? 3 : count >= 6 ? 2 : 1;
    for (let i = 0; i < wolves; i++) deck.push('lupo_mannaro');
    deck.push('veggente');
    if (count >= 5) deck.push('guardia');
    if (count >= 7) deck.push('cacciatore');
    if (count >= 8) deck.push('mitomane');
    if (count >= 10) deck.push('sindaco');
    while (deck.length < count) deck.push('contadino');
    return deck;
  }

  if (preset === 'mistero') {
    const wolves = count >= 10 ? 2 : 1;
    for (let i = 0; i < wolves; i++) deck.push('lupo_mannaro');
    if (count >= 6) deck.push('assassino');
    deck.push('veggente');
    deck.push('druido');
    if (count >= 5) deck.push('prostituta');
    if (count >= 7) deck.push('civetta');
    if (count >= 8) deck.push('fenice');
    if (count >= 9) deck.push('kamikaze');
    if (count >= 11) deck.push('matto');
    if (count >= 12) deck.push('bardo');
    while (deck.length < count) deck.push('contadino');
    return deck;
  }

  // 'caos' — gothic dark roles including Vampiro, Veggente Supremo, Sosia, Immortale
  deck.push('lupo_mannaro');
  if (count >= 7) deck.push('lupo_mannaro');
  if (count >= 5) deck.push('vampiro');
  deck.push('veggente_supremo');
  deck.push('guardia');
  if (count >= 6) deck.push('immortale');
  if (count >= 8) deck.push('sosia');
  if (count >= 9) deck.push('mitomane');
  if (count >= 10) deck.push('kamikaze');
  if (count >= 11) deck.push('figlio_dei_lupi');
  if (count >= 12) deck.push('fenice');
  while (deck.length < count) deck.push('contadino');
  return deck;
}
