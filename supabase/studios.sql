-- Pottery Log: shared studios
-- A studio is a shared space: everyone who joins with its invite code sees and adds
-- glaze combinations and goals, and their photos go into the studio's own folder.
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.

-- ---------- tables ----------
create table if not exists public.studios (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  invite_code text not null unique,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.studio_members (
  studio_id uuid not null references public.studios on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  name text not null default '' check (char_length(name) <= 60),
  joined_at timestamptz not null default now(),
  primary key (studio_id, user_id)
);
create index if not exists studio_members_user on public.studio_members (user_id);

-- studio requests: a new studio waits until the app admin has checked its website / social link
alter table public.studios add column if not exists status text not null default 'approved';
alter table public.studios alter column status set default 'pending';
alter table public.studios drop constraint if exists studios_status_check;
alter table public.studios add constraint studios_status_check check (status in ('pending','approved','rejected'));
alter table public.studios add column if not exists link text not null default '' check (char_length(link) <= 300);
alter table public.studios add column if not exists city text not null default '' check (char_length(city) <= 80);
alter table public.studios add column if not exists note text not null default '' check (char_length(note) <= 500);
alter table public.studios add column if not exists review_note text not null default '' check (char_length(review_note) <= 300);
alter table public.studios add column if not exists reviewed_at timestamptz;
-- public library: the studio decides whether its combinations are shared, and whether its name shows
alter table public.studios add column if not exists share_public boolean not null default false;
alter table public.studios add column if not exists show_name boolean not null default true;

-- who may approve studios (add yourself at the bottom of this file)
create table if not exists public.app_admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.app_admins enable row level security;
create or replace function public.is_app_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_admins where user_id = auth.uid())
$$;

-- one row per glaze combination or goal; the fields themselves live in "data"
create table if not exists public.studio_items (
  id text primary key,
  studio_id uuid not null references public.studios on delete cascade,
  kind text not null,
  data jsonb not null,
  created_by uuid default auth.uid() references auth.users on delete set null,
  updated_by uuid default auth.uid() references auth.users on delete set null,
  updated_at timestamptz not null default now()
);
create index if not exists studio_items_studio on public.studio_items (studio_id, kind);
-- glaze and underglaze library, combinations, goals, one house-rules page, one home page
-- (welcome text, links, clay prices) and a technique gallery per studio
alter table public.studio_items drop constraint if exists studio_items_kind_check;
alter table public.studio_items add constraint studio_items_kind_check
  check (kind in ('glaze','underglaze','combo','goal','policy','home','gallery'));

-- ---------- who is in which studio ----------
create or replace function public.is_studio_member(sid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from studio_members where studio_id = sid and user_id = auth.uid())
$$;
create or replace function public.is_studio_owner(sid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from studio_members where studio_id = sid and user_id = auth.uid() and role = 'owner')
$$;
-- same check for storage paths ("<studio id>/<file>"), safe for folder names that aren't ids
create or replace function public.is_studio_member_path(folder text)
returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  return public.is_studio_member(folder::uuid);
exception when others then
  return false;
end $$;

-- ---------- row level security ----------
alter table public.studios enable row level security;
alter table public.studio_members enable row level security;
alter table public.studio_items enable row level security;

drop policy if exists "members see studio" on public.studios;
create policy "members see studio" on public.studios for select to authenticated
  using (public.is_studio_member(id));
drop policy if exists "owner renames studio" on public.studios;
create policy "owner renames studio" on public.studios for update to authenticated
  using (public.is_studio_owner(id)) with check (public.is_studio_owner(id));
-- creating and joining go through the functions below, never straight inserts

drop policy if exists "members see members" on public.studio_members;
create policy "members see members" on public.studio_members for select to authenticated
  using (public.is_studio_member(studio_id));
drop policy if exists "leave or remove" on public.studio_members;
create policy "leave or remove" on public.studio_members for delete to authenticated
  using (user_id = auth.uid() or public.is_studio_owner(studio_id));
