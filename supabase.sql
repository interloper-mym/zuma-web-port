-- Zuma leaderboards. Paste all of this in Supabase > SQL Editor, then press Run. Safe to run again.
create table if not exists public.zuma_players (
  id text primary key check (id ~ '^[0-9a-f]{12}$'),
  secret_hash bytea not null,
  name text not null check (name ~ '^[A-Za-z0-9 _-]{1,15}$'),
  created_at timestamptz not null default now()
);
-- board 1 = Adventure (a = score, b = stage * 2^32 + level), board 2 = Gauntlet (a = total rank, b = total score)
create table if not exists public.zuma_scores (
  board smallint not null check (board in (1, 2)),
  player_id text not null references public.zuma_players(id) on delete cascade,
  a bigint not null check (a between 0 and 9999999999),
  b bigint not null check (b between 0 and 99999999999),
  updated_at timestamptz not null default now(),
  primary key (board, player_id)
);
create index if not exists zuma_scores_order on public.zuma_scores (board, a desc, b desc, updated_at, player_id);

-- Nobody may touch the tables directly. Only the functions below can.
alter table public.zuma_players enable row level security;
alter table public.zuma_scores enable row level security;
revoke all on public.zuma_players, public.zuma_scores from public, anon, authenticated;

create or replace function public.zuma_submit(p_id text, p_secret text, p_name text, p_board int, p_a bigint, p_b bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare h bytea;
begin
  if p_secret is null or p_secret !~ '^[0-9a-f]{32}$' then raise exception 'bad secret'; end if;
  h := sha256(convert_to(p_secret, 'UTF8'));
  insert into public.zuma_players as p (id, secret_hash, name) values (p_id, h, p_name)
    on conflict (id) do update set name = excluded.name where p.secret_hash = excluded.secret_hash;
  if not found then raise exception 'wrong secret'; end if;
  insert into public.zuma_scores as s (board, player_id, a, b) values (p_board, p_id, p_a, p_b)
    on conflict (board, player_id) do update set
      a = greatest(s.a, excluded.a),
      b = case when s.board = 2 then greatest(s.b, excluded.b) else excluded.b end,
      updated_at = now()
    where excluded.a > s.a or (excluded.b > s.b and (s.board = 2 or excluded.a = s.a));
end $$;

create or replace function public.zuma_rename(p_id text, p_secret text, p_name text)
returns void language sql security definer set search_path = '' as $$
  update public.zuma_players set name = p_name
  where id = p_id and secret_hash = sha256(convert_to(p_secret, 'UTF8'));
$$;

-- one page of a board: from a place (p_start) or around a player (p_around)
create or replace function public.zuma_board(p_board int, p_start int, p_count int, p_around text)
returns json language sql stable security definer set search_path = '' as $$
  with r as (
    select row_number() over (order by s.a desc, s.b desc, s.updated_at, s.player_id) as rank, s.player_id as id, p.name, s.a, s.b
    from public.zuma_scores s join public.zuma_players p on p.id = s.player_id where s.board = p_board
  ), n as (select least(greatest(coalesce(p_count, 20), 1), 100) as c),
  f as (select case when p_around is null then greatest(coalesce(p_start, 1), 1)
    else (select greatest(r.rank - n.c / 2, 1) from r, n where r.id = p_around) end as s)
  select json_build_object('total', (select count(*) from r), 'rows',
    coalesce((select json_agg(r order by r.rank) from r, n, f where r.rank >= f.s and r.rank < f.s + n.c), '[]'::json));
$$;

create or replace function public.zuma_players_on(p_board int, p_ids text[])
returns json language sql stable security definer set search_path = '' as $$
  with r as (
    select row_number() over (order by s.a desc, s.b desc, s.updated_at, s.player_id) as rank, s.player_id as id, p.name, s.a, s.b
    from public.zuma_scores s join public.zuma_players p on p.id = s.player_id where s.board = p_board
  )
  select json_build_object('total', (select count(*) from r), 'rows',
    coalesce((select json_agg(r order by r.rank) from r where r.id = any (p_ids[1:101])), '[]'::json));
$$;

revoke execute on function public.zuma_submit(text, text, text, int, bigint, bigint), public.zuma_rename(text, text, text),
  public.zuma_board(int, int, int, text), public.zuma_players_on(int, text[]) from public;
grant execute on function public.zuma_submit(text, text, text, int, bigint, bigint), public.zuma_rename(text, text, text),
  public.zuma_board(int, int, int, text), public.zuma_players_on(int, text[]) to anon, authenticated;
notify pgrst, 'reload schema';
