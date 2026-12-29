-- Fila do portão (QR Code + mesa por quantidade de pessoas): cole tudo no Supabase do Musta > SQL Editor > Run
-- Pode rodar mais de uma vez. Não apaga ninguém da fila.
alter table config add column if not exists fila_aberta boolean not null default false;
alter table config add column if not exists fila_dia date;
alter table fila add column if not exists mesas int[] not null default '{}';
alter table fila add column if not exists origem text not null default 'site'; -- portao | site | equipe
alter table fila add column if not exists sentou_em timestamptz;

-- Mesas que a equipe marcou como liberadas na noite, esperando alguém da fila
create table if not exists mesa_livre (
  numero int not null, data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  desde timestamptz not null default now(), primary key (data, numero));
alter table mesa_livre enable row level security;
drop policy if exists eq_mesa_livre on mesa_livre;
create policy eq_mesa_livre on mesa_livre for all to authenticated using (e_equipe()) with check (e_equipe());
grant select, insert, update, delete on mesa_livre to authenticated;

-- A fila só vale no dia em que foi aberta: se esquecerem aberta, amanhã ela já nasce fechada
create or replace function fila_ok() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select fila_aberta and fila_dia = (now() at time zone 'America/Sao_Paulo')::date from config where id = 1), false)
$$;

drop function if exists entrar_fila(text, text, int);
create or replace function entrar_fila(p_nome text, p_zap text, p_pessoas int, p_origem text default 'site')
returns text language plpgsql security definer set search_path = public as $$
declare z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g'); novo uuid; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not fila_ok() then return 'fechada'; end if;
  if length(trim(coalesce(p_nome,''))) < 2 then return 'nome'; end if;
  if length(z) not in (10,11) then return 'zap'; end if;
  if p_pessoas is null or p_pessoas not between 1 and 40 then return 'pessoas'; end if;
  perform pg_advisory_xact_lock(hashtext('fila'||z));
  select id into novo from fila where zap = z and data = hoje and status in ('aguardando','chamado');
  if novo is not null then return novo::text; end if;
  insert into fila (nome, zap, pessoas, origem) values (left(trim(p_nome),80), z, p_pessoas, case when p_origem = 'portao' then 'portao' else 'site' end) returning id into novo;
  return novo::text;
end $$;

-- "frente" conta só quem disputa o mesmo tamanho de mesa
create or replace function minha_fila(p_id uuid)
returns json language plpgsql security definer set search_path = public as $$
declare f fila; de int; ate int;
begin
  select * into f from fila where id = p_id;
  if f.id is null or f.data <> (now() at time zone 'America/Sao_Paulo')::date then return null; end if;
  select a, b into de, ate from (values (1,2,1,2),(3,4,1,4),(5,6,5,6),(7,8,7,8),(9,40,9,40)) t(x,y,a,b) where f.pessoas between x and y;
  return json_build_object('nome', f.nome, 'pessoas', f.pessoas, 'status', f.status, 'chamado_em', f.chamado_em,
    'mesas', case when f.status = 'chamado' then f.mesas else '{}'::int[] end,
    'frente', (select count(*) from fila where data = f.data and status = 'aguardando' and criado_em < f.criado_em and pessoas between de and ate));
end $$;

create or replace function sair_fila(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update fila set status = 'desistiu', mesas = '{}' where id = p_id and status in ('aguardando','chamado');
$$;

create or replace function fila_tamanho()
returns json language sql security definer set search_path = public as $$
  select json_build_object('aberta', fila_ok(),
    'grupos', (select count(*) from fila where data = (now() at time zone 'America/Sao_Paulo')::date and status = 'aguardando'));
$$;

-- Equipe chama o grupo para a mesa. A trava impede dois celulares de darem a mesma mesa.
create or replace function chamar_fila(p_id uuid, p_mesas int[])
returns text language plpgsql security definer set search_path = public as $$
declare f fila; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not e_equipe() then return 'equipe'; end if;
  if coalesce(cardinality(p_mesas),0) = 0 then return 'mesa'; end if;
  perform pg_advisory_xact_lock(hashtext('fila_mesa'||hoje::text));
  select * into f from fila where id = p_id for update;
  if f.id is null or f.data <> hoje or f.status <> 'aguardando' then return 'grupo'; end if;
  if (select count(*) from mesas where numero = any(p_mesas)) <> (select count(distinct x) from unnest(p_mesas) x) then return 'mesa'; end if;
  if exists (select 1 from fila where data = hoje and id <> p_id and status in ('aguardando','chamado') and mesas && p_mesas) then return 'mesa_ocupada'; end if;
  insert into mesa_livre (numero, data) select distinct x, hoje from unnest(p_mesas) x on conflict do nothing;
  update fila set status = 'chamado', chamado_em = now(), mesas = p_mesas where id = p_id;
  return 'ok';
end $$;

-- sentou: a mesa deixa de estar livre | voltar: continua na fila no mesmo lugar | desistiu: sai e solta a mesa
create or replace function fila_mover(p_id uuid, p_para text)
returns text language plpgsql security definer set search_path = public as $$
declare f fila;
begin
  if not e_equipe() then return 'equipe'; end if;
  select * into f from fila where id = p_id for update;
  if f.id is null or f.status not in ('aguardando','chamado') then return 'grupo'; end if;
  if p_para = 'sentou' then
    delete from mesa_livre where data = f.data and numero = any(f.mesas);
    update fila set status = 'sentou', sentou_em = now() where id = p_id;
  elsif p_para = 'voltar' then update fila set status = 'aguardando', chamado_em = null, mesas = '{}' where id = p_id;
  elsif p_para = 'desistiu' then update fila set status = 'desistiu', mesas = '{}' where id = p_id;
  else return 'acao'; end if;
  return 'ok';
end $$;

revoke all on function fila_ok(), entrar_fila(text,text,int,text), minha_fila(uuid), sair_fila(uuid), fila_tamanho(), chamar_fila(uuid,int[]), fila_mover(uuid,text) from public;
grant execute on function entrar_fila(text,text,int,text), minha_fila(uuid), sair_fila(uuid), fila_tamanho() to anon, authenticated;
revoke all on function chamar_fila(uuid,int[]), fila_mover(uuid,text), fila_ok() from anon;
grant execute on function chamar_fila(uuid,int[]), fila_mover(uuid,text) to authenticated;
select 'Fila do portão pronta' as resultado;
