'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
export const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === 'true';

export function configurationIssue() {
  if (!projectUrl && !publicKey) return 'O login estará disponível quando o projeto for conectado ao Supabase.';
  if (!publicKey.startsWith('sb_publishable_')) return 'Confira a chave pública do Supabase em .env.local.';
  try {
    const url = new URL(projectUrl);
    const local = ['localhost', '127.0.0.1'].includes(url.hostname);
    if ((url.protocol === 'https:' || (local && url.protocol === 'http:')) &&
        url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password) return '';
  } catch {}
  return 'Confira a URL do projeto Supabase em .env.local.';
}

let client: SupabaseClient | undefined;

export function supabase() {
  const issue = configurationIssue();
  if (issue) throw new Error(issue);
  client ??= createClient(projectUrl, publicKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  return client;
}

export async function checkDiscordLogin() {
  // O SDK redirecionaria para uma página de erro se o provedor estivesse desativado.
  const response = await fetch(new URL('/auth/v1/settings', projectUrl), {
    headers: { apikey: publicKey }, cache: 'no-store', signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Falha ao consultar o Supabase.');
  const settings = await response.json();
  return settings.external?.discord === true;
}
