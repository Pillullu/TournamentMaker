import test from 'node:test';
import assert from 'node:assert/strict';
import { registerScore, startTournament, standings, scoreboard } from '../src/lib/engines/competition.ts';
import { summary, recentResults } from '../src/lib/summary.ts';
import { parseTournaments } from '../src/lib/backup.ts';

function tournament(format, n = 4, series = 'single') {
  return {
    id: 'copa', name: 'Teste', category: 'Esporte', description: '', format, kind: 'team', series,
    status: 'draft', createdAt: '2026-12-11T12:00:00.000Z', points: { win: 3, draw: 1, loss: 0 },
    groups: 2, qualifiers: 1, thirdPlace: true, returnLeg: false, tieBreaks: ['wins', 'difference', 'scored'],
    matches: [], champion: null,
    participants: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Time ' + i, players: ['Atleta ' + i] }))
  };
}

test('liga contabiliza partidas, empate e classificação com os pontos configurados', () => {
  const draft = tournament('league', 2);
  draft.points.draw = 2;
  let t = startTournament(draft, false);
  t = registerScore(t, t.matches[0].id, { a: 2, b: 2 });
  assert.equal(t.status, 'finished');
  assert.deepEqual(summary(t), { games: 1, done: 1, total: 1, progress: 100 });
  assert.deepEqual(standings(t, t.participants, t.matches).map(r => r.points), [2,2]);
  assert.equal(recentResults([t]).length, 1);
});

test('avanço automático conta zero partidas e não entra nos resultados', () => {
  const t = startTournament(tournament('knockout', 3), false);
  assert.equal(t.matches.filter(m => m.finished && !m.games.length).length, 1);
  assert.equal(summary(t).games, 0);
  assert.equal(recentResults([t]).length, 0);
});

test('melhor de três exibe vitórias da série, mesmo quando o perdedor marcou mais pontos', () => {
  let t = startTournament(tournament('knockout', 2, 'bo3'), false);
  const id = t.matches[0].id;
  for (const [a,b] of [[0,9],[1,0],[1,0]]) t = registerScore(t, id, { a, b });
  assert.deepEqual(scoreboard(t,t.matches[0]), { a: 2, b: 1 });
  assert.equal(summary(t).games, 3);
  assert.equal(t.champion, t.matches[0].a);
});

test('grupos avançam ao mata-mata e preservam os participantes', () => {
  let t = startTournament(tournament('groups', 8), false);
  const total = summary(t).total;
  for (let i=0; t.status !== 'finished' && i<100; i++) {
    const m = t.matches.find(m => m.ready && !m.finished);
    assert.ok(m);
    t = registerScore(t, m.id, { a: 1, b: 0 });
  }
  assert.ok(t.champion);
  assert.equal(summary(t).done, total);
  assert.equal(summary(t).progress, 100);
  assert.deepEqual(t.participants[0].players, ['Atleta 0']);
});

test('resultados usam o horário de registro e preservam resultados antigos sem data', () => {
  const draft = tournament('league',2);
  const old = startTournament(draft, false);
  const end = (t, s) => registerScore(t, t.matches[0].id, { a: 1, b: 0, recordedAt: s });
  const t1 = end(old, undefined);
  const t2 = end({ ...old, id: 'nova' }, '2026-12-11T16:00:00Z');
  assert.deepEqual(recentResults([t1,t2]).map(r => r.t.id), ['nova','copa']);
});

test('backup preserva imagens, elenco, data e placar, e rejeita IDs repetidos', () => {
  let t = startTournament(tournament('league',2), false);
  t.participants[0].crest = 'data:image/png;base64,YQ==';
  t = registerScore(t, t.matches[0].id, { a: 1, b: 0, date: '2026-12-11' });
  assert.deepEqual(parseTournaments(JSON.stringify([t])), JSON.parse(JSON.stringify([t])));
  assert.throws(() => parseTournaments(JSON.stringify([t,t])));
  assert.throws(() => parseTournaments('[{"id":"quebrado"}]'));
});

test('liga encerra a série só com a maioria e conta saldo em vitórias de jogos', () => {
  for (const bestOf of [3, 5, 7]) {
    const winsNeeded = (bestOf + 1) / 2;
    const draft = { ...tournament('league', 2), pointsSeries: 'bo' + bestOf };
    let t = startTournament(draft, false);
    const match = t.matches[0];
    t = registerScore(t, match.id, { a: 0, b: 90 });
    for (let n = 0; n < winsNeeded; n++) {
      assert.equal(t.status, 'active');
      assert.equal(recentResults([t]).length, 0);
      t = registerScore(t, match.id, { a: 1, b: 0 });
    }
    const [leader] = standings(t, t.participants, t.matches);
    assert.equal(leader.id, match.a);
    assert.equal(leader.played, 1);
    assert.equal(leader.difference, winsNeeded - 1);
    assert.equal(t.champion, match.a);
    assert.deepEqual(scoreboard(t, t.matches[0]), { a: winsNeeded, b: 1 });
  }
});

test('torneio antigo com MD5 no mata-mata conserva partidas únicas na fase de grupos', () => {
  const t = startTournament(tournament('groups', 4, 'bo5'), false);
  const next = registerScore(t, t.matches[0].id, { a: 2, b: 2 });
  assert.equal(next.matches[0].finished, true);
  assert.deepEqual(scoreboard(next, next.matches[0]), { a: 2, b: 2 });
});

test('restauração rejeita uma final sem os confrontos que a alimentam', () => {
  const t = startTournament(tournament('knockout', 4), false);
  t.matches = t.matches.filter(m => m.round > 1);
  assert.throws(() => parseTournaments(JSON.stringify([t])), /Dados de campeonatos inválidos/);
});

test('chaveamento restaurado avança mesmo quando os confrontos estão em outra ordem', () => {
  const started = startTournament(tournament('knockout', 5), false);
  const restored = { ...started, matches: [...started.matches].reverse() };
  let [t] = parseTournaments(JSON.stringify([restored]));
  const expectedGames = 5;
  let played = 0;
  while (t.status !== 'finished' && played < expectedGames) {
    const match = t.matches.find(m => m.ready && !m.finished);
    assert.ok(match);
    t = registerScore(t, match.id, { a: 1, b: 0 });
    played++;
  }
  assert.equal(played, expectedGames);
  assert.equal(t.status, 'finished');
  assert.ok(t.champion);
});

test('resultados antigos usam a data do último jogo e respeitam o horário de registro', () => {
  const t = startTournament(tournament('league', 2), false);
  const match = t.matches[0];
  const old = registerScore(t, match.id, { a: 1, b: 0, date: '2026-12-11' });
  const first = registerScore({ ...t, id: 'primeiro' }, match.id, { a: 1, b: 0, recordedAt: '2026-12-12T17:00:00-03:00' });
  const second = registerScore({ ...t, id: 'segundo' }, match.id, { a: 1, b: 0, recordedAt: '2026-12-12T19:00:00Z' });
  assert.deepEqual(recentResults([old, second, first]).map(r => r.t.id), ['primeiro', 'segundo', 'copa']);
});
