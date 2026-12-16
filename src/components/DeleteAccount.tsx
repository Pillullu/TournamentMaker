'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAccount } from './AccountProvider';

export default function DeleteAccount() {
  const { user } = useAccount();
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!user) return null;
  const accountId = user.id;

  function cancel() {
    dialog.current?.close();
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

  return <>
    <button type="button" className="tm-secondary danger" onClick={() => dialog.current?.showModal()}>
      <Trash2 size={17} aria-hidden="true" />Apagar conta
    </button>
    <dialog ref={dialog} aria-labelledby="delete-title" className="delete-account account-card"
      onCancel={event => { event.preventDefault(); if (!busy) cancel(); }}>
      <form onSubmit={remove} className="auth-form">
        <h2 id="delete-title">Apagar conta?</h2>
        <p>Você vai excluir permanentemente a conta <strong>{user.email}</strong> e todos os campeonatos salvos nela.</p>
        <p className="tm-muted">Sua conta do Discord e os torneios de visitante neste navegador serão mantidos.</p>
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
      </form>
    </dialog>
  </>;
}
