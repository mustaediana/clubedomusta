alter table visitas add column if not exists comanda text;
alter table visitas add column if not exists valor numeric(10,2);
alter table visitas add column if not exists pessoas int;
alter table config add column if not exists minimo_pessoa numeric(10,2) not null default 150;
alter table config add column if not exists box_visitas int not null default 6;

create or replace function checa_visita() returns trigger language plpgsql security definer set search_path = public as $$
declare minimo numeric;
begin
  select coalesce(minimo_pessoa, 150) into minimo from config where id = 1;
  if new.comanda is null or length(trim(new.comanda)) = 0 then raise exception 'comanda'; end if;
  if new.valor is null or new.pessoas is null or new.pessoas < 1 then raise exception 'valor'; end if;
  if new.valor / new.pessoas < minimo then raise exception 'minimo'; end if;
  return new;
end $$;

drop trigger if exists trg_checa_visita on visitas;
create trigger trg_checa_visita before insert on visitas for each row execute function checa_visita();
