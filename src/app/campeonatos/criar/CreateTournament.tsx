'use client';
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GitMerge, ListOrdered, Layers3 } from 'lucide-react';
import { formats, formatNames, seriesNames, type Format, type Series, type TieBreak, type Tournament } from '@/types/tournament';
import { newId, useTournamentCollection } from '@/lib/tournament-store';

const icons = { knockout: GitMerge, league: ListOrdered, groups: Layers3 };
const criteria = { wins: 'Vitórias', difference: 'Saldo', scored: 'Pontos marcados' };
const points = [['win', 'Vitória', 3], ['draw', 'Empate', 1], ['loss', 'Derrota', 0]] as const;

export default function CreateTournament({ initial }: { initial: Format }) {
  const { loading, error: dbError, saveTournament, synced } = useTournamentCollection();
  const router = useRouter();
  const [format, setFormat] = useState<Format>(initial);
  const [tieBreaks, setTieBreaks] = useState<TieBreak[]>(['wins', 'difference', 'scored']);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdLink, setCreatedLink] = useState('');
  const submitted = useRef(false);

  function promote(index: number) {
    setTieBreaks(previous => {
      const next = [...previous];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitted.current) return;
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    const name = field('name'), category = field('category');
    const groups = Number(data.get('groups') ?? 2), qualifiers = Number(data.get('qualifiers') ?? 1);
    if (!name || !category) {
      setError('Preencha o nome e a modalidade do campeonato.');
      return;
    }
    if (format === 'groups' && groups * Math.max(2, qualifiers) > 32) {
      setError('Essa configuração exige mais de 32 participantes. Reduza os grupos ou os classificados.');
      return;
    }
    submitted.current = true;
    setSaving(true);
    setError('');
    let destination: string;
    try {
      const tournament: Tournament = {
        id: newId(), name, category, description: field('description'), format,
        kind: field('kind') === 'team' ? 'team' : 'individual',
        series: (data.get('series') ?? 'single') as Series,
        pointsSeries: (data.get('pointsSeries') ?? 'single') as Tournament['pointsSeries'],
        returnLeg: data.has('returnLeg'), thirdPlace: data.has('thirdPlace'),
        points: { win: Number(data.get('win') ?? 3), draw: Number(data.get('draw') ?? 1), loss: Number(data.get('loss') ?? 0) },
        tieBreaks, groups, qualifiers, participants: [], matches: [], status: 'draft', champion: null,
        createdAt: new Date().toISOString(),
      };
      await saveTournament(tournament);
      destination = `/campeonatos/${tournament.id}`;
    } catch (failure) {
      submitted.current = false;
      setSaving(false);
      setError(failure instanceof Error ? failure.message : 'Não foi possível criar o campeonato.');
      return;
    }
    setCreatedLink(destination);
    router.replace(destination);
  }

  return (
    <main className="dashboard competition-page">
      <div className="page-heading"><div>
        <Link className="page-caption" href="/campeonatos">Meus campeonatos</Link>
        <h1>Criar competição</h1><p>Configure as regras. Você adiciona os participantes depois.</p>
      </div></div>
      <form className="tm-form" onSubmit={submit}>
        <section className="panel tm-section">
          <h2>Informações gerais</h2>
          <div className="tm-grid">
            <label>Nome<input name="name" required maxLength={80} placeholder="Copa entre amigos" /></label>
            <label>Modalidade<input name="category" required maxLength={60} placeholder="Futebol, xadrez, videogame..." /></label>
            <label>Tipo de participante<select name="kind"><option value="individual">Individual</option><option value="team">Equipes</option></select></label>
          </div>
          <label>Descrição<textarea name="description" maxLength={500} rows={3} /></label>
        </section>
        <fieldset className="panel tm-section tm-format-field">
          <legend>Formato</legend>
          <div className="tm-format-grid">{formats.map(({ id, help }) => {
            const Icon = icons[id];
            return (
            <label key={id} className={`tm-choice ${format === id ? 'selected' : ''}`}>
              <input type="radio" name="format" value={id} checked={format === id} onChange={() => setFormat(id)} />
              <Icon size={22} aria-hidden="true" /><span><strong>{formatNames[id]}</strong><small>{help}</small></span>
            </label>
          ); })}</div>
        </fieldset>
        <section className="panel tm-section">
          <h2>Regras da competição</h2>
          {format !== 'league' && <>
            <label>Formato dos confrontos eliminatórios<select name="series">{Object.entries(seriesNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="tm-check"><input type="checkbox" name="thirdPlace" />Disputa pelo terceiro lugar</label>
          </>}
          {format !== 'knockout' && <>
            <label>{format === 'groups' ? 'Confrontos da fase de grupos' : 'Formato dos confrontos'}
              <select name="pointsSeries">
                {Object.entries(seriesNames).filter(([key]) => key !== 'aggregate').map(([key, title]) =>
                  <option key={key} value={key}>{title}</option>)}
              </select>
            </label>
            <label className="tm-check"><input type="checkbox" name="returnLeg" />Turno e returno</label>
            <div className="tm-grid">{points.map(([key, label, value]) => <label key={key}>{label}<input type="number" name={key} defaultValue={value} min={0} max={100} required /></label>)}</div>
            <p>Critérios de desempate em ordem de prioridade</p>
            {tieBreaks.map((key, i) => <div className="tm-inline" key={key}>
              <span>{i + 1}. {criteria[key]}</span>
              <button type="button" className="tm-secondary" disabled={i === 0} aria-label={`Subir ${criteria[key]}`} onClick={() => promote(i)}>Subir</button>
            </div>)}
          </>}
          {format === 'groups' && <div className="tm-grid">
            <label>Quantidade de grupos<input name="groups" type="number" defaultValue={2} min={2} max={8} required /></label>
            <label>Classificados por grupo<input name="qualifiers" type="number" defaultValue={2} min={1} max={8} required /></label>
          </div>}
        </section>
        {(error || dbError) && <p role="alert" className="tm-error">{error || dbError}</p>}
        {createdLink ? <p role="status">Campeonato criado. <Link href={createdLink}>Adicionar participantes</Link></p> :
          <button className="tm-primary" type="submit" disabled={saving || loading || !!dbError}>{saving ? 'Salvando…' : 'Criar campeonato'}</button>}
        <p className="tm-muted">{synced ? 'Você receberá um código para convidar os participantes.' : <>Como visitante, você salva neste navegador. <Link href="/conta" className="text-action">Entre para convidar por código.</Link></>}</p>
      </form>
    </main>
  );
}
