-- Executar após 01-tournamentmaker.sql. A conta e a sessão continuam no Supabase Auth.
create schema if not exists tm_private;
revoke all on schema tm_private from public, anon, authenticated;
grant usage on schema tm_private to authenticated;

create table public.tm_perfis (
  usuario uuid primary key default auth.uid() references auth.users on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 48),
  foto text check (octet_length(foto) <= 220000 and foto ~ '^data:image/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$')
);
alter table public.tm_perfis enable row level security;
revoke all on public.tm_perfis from public, anon, authenticated;
grant select, insert, update on public.tm_perfis to authenticated;
create policy perfil_proprio on public.tm_perfis for all to authenticated
  using ((select auth.uid()) = usuario) with check ((select auth.uid()) = usuario);

-- O código fica fora de dados, portanto não segue com o backup ou com a classificação.
alter table public.tm_campeonatos add column codigo text not null
  default upper(left(gen_random_uuid()::text, 8) || left(gen_random_uuid()::text, 2)) unique;

create table tm_private.inscricoes (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null references auth.users on delete cascade,
  organizador_id uuid not null,
  campeonato text not null,
  participante text not null,
  criado_em timestamptz not null default now(),
  foreign key (organizador_id, campeonato) references public.tm_campeonatos on delete cascade,
  unique (usuario, organizador_id, campeonato),
  unique (organizador_id, campeonato, participante)
);
alter table tm_private.inscricoes enable row level security;
revoke all on tm_private.inscricoes from public, anon, authenticated;

create function tm_private.limpar_inscricoes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from tm_private.inscricoes i
    where i.organizador_id = new.organizador_id and i.campeonato = new.id
      and not exists (select from jsonb_array_elements(new.dados->'participants') p where p->>'id' = i.participante);
  return new;
end;
$$;
revoke all on function tm_private.limpar_inscricoes() from public, anon, authenticated;
create trigger tm_remocoes after update of dados on public.tm_campeonatos
  for each row when ((old.dados->'participants') is distinct from (new.dados->'participants'))
  execute function tm_private.limpar_inscricoes();

-- A consulta inicial revela apenas os dados necessários para confirmar a inscrição.
-- A confirmação bloqueia a linha até gravar tanto a vaga quanto o vínculo com a conta.
create function tm_private.convite(codigo_in text, ficha jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  t public.tm_campeonatos%rowtype;
  espacos constant text := E' \t\n\r\f\u000b\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff';
  nome text := btrim(ficha->>'name',espacos);
  foto text := ficha->>'crest';
  elenco jsonb := coalesce(ficha->'players', '[]'::jsonb);
  pessoa jsonb;
  inscricao uuid;
begin
  if uid is null then raise exception 'sessao'; end if;
  if ficha is null then
    select * into t from public.tm_campeonatos where codigo = upper(btrim(codigo_in));
  else
    select * into t from public.tm_campeonatos where codigo = upper(btrim(codigo_in)) for update;
  end if;
  if t.id is null then raise exception 'invalido'; end if;
  if t.organizador_id = uid then raise exception 'organizador'; end if;
  select id into inscricao from tm_private.inscricoes
    where usuario = uid and organizador_id = t.organizador_id and campeonato = t.id;
  if found then return jsonb_build_object('id',inscricao); end if;
  if t.dados->>'status' <> 'draft' then raise exception 'encerrado'; end if;
  if jsonb_array_length(t.dados->'participants') >= 32 then raise exception 'lotado'; end if;
  if ficha is null then
    return jsonb_build_object('name',t.dados->>'name','kind',t.dados->>'kind','category',t.dados->>'category');
  end if;
  if ficha->>'kind' is distinct from t.dados->>'kind' or nome is null or char_length(nome) not between 1 and 80
    or jsonb_typeof(ficha->'name') <> 'string' then raise exception 'nome'; end if;
  if exists (select from jsonb_array_elements(t.dados->'participants') p
      where lower(btrim(p->>'name')) = lower(nome)) then raise exception 'duplicado'; end if;
  if foto is not null and (octet_length(foto) > 220000 or foto !~ '^data:image/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$')
    then raise exception 'foto'; end if;
  pessoa := jsonb_strip_nulls(jsonb_build_object('id',gen_random_uuid(),'name',nome,'crest',foto));
  if t.dados->>'kind' = 'team' then
    if jsonb_typeof(elenco) <> 'array' or octet_length(elenco::text) > 16000 then raise exception 'equipe'; end if;
    if exists (select from jsonb_array_elements(elenco) v
        where jsonb_typeof(v) <> 'string' or btrim(v #>> '{}',espacos) = '') then raise exception 'equipe'; end if;
    pessoa := pessoa || jsonb_build_object('players',elenco);
  end if;
  update public.tm_campeonatos set dados = jsonb_set(dados,'{participants}',(dados->'participants') || jsonb_build_array(pessoa))
    where organizador_id = t.organizador_id and id = t.id;
  insert into tm_private.inscricoes(usuario,organizador_id,campeonato,participante)
    values(uid,t.organizador_id,t.id,pessoa->>'id') returning id into inscricao;
  return jsonb_build_object('id',inscricao);
end;
$$;

create function tm_private.participacoes(inscricao uuid, versao uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'name',t.dados->>'name','status',t.dados->>'status',
    'category',t.dados->>'category','revision',t.revisao,
    'tournament',case when inscricao is not null and t.revisao is distinct from versao then t.dados end)
    order by t.atualizado_em desc),'[]'::jsonb)
  from tm_private.inscricoes i join public.tm_campeonatos t
    on t.organizador_id = i.organizador_id and t.id = i.campeonato
  where i.usuario = auth.uid() and (inscricao is null or i.id = inscricao);
$$;

create function public.tm_convite(codigo_in text, ficha jsonb default null) returns jsonb
language sql security invoker set search_path = '' as $$ select tm_private.convite(codigo_in,ficha) $$;
create function public.tm_participacoes(inscricao uuid default null, versao uuid default null) returns jsonb
language sql stable security invoker set search_path = '' as $$ select tm_private.participacoes(inscricao,versao) $$;
revoke all on function tm_private.convite(text,jsonb),tm_private.participacoes(uuid,uuid),
  public.tm_convite(text,jsonb),public.tm_participacoes(uuid,uuid) from public, anon, authenticated;
grant execute on function tm_private.convite(text,jsonb),tm_private.participacoes(uuid,uuid),
  public.tm_convite(text,jsonb),public.tm_participacoes(uuid,uuid) to authenticated;
notify pgrst, 'reload schema';
