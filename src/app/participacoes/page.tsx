'use client';

import { useState } from 'react';
import { JoinTournament, JoinedTournaments } from '@/components/Invitations';
import Link from 'next/link';
import { useTournamentCollection } from '@/lib/tournament-store';
import ParticipantImage from '@/components/ParticipantImage';
import { statuses } from '@/types/tournament';

export default function ParticipantsPage() {
  const { tournaments, loading, error } = useTournamentCollection();
  const [search, setSearch] = useState('');
  const term = search.trim().toLocaleLowerCase('pt-BR');
  const entries = tournaments.flatMap(t => t.participants.filter(p =>
    [p.name, t.name, ...(p.players ?? [])].some(name => name.toLocaleLowerCase('pt-BR').includes(term))
  ).map(p => ({ t, p })));
  return <main className="dashboard competition-page">
    <div className="page-heading"><div>
      <h1>Participações</h1><p>Entre com o código enviado pelo organizador ou acompanhe suas inscrições.</p>
    </div></div>
    <JoinTournament />
    <JoinedTournaments />
    <section className="panel tm-section">
      <h2>Participantes dos meus campeonatos</h2>
      <label>Buscar participante ou campeonato
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Equipe, jogador ou campeonato" />
      </label>
      {loading ? <p role="status">Carregando participações…</p> : error ? <p role="alert">{error}</p> :
        !entries.length && <p>{term ? 'Nenhum resultado para essa busca.' : 'Nenhum participante cadastrado.'}</p>}
      {entries.map(({t, p}) => <Link key={t.id + '/' + p.id} className="tm-list-item" href={'/campeonatos/' + t.id}>
        <div className="identity">
          <ParticipantImage person={p} kind={t.kind} />
          <div><strong>{p.name}</strong>{t.kind === 'team' && !!p.players?.length && <p>{p.players.join(', ')}</p>}</div>
        </div>
        <div><strong>{t.name}</strong><p>{statuses[t.status]} · {t.kind === 'team' ? 'Equipe' : 'Individual'}</p></div>
      </Link>)}
    </section>
  </main>;
}
