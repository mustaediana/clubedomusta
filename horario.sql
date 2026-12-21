-- Horário do Musta: abre ter-sáb às 17h; reservas das 17h às 19h; domingo e segunda fechado
update config set hora_inicio = '17:00', hora_limite = '19:00' where id = 1;

create or replace function reservar(p_nome text, p_zap text, p_data date, p_hora time, p_pessoas int, p_obs text)
returns text language plpgsql security definer set search_path = public as $$
declare c config; usado int; lim int; z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g'); hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select * into c from config where id = 1;
  if c.lugares_salao is null then return 'fechado'; end if;
  if extract(dow from p_data) in (0,1) then return 'dia'; end if;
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
