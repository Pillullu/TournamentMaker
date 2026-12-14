import type { Tournament } from '@/types/tournament';

const id = (value: unknown) => typeof value === 'string' && /^[\w-]{1,128}$/.test(value);
const whole = (value: number, min = 0, max = 9999) => Number.isInteger(value) && value >= min && value <= max;
const text = (value: unknown) => typeof value === 'string' && !!value.trim();
const optionalDate = (value?: string) => value === undefined || (typeof value === 'string' && Number.isFinite(Date.parse(value)));

function validTournament(t: Tournament) {
  if (!t || !id(t.id) || t.id === 'criar' || !text(t.name) || !text(t.category) || typeof t.description !== 'string' ||
    !['team', 'individual'].includes(t.kind) || !['draft', 'active', 'finished'].includes(t.status) ||
    !['knockout', 'league', 'groups'].includes(t.format) || !['single','aggregate','bo3','bo5','bo7'].includes(t.series) ||
    (t.pointsSeries !== undefined && !['single','bo3','bo5','bo7'].includes(t.pointsSeries)) ||
    !Array.isArray(t.tieBreaks) || !t.tieBreaks.every(k => ['wins','difference','scored'].includes(k)) ||
    !t.points || ![t.points.win, t.points.draw, t.points.loss].every(v => whole(v, 0, 100)) ||
    typeof t.returnLeg !== 'boolean' || typeof t.thirdPlace !== 'boolean' ||
    !whole(t.groups, 2, 8) || !whole(t.qualifiers, 1, 8) ||
    !text(t.createdAt) || !optionalDate(t.createdAt) || !optionalDate(t.updatedAt) ||
    !Array.isArray(t.participants) || t.participants.length > 32 || !Array.isArray(t.matches)) return false;
  const ids = new Set<string>();
  for (const p of t.participants) {
    if (!p || !id(p.id) || ids.has(p.id) || !text(p.name)) return false;
    if (p.crest && (typeof p.crest !== 'string' || !/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.crest))) return false;
    if (p.players !== undefined && (!Array.isArray(p.players) || !p.players.every(text))) return false;
    ids.add(p.id);
  }
  const member = (key: string | null) => key === null || ids.has(key);
  if (!member(t.champion)) return false;
  const matches = new Set<string>();
  const bracket = new Set<string>();
  for (const m of t.matches) {
    if (!m || !id(m.id) || matches.has(m.id) || !member(m.a) || !member(m.b) || !member(m.winner) ||
      !['league','group','third','knockout'].includes(m.stage) || !whole(m.round, 1) || !whole(m.slot) ||
      typeof m.ready !== 'boolean' || typeof m.finished !== 'boolean' || (m.finished && !m.ready) ||
      (m.a !== null && m.a === m.b) || (m.winner !== null && m.winner !== m.a && m.winner !== m.b) ||
      (m.stage === 'group' && (m.group === undefined || !whole(m.group, 0, t.groups - 1))) ||
      !optionalDate(m.date) || !Array.isArray(m.games) || m.games.length > 7 || !m.games.every(g =>
        g && whole(g.a) && whole(g.b) && optionalDate(g.date) && optionalDate(g.recordedAt))) return false;
    matches.add(m.id);
    if (m.stage === 'knockout') {
      const position = `${m.round}/${m.slot}`;
      if (bracket.has(position)) return false;
      bracket.add(position);
    }
  }
  return t.matches.every(m => m.stage !== 'knockout' || m.round === 1 ||
    (bracket.has(`${m.round - 1}/${2 * m.slot}`) && bracket.has(`${m.round - 1}/${2 * m.slot + 1}`)));
}

export function validateTournaments(records: unknown): Tournament[] {
  if (Array.isArray(records) && records.every(validTournament) &&
      new Set(records.map(t => t.id)).size === records.length) return records;
  throw new Error('Dados de campeonatos inválidos. Os registros originais foram preservados.');
}

export function parseTournaments(raw: string): Tournament[] {
  let records: unknown;
  try { records = JSON.parse(raw); }
  catch { /* A validação retorna a mensagem para JSON inválido. */ }
  return validateTournaments(records);
}

export function exportTournaments(records: Tournament[]) {
  const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'TournamentMaker-' + new Date().toISOString().slice(0, 10) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
