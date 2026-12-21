-- Clube do Musta: cole tudo no Supabase > SQL Editor > Run

create table if not exists equipe (email text primary key);
create table if not exists membros (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  zap text unique not null,
  aniv text,               -- MM-DD
  endereco text,
  aceita_avisos boolean default true,
  origem text default 'site',
  criado_em timestamptz default now()
);
create table if not exists visitas (
  id bigserial primary key,
  membro uuid not null references membros(id) on delete cascade,
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  criado_em timestamptz default now(),
  unique (membro, data)
);
create table if not exists reservas (
  id bigserial primary key,
  nome text not null,
  zap text not null,
  data date not null,
  hora time not null,
  pessoas int not null check (pessoas between 1 and 40),
  obs text,
  status text not null default 'confirmada', -- confirmada | chegou | cancelada | nao_veio
  criado_em timestamptz default now()
);
create table if not exists config (
  id int primary key default 1 check (id = 1),
  lugares_salao int,                 -- A CONFIRMAR
  pct_reserva int not null default 60,
  hora_inicio time not null default '17:00',
  hora_limite time not null default '19:00',
  premio_cada int,
  premio text,
  cortesia_aniv text,
  zap_musta text
);
insert into config (id) values (1) on conflict do nothing;

alter table equipe enable row level security;
alter table membros enable row level security;
alter table visitas enable row level security;
alter table reservas enable row level security;
alter table config enable row level security;

create or replace function e_equipe() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from equipe where lower(email) = lower(auth.jwt() ->> 'email'))
$$;

drop policy if exists eq_membros on membros;   create policy eq_membros on membros for all to authenticated using (e_equipe()) with check (e_equipe());
drop policy if exists eq_visitas on visitas;   create policy eq_visitas on visitas for all to authenticated using (e_equipe()) with check (e_equipe());
drop policy if exists eq_reservas on reservas; create policy eq_reservas on reservas for all to authenticated using (e_equipe()) with check (e_equipe());
drop policy if exists eq_config on config;     create policy eq_config on config for update to authenticated using (e_equipe()) with check (e_equipe());
drop policy if exists le_config on config;     create policy le_config on config for select using (true);
drop policy if exists eq_equipe on equipe;     create policy eq_equipe on equipe for select to authenticated using (e_equipe());

-- Cliente entra no clube (site)
create or replace function entrar_clube(p_nome text, p_zap text, p_dia int, p_mes int, p_aceita boolean)
returns text language plpgsql security definer set search_path = public as $$
declare z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g');
begin
  if length(trim(coalesce(p_nome,''))) < 2 then return 'nome'; end if;
  if length(z) not in (10,11) then return 'zap'; end if;
  if p_dia not between 1 and 31 or p_mes not between 1 and 12 then return 'aniv'; end if;
  if not coalesce(p_aceita,false) then return 'aceite'; end if;
  if exists (select 1 from membros where zap = z) then return 'ja'; end if;
  insert into membros (nome, zap, aniv, aceita_avisos, origem)
  values (left(trim(p_nome),80), z, lpad(p_mes::text,2,'0')||'-'||lpad(p_dia::text,2,'0'), true, 'site');
  return 'ok';
end $$;

-- Cliente vê as próprias visitas (WhatsApp + dia/mês do aniversário)
create or replace function minhas_visitas(p_zap text, p_dia int, p_mes int)
returns json language plpgsql security definer set search_path = public as $$
declare z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g'); m membros; c config; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select * into m from membros where zap = z and aniv = lpad(p_mes::text,2,'0')||'-'||lpad(p_dia::text,2,'0');
  if m.id is null then return null; end if;
  select * into c from config where id = 1;
  return json_build_object(
    'nome', split_part(m.nome,' ',1),
    'total', (select count(*) from visitas where membro = m.id),
    'mes', (select count(*) from visitas where membro = m.id and date_trunc('month', data) = date_trunc('month', hoje)),
    'premio_cada', c.premio_cada, 'premio', c.premio);
end $$;

-- Vagas de reserva num dia (em pessoas)
create or replace function vagas(p_data date)
returns json language plpgsql security definer set search_path = public as $$
declare c config; usado int; lim int;
begin
  select * into c from config where id = 1;
  if c.lugares_salao is null then return json_build_object('aberto', false); end if;
  lim := floor(c.lugares_salao * c.pct_reserva / 100.0);
  select coalesce(sum(pessoas),0) into usado from reservas where data = p_data and status <> 'cancelada';
  return json_build_object('aberto', true, 'livres', greatest(lim - usado, 0), 'inicio', c.hora_inicio, 'limite', c.hora_limite);
