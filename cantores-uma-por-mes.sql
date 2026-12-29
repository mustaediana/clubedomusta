create or replace function cantor_pedir(p_nome text, p_zap text, p_instagram text, p_formacao text, p_estilo text, p_video text, p_recado text, p_datas date[], p_aceita boolean, p_cardapio int, p_pix text, p_pix_nome text, p_combinado boolean default false)
returns json language plpgsql security definer set search_path = public as $$
declare z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g'); c uuid; l uuid := gen_random_uuid(); d date; n int := 0; fora date[] := '{}';
  hoje date := (now() at time zone 'America/Sao_Paulo')::date; ds date[];
begin
  if length(trim(coalesce(p_nome,''))) < 2 then return json_build_object('r','nome'); end if;
  if length(z) not in (10,11) then return json_build_object('r','zap'); end if;
  if not coalesce(p_aceita,false) then return json_build_object('r','aceite'); end if;
  if length(trim(coalesce(p_pix,''))) < 5 or length(trim(coalesce(p_pix_nome,''))) < 2 then return json_build_object('r','pix'); end if;
  if coalesce(p_formacao,'') not in ('Solo','Dupla','Trio','Quarteto') then return json_build_object('r','formacao'); end if;
  if p_cardapio is distinct from (select max(versao) from musica_cardapio) then return json_build_object('r','cardapio'); end if;
  select array_agg(distinct x order by x) into ds from unnest(p_datas) x where x is not null;
  if coalesce(cardinality(ds),0) not between 1 and 60 then return json_build_object('r','datas'); end if;
  perform pg_advisory_xact_lock(hashtext('cantor_pedir'));
  if (select count(*) from musica_pedidos where criado_em > now() - interval '1 day') > 1500 then return json_build_object('r','cheio'); end if;
  foreach d in array ds loop
    if d <= hoje or d > hoje + 370 or not musica_dia_livre(d) then fora := fora || d; end if;
  end loop;
  if cardinality(fora) > 0 then return json_build_object('r','ocupada','datas',fora); end if;
  if exists (select 1 from cantores where zap = z and nao_chamar) then return json_build_object('r','indisponivel'); end if;
  select coalesce(array_agg(x order by x), '{}') into fora from unnest(ds) x
    where exists (select 1 from unnest(ds) y where y < x and date_trunc('month', y) = date_trunc('month', x))
       or exists (select 1 from musica_pedidos p join cantores k on k.id = p.cantor where k.zap = z and p.status in ('analise','aceito') and p.data <> x and date_trunc('month', p.data) = date_trunc('month', x));
  if cardinality(fora) > 0 then return json_build_object('r','mes','datas',fora); end if;
  insert into cantores as k (nome, zap, instagram, formacao, estilo, video, recado, pix, pix_nome)
  values (left(trim(p_nome),80), z, nullif(left(trim(coalesce(p_instagram,'')),60),''), p_formacao,
    nullif(left(trim(coalesce(p_estilo,'')),80),''), nullif(left(trim(coalesce(p_video,'')),300),''), nullif(left(trim(coalesce(p_recado,'')),300),''), left(trim(p_pix),100), left(trim(p_pix_nome),80))
  on conflict (zap) do update set instagram = coalesce(k.instagram, excluded.instagram), formacao = excluded.formacao,
    estilo = coalesce(k.estilo, excluded.estilo), video = coalesce(k.video, excluded.video), recado = coalesce(excluded.recado, k.recado),
    pix = coalesce(k.pix, excluded.pix), pix_nome = case when k.pix is null then excluded.pix_nome else k.pix_nome end
  returning id into c;
  if (select count(*) from musica_pedidos where cantor = c and status = 'analise' and data > hoje and data <> all(ds)) + cardinality(ds) > 110 then raise exception 'limite'; end if;
  insert into musica_pedidos (cantor, data, lote, formacao, cardapio, aceite_em, pix, pix_nome, combinado) select c, x, l, p_formacao, p_cardapio, now(), left(trim(p_pix),100), left(trim(p_pix_nome),80), coalesce(p_combinado,false) from unnest(ds) x on conflict do nothing;
  return json_build_object('r','ok','lote',l);
exception when raise_exception then return json_build_object('r','limite');
end $$;
select 'Pronto: cada cantor pode pedir uma data por mês' as resultado;
