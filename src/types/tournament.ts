export type Format = 'knockout' | 'league' | 'groups';
export type Series = 'single' | 'aggregate' | 'bo3' | 'bo5' | 'bo7';
export type TieBreak = 'wins' | 'difference' | 'scored';
export type Participant = {
  id: string;
  name: string;
  crest?: string;
  players?: string[];
};
export type Score = { a: number; b: number; date?: string; recordedAt?: string };
export type Match = {
  id: string;
  stage: 'league' | 'group' | 'knockout' | 'third';
  round: number;
  slot: number;
  group?: number;
  a: string | null;
  b: string | null;
  ready: boolean;
  games: Score[];
  date?: string;
  winner: string | null;
  finished: boolean;
};
export type Tournament = {
  id: string;
  name: string;
  category: string;
  description: string;
  format: Format;
  kind: 'individual' | 'team';
  series: Series;
  pointsSeries?: Exclude<Series, 'aggregate'>;
  returnLeg: boolean;
  points: { win: number; draw: number; loss: number };
  tieBreaks: TieBreak[];
  groups: number;
  qualifiers: number;
  thirdPlace: boolean;
  participants: Participant[];
  matches: Match[];
  status: 'draft' | 'active' | 'finished';
  champion: string | null;
  createdAt: string;
  updatedAt?: string;
  revision?: string;
};
export const formatNames: Record<Format,string> = { knockout: 'Mata-mata', league: 'Pontos corridos', groups: 'Grupos + mata-mata' };
export const seriesNames: Record<Series,string> = { single: 'Partida única', aggregate: 'Ida e volta', bo3: 'Melhor de 3', bo5: 'Melhor de 5', bo7: 'Melhor de 7' };
export const statuses = { draft: 'Em preparação', active: 'Em andamento', finished: 'Finalizado' };
export const formats = [
  { id: 'knockout', slug: 'mata-mata', title: 'Mata-mata', help: 'Quem vence avança de fase.' },
  { id: 'league', slug: 'pontos-corridos', title: 'Pontos corridos', help: 'Todos se enfrentam e somam pontos.' },
  { id: 'groups', slug: 'fase-de-grupos', title: 'Fase de grupos', help: 'Os melhores de cada grupo disputam o mata-mata.' },
] as const;