end $$;

-- Cliente faz reserva
create or replace function reservar(p_nome text, p_zap text, p_data date, p_hora time, p_pessoas int, p_obs text)
returns text language plpgsql security definer set search_path = public as $$
declare c config; usado int; lim int; z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g'); hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select * into c from config where id = 1;
  if c.lugares_salao is null then return 'fechado'; end if;
  if length(trim(coalesce(p_nome,''))) < 2 then return 'nome'; end if;
  if length(z) not in (10,11) then return 'zap'; end if;
  if p_data < hoje or p_data > hoje + 60 then return 'data'; end if;
  if p_hora < c.hora_inicio or p_hora > c.hora_limite then return 'hora'; end if;
  if p_pessoas not between 1 and 40 then return 'pessoas'; end if;
  perform pg_advisory_xact_lock(hashtext('reserva'||p_data::text));
  lim := floor(c.lugares_salao * c.pct_reserva / 100.0);
  select coalesce(sum(pessoas),0) into usado from reservas where data = p_data and status <> 'cancelada';
  if usado + p_pessoas > lim then return 'lotado'; end if;
  insert into reservas (nome, zap, data, hora, pessoas, obs) values (left(trim(p_nome),80), z, p_data, p_hora, p_pessoas, left(coalesce(p_obs,''),300));
  return 'ok';
end $$;

revoke all on function entrar_clube, minhas_visitas, vagas, reservar from public;
grant execute on function entrar_clube, minhas_visitas, vagas, reservar to anon, authenticated;
grant execute on function e_equipe to authenticated;

-- Quem é da equipe (troque pelo e-mail de quem vai usar o painel)
-- insert into equipe (email) values ('email-da-equipe@exemplo.com');

-- Permissões das tabelas (projetos novos do Supabase não dão sozinhos)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on membros, visitas, reservas to authenticated;
grant select on equipe to authenticated;
grant select on config to anon, authenticated;
grant update on config to authenticated;
grant usage, select on all sequences in schema public to authenticated;
-- Lista de espera do Musta: cole no Supabase > SQL Editor > Run
alter table config add column if not exists fila_aberta boolean not null default false;

create table if not exists fila (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  zap text not null,
  pessoas int not null check (pessoas between 1 and 40),
  status text not null default 'aguardando', -- aguardando | chamado | sentou | desistiu
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  criado_em timestamptz default now(),
  chamado_em timestamptz
);
alter table fila enable row level security;
drop policy if exists eq_fila on fila;
create policy eq_fila on fila for all to authenticated using (e_equipe()) with check (e_equipe());
grant select, insert, update, delete on fila to authenticated;

create or replace function entrar_fila(p_nome text, p_zap text, p_pessoas int)
returns text language plpgsql security definer set search_path = public as $$
declare z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g'); novo uuid; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not (select fila_aberta from config where id = 1) then return 'fechada'; end if;
  if length(trim(coalesce(p_nome,''))) < 2 then return 'nome'; end if;
  if length(z) not in (10,11) then return 'zap'; end if;
  if p_pessoas not between 1 and 40 then return 'pessoas'; end if;
  select id into novo from fila where zap = z and data = hoje and status in ('aguardando','chamado');
  if novo is not null then return novo::text; end if;
  insert into fila (nome, zap, pessoas) values (left(trim(p_nome),80), z, p_pessoas) returning id into novo;
  return novo::text;
end $$;

create or replace function minha_fila(p_id uuid)
returns json language plpgsql security definer set search_path = public as $$
declare f fila;
begin
  select * into f from fila where id = p_id;
  if f.id is null then return null; end if;
  return json_build_object('nome', split_part(f.nome,' ',1), 'pessoas', f.pessoas, 'status', f.status,
    'frente', (select count(*) from fila where data = f.data and status = 'aguardando' and criado_em < f.criado_em));
end $$;

