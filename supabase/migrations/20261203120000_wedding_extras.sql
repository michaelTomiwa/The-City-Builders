-- Wedding pages, part two:
--   * every "yes" gets a guest pass with a code (and a QR on the page);
--     ushers who are signed in as admins check guests in from the pass.
--   * confirmed guests add and upvote songs for the DJ (3 songs each),
--   * confirmed guests record a short audio or video toast for the couple,
--   * anyone at the reception can shoot up to 15 "disposable camera" photos.
-- Guests never read the RSVP table directly: the functions below look a code up
-- and return only what that guest needs.

alter table public.wedding_rsvps add column if not exists code text unique check (code ~ '^[A-Z0-9]{8}$');
alter table public.wedding_rsvps add column if not exists table_no text check (char_length(table_no) <= 20);
alter table public.wedding_rsvps add column if not exists checked_in_at timestamptz;

drop policy if exists "guests send rsvps" on public.wedding_rsvps;
create policy "guests send rsvps" on public.wedding_rsvps
  for insert to anon, authenticated with check (table_no is null and checked_in_at is null);

/** One guest's pass, by the code on it. */
create or replace function public.wedding_pass(p_code text)
returns table (wedding text, name text, attending boolean, guests integer, events text[], table_no text, checked_in_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.wedding, r.name, r.attending, r.guests, r.events, r.table_no, r.checked_in_at, r.created_at
  from wedding_rsvps r where r.code = upper(trim(p_code)) limit 1;
$$;
grant execute on function public.wedding_pass(text) to anon, authenticated;

/** True when the code belongs to someone coming to this wedding (used by the storage policies). */
create or replace function public.wedding_guest_ok(p_wedding text, p_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from wedding_rsvps where wedding = p_wedding and code = upper(p_code) and attending);
$$;
grant execute on function public.wedding_guest_ok(text, text) to anon, authenticated;

/* ---------- Songs for the DJ ---------- */

create table if not exists public.wedding_songs (
  id uuid primary key default gen_random_uuid(),
  wedding text not null check (char_length(wedding) between 1 and 80),
  rsvp_id uuid references public.wedding_rsvps (id) on delete cascade,
  added_by text check (char_length(added_by) <= 60),
  title text not null check (char_length(title) between 1 and 200),
  artist text not null default '' check (char_length(artist) <= 200),
  artwork text check (artwork ~ '^https://'),
  preview text check (preview ~ '^https://'),
  link text check (link ~ '^https://'),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists wedding_songs_unique on public.wedding_songs (wedding, lower(title), lower(artist));

create table if not exists public.wedding_song_votes (
  song_id uuid not null references public.wedding_songs (id) on delete cascade,
  rsvp_id uuid not null references public.wedding_rsvps (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (song_id, rsvp_id)
);

alter table public.wedding_songs enable row level security;
alter table public.wedding_song_votes enable row level security;
create policy "admins manage songs" on public.wedding_songs for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage song votes" on public.wedding_song_votes for all using (public.is_admin()) with check (public.is_admin());

/** The queue, most-wanted first. "mine" is true for songs this guest has voted for. */
create or replace function public.wedding_song_queue(p_wedding text, p_code text default null)
returns table (id uuid, title text, artist text, artwork text, preview text, link text, added_by text, votes integer, mine boolean)
language sql stable security definer set search_path = public as $$
  with me as (select r.id from wedding_rsvps r where r.code = upper(coalesce(p_code, '')) and r.attending)
  select s.id, s.title, s.artist, s.artwork, s.preview, s.link, s.added_by,
         (select count(*) from wedding_song_votes v where v.song_id = s.id)::integer as votes,
         exists (select 1 from wedding_song_votes v join me on v.rsvp_id = me.id where v.song_id = s.id) as mine
  from wedding_songs s
  where s.wedding = p_wedding and not s.hidden
  order by votes desc, s.created_at asc
  limit 100;
$$;
grant execute on function public.wedding_song_queue(text, text) to anon, authenticated;

/** Adds a song (or, if it's already there, votes for it). Three new songs per guest. */
create or replace function public.wedding_add_song(p_code text, p_title text, p_artist text, p_artwork text default null, p_preview text default null, p_link text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  g wedding_rsvps;
  s uuid;
begin
  select * into g from wedding_rsvps where code = upper(trim(p_code)) and attending;
  if g.id is null then raise exception 'Reply yes to the invitation first, then add your songs.'; end if;
  select w.id into s from wedding_songs w
    where w.wedding = g.wedding and lower(w.title) = lower(trim(p_title)) and lower(w.artist) = lower(trim(coalesce(p_artist, '')));
  if s is null then
    if (select count(*) from wedding_songs where rsvp_id = g.id) >= 3 then
      raise exception 'You''ve added your 3 songs. Vote for other people''s instead.';
    end if;
    insert into wedding_songs (wedding, rsvp_id, added_by, title, artist, artwork, preview, link)
    values (g.wedding, g.id, left(split_part(g.name, ' ', 1), 60), left(trim(p_title), 200), left(trim(coalesce(p_artist, '')), 200),
            nullif(p_artwork, ''), nullif(p_preview, ''), nullif(p_link, ''))
    returning id into s;
  end if;
  insert into wedding_song_votes (song_id, rsvp_id) values (s, g.id) on conflict do nothing;
  return s;
end $$;
grant execute on function public.wedding_add_song(text, text, text, text, text, text) to anon, authenticated;

/** Votes for a song, or takes the vote back. Returns true if the guest now has a vote on it. */
create or replace function public.wedding_vote(p_code text, p_song uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  g wedding_rsvps;
begin
  select * into g from wedding_rsvps where code = upper(trim(p_code)) and attending;
  if g.id is null then raise exception 'Reply yes to the invitation first, then vote.'; end if;
  if not exists (select 1 from wedding_songs where id = p_song and wedding = g.wedding) then raise exception 'That song is not on this list.'; end if;
  if exists (select 1 from wedding_song_votes where song_id = p_song and rsvp_id = g.id) then
    delete from wedding_song_votes where song_id = p_song and rsvp_id = g.id;
    return false;
  end if;
  insert into wedding_song_votes (song_id, rsvp_id) values (p_song, g.id);
  return true;
end $$;
grant execute on function public.wedding_vote(text, uuid) to anon, authenticated;

/* ---------- Toasts (audio or video, for the couple only) ---------- */

create table if not exists public.wedding_toasts (
  id uuid primary key default gen_random_uuid(),
  wedding text not null,
  rsvp_id uuid references public.wedding_rsvps (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  path text not null unique,
  kind text not null check (kind in ('audio', 'video')),
  seconds integer check (seconds between 1 and 120),
  created_at timestamptz not null default now()
);
alter table public.wedding_toasts enable row level security;
create policy "admins manage toasts" on public.wedding_toasts for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.wedding_add_toast(p_code text, p_path text, p_kind text, p_seconds integer)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  g wedding_rsvps;
  t uuid;
begin
  select * into g from wedding_rsvps where code = upper(trim(p_code)) and attending;
  if g.id is null then raise exception 'Reply yes to the invitation first.'; end if;
  if p_path not like g.wedding || '/' || g.code || '/%' then raise exception 'That recording is not yours.'; end if;
  if (select count(*) from wedding_toasts where rsvp_id = g.id) >= 3 then raise exception 'You''ve sent 3 toasts already. Thank you!'; end if;
  insert into wedding_toasts (wedding, rsvp_id, name, path, kind, seconds) values (g.wedding, g.id, g.name, p_path, p_kind, p_seconds) returning id into t;
  return t;
end $$;
grant execute on function public.wedding_add_toast(text, text, text, integer) to anon, authenticated;

/* ---------- The disposable camera ---------- */

create table if not exists public.wedding_photos (
  id uuid primary key default gen_random_uuid(),
  wedding text not null check (char_length(wedding) between 1 and 80),
  device text not null check (device ~ '^[a-z0-9]{12,40}$'),
  name text check (char_length(name) <= 60),
  path text not null unique,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists wedding_photos_wedding_idx on public.wedding_photos (wedding, created_at desc);
alter table public.wedding_photos enable row level security;
create policy "guests add photos" on public.wedding_photos
  for insert to anon, authenticated with check (hidden = false and path like wedding || '/' || device || '/%');
create policy "everyone sees shown photos" on public.wedding_photos for select using (hidden = false);
create policy "admins manage photos" on public.wedding_photos for all using (public.is_admin()) with check (public.is_admin());

/** How many shots a phone has taken (or files it has uploaded) for a wedding. */
create or replace function public.wedding_shots(p_wedding text, p_device text)
returns integer language sql stable security definer set search_path = public, storage as $$
  select count(*)::integer from storage.objects o where o.bucket_id = 'wedding-pov' and o.name like p_wedding || '/' || p_device || '/%';
$$;
grant execute on function public.wedding_shots(text, text) to anon, authenticated;

create or replace function public.wedding_photo_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from wedding_photos where wedding = new.wedding and device = new.device) >= 15 then
    raise exception 'This camera is out of film.';
  end if;
  return new;
end $$;
drop trigger if exists wedding_photo_limit on public.wedding_photos;
create trigger wedding_photo_limit before insert on public.wedding_photos for each row execute function public.wedding_photo_limit();

/* ---------- Storage ---------- */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wedding-pov', 'wedding-pov', true, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wedding-toasts', 'wedding-toasts', false, 31457280, array['audio/webm', 'audio/mp4', 'audio/ogg', 'video/webm', 'video/mp4'])
on conflict (id) do nothing;

-- Photos go in <wedding>/<device>/<file>, 15 per phone.
create policy "guests upload pov photos" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'wedding-pov' and public.wedding_shots((storage.foldername(name))[1], (storage.foldername(name))[2]) < 15);
-- Toasts go in <wedding>/<pass code>/<file>, only for confirmed guests.
create policy "guests upload toasts" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'wedding-toasts' and public.wedding_guest_ok((storage.foldername(name))[1], (storage.foldername(name))[2]));
create policy "admins manage wedding files" on storage.objects
  for all to authenticated
  using (bucket_id in ('wedding-pov', 'wedding-toasts') and public.is_admin())
  with check (bucket_id in ('wedding-pov', 'wedding-toasts') and public.is_admin());
