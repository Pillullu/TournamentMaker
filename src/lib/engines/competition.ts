import type { Match, Participant, Score, Tournament } from '@/types/tournament';
export function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
function match(stage: Match['stage'], round: number, slot: number, a: string | null, b: string | null, ready = true, group?: number): Match {
  return { id: `${stage}-${group ?? 0}-${round}-${slot}`, stage, round, slot, group, a, b, ready, games: [], winner: null, finished: false };
}
function roundRobin(ids: string[], stage: 'league' | 'group', returnLeg: boolean, group?: number): Match[] {
  const ring: (string | null)[] = [...ids];
  if (ring.length % 2) ring.push(null);
  const rounds = ring.length - 1;
  const matches: Match[] = [];
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < ring.length / 2; i++) {
      const a = ring[i], b = ring[ring.length - 1 - i];
      if (a && b) matches.push(match(stage, r + 1, i, r % 2 ? b : a, r % 2 ? a : b, true, group));
    }
    ring.splice(1, 0, ring.pop()!);
  }
  if (returnLeg) matches.push(...matches.map(m => match(stage, m.round + rounds, m.slot, m.b, m.a, true, group)));
  return matches;
}
function knockout(ids: string[], thirdPlace: boolean): Match[] {
  const size = 2 ** Math.ceil(Math.log2(ids.length));
  const first: Match[] = [];
  const byes = size - ids.length;
  let cursor = 0;
  for (let i = 0; i < size / 2; i++) first.push(match('knockout', 1, i, ids[cursor++], i < byes ? null : ids[cursor++]));
  const all = [...first];
  for (let round = 2; round <= Math.log2(size); round++) for (let slot = 0; slot < size / 2 ** round; slot++) all.push(match('knockout', round, slot, null, null, false));
  if (thirdPlace && size >= 4) all.push(match('third', 1, 0, null, null, false));
  return all;
}
export function matchSeries(t: Tournament, m: Match) {
  if (m.stage === 'league' || m.stage === 'group') return t.pointsSeries ?? 'single';
  return t.series;
}

export function scoreboard(t: Tournament, m: Match) {
  const series = matchSeries(t, m).startsWith('bo');
  return m.games.reduce((total, g) => ({
    a: total.a + (series ? Number(g.a > g.b) : g.a),
    b: total.b + (series ? Number(g.b > g.a) : g.b)
  }), { a: 0, b: 0 });
}

