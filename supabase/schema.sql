-- HQ dashboard storage. Paste into Supabase > SQL Editor > Run.
create table if not exists hq_state (
  key text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table hq_state enable row level security;
-- No policies on purpose: the table is invisible to the public API.
-- Access only via these functions, which need your secret key.

create or replace function hq_get(p_key text) returns jsonb
language sql security definer set search_path = public as $$
  select state from hq_state where key = p_key and length(p_key) >= 16;
$$;

create or replace function hq_set(p_key text, p_state jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if length(p_key) < 16 then raise exception 'key too short'; end if;
  insert into hq_state(key, state, updated_at) values (p_key, p_state, now())
  on conflict (key) do update set state = excluded.state, updated_at = now();
end $$;

grant execute on function hq_get(text) to anon;
grant execute on function hq_set(text, jsonb) to anon;
