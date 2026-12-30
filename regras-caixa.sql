-- Regras da Ediana (30/12/2026): uma visita por comanda no dia; o prêmio só vale na visita seguinte.
-- Pode rodar mais de uma vez. Não muda nem apaga visita que já existe.
create or replace function checa_visita() returns trigger language plpgsql security definer set search_path = public as $$
declare minimo numeric; c text;
begin
  select coalesce(minimo_pessoa, 150) into minimo from config where id = 1;
  if new.comanda is null or length(trim(new.comanda)) = 0 then raise exception 'comanda'; end if;
  if new.valor is null or new.pessoas is null or new.pessoas < 1 then raise exception 'valor'; end if;
  if new.valor / new.pessoas < minimo then raise exception 'minimo'; end if;
  c := ltrim(lower(trim(new.comanda)), '0'); -- 077 e 77 são a mesma comanda
  perform pg_advisory_xact_lock(hashtext('visita' || new.data::text));
  if exists (select 1 from visitas where data = new.data and membro <> new.membro and ltrim(lower(trim(comanda)), '0') = c) then
    raise exception 'usada';
  end if;
  return new;
end $$;

create or replace function entregar_premio(p_membro uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c config; ganhos int; dados int; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not e_equipe() then return 'equipe'; end if;
  perform 1 from membros where id = p_membro for update;
  if not found then return 'membro'; end if;
  select * into c from config where id = 1;
  if coalesce(c.premio_cada, 0) <= 0 then return 'sem_premio'; end if;
  select count(*) / c.premio_cada into ganhos from visitas where membro = p_membro and data < hoje;
  select count(*) into dados from premios where membro = p_membro;
  if dados >= ganhos then return 'sem_premio'; end if;
  insert into premios (membro, premio) values (p_membro, c.premio);
  return 'ok';
end $$;
revoke all on function entregar_premio(uuid) from public, anon;
grant execute on function entregar_premio(uuid) to authenticated;

select 'Regras do caixa prontas' as resultado;
