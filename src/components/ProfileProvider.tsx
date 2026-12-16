'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

type Profile = { nome: string; foto: string | null };
type State = { profile?: Profile; loading: boolean; error?: string };
const Context = createContext<State & { save: (value: Profile) => Promise<void> } | null>(null);

export function useAccountProfile() {
  const value = useContext(Context);
  if (!value) throw new Error('Perfil indisponível.');
  return value;
}

// Só a sessão autenticada pode gravar a foto. A confirmação de e-mail pode abrir outra aba.
const prefix = 'tm-foto-cadastro-';
const pending = (id: string) => prefix + id;
function removeExpired() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      try {
        if (JSON.parse(localStorage.getItem(key) || 'null')?.expires > Date.now()) continue;
      } catch {}
      localStorage.removeItem(key);
    }
  } catch {}
}
export function stagePhoto(id: string, foto: string) {
  localStorage.setItem(pending(id), JSON.stringify({ foto, expires: Date.now() + 86400000 }));
}
function clearPhoto(id: string) {
  try { localStorage.removeItem(pending(id)); } catch {}
}

export default function ProfileProvider({ id, children }: { id?: string; children: ReactNode }) {
  const [state, setState] = useState<State>({ loading: !!id });
  useEffect(() => {
    removeExpired();
    if (!id) return;
    let active = true;
    async function load(usuario: string) {
      try {
        let cached;
        try { cached = JSON.parse(localStorage.getItem(pending(usuario)) || 'null'); } catch {}
        const db = supabase().from('tm_perfis');
        if (cached?.expires > Date.now() && cached.foto) {
          const { data } = await supabase().auth.getSession();
          const nome = data.session?.user.user_metadata.display_name;
          if (active && nome && data.session?.user.id === usuario) {
            const result = await db.upsert({ usuario, nome, foto: cached.foto }, { ignoreDuplicates: true });
            if (result.error) throw result.error;
          }
        }
        if (!active) return;
        clearPhoto(usuario);
        const { data, error } = await supabase().from('tm_perfis').select('nome,foto').eq('usuario', usuario).maybeSingle();
        if (error) throw error;
        if (active) setState({ profile: data ?? undefined, loading: false });
      } catch {
        if (active) setState({ loading: false, error: 'Não foi possível carregar o perfil. Recarregue a página para tentar de novo.' });
      }
    }
    void load(id);
    return () => { active = false; };
  }, [id]);

  async function save(value: Profile) {
    if (!id) throw new Error('Entre na sua conta.');
    const { error } = await supabase().from('tm_perfis').upsert({ usuario: id, ...value });
    if (error) throw new Error('Não foi possível salvar seu perfil. Confira a conexão e tente novamente.');
    clearPhoto(id);
    setState({ profile: value, loading: false });
  }

  return <Context.Provider value={{ ...state, save }}>{children}</Context.Provider>;
}