export function standings(t: Tournament, participants: Participant[], matches: Match[]) {
  const rows = participants.map(p => ({ ...p, played: 0, wins: 0, draws: 0, losses: 0, scored: 0, conceded: 0, difference: 0, points: 0 }));
  const map = new Map(rows.map(r => [r.id, r]));
  for (const m of matches) {
    if (!m.finished || !m.a || !m.b) continue;
    const a = map.get(m.a), b = map.get(m.b); if (!a || !b) continue;
    const { a: sa, b: sb } = scoreboard(t, m);
    a.played++; b.played++; a.scored += sa; b.scored += sb; a.conceded += sb; b.conceded += sa;
    if (!m.winner) { a.draws++; b.draws++; a.points += t.points.draw; b.points += t.points.draw; }
    else { const w = m.winner === a.id ? a : b, l = w === a ? b : a; w.wins++; l.losses++; w.points += t.points.win; l.points += t.points.loss; }
  }
  rows.forEach(r => { r.difference = r.scored - r.conceded; });
  return rows.sort((a,b) => { if (b.points !== a.points) return b.points - a.points; for (const key of t.tieBreaks) if (b[key] !== a[key]) return b[key] - a[key]; return a.name.localeCompare(b.name, 'pt-BR') || a.id.localeCompare(b.id); });
}
export function groupMembers(t: Tournament, group: number) { return t.participants.filter((_,i) => i % t.groups === group); }
function advance(t: Tournament): Tournament {
  let matches = t.matches.map(m => ({...m}));
  const groupMatches = matches.filter(m => m.stage === 'group');
  if (t.format === 'groups' && groupMatches.length && groupMatches.every(m => m.finished) && !matches.some(m => m.stage === 'knockout')) {
    const tables = Array.from({length:t.groups},(_,i) => standings(t,groupMembers(t,i),groupMatches.filter(m => m.group === i)));
    const ids: string[] = [];
    for (let position = 0; position < t.qualifiers; position++) {
      for (const table of tables) {
        const qualified = table[position];
        if (!qualified) throw new Error('A classificação de um dos grupos está incompleta.');
        ids.push(qualified.id);
      }
    }
    matches = [...matches, ...knockout(ids, t.thirdPlace)];
  }
  const bracket = matches.filter(m => m.stage === 'knockout').sort((a, b) => a.round - b.round || a.slot - b.slot);
  const positions = new Map(bracket.map(m => [`${m.round}/${m.slot}`, m]));
  for (const m of bracket) {
    if (m.round > 1) {
      const a = positions.get(`${m.round - 1}/${m.slot * 2}`);
      const b = positions.get(`${m.round - 1}/${m.slot * 2 + 1}`);
      if (!a || !b) throw new Error('O chaveamento está incompleto.');
      if (a.finished && b.finished) { m.a = a.winner; m.b = b.winner; m.ready = true; }
    }
    if (m.ready && !m.finished && (!m.a || !m.b)) { m.finished = true; m.winner = m.a ?? m.b; }
  }
  const final = bracket[bracket.length - 1];
  const third = matches.find(m => m.stage === 'third');
  if (third && final && final.round > 1) {
    const semis = bracket.filter(m => m.round === final.round-1);
    if (semis.every(m => m.finished)) {
      const losers = semis.map(m => m.a === m.winner ? m.b : m.a);
      third.a = losers[0]; third.b = losers[1]; third.ready = true;
      if (!third.a || !third.b) { third.finished = true; third.winner = third.a ?? third.b; }
    }
  }
  let champion: string | null = final?.finished ? final.winner : null;
  if (t.format === 'league' && matches.length && matches.every(m => m.finished)) champion = standings(t,t.participants,matches)[0]?.id ?? null;
  return {...t, matches, champion, status: champion && matches.every(m => m.finished) ? 'finished' : 'active'};
}
export function startTournament(t: Tournament, random: boolean): Tournament {
  if (t.status !== 'draft') throw new Error('O campeonato já começou.');
  if (t.participants.length < 2) throw new Error('Adicione pelo menos dois participantes.');
  const participants = random ? shuffled(t.participants) : [...t.participants];
  const ids = participants.map(p => p.id);
  const base = {...t, participants};
  let matches: Match[];
  if (t.format === 'knockout') matches = knockout(ids,t.thirdPlace);
  else if (t.format === 'league') matches = roundRobin(ids,'league',t.returnLeg);
  else {
    if (participants.length < t.groups * 2 || Math.floor(participants.length/t.groups) < t.qualifiers) throw new Error('Não há participantes suficientes para a configuração dos grupos.');
    matches = Array.from({length:t.groups},(_,i) => roundRobin(groupMembers(base,i).map(p => p.id),'group',t.returnLeg,i)).flat();
  }
  return advance({...base,matches});
}
export function registerScore(t: Tournament, id: string, score: Score, tieWinner?: string): Tournament {
  if (t.status !== 'active') throw new Error('O campeonato não está em andamento.');
  const m = t.matches.find(m => m.id === id);
  if (!m || !m.ready || m.finished || !m.a || !m.b) throw new Error('Confronto indisponível.');
  if (![score.a,score.b].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 9999)) throw new Error('Informe placares inteiros entre 0 e 9999.');
  const elimination = m.stage === 'knockout' || m.stage === 'third';
  const series = matchSeries(t, m);
  const games = [...m.games, score];
  let finished = false, winner: string | null = null;
  if (series.startsWith('bo')) {
    if (score.a === score.b) throw new Error('Cada partida de uma série precisa ter um vencedor.');
    const target = (Number(series.slice(2))+1)/2;
    const a = games.filter(g => g.a > g.b).length, b = games.filter(g => g.b > g.a).length;
    finished = a >= target || b >= target; winner = finished ? a > b ? m.a : m.b : null;
  } else if (series === 'single' || games.length === 2) {
    const a = games.reduce((n,g) => n+g.a,0), b = games.reduce((n,g) => n+g.b,0);
    finished = true;
    if (a === b && elimination) { if (tieWinner !== m.a && tieWinner !== m.b) throw new Error('Selecione o vencedor do desempate.'); winner = tieWinner; }
    else winner = a === b ? null : a > b ? m.a : m.b;
  }
  return advance({...t,matches:t.matches.map(x => x.id === id ? {...x,games,finished,winner} : x)});
}
