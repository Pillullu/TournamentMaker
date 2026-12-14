import type { Match, Tournament } from '@/types/tournament';

export function stageName(m: Match) {
  switch (m.stage) {
    case 'league': return 'Rodada ' + m.round;
    case 'group': return 'Grupo ' + (Number(m.group) + 1) + ' · Rodada ' + m.round;
    case 'third': return 'Terceiro lugar';
    case 'knockout': return 'Fase ' + m.round;
  }
}

export function dateBR(date: string) {
  return date.slice(2, 10).split('-').reverse().join('/');
}

export function recentResults(tournaments: Tournament[]) {
  return tournaments.flatMap(t => t.matches.filter(m => m.a && m.b && m.finished && m.games.length)
    .map(m => {
      const lastGame = m.games[m.games.length - 1];
      const date = lastGame.recordedAt ?? lastGame.date ?? m.date ?? '';
      return { t, m, recorded: date ? Date.parse(date) : -Infinity };
    }))
    .sort((a, b) => b.recorded - a.recorded);
}

export function summary(t: Tournament) {
  const valid = t.matches.filter(m => !(m.finished && !m.games.length));
  const done = valid.filter(m => m.finished).length;
  const games = valid.reduce((sum, m) => sum + m.games.length, 0);
  let total = valid.length;
  if (t.format === 'groups' && t.status !== 'draft' && !t.matches.some(m => m.stage === 'knockout')) {
    const qualified = t.groups * t.qualifiers;
    total += qualified - 1 + Number(t.thirdPlace && qualified >= 4);
  }
  return { games, done, total, progress: total ? Math.round(100 * done / total) : 0 };
}

