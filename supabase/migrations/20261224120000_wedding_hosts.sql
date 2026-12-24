-- Guest registration with a seat cap, and a private guest list for the couple
-- and their ushers (no church login needed).
--
-- * wedding_hosts holds each wedding's seat cap and a private host key.
-- * A trigger refuses any "yes" that would take the wedding past its cap. It
--   locks the wedding first, so two guests can't both take the last seats.
-- * wedding_seats() tells the page how many seats are left.
-- * The wedding_host_* functions need the host key, and let the couple and
--   ushers read the list, check passes in, set tables and cancel registrations.

alter table public.wedding_rsvps drop constraint if exists wedding_rsvps_guests_check;
alter table public.wedding_rsvps add constraint wedding_rsvps_guests_check check (guests between 0 and 75);

create table if not exists public.wedding_hosts (
  wedding text primary key check (char_length(wedding) between 1 and 80),
  key text not null unique default encode(extensions.gen_random_bytes(12), 'hex') check (char_length(key) >= 24),
  seats integer not null default 75 check (seats between 1 and 5000),
  created_at timestamptz not null default now()
);
alter table public.wedding_hosts enable row level security;
drop policy if exists "admins manage wedding hosts" on public.wedding_hosts;
create policy "admins manage wedding hosts" on public.wedding_hosts
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.wedding_hosts (wedding, seats) values ('olalekan-and-christiana', 75) on conflict do nothing;

/* ---------- The seat cap ---------- */

create or replace function public.wedding_seat_cap()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cap integer;
  taken integer;
begin
  if not new.attending or new.guests <= 0 then
    return new;
  end if;
  select seats into cap from wedding_hosts where wedding = new.wedding;
  if cap is null then
    return new; -- no cap set for this wedding
  end if;
  perform pg_advisory_xact_lock(hashtext('wedding-seats:' || new.wedding));
  select coalesce(sum(guests), 0) into taken
    from wedding_rsvps where wedding = new.wedding and attending and id <> new.id;
  if taken + new.guests > cap then
    raise exception 'seats_full:%', greatest(cap - taken, 0) using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists wedding_seat_cap on public.wedding_rsvps;
create trigger wedding_seat_cap before insert or update of guests, attending on public.wedding_rsvps
  for each row execute function public.wedding_seat_cap();

create or replace function public.wedding_seats(p_wedding text)
returns table (seats integer, taken integer, seats_left integer)
language sql stable security definer set search_path = public as $$
  select h.seats,
         coalesce(t.taken, 0)::integer,
         greatest(h.seats - coalesce(t.taken, 0), 0)::integer
  from wedding_hosts h
  left join (select sum(guests) as taken from wedding_rsvps where wedding = p_wedding and attending) t on true
  where h.wedding = p_wedding;
$$;
grant execute on function public.wedding_seats(text) to anon, authenticated;

/* ---------- The couple's and ushers' tools (need the host key) ---------- */

create or replace function public.wedding_host_ok(p_wedding text, p_key text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_key is not null and char_length(p_key) >= 24
    and exists (select 1 from wedding_hosts where wedding = p_wedding and key = p_key);
$$;
grant execute on function public.wedding_host_ok(text, text) to anon, authenticated;

create or replace function public.wedding_host_list(p_wedding text, p_key text)
returns table (
  code text, name text, phone text, attending boolean, guests integer, events text[],
  note text, table_no text, checked_in_at timestamptz, created_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.wedding_host_ok(p_wedding, p_key) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select r.code, r.name, r.phone, r.attending, r.guests, r.events, r.note, r.table_no, r.checked_in_at, r.created_at
    from wedding_rsvps r where r.wedding = p_wedding order by r.created_at desc;
end;
$$;
grant execute on function public.wedding_host_list(text, text) to anon, authenticated;

-- Marks a pass as used, or undoes it. A pass already used keeps its first time.
create or replace function public.wedding_host_checkin(p_wedding text, p_key text, p_code text, p_undo boolean default false)
returns timestamptz
language plpgsql volatile security definer set search_path = public as $$
declare t timestamptz;
begin
  if not public.wedding_host_ok(p_wedding, p_key) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_undo then
    update wedding_rsvps set checked_in_at = null where wedding = p_wedding and code = upper(p_code);
    return null;
  end if;
  update wedding_rsvps set checked_in_at = now()
    where wedding = p_wedding and code = upper(p_code) and attending and checked_in_at is null;
  select checked_in_at into t from wedding_rsvps where wedding = p_wedding and code = upper(p_code);
  return t;
end;
$$;
grant execute on function public.wedding_host_checkin(text, text, text, boolean) to anon, authenticated;

create or replace function public.wedding_host_table(p_wedding text, p_key text, p_code text, p_table text)
returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.wedding_host_ok(p_wedding, p_key) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update wedding_rsvps set table_no = nullif(left(trim(p_table), 20), '')
    where wedding = p_wedding and code = upper(p_code);
end;
$$;
grant execute on function public.wedding_host_table(text, text, text, text) to anon, authenticated;

-- Removes a registration (and its pass), which frees its seats.
create or replace function public.wedding_host_cancel(p_wedding text, p_key text, p_code text)
returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.wedding_host_ok(p_wedding, p_key) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from wedding_rsvps where wedding = p_wedding and code = upper(p_code);
end;
$$;
grant execute on function public.wedding_host_cancel(text, text, text) to anon, authenticated;
