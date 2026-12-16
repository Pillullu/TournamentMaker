'use client';
import { JoinedTournaments } from '@/components/Invitations';
import Link from 'next/link';
import { useTournamentCollection } from '@/lib/tournament-store';
import { formatNames, statuses } from '@/types/tournament';

export default function Tournaments() {
  const { tournaments, loading, error, synced } = useTournamentCollection();
  return (
    <main className="dashboard competition-page">
      <div className="page-heading">
        <div><h1>Meus campeonatos</h1><p>{synced ? 'Competições da sua conta.' : 'Competições salvas neste navegador.'}</p></div>
        <div className="tm-inline"><Link className="tm-secondary" href="/participacoes">Entrar por código</Link>
        <Link className="tm-primary" href="/campeonatos/criar">Criar campeonato</Link></div>
      </div>
      <section className="panel tm-section" aria-label="Campeonatos salvos" aria-busy={loading}>
        {loading && <p role="status">Carregando campeonatos…</p>}
        {error && <p role="alert" className="tm-error">{error}</p>}
        {!loading && !error && !tournaments.length && <p>Nenhum campeonato criado. Use “Criar campeonato” para começar.</p>}
        {tournaments.map(t => (
          <Link className="tm-list-item" href={`/campeonatos/${t.id}`} key={t.id}>
            <div><h2>{t.name}</h2><p>{formatNames[t.format]} · {t.category} · {t.participants.length} participantes</p></div>
            <span>{statuses[t.status]} <span aria-hidden="true">›</span></span>
          </Link>
        ))}
      </section>
      <JoinedTournaments />
    </main>
  );
}
