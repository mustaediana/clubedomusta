alter table config add column if not exists musica_semana int[] not null default '{5,6}';
alter table config add column if not exists musica_fixa jsonb not null default '{"4":"Karaokê com Eugênio"}';
create table if not exists musica_dias (data date primary key, aberto boolean not null);
alter table musica_dias add column if not exists almoco boolean not null default false;
alter table musica_dias add column if not exists aviso text;
insert into musica_dias (data, aberto, almoco, aviso) values
 ('2027-05-09', true, true, 'Dia das Mães, almoço das 11h30 às 14h30'),
 ('2027-06-12', true, false, 'Dia dos Namorados'),
 ('2027-08-08', true, true, 'Dia dos Pais, almoço das 11h30 às 14h30')
on conflict (data) do nothing;
insert into dias_especiais (data, aberto, aviso) values ('2027-03-26', false, 'Sexta-feira Santa') on conflict (data) do nothing;
create table if not exists cantores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  zap text unique not null,
  instagram text,
  formacao text,
  estilo text,
  video text,
  recado text,
  nota text,
  nao_chamar boolean not null default false,
  pix text,
  pix_nome text,
  origem text not null default 'site',
  aceita_contato boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists musica_cardapio (versao serial primary key, conteudo jsonb not null, criado_em timestamptz not null default now());
insert into musica_cardapio (conteudo) select '{
"solo":["Isca","Batata com cheddar e bacon","Gurjão","Barriguinha","Prato kids","Saladas"],
"grupo":["Carne de sol","Isca com fritas","Gurjão com fritas","Quarteto mineiro","Pratos individuais"],
"bebidas":["Água à vontade","1 refrigerante ou suco para acompanhar a refeição"],
"regras":["A casa oferece os itens deste cardápio.","O que for pedido e não estiver no cardápio será cobrado à parte.","O Musta é um restaurante, e a música faz parte da experiência à mesa. Pedimos um repertório agradável e som ambiente, em um volume que permita aos clientes conversar e ao garçom atender a mesa sem precisar elevar a voz. A equipe pode pedir ajuste do volume durante a apresentação, e contamos com a sua colaboração."]}'::jsonb
where not exists (select 1 from musica_cardapio);
create table if not exists musica_pedidos (
  id bigserial primary key,
  cantor uuid not null references cantores(id) on delete cascade,
  data date not null,
  status text not null default 'analise' check (status in ('analise','aceito','recusado','cancelado')),
  hora time,
  valor numeric(10,2),
  lote uuid not null default gen_random_uuid(),
  avisado boolean not null default false,
  pix text,
  pix_nome text,
  confirmou boolean not null default false,
  veio boolean not null default false,
  furou boolean not null default false,
  pediu_em timestamptz,
  presenca_em timestamptz,
  pago_em timestamptz,
  formacao text,
  cardapio int references musica_cardapio(versao),
  aceite_em timestamptz,
  criado_em timestamptz not null default now()
);
alter table musica_pedidos add column if not exists combinado boolean not null default false;
create unique index if not exists musica_um_por_noite on musica_pedidos (data) where status = 'aceito';
create unique index if not exists musica_sem_repetir on musica_pedidos (cantor, data) where status in ('analise','aceito');
create index if not exists musica_lote on musica_pedidos (lote);
alter table musica_dias enable row level security;
alter table cantores enable row level security;
alter table musica_cardapio enable row level security;
drop policy if exists eq_musica_cardapio on musica_cardapio; create policy eq_musica_cardapio on musica_cardapio for select to authenticated using (e_equipe());
drop policy if exists eq_musica_cardapio_novo on musica_cardapio; create policy eq_musica_cardapio_novo on musica_cardapio for insert to authenticated with check (e_equipe());
alter table musica_pedidos enable row level security;
drop policy if exists eq_musica_dias on musica_dias; create policy eq_musica_dias on musica_dias for all to authenticated using (e_equipe()) with check (e_equipe());
drop policy if exists eq_cantores on cantores; create policy eq_cantores on cantores for all to authenticated using (e_equipe()) with check (e_equipe());
drop policy if exists eq_musica_pedidos on musica_pedidos; create policy eq_musica_pedidos on musica_pedidos for all to authenticated using (e_equipe()) with check (e_equipe());
revoke all on musica_dias, cantores, musica_pedidos, musica_cardapio from anon;
revoke update, delete, truncate on musica_cardapio from authenticated;
grant select, insert on musica_cardapio to authenticated;
grant select, insert, update, delete on musica_dias, cantores, musica_pedidos to authenticated;
grant usage, select on all sequences in schema public to authenticated;
create or replace function musica_fecha_noite() returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'aceito' then
    update musica_pedidos set status = 'recusado', avisado = false where data = new.data and id <> new.id and status = 'analise';
  end if;
  return null;
end $$;
drop trigger if exists musica_fecha_noite on musica_pedidos;
create trigger musica_fecha_noite after insert or update of status on musica_pedidos for each row execute function musica_fecha_noite();
create or replace function musica_dia_livre(p_data date) returns boolean language sql stable security definer set search_path = public as $$
  select (dia_aberto(p_data) or exists (select 1 from musica_dias where data = p_data and almoco))
    and coalesce((select aberto from musica_dias where data = p_data), extract(dow from p_data)::int = any((select musica_semana from config where id = 1)::int[]))
    and not exists (select 1 from musica_pedidos where data = p_data and status = 'aceito')
$$;
create or replace function agenda_musica() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'fixa', (select musica_fixa from config where id = 1),
    'cardapio', (select json_build_object('versao', versao, 'conteudo', conteudo) from musica_cardapio order by versao desc limit 1),
    'dias', coalesce((select json_agg(json_build_object('data', d, 'estado', e, 'aviso', (select aviso from musica_dias where data = d), 'almoco', exists (select 1 from musica_dias where data = d and almoco)) order by d) from (
      select g::date as d, case
        when exists (select 1 from musica_pedidos p where p.data = g::date and p.status = 'aceito') then 'ocupada'
        when musica_dia_livre(g::date) then 'livre'
        when not dia_aberto(g::date) then 'fechado' end as e
      from generate_series((now() at time zone 'America/Sao_Paulo')::date + 1, (now() at time zone 'America/Sao_Paulo')::date + 370, interval '1 day') g) x where e is not null), '[]'::json))
$$;
drop function if exists cantor_pedir(text, text, text, text, text, text, text, date[], boolean, int, text, text);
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
create or replace function meus_pedidos_musica(p_lotes uuid[]) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('data', p.data, 'status', p.status, 'hora', p.hora) order by p.data), '[]'::json)
  from musica_pedidos p where p.lote = any(p_lotes[1:20]) and p.data >= (now() at time zone 'America/Sao_Paulo')::date
$$;
revoke all on function musica_dia_livre, agenda_musica, cantor_pedir, meus_pedidos_musica, musica_fecha_noite from public, anon;
grant execute on function agenda_musica, cantor_pedir, meus_pedidos_musica to anon, authenticated;
grant execute on function musica_dia_livre to authenticated;
select 'Agenda dos cantores ligada: ' || (select count(*) from json_array_elements(agenda_musica()->'dias') x where x->>'estado' = 'livre') || ' datas livres para os próximos 12 meses' as resultado;
