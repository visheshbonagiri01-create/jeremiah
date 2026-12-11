-- Jeremiah notifications
create table if not exists hq_subs(endpoint text primary key, space text not null, who text not null, sub jsonb not null, created_at timestamptz default now());
create table if not exists hq_sent(key text primary key, at timestamptz default now());
alter table hq_subs enable row level security;
alter table hq_sent enable row level security;
create or replace function hq_sub(p_key text, p_who text, p_sub jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from hq_state where key = p_key) then raise exception 'unknown key'; end if;
  insert into hq_subs(endpoint, space, who, sub) values (p_sub->>'endpoint', p_key, p_who, p_sub)
  on conflict (endpoint) do update set space = excluded.space, who = excluded.who, sub = excluded.sub;
end $$;
grant execute on function hq_sub(text, text, jsonb) to anon;
