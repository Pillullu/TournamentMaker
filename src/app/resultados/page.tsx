'use client';

import { useMemo, useState } from 'react';
import { useTournamentCollection } from '@/lib/tournament-store';
import { recentResults } from '@/lib/summary';
import { ResultLink } from '@/components/Scoreboard';

export default function ResultsPage() {
  const { tournaments, loading, error } = useTournamentCollection();
  const [id, setId] = useState('');
  const [limit, setLimit] = useState(12);
  const selected = tournaments.find(t => t.id === id);
  const results = useMemo(() => recentResults(selected ? [selected] : tournaments), [selected, tournaments]);
  return <main className="dashboard competition-page">
    <div className="page-heading">
      <div><h1>Resultados</h1><p>Confrontos concluídos, com os registros mais recentes primeiro.</p></div>
      <label className="collection-filter">Campeonato
        <select value={selected?.id ?? ''} onChange={e => { setId(e.target.value); setLimit(12); }}>
          <option value="">Todos os campeonatos</option>
          {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
    </div>
    {loading ? <p role="status">Carregando resultados…</p> : error ? <p role="alert">{error}</p> :
      !results.length ? <p className="panel empty-copy">Nenhum confronto finalizado até agora.</p> :
      <div className="results-grid">
        {results.slice(0, limit).map(({t,m}) => <ResultLink t={t} m={m} key={t.id + '/' + m.id} />)}
      </div>}
    {!loading && !error && results.length > limit && <button className="tm-secondary" onClick={() => setLimit(n => n + 12)}>Mostrar mais resultados</button>}
  </main>;
}
