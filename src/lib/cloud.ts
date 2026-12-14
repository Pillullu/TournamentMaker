import type { Tournament } from '@/types/tournament';
import { validateTournaments } from './backup';
import { supabase } from './supabase';

const table = 'tm_campeonatos';
const revisionFields = 'revisao,atualizado_em';
const conflict = 'O campeonato mudou ou foi excluído em outro dispositivo. Confira os dados antes de tentar novamente.';

function checkError(error: { code: string } | null) {
  if (!error) return;
  if (error.code === '23505') throw new Error('Este campeonato já existe na conta.');
  if (['PGRST205', '42P01'].includes(error.code)) {
    throw new Error('Tabela de campeonatos ausente. Execute o arquivo SQL do projeto no Supabase.');
  }
  if (['42501', 'PGRST301', 'PGRST303'].includes(error.code)) {
    throw new Error('Acesso negado. Entre novamente e confira as permissões do banco.');
  }
  throw new Error('Falha na comunicação com o Supabase. Confira sua conexão e tente de novo.');
}

function payload(t: Tournament) {
  return { ...t, revision: undefined, updatedAt: undefined };
}

export async function cloudRecords(owner: string) {
  const records: Tournament[] = [];
  const pageSize = 50;
  let cursor = '';
  for (;;) {
    const query = supabase().from(table).select(`id,dados,${revisionFields}`)
      .eq('organizador_id', owner).order('id').limit(pageSize);
    if (cursor) query.gt('id', cursor);
    const { data, error } = await query;
    checkError(error);
    if (!data?.length) break;
    const page = data.map(row => ({ ...row.dados, revision: row.revisao, updatedAt: row.atualizado_em }));
    records.push(...validateTournaments(page));
    if (data.length < pageSize) break;
    cursor = data[data.length - 1].id;
  }
  return records.sort((a,b) => Date.parse(b.updatedAt!) - Date.parse(a.updatedAt!));
}

export async function cloudWrite(owner: string, next: Tournament | null, expected?: Tournament) {
  const db = supabase().from(table);
  let query;
  if (expected?.revision) {
    query = (next ? db.update({ dados: payload(next) }) : db.delete())
      .eq('organizador_id', owner).eq('id', expected.id).eq('revisao', expected.revision);
  } else if (!expected && next) {
    query = db.insert({ organizador_id: owner, id: next.id, dados: payload(next) });
  } else {
    throw new Error(conflict);
  }
  const { data, error } = await query.select(revisionFields).maybeSingle();
  checkError(error);
  if (!data) throw new Error(conflict);
  return next ? { ...next, revision: data.revisao, updatedAt: data.atualizado_em } : null;
}

export async function cloudImport(owner: string, records: Tournament[]) {
  if (!records.length) return 0;
  const rows = records.map(t => ({ organizador_id: owner, id: t.id, dados: payload(t) }));
  const { data, count, error } = await supabase().from(table).upsert(rows, {
    onConflict: 'organizador_id,id', ignoreDuplicates: true, count: 'exact'
  }).select('id');
  checkError(error);
  return count ?? data?.length ?? 0;
}
