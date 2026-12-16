'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { discordIdentity } from '@/lib/social-auth';
import { CircleCheck, CloudUpload, LogOut, Trophy } from 'lucide-react';
import DiscordLogo from '@/components/DiscordLogo';
import DeleteAccount from '@/components/DeleteAccount';
import { useProfile, saveProfile } from '@/lib/profile';
import { supabase } from '@/lib/supabase';
import { useAccount } from '@/components/AccountProvider';
import AccountForms, { authMessage } from '@/components/AccountForms';
import { useTournamentCollection } from '@/lib/tournament-store';
import { loadAll } from '@/lib/tournament-storage';
import type { Tournament } from '@/types/tournament';
import './account.css';

function ImportLocal() {
  const { tournaments, error, loading, importTournaments } = useTournamentCollection();
  const [local, setLocal] = useState<Tournament[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const accountIds = new Set(tournaments.map(t => t.id));
  const available = local.filter(t => !accountIds.has(t.id));
  useEffect(() => {
    let active = true;
    loadAll().then(records => { if (active) setLocal(records); })
      .catch(() => { if (active) setMessage('Não foi possível consultar os campeonatos locais.'); });
    return () => { active = false; };
  }, []);

  async function copy() {
    setBusy(true);
    try {
      const records = available.filter(t => selected.includes(t.id));
      const count = await importTournaments(records);
      setMessage('Campeonatos copiados para sua conta: ' + count + '.');
      setSelected([]);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Não foi possível importar.');
    } finally { setBusy(false); }
  }

  if (error) return <p role="alert">{error}</p>;
  if (loading || (!available.length && !message)) return null;
  return <section className="panel tm-section">
    <h2>Importar deste navegador</h2>
    {!!available.length && <>
      <p className="tm-muted">Escolha os torneios do modo visitante para copiar. A cópia local continua independente.</p>
      {available.map(t => <label className="tm-check" key={t.id}>
        <input type="checkbox" disabled={busy} checked={selected.includes(t.id)}
          onChange={e => setSelected(e.target.checked ? [...selected, t.id] : selected.filter(id => id !== t.id))} />
        {t.name} · {t.category}
      </label>)}
      <button type="button" className="tm-secondary" disabled={busy || !selected.length} onClick={copy}>
        <CloudUpload size={18}/>{busy ? 'Copiando…' : 'Copiar selecionados'}
      </button>
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}

function DiscordConnection() {
  const { user } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!user) return null;
  const identity = discordIdentity(user);
  const name = identity?.identity_data?.preferred_username ?? identity?.identity_data?.full_name;

  async function link() {
    if (busy || identity) return;
    setBusy(true);
    setError('');
    try {
      const { error } = await supabase().auth.linkIdentity({
        provider: 'discord', options: { redirectTo: window.location.origin + '/conta' }
      });
      if (error) throw error;
    } catch (failure) {
      setError(authMessage(failure));
      setBusy(false);
    }
  }

  return <section className="panel tm-section discord-connection">
    <h2><DiscordLogo size={24} />Discord</h2>
    {identity ? <p className="discord-status" role="status">
      <CircleCheck size={18} aria-hidden="true" />
      <span>Discord vinculado{typeof name === 'string' && name.trim() ? ' · ' + name : ''}</span>
    </p> : <>
      <p className="tm-muted">Use o Discord para entrar nesta conta e acessar os mesmos campeonatos, mesmo que os e-mails sejam diferentes.</p>
      <button type="button" className="tm-secondary discord-button" disabled={busy} onClick={link}>
        {busy ? 'Abrindo Discord…' : 'Vincular Discord'}
      </button>
      {error && <p role="alert" className="tm-error">{error}</p>}
    </>}
  </section>;
}

function Profile() {
  const { user } = useAccount();
  const profile = useProfile();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem('name') as HTMLInputElement;
    const name = field.value.trim();
    field.value = name;
    if (user && !name) return setMessage('Preencha o nome de exibição.');
    setBusy(true);
    try {
      if (user) {
        const { error } = await supabase().auth.updateUser({ data: { display_name: name } });
        if (error) throw error;
      } else saveProfile(name);
      setMessage(name ? 'Nome salvo.' : 'Nome removido.');
    } catch (error) { setMessage(user ? authMessage(error) : 'Falha ao salvar no navegador.'); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true);
    try {
      const { error } = await supabase().auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch (e) { setMessage(authMessage(e)); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="panel tm-section">
    <h2>{user ? 'Perfil do organizador' : 'Perfil de visitante'}</h2>
    <p className="tm-muted">{user ? user.email : 'Este perfil e seus campeonatos ficam neste navegador.'}</p>
    <label>Nome de exibição
      <input key={profile} name="name" defaultValue={profile} maxLength={48} required={!!user}
        placeholder="Seu nome ou apelido" onChange={() => setMessage('')} />
    </label>
    <div className="tm-inline">
      <button className="tm-primary" disabled={busy} type="submit">Salvar perfil</button>
      {user && <button type="button" disabled={busy} className="tm-secondary" onClick={signOut}><LogOut size={17} />Sair</button>}
    </div>
    {message && <p role="status">{message}</p>}
  </form>;
}

export default function AccountPage() {
  const { user, issue, recovery, callbackError } = useAccount();
  return <main className="dashboard competition-page account">
    <div className="page-heading">
      <div><h1>Minha conta</h1>
        {!issue && <p>{user ? 'Seus campeonatos ficam vinculados a esta conta.' : 'Entre para acessar seus campeonatos em outros dispositivos.'}</p>}
      </div>
      {user && <Link className="tm-secondary" href="/campeonatos"><Trophy size={18} />Meus campeonatos</Link>}
    </div>
    {callbackError && <p className="tm-error" role="alert">{callbackError}</p>}
    {recovery && user ? <AccountForms reset /> : user ? <>
      <Profile />
      <DiscordConnection />
      <ImportLocal />
      <DeleteAccount />
    </> : <>
      {issue ? <p className="panel empty-copy" role="status">{issue}</p> : <AccountForms />}
      <details className="guest-settings" open={!!issue}>
        <summary>Usar um perfil de visitante</summary>
        <Profile />
      </details>
      <Link className="text-action" href="/campeonatos">Continuar como visitante <span aria-hidden="true">→</span></Link>
    </>}
  </main>;
}