drop policy if exists "change own name" on public.studio_members;
create policy "change own name" on public.studio_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- stop members making themselves owner through "change own name"
create or replace function public.studio_members_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.role is distinct from old.role and current_setting('pl.allow_role', true) is distinct from '1' then
    new.role := old.role;
  end if;
  new.studio_id := old.studio_id; new.user_id := old.user_id; new.joined_at := old.joined_at;
  return new;
end $$;
drop trigger if exists studio_members_guard on public.studio_members;
create trigger studio_members_guard before update on public.studio_members
  for each row execute function public.studio_members_guard();

drop policy if exists "members read items" on public.studio_items;
create policy "members read items" on public.studio_items for select to authenticated
  using (public.is_studio_member(studio_id));
-- home page, house rules and gallery are the owners' pages: members read them, only owners change them
drop policy if exists "members add items" on public.studio_items;
create policy "members add items" on public.studio_items for insert to authenticated
  with check (public.is_studio_member(studio_id) and created_by = auth.uid()
    and (kind not in ('home','policy','gallery') or public.is_studio_owner(studio_id)));
drop policy if exists "members edit items" on public.studio_items;
create policy "members edit items" on public.studio_items for update to authenticated
  using (public.is_studio_member(studio_id) and (kind not in ('home','policy','gallery') or public.is_studio_owner(studio_id)))
  with check (public.is_studio_member(studio_id) and (kind not in ('home','policy','gallery') or public.is_studio_owner(studio_id)));
drop policy if exists "author or owner deletes" on public.studio_items;
create policy "author or owner deletes" on public.studio_items for delete to authenticated
  using (public.is_studio_owner(studio_id)
    or (created_by = auth.uid() and kind not in ('home','policy','gallery')));

-- keep author and edit stamps honest
create or replace function public.studio_items_stamp()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    new.created_by := old.created_by; new.studio_id := old.studio_id; new.kind := old.kind;
  end if;
  if new.kind in ('policy','home','gallery') and not public.is_studio_owner(new.studio_id) then
    raise exception 'only studio owners can change this page';
  end if;
  new.updated_by := auth.uid(); new.updated_at := now();
  return new;
end $$;
drop trigger if exists studio_items_stamp on public.studio_items;
create trigger studio_items_stamp before insert or update on public.studio_items
  for each row execute function public.studio_items_stamp();

-- ---------- create, join, leave ----------
create or replace function public.new_invite_code()
returns text language plpgsql set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text;
begin
  loop
    c := '';
    for i in 1..8 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from studios where invite_code = c);
  end loop;
  return c;
end $$;

drop function if exists public.create_studio(text, text);
create or replace function public.create_studio(p_name text, p_member_name text, p_link text, p_city text, p_note text)
returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid; lk text := left(trim(coalesce(p_link, '')), 300);
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if char_length(trim(coalesce(p_name, ''))) = 0 then raise exception 'no name'; end if;
  if lk !~* '^(https?://)?[a-z0-9-]+(\.[a-z0-9-]+)+(/\S*)?$' and lk !~ '^@[A-Za-z0-9._]{2,}$' then raise exception 'bad link'; end if;
  if (select count(*) from studios where created_by = auth.uid()) >= 5 then raise exception 'too many studios'; end if;
  if (select count(*) from studios where created_by = auth.uid() and status = 'pending') >= 2 then raise exception 'too many requests'; end if;
  insert into studios (name, invite_code, created_by, status, link, city, note)
    values (left(trim(p_name), 80), public.new_invite_code(), auth.uid(), 'pending', lk, left(trim(coalesce(p_city, '')), 80), left(trim(coalesce(p_note, '')), 500)) returning id into sid;
  insert into studio_members (studio_id, user_id, role, name)
    values (sid, auth.uid(), 'owner', left(trim(coalesce(p_member_name, '')), 60));
  return sid;
