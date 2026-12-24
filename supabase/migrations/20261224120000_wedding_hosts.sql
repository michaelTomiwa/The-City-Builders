-- Guest list for the couple and their ushers, without a church login.
-- Each wedding gets a private host key. Whoever opens the host link with that
-- key (the couple, the ushers) can see every registration, the headcount, and
-- check passes in at the door. Parties can now be larger than ten.

alter table public.wedding_rsvps drop constraint if exists wedding_rsvps_guests_check;
alter table public.wedding_rsvps add constraint wedding_rsvps_guests_check check (guests between 0 and 500);

create table if not exists public.wedding_hosts (
  wedding text primary key check (char_length(wedding) between 1 and 80),
  key text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  created_at timestamptz not null default now()
);
alter table public.wedding_hosts enable row level security;
drop policy if exists "admins manage wedding hosts" on public.wedding_hosts;
create policy "admins manage wedding hosts" on public.wedding_hosts
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.wedding_hosts (wedding) values ('olalekan-and-christiana') on conflict do nothing;

create or replace function public.wedding_host_ok(p_wedding text, p_key text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_key is not null and char_length(p_key) >= 16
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

-- Marks a pass as used (or undoes it). A pass already used stays at its first time.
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
