-- Aviso "Você tem um prêmio para retirar hoje" no celular do cliente, quando ele está na fila do portão.
-- Só responde para quem está na fila de hoje E confirma o dia e o mês do aniversário. Cinco erros no dia travam o WhatsApp digitado.
-- Pode rodar mais de uma vez. Não muda nem apaga cliente, visita ou prêmio.
create table if not exists premio_erros (
  zap text not null, data date not null, n int not null default 0, primary key (zap, data));
alter table premio_erros enable row level security;
revoke all on premio_erros from anon, authenticated;

create or replace function meu_premio(p_id uuid, p_dia int, p_mes int)
returns json language plpgsql security definer set search_path = public as $$
declare z text; m membros; c config; hoje date := (now() at time zone 'America/Sao_Paulo')::date; ganhos int := 0; dados int;
begin
  select zap into z from fila where id = p_id and data = hoje and status in ('aguardando','chamado','sentou');
  if coalesce(z, '') = '' then return null; end if;
  perform pg_advisory_xact_lock(hashtext('premio'||z));
  if (select n from premio_erros where zap = z and data = hoje) >= 5 then return null; end if;
  select * into m from membros where zap = z and aniv = lpad(p_mes::text,2,'0')||'-'||lpad(p_dia::text,2,'0');
  if m.id is null then
    insert into premio_erros (zap, data, n) values (z, hoje, 1) on conflict (zap, data) do update set n = premio_erros.n + 1;
    return null;
  end if;
  select * into c from config where id = 1;
  if coalesce(c.premio_cada, 0) > 0 then
    select count(*) / c.premio_cada into ganhos from visitas where membro = m.id and data < hoje;
  end if;
  select count(*) into dados from premios where membro = m.id;
  return json_build_object('premio', case when ganhos > dados then coalesce(nullif(trim(c.premio), ''), 'Um presente da casa') end);
end $$;
revoke all on function meu_premio(uuid, int, int) from public;
grant execute on function meu_premio(uuid, int, int) to anon, authenticated;
notify pgrst, 'reload schema';
select 'Aviso de prêmio pronto' as resultado;
