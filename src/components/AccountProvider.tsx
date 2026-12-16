'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import ProfileProvider from './ProfileProvider';
import type { User } from '@supabase/supabase-js';
import { socialError } from '@/lib/social-auth';
import { configurationIssue, supabase } from '@/lib/supabase';
import { createCollection, CollectionContext } from '@/lib/tournament-store';

type Account = {
  user: User | null;
  issue: string;
  recovery: boolean;
  callbackError: string;
  finishRecovery: () => void;
};

const AccountContext = createContext<Account | null>(null);

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error('Sessão indisponível.');
  return account;
}

export default function AccountProvider({ children }: { children: ReactNode }) {
  const [issue, setIssue] = useState(configurationIssue);
  const [user, setUser] = useState<User | null | undefined>(issue ? null : undefined);
  const [recovery, setRecovery] = useState(false);
  const [callbackError, setCallbackError] = useState('');

  useEffect(() => {
    if (issue) return;
    let active = true;
    try {
      const auth = supabase().auth;
      const { data } = auth.onAuthStateChange((event, session) => {
        if (!active) return;
        if (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY') setCallbackError('');
        if (event === 'PASSWORD_RECOVERY') setRecovery(true);
        if (!session || event === 'USER_UPDATED') setRecovery(false);
        setUser(session?.user ?? null);
      });
      const url = new URL(window.location.href);
      const originalUrl = url.href;
      if (url.pathname === '/conta' && (url.hash || url.searchParams.has('code') || url.searchParams.has('error') || url.searchParams.has('error_code'))) {
        void auth.initialize().then(({ error }) => {
          if (!active || !error || window.location.href !== originalUrl) return;
          const params = new URLSearchParams(url.hash.slice(1));
          const code = url.searchParams.get('error_code') || params.get('error_code');
          const reason = url.searchParams.get('error') || params.get('error');
          setCallbackError(socialError(code ?? undefined) || socialError(reason ?? undefined) ||
            'Não foi possível usar este link. Se ele expirou ou já foi usado, solicite um novo.');
          for (const param of ['error', 'error_code', 'error_description', 'code']) url.searchParams.delete(param);
          url.hash = '';
          window.history.replaceState(window.history.state, '', url);
        });
      }
      return () => {
        active = false;
        data.subscription.unsubscribe();
      };
    } catch {
      queueMicrotask(() => {
        if (active) {
          setIssue('Falha ao iniciar a sessão. Confira a configuração e recarregue.');
          setUser(null);
        }
      });
      return () => { active = false; };
    }
  }, [issue]);

  const collection = useMemo(() => createCollection(user?.id), [user?.id]);

  const ready = user !== undefined;
  useEffect(() => {
    if (ready) return collection.connect();
  }, [collection, ready]);

  if (!ready) return <main className="dashboard" role="status">Abrindo TournamentMaker…</main>;
  return <AccountContext.Provider key={user?.id ?? 'visitor'}
    value={{ user, issue, recovery, callbackError, finishRecovery: () => setRecovery(false) }}>
    <CollectionContext.Provider value={collection}><ProfileProvider id={user?.id}>{children}</ProfileProvider></CollectionContext.Provider>
  </AccountContext.Provider>;
}
