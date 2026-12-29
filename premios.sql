-- Prêmios do Clube entregues: quem ganhou, o quê e em que dia. Pode rodar mais de uma vez.
create table if not exists premios (
  id bigserial primary key,
  membro uuid not null references membros(id) on delete cascade,
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  premio text,
  criado_em timestamptz not null default now()
);
create index if not exists premios_membro on premios (membro);
alter table premios enable row level security;
drop policy if exists eq_premios on premios;
create policy eq_premios on premios for select to authenticated using (e_equipe());
-- Só desfaz no mesmo dia.
drop policy if exists eq_premios_desfaz on premios;
create policy eq_premios_desfaz on premios for delete to authenticated
  using (e_equipe() and data = (now() at time zone 'America/Sao_Paulo')::date);
revoke all on premios from anon, authenticated;
grant select, delete on premios to authenticated;

-- Dá baixa no prêmio. A trava impede entregar o mesmo prêmio duas vezes.
create or replace function entregar_premio(p_membro uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c config; ganhos int; dados int;
begin
  if not e_equipe() then return 'equipe'; end if;
  perform 1 from membros where id = p_membro for update;
  if not found then return 'membro'; end if;
  select * into c from config where id = 1;
  if coalesce(c.premio_cada, 0) <= 0 then return 'sem_premio'; end if;
  select count(*) / c.premio_cada into ganhos from visitas where membro = p_membro;
  select count(*) into dados from premios where membro = p_membro;
  if dados >= ganhos then return 'sem_premio'; end if;
  insert into premios (membro, premio) values (p_membro, c.premio);
  return 'ok';
end $$;
revoke all on function entregar_premio(uuid) from public, anon;
grant execute on function entregar_premio(uuid) to authenticated;
notify pgrst, 'reload schema';
