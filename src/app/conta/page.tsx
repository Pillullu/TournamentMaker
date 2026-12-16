'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { discordIdentity } from '@/lib/social-auth';
import { ArrowRight, Check, ChevronRight, CircleCheck, CloudUpload, LogOut, Mail, Pencil, Trophy, UserRound, X } from 'lucide-react';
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

  if (error || loading || (!available.length && !message)) return null;
  return <details className="account-extra">
    <summary><CloudUpload size={18} />Importar deste navegador<ChevronRight size={16}/></summary>
    <div className="account-stack">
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
    </div>
  </details>;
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

  const handle = typeof name === 'string' ? name.trim() : '';
  if (identity) return <p className="discord-status" role="status">
    <DiscordLogo size={22} />
    <span>Discord vinculado{handle && ' · ' + handle}</span>
    <CircleCheck size={18} aria-hidden="true" />
  </p>;

  return <>
    <button type="button" className="tm-secondary discord-button" disabled={busy} onClick={link}>
      <DiscordLogo />{busy ? 'Abrindo Discord…' : 'Vincular Discord'}
    </button>
    {error && <p role="alert" className="tm-error">{error}</p>}
  </>;
}

function NameEditor({ close }: { close: () => void }) {
  const { user } = useAccount();
  const profile = useProfile();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    if (user && !name) return setError('Preencha o nome de exibição.');
    setBusy(true);
    try {
      if (user) {
        const { error } = await supabase().auth.updateUser({ data: { display_name: name } });
        if (error) throw error;
      } else saveProfile(name);
      close();
    } catch (failure) {
      setError(user ? authMessage(failure) : 'Falha ao salvar no navegador.');
      setBusy(false);
    }
  }
  return <form className="name-editor" onSubmit={submit}
    onKeyDown={e => { if (!busy && e.key === 'Escape') close(); }}>
    <label htmlFor="profile-name">Nome de exibição</label>
    <div className="name-controls">
      <input id="profile-name" autoFocus name="name" defaultValue={profile} maxLength={48} required={!!user}
        autoComplete="nickname" placeholder="Seu nome ou apelido" disabled={busy} />
      <button type="submit" className="icon-action save-name" title="Salvar perfil" aria-label="Salvar perfil" disabled={busy}><Check size={18}/></button>
      <button type="button" className="icon-action" title="Cancelar" aria-label="Cancelar" disabled={busy} onClick={close}><X size={18}/></button>
    </div>
    {error && <p role="alert" className="tm-error">{error}</p>}
  </form>;
}

function AccountCard() {
  const { user } = useAccount();
  const profile = useProfile();
  const { tournaments, loading, error } = useTournamentCollection();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  async function signOut() {
    setBusy(true);
    try {
      const { error } = await supabase().auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch (e) {
      setMessage(authMessage(e));
      setBusy(false);
    }
  }

  return <section className="account-card organizer-card">
    <h2>Minha conta</h2>
    <div className="profile-info">
      <div className="profile-row">
        <UserRound aria-hidden="true" />
        {editing ? <NameEditor close={() => setEditing(false)} /> : <>
          <div><span>Nome de usuário</span><strong>{profile}</strong></div>
          <button type="button" className="icon-action" aria-label="Editar nome" title="Editar nome" onClick={() => setEditing(true)}>
            <Pencil size={17} />
          </button>
        </>}
      </div>
      <div className="profile-row">
        <Mail aria-hidden="true" />
        <div><span>E-mail</span><strong>{user.email || 'Não informado'}</strong></div>
      </div>
      <Link href="/campeonatos" className="profile-row profile-count" title="Ver meus campeonatos">
        <Trophy aria-hidden="true" />
        <div><span>Campeonatos criados</span>
          <strong aria-live="polite">{loading ? 'Carregando…' : error ? 'Indisponível' : tournaments.length}</strong>
        </div>
        <ChevronRight size={19} aria-hidden="true" />
      </Link>
      {error && <p role="alert" className="tm-error">{error}</p>}
    </div>
    <DiscordConnection />
    <div className="account-actions">
      <button type="button" className="tm-primary" disabled={busy} onClick={signOut}>
        <LogOut size={17} aria-hidden="true" />{busy ? 'Saindo…' : 'Sair'}
      </button>
      <DeleteAccount />
    </div>
    {message && <p role="alert" className="tm-error">{message}</p>}
  </section>;
}

function GuestAccess() {
  const [editing, setEditing] = useState(false);
  return <div className="guest-access">
    <div className="guest-links">
      <Link href="/campeonatos">Continuar como visitante <ArrowRight size={16} /></Link>
      <button type="button" className="icon-action" aria-label="Editar perfil de visitante"
        title="Editar perfil de visitante" aria-expanded={editing} onClick={() => setEditing(!editing)}>
        <Pencil size={15} />
      </button>
    </div>
    {editing && <div className="account-card account-stack">
      <p className="tm-muted">Seu perfil de visitante e seus campeonatos ficam neste navegador.</p>
      <NameEditor close={() => setEditing(false)} />
    </div>}
  </div>;
}

export default function AccountPage() {
  const { user, issue, recovery, callbackError } = useAccount();
  return <main className="dashboard competition-page account">
    <h1>{user && !recovery ? 'Perfil do organizador' : 'Minha conta'}</h1>
    {callbackError && <p className="tm-error" role="alert">{callbackError}</p>}
    {recovery && user ? <AccountForms reset /> : user ? <>
      <AccountCard />
      <ImportLocal />
    </> : <>
      {issue ? <p className="account-card" role="status">{issue}</p> : <AccountForms />}
      <GuestAccess />
    </>}
  </main>;
}
