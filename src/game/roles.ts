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
    description:
      "Ha l'anima bianca e gioca per il villaggio. Nessun potere notturno, ma il suo intuito e il suo voto di giorno sono decisivi.",
    nightPrompt: 'Il villaggio dorme. Conferma il riposo per non rivelare il tuo ruolo al tavolo.',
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
    description:
      "Ha l'anima nera. Ogni notte sceglie insieme agli altri Lupi un giocatore del villaggio da sbranare.",
    nightPrompt: 'Scegli la vittima da sbranare con il branco:',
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
    description:
      "Ha l'anima bianca. Ogni notte può scoprire se un giocatore ha l'anima bianca (Villaggio) o l'anima nera (Lupi).",
    nightPrompt: 'Scegli un giocatore da investigare:',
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
    description:
      "Ha l'anima bianca. Ogni notte protegge un giocatore, che non potrà essere eliminato durante quella notte.",
    nightPrompt: 'Scegli un giocatore da proteggere stanotte:',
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
    description:
      "Ha l'anima bianca. Ogni notte decide se sparare a un altro giocatore: se spara, il bersaglio muore insieme a lui.",
    nightPrompt: 'Decidi se sparare a un sospettato (morirete entrambi) o restare nascosto:',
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
    description:
      "La prima notte di gioco indica un giocatore di cui prende l'identità. Da quel momento gioca con il ruolo e la fazione imitati.",
    nightPrompt: 'Prima Notte: scegli il giocatore di cui assumerai ruolo e fazione:',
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
    description:
      "Ha l'anima bianca. Ogni notte può chiedere se uno specifico personaggio è attualmente vivo nella partita.",
    nightPrompt: 'Scegli un personaggio per sapere se è presente tra i vivi:',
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
    description:
      "Ha l'anima bianca. Ogni notte può svegliare un giocatore e scoprire la sua esatta identità.",
    nightPrompt: 'Scegli un giocatore di cui scoprire il ruolo esatto:',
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
    description:
      "Ha l'anima bianca. Ogni notte protegge un giocatore a sua scelta dal primo attacco subito durante la notte.",
    nightPrompt: 'Scegli un giocatore su cui lanciare lo scudo del Druido:',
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
    description:
      "Ha l'anima bianca. Una sola volta nella partita, durante la votazione, può annullare il rogo o rendere doppio il proprio voto.",
    nightPrompt: 'Il tuo potere si attiva di giorno durante la votazione. Conferma il riposo.',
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
    description:
      "Ha l'anima bianca e non può essere ucciso dai Lupi durante la notte. Può essere eliminato solo al rogo di giorno.",
    nightPrompt: 'La tua armatura ti protegge dai Lupi. Conferma il riposo.',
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
    description:
      "Ha l'anima bianca. Se viene mandata al rogo di giorno, all'alba successiva rinasce dalle ceneri e torna in partita.",
    nightPrompt: 'Riposa nel villaggio. Se finisci al rogo, rinascerai il giorno seguente.',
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
    description:
      "Ha l'anima bianca. Se viene eliminato di notte o di giorno, porta con sé un altro giocatore a sua scelta.",
    nightPrompt: 'Se verrai eliminato, potrai scegliere subito chi trascinare con te. Conferma il riposo.',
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
    description:
      "Ha l'anima bianca ma la nasconde agli occhi del Veggente. Se viene eliminato di notte, tutti gli altri poteri di quella notte vengono annullati.",
    nightPrompt: 'La tua follia confonde il destino. Conferma il riposo.',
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
    description:
      "Ha l'anima bianca. Ogni notte sceglie un giocatore su cui riflettere le azioni notturne indirizzate a sé.",
    nightPrompt: 'Scegli il giocatore su cui riflettere eventuali azioni rivolte a te:',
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
    description:
      "Ha l'anima bianca. Ogni notte fa visita a un giocatore: se è un Lupo, muore; se è del Villaggio, sopravvive alla visita.",
    nightPrompt: 'Scegli presso quale giocatore trascorrere la notte:',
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
    description:
      "È un Villager con un legame ancestrale con i Lupi: il branco non può ucciderlo durante la notte.",
    nightPrompt: 'Il branco riconosce il tuo sangue e non ti attacca. Conferma il riposo.',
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
    description:
      "Ha l'anima nera. Gioca per i Lupi e ogni notte può eliminare un giocatore a sua scelta nell'ombra.",
    nightPrompt: 'Scegli una vittima da colpire nell’ombra:',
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
    description:
      "Ha l'anima nera. Ogni notte morde un giocatore: se è un Villager, lo trasforma in Vampiro; se è un Lupo Mannaro, il Vampiro muore.",
    nightPrompt: 'Scegli a chi succhiare il sangue stanotte:',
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
    description:
      "Ha l'anima bianca. Ogni notte indica una persona che non potrà aprire gli occhi né usare il proprio potere quella notte.",
    nightPrompt: 'Scegli chi bloccare e accecare durante questa notte:',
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
