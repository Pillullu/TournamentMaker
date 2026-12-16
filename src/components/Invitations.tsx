'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Ticket } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useProfile } from '@/lib/profile';
import { statuses, type Participant, type Tournament } from '@/types/tournament';
import { useAccount } from './AccountProvider';
import { useAccountProfile } from './ProfileProvider';
import ParticipantEditor from './ParticipantEditor';

const messages: Record<string, string> = {
  invalido: 'Código não encontrado. Confira com o organizador.',
  organizador: 'Você já organiza esse campeonato. Gerencie os participantes em Campeonatos.',
  encerrado: 'O campeonato já começou. As inscrições estão encerradas.',
  lotado: 'Todas as 32 vagas já foram preenchidas.',
  duplicado: 'Esse nome já está na lista. Escolha outro.',
  nome: 'Confira o nome do participante.',
  foto: 'Imagem inválida. Escolha outra foto.',
  equipe: 'Confira a lista de jogadores.'
};
type Preview = Pick<Tournament, 'name' | 'kind' | 'category'>;
type Entry = Pick<Tournament, 'name' | 'category' | 'status' | 'id'>;

export function JoinTournament() {
  const router = useRouter();
  const { user } = useAccount();
  const name = useProfile();
  const { profile, loading } = useAccountProfile();
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function request(person?: Participant) {
    const codigo_in = code.toUpperCase().replace(/[\s-]/g, '');
    if (!/^[0-9A-F]{10}$/.test(codigo_in)) throw new Error('Digite as 10 letras e números do código.');
    const ficha = person && { kind: preview?.kind, name: person.name, crest: person.crest, players: person.players };
    const result = await supabase().rpc('tm_convite', { codigo_in, ficha });
    if (result.error) throw new Error(messages[result.error.message] ?? 'Não foi possível verificar a inscrição. Tente novamente.');
    if (result.data.id) router.push('/participacoes/' + result.data.id);
    else setPreview(result.data);
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try { await request(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Confira o código.'); }
    finally { setBusy(false); }
  }

  return <section className="panel tm-section" id="entrar">
    <h2 className="tm-inline"><Ticket size={21} />Entrar por código</h2>
    {!user ? <div className="tm-inline"><p>Entre na sua conta para participar de um campeonato.</p>
      <Link className="tm-primary" href="/conta">Entrar ou criar conta</Link></div> :
      preview ? <>
        <div className="tm-inline"><h3>{preview.name}</h3>
          <span className="tm-muted">{preview.category} · {preview.kind === 'team' ? 'Equipes' : 'Individual'}</span>
          <button type="button" className="text-action" onClick={() => setPreview(undefined)}>Trocar código</button>
        </div>
        <p className="tm-muted">O organizador e os demais participantes poderão ver os dados da sua inscrição.</p>
        <ParticipantEditor t={{ kind: preview.kind, status: 'draft', participants: [] }}
          initial={preview.kind === 'individual' ? { name: name.slice(0,80), crest: profile?.foto ?? undefined } : { name: '', players: [name] }}
          onJoin={request} />
      </> :
      <form className="tm-inline" onSubmit={search}>
        <input value={code} aria-label="Código de convite" placeholder="Ex. A3F72-91B6D" required maxLength={20}
          autoCapitalize="characters" spellCheck={false} onChange={e => setCode(e.target.value.toUpperCase())} />
        <button className="tm-primary" disabled={busy || loading}>{busy ? 'Buscando…' : 'Buscar campeonato'}<ArrowRight size={16}/></button>
      </form>}
    {error && <p role="alert" className="tm-error">{error}</p>}
  </section>;
}

export function JoinedTournaments() {
  const { user } = useAccount();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      const { data, error } = await supabase().rpc('tm_participacoes');
      if (!active) return;
      setError(!!error);
      if (!error) setEntries(data);
    }
    void load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [user]);
  if (!user || (!entries.length && !error)) return null;
  return <section className="panel tm-section">
    <h2>Campeonatos em que participo</h2>
    {error && <p role="alert">Não foi possível consultar suas inscrições.</p>}
    {entries.map(t => <Link className="tm-list-item" href={'/participacoes/' + t.id} key={t.id}>
      <div><strong>{t.name}</strong><p>{t.category}</p></div><span>{statuses[t.status]} ›</span>
    </Link>)}
  </section>;
}
