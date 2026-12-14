import Link from 'next/link';
import type { Match, Tournament } from '@/types/tournament';
import { matchSeries, scoreboard } from '@/lib/engines/competition';
import { dateBR, stageName } from '@/lib/summary';
import ParticipantImage from './ParticipantImage';

type Props = { t: Tournament; m: Match };

function stage(t: Tournament, m: Match) {
  if (m.stage !== 'knockout') return stageName(m);
  const finalRound = t.matches.reduce((n, match) => match.stage === 'knockout' ? Math.max(n, match.round) : n, 0);
  const rounds = ['Final', 'Semifinal', 'Quartas de final', 'Oitavas de final'];
  return rounds[finalRound - m.round] ?? stageName(m);
}

export function Board({ t, m }: Props) {
  const last = m.games[m.games.length - 1];
  const date = last?.date ?? m.date;
  const score = scoreboard(t, m);
  const series = matchSeries(t, m);
  const bestOf = series.startsWith('bo');
  const winner = t.participants.find(p => p.id === m.winner);
  const automatic = m.finished && !last;
  const stageLabel = stage(t, m);
  const format = bestOf ? 'MD' + series.slice(2) : series === 'aggregate' ? 'Agregado' : '';

  function side(id: string | null) {
    const p = t.participants.find(x => x.id === id);
    return <div className="board-side">
      <ParticipantImage person={p} kind={t.kind} size={68} />
      <strong>{p?.name ?? (automatic ? 'Sem adversário' : 'A definir')}</strong>
    </div>;
  }

  return (
    <div className="board">
      <div className="board-meta">
        <span>{[t.name, stageLabel, format].filter(Boolean).join(' · ')}</span>
        {date && <time dateTime={date}>{dateBR(date)}</time>}
      </div>
      <div className="board-line">
        {side(m.a)}
        <div className={'board-score' + (Math.max(score.a, score.b) >= 100 ? ' long' : '')}>
          {last ? <>
            <b className={m.winner === m.a ? 'won' : ''}>{score.a}</b>
            <span>–</span>
            <b className={m.winner === m.b ? 'won' : ''}>{score.b}</b>
          </> : <span>{automatic ? '—' : '×'}</span>}
        </div>
        {side(m.b)}
      </div>
      {winner && <span className="visually-hidden">Vencedor: {winner.name}</span>}
      {automatic && <p className="board-caption">Avanço automático</p>}
      {bestOf && last && <ol className="series-lines" aria-label="Placares por jogo">
        {m.games.map((game, index) => <li key={index}>
          <span className={game.a > game.b ? 'game-winner' : ''}>{game.a}</span>
          <span>Jogo {index + 1}</span>
          <span className={game.b > game.a ? 'game-winner' : ''}>{game.b}</span>
        </li>)}
      </ol>}
    </div>
  );
}

export function ResultLink({ t, m }: Props) {
  return <Link className="result-card" href={'/campeonatos/' + t.id}>
    <Board t={t} m={m} />
  </Link>;
}