end $$;

create or replace function public.join_studio(p_code text, p_member_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into sid from studios where invite_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if sid is null then raise exception 'bad code'; end if;
  if (select status from studios where id = sid) <> 'approved' then raise exception 'not approved'; end if;
  insert into studio_members (studio_id, user_id, role, name)
    values (sid, auth.uid(), 'member', left(trim(coalesce(p_member_name, '')), 60))
    on conflict (studio_id, user_id) do nothing;
  return sid;
end $$;

-- (reset_invite_code is defined further down, after the studio guard)

-- owner hands ownership to another member
create or replace function public.make_studio_owner(p_studio uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_studio_owner(p_studio) then raise exception 'not owner'; end if;
  perform set_config('pl.allow_role', '1', true);
  update studio_members set role = 'owner' where studio_id = p_studio and user_id = p_user;
end $$;

-- when someone leaves (or deletes their account) and no owner is left, the longest-standing
-- member becomes owner; when nobody is left, the studio and its records are removed
create or replace function public.studio_members_after_leave()
returns trigger language plpgsql security definer set search_path = public as $$
declare nxt uuid;
begin
  if exists (select 1 from studio_members where studio_id = old.studio_id and role = 'owner') then return null; end if;
  select user_id into nxt from studio_members where studio_id = old.studio_id order by joined_at limit 1;
  if nxt is null then
    delete from studios where id = old.studio_id;
  else
    perform set_config('pl.allow_role', '1', true);
    update studio_members set role = 'owner' where studio_id = old.studio_id and user_id = nxt;
  end if;
  return null;
end $$;
drop trigger if exists studio_members_after_leave on public.studio_members;
create trigger studio_members_after_leave after delete on public.studio_members
  for each row execute function public.studio_members_after_leave();

revoke execute on function public.new_invite_code() from public, anon, authenticated;
revoke execute on function public.create_studio(text, text, text, text, text) from public, anon;
revoke execute on function public.join_studio(text, text) from public, anon;
revoke execute on function public.make_studio_owner(uuid, uuid) from public, anon;
grant execute on function public.create_studio(text, text, text, text, text) to authenticated;
grant execute on function public.join_studio(text, text) to authenticated;
grant execute on function public.make_studio_owner(uuid, uuid) to authenticated;

-- ---------- photos: one private folder per studio ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-photos', 'studio-photos', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "studio members view photos" on storage.objects;
create policy "studio members view photos" on storage.objects for select to authenticated
  using (bucket_id = 'studio-photos' and public.is_studio_member_path((storage.foldername(name))[1]));
drop policy if exists "studio members add photos" on storage.objects;
create policy "studio members add photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'studio-photos' and public.is_studio_member_path((storage.foldername(name))[1]));
drop policy if exists "uploader or owner removes photos" on storage.objects;
create policy "uploader or owner removes photos" on storage.objects for delete to authenticated
  using (bucket_id = 'studio-photos' and (owner_id = auth.uid()::text
    or public.is_studio_owner(nullif(substring((storage.foldername(name))[1] from '^[0-9a-f-]{36}$'), '')::uuid)));

-- ---------- owners can't approve themselves ----------
-- owners may change the name, link, city, note and the sharing settings; status and review fields
-- change only through the functions below. A rejected studio that is edited goes back to pending.
create or replace function public.studios_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_setting('pl.review', true) is distinct from '1' then
    new.status := old.status; new.review_note := old.review_note; new.reviewed_at := old.reviewed_at;
    new.invite_code := case when current_setting('pl.recode', true) = '1' then new.invite_code else old.invite_code end;
    new.created_by := old.created_by; new.created_at := old.created_at;
    if old.status = 'rejected' and (new.link is distinct from old.link or new.note is distinct from old.note or new.name is distinct from old.name) then
      new.status := 'pending'; new.review_note := '';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists studios_guard on public.studios;
create trigger studios_guard before update on public.studios for each row execute function public.studios_guard();

create or replace function public.reset_invite_code(p_studio uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.is_studio_owner(p_studio) then raise exception 'not owner'; end if;
  c := public.new_invite_code();
  perform set_config('pl.recode', '1', true);
  update studios set invite_code = c where id = p_studio;
  return c;
end $$;
revoke execute on function public.reset_invite_code(uuid) from public, anon;
grant execute on function public.reset_invite_code(uuid) to authenticated;

-- ---------- the review list (app admins only) ----------
create or replace function public.admin_studio_requests(p_status text)
returns table (id uuid, name text, link text, city text, note text, status text, review_note text, created_at timestamptz, owner_email text, members int)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_app_admin() then raise exception 'not admin'; end if;
  return query
    select s.id, s.name, s.link, s.city, s.note, s.status, s.review_note, s.created_at, u.email::text,
           (select count(*)::int from public.studio_members m where m.studio_id = s.id)
    from public.studios s left join auth.users u on u.id = s.created_by
    where p_status is null or s.status = p_status
    order by s.created_at desc limit 200;
end $$;
create or replace function public.admin_review_studio(p_studio uuid, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_admin() then raise exception 'not admin'; end if;
  perform set_config('pl.review', '1', true);
  update studios set status = case when p_approve then 'approved' else 'rejected' end,
    review_note = left(coalesce(p_note, ''), 300), reviewed_at = now() where id = p_studio;
end $$;

-- ---------- the public library ----------
-- members of an approved studio can read the combinations (and their photos) of approved studios
-- that chose to share. Studios show by name, or by city / anonymously if they chose so.
create or replace function public.can_see_library()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from studio_members m join studios s on s.id = m.studio_id where m.user_id = auth.uid() and s.status = 'approved')
$$;
create or replace function public.studio_shares(sid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from studios where id = sid and status = 'approved' and share_public)
$$;
create or replace function public.studio_shares_path(folder text)
returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  return public.studio_shares(folder::uuid);
exception when others then
  return false;
end $$;
create or replace function public.library_items(p_query text, p_limit int)
returns table (id text, kind text, data jsonb, studio_label text, studio_link text, city text, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare q text := lower(trim(coalesce(p_query, '')));
begin
  if not public.can_see_library() then raise exception 'no library'; end if;
  return query
    select i.id, i.kind, i.data,
           case when s.show_name then s.name else '' end,
           case when s.show_name then s.link else '' end,
           s.city, i.updated_at
    from public.studio_items i join public.studios s on s.id = i.studio_id
    where s.status = 'approved' and s.share_public and i.kind in ('combo', 'glaze', 'underglaze')
      and not exists (select 1 from public.studio_members m where m.studio_id = s.id and m.user_id = auth.uid())
      and (q = '' or lower(i.data::text) like '%' || q || '%')
    order by i.updated_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 300);
end $$;
drop policy if exists "library members view shared photos" on storage.objects;
create policy "library members view shared photos" on storage.objects for select to authenticated
  using (bucket_id = 'studio-photos' and public.studio_shares_path((storage.foldername(name))[1]) and public.can_see_library());

revoke execute on function public.admin_studio_requests(text) from public, anon;
revoke execute on function public.admin_review_studio(uuid, boolean, text) from public, anon;
revoke execute on function public.library_items(text, int) from public, anon;
grant execute on function public.admin_studio_requests(text) to authenticated;
grant execute on function public.admin_review_studio(uuid, boolean, text) to authenticated;
grant execute on function public.library_items(text, int) to authenticated;
grant execute on function public.is_app_admin() to authenticated;

-- ---------- make yourself the admin who approves studios ----------
-- Put the email you log in to Pottery Log with between the quotes, then run this file.
insert into public.app_admins (user_id)
  select id from auth.users where lower(email) = lower('YOUR-LOGIN-EMAIL@example.com')
on conflict do nothing;

