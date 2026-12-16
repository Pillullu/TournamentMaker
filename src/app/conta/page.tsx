'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { discordIdentity } from '@/lib/social-auth';
import { ArrowRight, Check, ChevronRight, CircleCheck, CloudUpload, LogOut, Mail, Pencil, Trophy, X } from 'lucide-react';
import { useAccountProfile } from '@/components/ProfileProvider';
import ParticipantImage from '@/components/ParticipantImage';
import PhotoPicker from '@/components/PhotoPicker';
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

function GuestNameEditor({ close }: { close: () => void }) {
  const profile = useProfile();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    setBusy(true);
    try {
      saveProfile(name);
      close();
    } catch {
      setError('Falha ao salvar no navegador.');
      setBusy(false);
    }
  }
  return <form className="name-editor" onSubmit={submit}
    onKeyDown={e => { if (!busy && e.key === 'Escape') close(); }}>
    <label htmlFor="profile-name">Nome de exibição</label>
    <div className="name-controls">
      <input id="profile-name" autoFocus name="name" defaultValue={profile} maxLength={48}
        autoComplete="nickname" placeholder="Seu nome ou apelido" disabled={busy} />
      <button type="submit" className="icon-action save-name" title="Salvar perfil" aria-label="Salvar perfil" disabled={busy}><Check size={18}/></button>
      <button type="button" className="icon-action" title="Cancelar" aria-label="Cancelar" disabled={busy} onClick={close}><X size={18}/></button>
    </div>
    {error && <p role="alert" className="tm-error">{error}</p>}
  </form>;
}

function ProfileEditor({ close }: { close: (message?: string) => void }) {
  const name = useProfile();
  const { profile, save } = useAccountProfile();
  const [crest, setCrest] = useState(profile?.foto ?? undefined);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const disabled = reading || saving;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const nome = String(new FormData(event.currentTarget).get('name') ?? '').trim();
    if (!nome) return setError('Informe seu nome ou apelido.');
    setSaving(true);
    try {
      await save({ nome, foto: crest ?? null });
      close('Perfil atualizado.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao salvar o perfil.');
      setSaving(false);
    }
  }
  return <form className="auth-form" onSubmit={submit} onKeyDown={e => { if (!disabled && e.key === 'Escape') close(); }}>
    <PhotoPicker profile name={name} crest={crest} setCrest={setCrest} disabled={disabled}
      reading={reading} setReading={setReading} setError={setError} />
    <label>Nome de usuário<input autoFocus required name="name" maxLength={48} defaultValue={name} autoComplete="nickname" disabled={disabled} /></label>
    {error && <p role="alert" className="tm-error">{error}</p>}
    <div className="tm-inline">
      <button className="tm-primary" disabled={disabled}>{saving ? 'Salvando…' : 'Salvar perfil'}</button>
      <button type="button" className="tm-secondary" disabled={disabled} onClick={() => close()}>Cancelar</button>
    </div>
  </form>;
}

function Credentials({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const address = String(data.get('email')).trim();
    const password = String(data.get('password'));
    const changed = address !== email;
    setError('');
    setMessage('');
    if (password !== data.get('confirm')) return setError('As senhas precisam ser iguais.');
    if (!changed && !password) return setError('Informe um novo e-mail ou uma nova senha.');
    setBusy(true);
    try {
      const { error } = await supabase().auth.updateUser({
        ...(changed && { email: address }), ...(password && { password })
      }, { emailRedirectTo: window.location.origin + '/conta' });
      if (error) throw error;
      form.reset();
      setMessage([password && 'Senha atualizada.', changed && 'Confira os e-mails de confirmação para concluir a troca.'].filter(Boolean).join(' '));
    } catch (e) { setError(authMessage(e)); }
    finally { setBusy(false); }
  }
  return <details className="account-extra">
    <summary><Mail size={18} />Alterar e-mail ou senha<ChevronRight size={16} /></summary>
    <form className="auth-form" onSubmit={submit}>
      <label>E-mail<input required type="email" autoComplete="email" name="email" defaultValue={email} /></label>
      <label>Nova senha<input type="password" name="password" autoComplete="new-password" minLength={8} placeholder="Deixe em branco para manter" /></label>
      <label>Confirmar nova senha<input type="password" name="confirm" autoComplete="new-password" minLength={8} /></label>
      {error && <p role="alert" className="tm-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button className="tm-primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar alterações'}</button>
    </form>
  </details>;
}

function AccountCard() {
  const account = useAccountProfile();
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
      {editing ? <ProfileEditor close={msg => { setEditing(false); setMessage(msg ?? ''); }} /> :
        <div className="profile-row">
          <ParticipantImage kind="individual" size={66} person={{ name: profile, crest: account.profile?.foto ?? undefined }} />
          <div><span>Nome de usuário</span><strong>{profile}</strong></div>
          <button type="button" className="icon-action" disabled={account.loading || !!account.error}
            aria-label="Editar perfil" title="Editar perfil" onClick={() => { setEditing(true); setMessage(''); }}>
            <Pencil size={17} />
          </button>
        </div>}
      {account.error && <p role="alert" className="tm-error">{account.error}</p>}
      {message && <p role="status">{message}</p>}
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
      <GuestNameEditor close={() => setEditing(false)} />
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
      <Credentials email={user.email ?? ''} />
      <ImportLocal />
    </> : <>
      {issue ? <p className="account-card" role="status">{issue}</p> : <AccountForms />}
      <GuestAccess />
    </>}
  </main>;
}
