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
