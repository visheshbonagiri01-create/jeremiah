-- Jeremiah Apple Pay auto-log.
-- The iPhone shortcut calls hq_tap with a write-only token; the app reads the rows with the main key.
create table if not exists hq_tap_tokens(token text primary key, space text not null, who text not null, unique(space, who));
create table if not exists hq_tap_log(id uuid primary key default gen_random_uuid(), space text not null, who text not null, amount numeric(10,2) not null, merchant text not null, day date not null, at timestamptz not null default now());
alter table hq_tap_tokens enable row level security;
alter table hq_tap_log enable row level security;

create or replace function hq_tap_token(p_key text, p_who text) returns text
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  if not exists(select 1 from hq_state where key = p_key) then raise exception 'unknown key'; end if;
  insert into hq_tap_tokens(token, space, who) values ('tap-' || replace(gen_random_uuid()::text, '-', ''), p_key, p_who)
  on conflict (space, who) do nothing;
  select token into r from hq_tap_tokens where space = p_key and who = p_who;
  return r;
end $$;

create or replace function hq_tap(token text, amount text, merchant text default '') returns text
language plpgsql security definer set search_path = public as $$
declare k hq_tap_tokens; a text; n numeric; m text;
begin
  select t.* into k from hq_tap_tokens t where t.token = trim(hq_tap.token);
  if not found then raise exception 'unknown token'; end if;
  a := regexp_replace(coalesce(hq_tap.amount, ''), '[^0-9.,]', '', 'g');
  if a ~ '[.,][0-9]{1,2}$' then
    a := regexp_replace(regexp_replace(a, '[.,]([0-9]{1,2})$', 'd\1'), '[.,]', '', 'g');
    a := replace(a, 'd', '.');
  else
    a := regexp_replace(a, '[.,]', '', 'g');
  end if;
  if a = '' or a !~ '^[0-9]*\.?[0-9]+$' or length(a) > 9 then raise exception 'bad amount'; end if;
  n := a::numeric;
  if n <= 0 then return 'skipped'; end if;
  m := left(coalesce(nullif(trim(hq_tap.merchant), ''), 'Apple Pay'), 80);
  -- iOS sometimes fires the same automation twice
  if exists(select 1 from hq_tap_log l where l.space = k.space and l.who = k.who and l.amount = n and l.merchant = m and l.at > now() - interval '20 seconds') then return 'duplicate'; end if;
  insert into hq_tap_log(space, who, amount, merchant, day) values (k.space, k.who, n, m, (now() at time zone 'Europe/Amsterdam')::date);
  return 'logged ' || n || ' ' || m;
end $$;

create or replace function hq_taps(p_key text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'who', who, 'amount', amount, 'merchant', merchant, 'date', day) order by at), '[]'::jsonb)
  from hq_tap_log where space = p_key and length(p_key) >= 16 and at > now() - interval '35 days';
$$;
grant execute on function hq_tap_token(text, text) to anon;
grant execute on function hq_tap(text, text, text) to anon;
grant execute on function hq_taps(text) to anon;
