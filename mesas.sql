create table if not exists mesas (numero int primary key, lugares int not null default 4 check (lugares between 1 and 12), reserva boolean not null default true);
insert into mesas (numero) select g from generate_series(1,43) g on conflict (numero) do nothing;
update mesas set lugares = 2 where numero in (13,16,19,22,25,28);
alter table mesas enable row level security;
drop policy if exists le_mesas on mesas; create policy le_mesas on mesas for select using (true);
drop policy if exists eq_mesas on mesas; create policy eq_mesas on mesas for all to authenticated using (e_equipe()) with check (e_equipe());
grant select on mesas to anon, authenticated;
grant insert, update, delete on mesas to authenticated;
alter table reservas add column if not exists mesas int[] not null default '{}';
create or replace function mesas_ocupadas(p_data date) returns setof int language sql stable security definer set search_path = public as $$
  select distinct unnest(mesas) from reservas where data = p_data and status <> 'cancelada'
$$;
grant execute on function mesas_ocupadas(date) to anon, authenticated;
drop function if exists reservar(text, text, date, time, int, text);
create or replace function reservar(p_nome text, p_zap text, p_data date, p_hora time, p_pessoas int, p_obs text, p_mesas int[] default '{}')
returns text language plpgsql security definer set search_path = public as $$
declare c config; usado int; lim int; z text := regexp_replace(coalesce(p_zap,''), '\D', '', 'g');
  agora timestamp := now() at time zone 'America/Sao_Paulo'; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  ms int[] := coalesce(p_mesas, '{}'); cap int;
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
  if cardinality(ms) > 10 then return 'mesa'; end if;
  perform pg_advisory_xact_lock(hashtext('reserva'||p_data::text));
  lim := floor(c.lugares_salao * c.pct_reserva / 100.0);
  select coalesce(sum(pessoas),0) into usado from reservas where data = p_data and status <> 'cancelada';
  if usado + p_pessoas > lim then return 'lotado'; end if;
  if cardinality(ms) > 0 then
    if (select count(*) from mesas where numero = any(ms) and reserva) <> cardinality(ms) then return 'mesa'; end if;
    if exists (select 1 from reservas where data = p_data and status <> 'cancelada' and mesas && ms) then return 'mesa_ocupada'; end if;
    select sum(lugares) into cap from mesas where numero = any(ms);
    if cap < p_pessoas then return 'mesa_lugares'; end if;
  end if;
  insert into reservas (nome, zap, data, hora, pessoas, obs, mesas) values (left(trim(p_nome),80), z, p_data, p_hora, p_pessoas, left(coalesce(p_obs,''),300), ms);
  return 'ok';
end $$;
grant execute on function reservar(text, text, date, time, int, text, int[]) to anon, authenticated;
insert into dias_especiais (data, aberto, aviso) values ('2026-12-25', false, 'Natal') on conflict (data) do update set aberto = excluded.aberto, aviso = excluded.aviso;
create temp table if not exists teste_trava (r text);
do $$ declare d date := (now() at time zone 'America/Sao_Paulo')::date + 1; a text; b text; begin
  while not dia_aberto(d) loop d := d + 1; end loop;
  begin
    a := reservar('Teste Trava', '27999990000', d, '18:00', 2, '', array[43]);
    b := reservar('Teste Trava Dois', '27999990001', d, '18:00', 2, '', array[43]);
    raise exception 'desfaz';
  exception when raise_exception then null;
  end;
  insert into teste_trava values ('Primeira reserva da mesa 43: ' || coalesce(a,'?') || ' / Segunda na mesma mesa: ' || coalesce(b,'?') || ' (nada foi gravado)');
end $$;
select r as resultado from teste_trava;
