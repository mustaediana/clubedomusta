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
