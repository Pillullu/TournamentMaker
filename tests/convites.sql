-- Transação de teste. Nada é mantido, incluindo usuários e fotos.
begin;
do $$
declare
  host uuid := gen_random_uuid();
  jogador uuid := gen_random_uuid();
  outro uuid := gen_random_uuid();
  convite text;
  antes uuid;
  recibo jsonb;
  ficha jsonb := '{"name":"Lia","kind":"individual","crest":"data:image/webp;base64,AAAA"}';
begin
  insert into auth.users(id) values(host),(jogador),(outro);
  perform set_config('request.jwt.claim.sub',host::text,true);
  set local role authenticated;
  insert into public.tm_perfis(nome) values('Host');
  insert into public.tm_campeonatos(id,dados) values('teste',
    '{"id":"teste","name":"Copa","kind":"individual","status":"draft","participants":[],"matches":[]}')
    returning codigo,revisao into convite,antes;
  assert convite ~ '^[0-9A-F]{10}$';
  begin
    perform public.tm_convite(convite);
    assert false;
  exception when raise_exception then assert sqlerrm = 'organizador'; end;
  perform set_config('request.jwt.claim.sub',jogador::text,true);
  assert not exists(select from public.tm_campeonatos where id='teste');
  assert not exists(select from public.tm_perfis where usuario=host);
  insert into public.tm_perfis(nome,foto) values('Lia',ficha->>'crest');
  update public.tm_perfis set nome='Lia 2',foto=null where usuario=jogador;
  assert exists(select from public.tm_perfis where nome='Lia 2' and foto is null);
  assert public.tm_convite(lower(convite))->>'name' = 'Copa';
  recibo := public.tm_convite(convite,ficha);
  assert recibo->>'id' is not null;
  assert public.tm_convite(convite,ficha) = recibo;
  assert public.tm_participacoes((recibo->>'id')::uuid)#>>'{0,tournament,participants,0,name}' = 'Lia';
  assert public.tm_participacoes()#>>'{0,tournament}' is null;
  perform set_config('request.jwt.claim.sub',outro::text,true);
  assert public.tm_participacoes((recibo->>'id')::uuid) = '[]'::jsonb;
  begin
    perform public.tm_convite('XXX');
    assert false;
  exception when raise_exception then assert sqlerrm = 'invalido'; end;
  begin
    perform public.tm_convite(convite,ficha);
    assert false;
  exception when raise_exception then assert sqlerrm = 'duplicado'; end;
  perform set_config('request.jwt.claim.sub',host::text,true);
  assert exists(select from public.tm_campeonatos where revisao<>antes and jsonb_array_length(dados->'participants')=1);
  update public.tm_campeonatos set dados=jsonb_set(dados,'{status}','"active"') where id='teste';
  perform set_config('request.jwt.claim.sub',outro::text,true);
  begin
    perform public.tm_convite(convite,ficha);
    assert false;
  exception when raise_exception then assert sqlerrm = 'encerrado'; end;
  perform set_config('request.jwt.claim.sub',host::text,true);
  update public.tm_campeonatos set dados=dados || jsonb_build_object('status','draft','participants',
    (select jsonb_agg(jsonb_build_object('id',n)) from generate_series(1,32) n)) where id='teste';
  perform set_config('request.jwt.claim.sub',jogador::text,true);
  assert public.tm_participacoes() = '[]'::jsonb;
  begin
    perform public.tm_convite(convite,ficha);
    assert false;
  exception when raise_exception then assert sqlerrm = 'lotado'; end;
  perform set_config('request.jwt.claim.sub',host::text,true);
  update public.tm_campeonatos set dados=dados || '{"kind":"team","participants":[]}'::jsonb where id='teste';
  perform set_config('request.jwt.claim.sub',jogador::text,true);
  recibo := public.tm_convite(convite,'{"name":"Azul","kind":"team","players":["Lia","João"]}');
  assert public.tm_participacoes((recibo->>'id')::uuid)#>>'{0,tournament,participants,0,players,1}' = 'João';
  reset role;
end;
$$;
select 'OK' as convites;
rollback;
