update mesas set lugares = 6 where numero in (30,33,37,41);
update config set lugares_salao = 168 where id = 1;
create or replace function checa_mesas_reserva() returns trigger language plpgsql security definer set search_path = public as $$
declare cap int; peq int; n int;
begin
  if e_equipe() or new.mesas is null or cardinality(new.mesas) = 0 then return new; end if;
  select coalesce(sum(lugares),0), count(*) filter (where lugares <= 2) into cap, peq from mesas where numero = any(new.mesas);
  n := cardinality(new.mesas);
  if cap < new.pessoas or cap > new.pessoas + 1 then raise exception 'mesa_lugares'; end if;
  if n > 1 and peq > 0 and cap <> 6 then raise exception 'mesa_lugares'; end if;
  if peq > 1 then raise exception 'mesa_lugares'; end if;
  return new;
end $$;
drop trigger if exists trg_checa_mesas on reservas;
create trigger trg_checa_mesas before insert or update of mesas, pessoas on reservas for each row execute function checa_mesas_reserva();
select numero, lugares from mesas where lugares <> 4 order by numero;
