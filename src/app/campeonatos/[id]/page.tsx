'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useTournamentCollection } from '@/lib/tournament-store';
import TournamentDetail from '@/components/TournamentDetail';

export default function TournamentPage() {
  const { id } = useParams<{ id: string }>();
  const { loading, tournaments, error } = useTournamentCollection();
  if (loading) return <main className="dashboard"><p role="status">Carregando campeonato…</p></main>;
  const t = tournaments.find(item => item.id === id);
  if (t) return <TournamentDetail key={t.id} t={t} />;
  return <main className="dashboard competition-page"><h1>{error ? 'Erro ao abrir campeonato' : 'Campeonato não encontrado'}</h1>
    <p role="status">{error || 'Confira os campeonatos disponíveis.'}</p><Link href="/campeonatos">Meus campeonatos</Link></main>;
}
