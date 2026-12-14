'use client';

import Link from 'next/link';
import { useTournamentCollection } from '@/lib/tournament-store';
import { summary } from '@/lib/summary';
import { formatNames } from '@/types/tournament';
import ParticipantImage from '@/components/ParticipantImage';

export default function HistoryPage() {
  const { tournaments, loading, error } = useTournamentCollection();
  const finished = tournaments.filter(t => t.status === 'finished');
  return <main className="dashboard competition-page">
    <div className="page-heading"><div><h1>Histórico</h1><p>Campeonatos encerrados e seus campeões.</p></div></div>
    <section className="panel tm-section">
      {loading ? <p role="status">Carregando histórico…</p> : error ? <p role="alert">{error}</p> :
        !finished.length && <p>Nenhum campeonato encerrado até agora.</p>}
      {finished.map(t => {
        const champion = t.participants.find(p => p.id === t.champion);
        return <Link key={t.id} className="tm-list-item" href={'/campeonatos/' + t.id}>
          <div><h2>{t.name}</h2><p>{formatNames[t.format]} · {t.category} · Partidas realizadas: {summary(t).games}</p></div>
          <div className="identity"><ParticipantImage person={champion} kind={t.kind} />
            <div><p>Campeão</p><strong>{champion?.name}</strong></div></div>
        </Link>;
      })}
    </section>
  </main>;
}
