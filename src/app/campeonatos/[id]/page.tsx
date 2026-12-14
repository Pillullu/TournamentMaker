'use client';
import { useRef, useState, type FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTournamentCollection } from '@/lib/tournament-store';
import { registerScore, startTournament, matchSeries } from '@/lib/engines/competition';
import { formatNames, type Match, type Tournament } from '@/types/tournament';
import { Board } from '@/components/Scoreboard';
import Standings from '@/components/Standings';
import ParticipantEditor from '@/components/ParticipantEditor';
import ParticipantImage from '@/components/ParticipantImage';

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível salvar. Tente de novo.';
}

function MatchCard({ t, m, onSave }: { t: Tournament; m: Match; onSave: (next: Tournament) => Promise<void> }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const name = (id: string | null) => t.participants.find(p => p.id === id)?.name ?? 'A definir';
  const series = matchSeries(t, m);
  const nextGame = series.startsWith('bo') ? ' · Jogo ' + (m.games.length + 1) : '';
  const leg = series === 'aggregate' ? (m.games.length ? ' · Volta' : ' · Ida') : '';
  const elimination = m.stage === 'knockout' || m.stage === 'third';
  const needsTieBreak = elimination && (t.series === 'single' || (t.series === 'aggregate' && m.games.length === 1));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget, data = new FormData(form);
    setSaving(true);
    setError('');
    try {
      const score = { a: Number(data.get('a')), b: Number(data.get('b')),
        date: String(data.get('date') ?? '') || undefined, recordedAt: new Date().toISOString() };
      await onSave(registerScore(t, m.id, score, String(data.get('winner') ?? '')));
      form.reset();
    } catch (failure) { setError(errorText(failure)); }
    finally { setSaving(false); }
  }
  return <article className="tm-match">
    <Board t={t} m={m} />
    {!m.finished && (
      m.ready && m.a && m.b ? <details>
        <summary>Registrar placar{nextGame}{leg}</summary>
        <form onSubmit={submit} className="tm-score-form">
        <div className="tm-grid"><label>{name(m.a)}<input name="a" type="number" min={0} max={9999} required /></label>
          <label>{name(m.b)}<input name="b" type="number" min={0} max={9999} required /></label></div>
        <label>Data da partida (opcional)<input name="date" type="date" min="0001-01-01" max="9999-12-31" /></label>
        {needsTieBreak && <label>Vencedor em caso de empate decisivo<select name="winner"><option value="">Selecione se necessário</option>
          <option value={m.a}>{name(m.a)}</option><option value={m.b}>{name(m.b)}</option></select></label>}
        <button className="tm-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar placar'}</button>
        {error && <p role="alert" className="tm-error">{error}</p>}
      </form></details> : <p className="tm-muted">Aguardando classificados.</p>)}
  </article>;
}

function PointsStage({ t, group, onSave }: {
  t: Tournament;
  group?: number;
  onSave: (next: Tournament) => Promise<void>;
}) {
  const matches = t.matches.filter(m => group === undefined ? m.stage === 'league' :
    m.stage === 'group' && m.group === group);
  const rounds = Array.from(new Set(matches.map(m => m.round)));
  const [round, setRound] = useState(() => matches.find(m => !m.finished)?.round ?? rounds[0]);
  const label = group === undefined ? 'Classificação' : 'Grupo ' + (group + 1);
  return <section className="panel tm-section">
    <h2>{label}</h2>
    <Standings t={t} group={group} />
    {rounds.length > 1 && <div className="round-chooser">
      <h3>Partidas</h3>
      <select aria-label={'Rodada de ' + label} value={round} onChange={e => setRound(Number(e.target.value))}>
        {rounds.map(n => <option key={n} value={n}>Rodada {n}</option>)}
      </select>
    </div>}
    <div className="tm-match-grid">
      {matches.filter(m => m.round === round).map(m => <MatchCard key={m.id} t={t} m={m} onSave={onSave} />)}
    </div>
  </section>;
}

