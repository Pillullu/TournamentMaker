'use client';

import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAccount } from './AccountProvider';

export default function DeleteAccount() {
  const { user } = useAccount();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!user) return null;
  const accountId = user.id;

  function cancel() {
    setOpen(false);
    setConfirmation('');
    setError('');
  }

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || confirmation !== 'APAGAR') return;
    setBusy(true);
    setError('');
    const client = supabase();
    try {
      const { data, error } = await client.functions.invoke('delete-account', {
        body: { accountId, confirmation }
      });
      if (error || data?.deleted !== true) throw new Error();
    } catch {
      setError('Não foi possível confirmar a exclusão. Confira sua conexão e entre novamente.');
      setBusy(false);
      return;
    }
    try {
      await client.auth.signOut({ scope: 'local' });
    } finally {
      window.location.replace('/conta');
    }
  }

  return <section className="panel tm-section delete-account">
    <h2>Excluir minha conta</h2>
    <p className="tm-muted">A exclusão é permanente e apaga todos os campeonatos salvos nesta conta. Sua conta do Discord e os torneios de visitante neste navegador serão mantidos.</p>
    {open ? <form onSubmit={remove} className="auth-form">
      <p>Você está prestes a apagar a conta <strong>{user.email}</strong> do TournamentMaker.</p>
      <label>Digite APAGAR para confirmar
        <input autoFocus autoComplete="off" spellCheck={false} disabled={busy} value={confirmation}
          onChange={event => setConfirmation(event.target.value)} />
      </label>
      {error && <p className="tm-error" role="alert">{error}</p>}
      <div className="tm-inline">
        <button type="button" className="tm-secondary" disabled={busy} onClick={cancel}>Cancelar</button>
        <button type="submit" className="tm-secondary danger" disabled={busy || confirmation !== 'APAGAR'}>
          {busy ? 'Apagando…' : 'Apagar definitivamente'}
        </button>
      </div>
    </form> : <button type="button" className="tm-secondary danger" onClick={() => setOpen(true)}>
      <Trash2 size={17} aria-hidden="true" />Apagar conta
    </button>}
  </section>;
}
