import type { RoleId } from './roles';

/**
 * I ruoli divisi in quattro gruppi (ognuno ha la sua icona) e i proverbi: uno per
 * ruolo, uno per momento della partita. Mai al posto di un'istruzione, sempre accanto.
 */
export type SuitId = 'zanne' | 'occhi' | 'scudi' | 'forche';

export const SUITS: Record<SuitId, { name: string; meaning: string; roles: RoleId[] }> = {
  zanne: {
    name: 'Predatori',
    meaning: 'Stanno coi Lupi e colpiscono di notte.',
    roles: ['lupo_mannaro', 'assassino', 'vampiro'],
  },
  occhi: {
    name: 'Indagatori',
    meaning: 'Ogni notte scoprono qualcosa sugli altri.',
    roles: ['veggente', 'civetta', 'bardo', 'prostituta'],
  },
  scudi: {
    name: 'Protettori',
    meaning: 'Proteggono, bloccano o resistono.',
    roles: ['guardia', 'druido', 'veggente_supremo', 'immortale', 'fenice', 'figlio_dei_lupi'],
  },
  forche: {
    name: 'Popolani',
    meaning: 'Il popolo, con le sue sorprese.',
    roles: ['contadino', 'sindaco', 'cacciatore', 'kamikaze', 'matto', 'mitomane', 'sosia'],
  },
};

export const SUIT_ORDER: SuitId[] = ['zanne', 'occhi', 'scudi', 'forche'];

export const SUIT_OF = Object.fromEntries(
  SUIT_ORDER.flatMap((suit) => SUITS[suit].roles.map((role) => [role, suit]))
) as Record<RoleId, SuitId>;

export const ROLE_PROVERB: Record<RoleId, string> = {
  contadino: 'Scarpe grosse, cervello fino',
  cacciatore: "Chi la fa l'aspetti",
  guardia: 'Fidarsi è bene, non fidarsi è meglio',
  veggente: 'Il diavolo fa le pentole ma non i coperchi',
  civetta: 'La notte porta consiglio',
  bardo: 'Canta che ti passa',
  druido: 'Prevenire è meglio che curare',
  sindaco: "Fatta la legge, trovato l'inganno",
  immortale: "L'erba cattiva non muore mai",
  fenice: 'Chi muore si rivede',
  kamikaze: 'Mal comune, mezzo gaudio',
  matto: 'A carnevale ogni scherzo vale',
  mitomane: 'Le bugie hanno le gambe corte',
  sosia: 'Chi si somiglia si piglia',
  prostituta: 'Chi dorme non piglia pesci',
  figlio_dei_lupi: 'Buon sangue non mente',
  assassino: 'Un bel tacer non fu mai scritto',
  lupo_mannaro: 'Il lupo perde il pelo ma non il vizio',
  vampiro: 'Il sangue non è acqua',
  veggente_supremo: "Il silenzio è d'oro",
};

export const PROVERB = {
  night: 'Di notte tutti i gatti sono grigi',
  dawn: "Il mattino ha l'oro in bocca",
  vote: 'Al lupo, al lupo!',
  burned: 'Cosa fatta, capo ha',
  tie: 'Tra i due litiganti il terzo gode',
  veto: "Fatta la legge, trovato l'inganno",
  wolvesWin: 'Chi pecora si fa, il lupo se la mangia',
  villageWins: 'Crepi il lupo',
  end: 'Tutti i nodi vengono al pettine',
} as const;
