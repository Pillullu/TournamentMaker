-- Execute no SQL Editor do seu projeto Supabase.
-- Os usuários, as credenciais e as sessões são gerenciados pelo Supabase Auth.
begin;

create table if not exists public.tm_campeonatos (
  organizador_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[a-zA-Z0-9_-]+$' and length(id) <= 128),
  dados jsonb not null,
  revisao uuid not null default gen_random_uuid(),
  atualizado_em timestamptz not null default now(),
  primary key (organizador_id, id),
  constraint tm_dados_validos check ((
    jsonb_typeof(dados) = 'object'
    and dados ->> 'id' = id
    and length(trim(dados ->> 'name')) > 0
    and dados ->> 'status' in ('draft', 'active', 'finished')
    and jsonb_typeof(dados -> 'participants') = 'array'
    and jsonb_typeof(dados -> 'matches') = 'array'
  ) is true)
);

create or replace function public.tm_atualizar_revisao()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.revisao := gen_random_uuid();
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists tm_revisao on public.tm_campeonatos;
create trigger tm_revisao before update on public.tm_campeonatos
  for each row execute function public.tm_atualizar_revisao();

alter table public.tm_campeonatos enable row level security;
revoke all on public.tm_campeonatos from public, anon, authenticated;
grant select, delete on public.tm_campeonatos to authenticated;
grant insert (organizador_id, id, dados), update (dados) on public.tm_campeonatos to authenticated;
revoke execute on function public.tm_atualizar_revisao() from public, anon, authenticated;

drop policy if exists tm_somente_organizador on public.tm_campeonatos;
create policy tm_somente_organizador on public.tm_campeonatos
  for all to authenticated
  using ((select auth.uid()) = organizador_id)
  with check ((select auth.uid()) = organizador_id);

notify pgrst, 'reload schema';
commit;