create or replace function sair_fila(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update fila set status = 'desistiu' where id = p_id and status in ('aguardando','chamado');
$$;

create or replace function fila_tamanho()
returns json language sql security definer set search_path = public as $$
  select json_build_object('aberta', (select fila_aberta from config where id = 1),
    'grupos', (select count(*) from fila where data = (now() at time zone 'America/Sao_Paulo')::date and status = 'aguardando'));
$$;

revoke all on function entrar_fila, minha_fila, sair_fila, fila_tamanho from public;
grant execute on function entrar_fila, minha_fila, sair_fila, fila_tamanho to anon, authenticated;

-- Reservas: o cliente vê as vagas de cada horário
create or replace function vagas(p_data date)
returns json language plpgsql security definer set search_path = public as $$
declare c config; usado int; lim int;
begin
  select * into c from config where id = 1;
  if c.lugares_salao is null then return json_build_object('aberto', false); end if;
  lim := floor(c.lugares_salao * c.pct_reserva / 100.0);
  select coalesce(sum(pessoas),0) into usado from reservas where data = p_data and status <> 'cancelada';
  return json_build_object('aberto', true, 'livres', greatest(lim - usado, 0), 'inicio', c.hora_inicio, 'limite', c.hora_limite);
end $$;
-- Horário do Musta: abre ter-sáb às 17h; reservas para 17h-19h; domingo e segunda fechado.
-- (rode o arquivo inteiro; pode rodar de novo sem problema)
-- Reserva para o mesmo dia só até as 16h (a equipe chega, confere, faz as plaquinhas e confirma com o cliente).
alter table config add column if not exists prazo_mesmo_dia time not null default '16:00';
alter table reservas add column if not exists avisado boolean not null default false;
alter table reservas add column if not exists cliente_confirmou boolean not null default false;
update config set hora_inicio = '17:00', hora_limite = '19:00', prazo_mesmo_dia = '16:00' where id = 1;

-- Dias especiais (feriados e dias extras). aberto=true abre num dia normalmente fechado; false fecha.
create table if not exists dias_especiais (data date primary key, aberto boolean not null, aviso text);
alter table dias_especiais enable row level security;
drop policy if exists le_dias on dias_especiais; create policy le_dias on dias_especiais for select using (true);
drop policy if exists eq_dias on dias_especiais; create policy eq_dias on dias_especiais for all to authenticated using (e_equipe()) with check (e_equipe());
grant select on dias_especiais to anon, authenticated;
grant insert, update, delete on dias_especiais to authenticated;
insert into dias_especiais (data, aberto, aviso) values
 ('2026-12-24', false, 'Véspera de Natal'),
 ('2026-12-27', true,  'Domingo especial de fim de ano'),
 ('2026-12-28', true,  'Segunda especial de fim de ano'),
 ('2026-12-31', false, 'Véspera de Ano Novo'),
 ('2027-01-01', false, 'Ano Novo'),
 ('2027-01-02', false, 'Folga de fim de ano')
on conflict (data) do update set aberto = excluded.aberto, aviso = excluded.aviso;

create or replace function dia_aberto(p_data date) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select aberto from dias_especiais where data = p_data), extract(dow from p_data) not in (0,1))
$$;

create or replace function reservar(p_nome text, p_zap text, p_data date, p_hora time, p_pessoas int, p_obs text)
returns text language plpgsql security definer set search_path = public as $$
declare c config; usado int; lim int; z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g');
  agora timestamp := now() at time zone 'America/Sao_Paulo'; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select * into c from config where id = 1;
  if c.lugares_salao is null then return 'fechado'; end if;
  if not dia_aberto(p_data) then return 'dia'; end if;
  if length(trim(coalesce(p_nome,''))) < 2 then return 'nome'; end if;
  if length(z) not in (10,11) then return 'zap'; end if;
  if p_data < hoje or p_data > hoje + 60 then return 'data'; end if;
  if p_data = hoje and agora::time >= c.prazo_mesmo_dia then return 'prazo'; end if;
  if p_hora < c.hora_inicio or p_hora > c.hora_limite then return 'hora'; end if;
  if p_pessoas not between 1 and 40 then return 'pessoas'; end if;
  perform pg_advisory_xact_lock(hashtext('reserva'||p_data::text));
  lim := floor(c.lugares_salao * c.pct_reserva / 100.0);
  select coalesce(sum(pessoas),0) into usado from reservas where data = p_data and status <> 'cancelada';
  if usado + p_pessoas > lim then return 'lotado'; end if;
  insert into reservas (nome, zap, data, hora, pessoas, obs) values (left(trim(p_nome),80), z, p_data, p_hora, p_pessoas, left(coalesce(p_obs,''),300));
  return 'ok';
end $$;
