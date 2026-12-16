import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { deleteAccount } from './handler.js';

function clients() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = (keys, legacy) => JSON.parse(Deno.env.get(keys) || '{}').default || Deno.env.get(legacy);
  const options = { auth: { autoRefreshToken: false, persistSession: false } };
  const client = createClient(url, key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), options);
  const server = createClient(url, key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), options);
  return { auth: client.auth, admin: server.auth.admin };
}

Deno.serve(request => deleteAccount(request, clients));