function Detail({ t }: { t: Tournament }) {
  const router = useRouter();
  const { saveTournament, deleteTournament } = useTournamentCollection();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const minimum = t.format === 'groups' ? t.groups * Math.max(2, t.qualifiers) : 2;
  const missing = Math.max(0, minimum - t.participants.length);
  const bracket = t.matches.filter(m => m.stage === 'knockout');
  const rounds = Array.from(new Set(bracket.map(m => m.round)));
  const third = t.matches.find(m => m.stage === 'third');

  const save = (next: Tournament) => saveTournament(next, t);
  async function perform(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try { await action(); }
    catch (failure) { setError(errorText(failure)); }
    finally { locked.current = false; setBusy(false); }
  }
  function move(index: number, offset: number) {
    const participants = [...t.participants], dest = index + offset;
    if (dest < 0 || dest >= participants.length) return;
    [participants[index], participants[dest]] = [participants[dest], participants[index]];
    void perform(() => save({ ...t, participants }));
  }
  function remove() {
    if (!window.confirm(`Excluir “${t.name}”? Essa ação é permanente.`)) return;
    void perform(async () => {
      await deleteTournament(t);
      router.replace('/campeonatos');
    });
  }
  const draft = t.status === 'draft';
  const champion = t.participants.find(p => p.id === t.champion);
  const list = <div className="participant-list">
    {t.participants.map((p, i) => editing === p.id ?
      <ParticipantEditor key={p.id} t={t} person={p} onSave={save} onClose={() => setEditing(null)} /> :
      <div className="tm-list-item" key={p.id}>
        <div className="identity">
          <ParticipantImage person={p} kind={t.kind} />
          <div><strong>{i + 1}. {p.name}</strong>
            {t.kind === 'team' && !!p.players?.length && <p>{p.players.join(', ')}</p>}</div>
        </div>
        <div className="tm-inline">
          {draft && <>
            <button aria-label={`Subir ${p.name}`} className="tm-secondary" disabled={busy || i === 0} onClick={() => move(i, -1)}>↑</button>
            <button aria-label={`Descer ${p.name}`} className="tm-secondary" disabled={busy || i === t.participants.length - 1} onClick={() => move(i, 1)}>↓</button>
          </>}
          <button className="tm-secondary" disabled={busy} aria-label={`Editar ${p.name}`} onClick={() => setEditing(p.id)}>Editar</button>
          {draft && <button className="tm-secondary" disabled={busy} aria-label={`Remover ${p.name}`}
            onClick={() => perform(() => save({ ...t, participants: t.participants.filter(x => x.id !== p.id) }))}>Remover</button>}
        </div>
      </div>)}
  </div>;
  return <main className="dashboard competition-page">
    <div className="page-heading"><div><Link className="page-caption" href="/campeonatos">Meus campeonatos</Link>
      <h1>{t.name}</h1><p>{formatNames[t.format]} · {t.category} · {t.participants.length} participantes</p></div></div>
    {t.description && <p>{t.description}</p>}
    {champion && <section className="panel tm-section">
      <div className="identity"><ParticipantImage person={champion} kind={t.kind} size={56} />
        <h2>Campeão: {champion.name}</h2></div></section>}
    {draft ? <section className="panel tm-section">
      <h2>Participantes ({t.participants.length}/32)</h2>
      {t.participants.length < 32 && <ParticipantEditor key="add" t={t} onSave={save} />}
      {list}
      <p className="tm-muted" role="status">{missing ? `Falta${missing > 1 ? 'm' : ''} ${missing} participante${missing > 1 ? 's' : ''} para iniciar.` : 'Você pode sortear os confrontos ou usar a ordem da lista.'}</p>
      <div className="tm-inline"><button className="tm-primary" disabled={busy || missing > 0 || !!editing} onClick={() => perform(() => save(startTournament(t, true)))}>Sortear e iniciar</button>
        <button className="tm-secondary" disabled={busy || missing > 0 || !!editing} onClick={() => perform(() => save(startTournament(t, false)))}>Iniciar na ordem atual</button></div>
    </section> : <>
      <details className="panel tm-section manage-people">
        <summary>{t.kind === 'team' ? 'Equipes e escudos' : 'Jogadores e fotos'} ({t.participants.length})</summary>
        {list}
      </details>
      {t.format === 'league' && <PointsStage t={t} onSave={save} />}
      {t.format === 'groups' && Array.from({ length: t.groups }, (_, i) =>
        <PointsStage t={t} group={i} key={i} onSave={save} />)}
      {bracket.length > 0 && <section className="panel tm-section"><h2>Chaveamento</h2><div className="tm-bracket">{rounds.map(r => <div className="tm-round" key={r}>
        <h3>{r === rounds.length ? 'Final' : r === rounds.length - 1 ? 'Semifinais' : `Fase ${r}`}</h3>
        {bracket.filter(m => m.round === r).map(m => <MatchCard key={m.id} t={t} m={m} onSave={save} />)}
      </div>)}</div></section>}
      {third && <section className="panel tm-section"><h2>Terceiro lugar</h2>
        <MatchCard t={t} m={third} onSave={save} />
      </section>}
    </>}
    {error && <p role="alert" className="tm-error">{error}</p>}
    <button className="tm-secondary tm-delete" disabled={busy} onClick={remove}>Excluir campeonato</button>
  </main>;
}

export default function TournamentPage() {
  const { id } = useParams<{ id: string }>();
  const { loading, tournaments, error } = useTournamentCollection();
  if (loading) return <main className="dashboard"><p role="status">Carregando campeonato…</p></main>;
  const t = tournaments.find(item => item.id === id);
  if (t) return <Detail key={t.id} t={t} />;
  return <main className="dashboard competition-page"><h1>{error ? 'Erro ao abrir campeonato' : 'Campeonato não encontrado'}</h1>
    <p role="status">{error || 'Confira os campeonatos disponíveis.'}</p><Link href="/campeonatos">Meus campeonatos</Link></main>;
}
