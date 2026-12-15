create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user','mentor','admin')),
  onboarding_completed boolean not null default false,
  mentor_status text not null default 'none' check (mentor_status in ('none','pending','approved','rejected')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin');
$$;
create or replace function public.guard_profile_role() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then raise exception 'Only an administrator can change a profile role'; end if;
  return new;
end;
$$;
drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role before update on public.profiles for each row execute function public.guard_profile_role();
create or replace function public.create_profile_for_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name,avatar_url) values(new.id,nullif(new.raw_user_meta_data->>'full_name',''),nullif(new.raw_user_meta_data->>'avatar_url','')) on conflict(id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users for each row execute function public.create_profile_for_new_user();
insert into public.profiles(id,display_name,avatar_url)
select id,nullif(raw_user_meta_data->>'full_name',''),nullif(raw_user_meta_data->>'avatar_url','') from auth.users
on conflict(id) do nothing;

create table if not exists public.saved_grants (user_id uuid not null references public.profiles(id) on delete cascade,grant_id text not null,created_at timestamptz not null default now(),primary key(user_id,grant_id));
create table if not exists public.checklist (user_id uuid not null references public.profiles(id) on delete cascade,task_id text not null,completed boolean not null default false,updated_at timestamptz not null default now(),primary key(user_id,task_id));
create table if not exists public.eligibility_answers (user_id uuid primary key references public.profiles(id) on delete cascade,answers jsonb not null default '{}'::jsonb,updated_at timestamptz not null default now());
create table if not exists public.mentor_applications (
  id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null check(length(full_name) between 2 and 120),field text not null check(length(field) between 2 and 120),
  experience text not null check(length(experience) between 5 and 2000),languages text[] not null default '{}',
  bio text not null check(length(bio) between 10 and 1000),contact text check(contact is null or length(contact)<=240),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reviewed_by uuid references public.profiles(id),reviewed_at timestamptz,created_at timestamptz not null default now()
);
create unique index if not exists one_pending_mentor_application_per_user on public.mentor_applications(user_id) where status='pending';
create table if not exists public.mentor_directory (user_id uuid primary key references public.profiles(id) on delete cascade,full_name text not null,field text not null,experience text not null,languages text[] not null default '{}',bio text not null,approved_at timestamptz not null default now());
create table if not exists public.mentor_messages (id uuid primary key default gen_random_uuid(),student_id uuid not null references public.profiles(id) on delete cascade,mentor_id uuid not null references public.profiles(id) on delete cascade,message text not null check(length(message) between 1 and 2000),created_at timestamptz not null default now());

alter table public.profiles enable row level security;
alter table public.saved_grants enable row level security;
alter table public.checklist enable row level security;
alter table public.eligibility_answers enable row level security;
alter table public.mentor_applications enable row level security;
alter table public.mentor_directory enable row level security;
alter table public.mentor_messages enable row level security;
revoke all on public.profiles,public.saved_grants,public.checklist,public.eligibility_answers,public.mentor_applications,public.mentor_directory,public.mentor_messages from anon,authenticated;
create policy "profile owner or admin can read" on public.profiles for select to authenticated using(id=(select auth.uid()) or public.is_admin());
create policy "profile owner or admin can update safe fields" on public.profiles for update to authenticated using(id=(select auth.uid()) or public.is_admin()) with check(id=(select auth.uid()) or public.is_admin());
grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update(display_name,avatar_url,onboarding_completed) on public.profiles to authenticated;
create policy "own saved grants" on public.saved_grants for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy "own checklist" on public.checklist for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy "own eligibility answers" on public.eligibility_answers for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy "applicant or admin reads applications" on public.mentor_applications for select to authenticated using(user_id=(select auth.uid()) or public.is_admin());
create policy "eligible student submits application" on public.mentor_applications for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='user'));
create policy "approved mentor directory is public" on public.mentor_directory for select to anon,authenticated using(true);
create policy "admin manages mentor directory" on public.mentor_directory for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "student or recipient reads message" on public.mentor_messages for select to authenticated using(student_id=(select auth.uid()) or mentor_id=(select auth.uid()));
create policy "student sends to approved mentor" on public.mentor_messages for insert to authenticated with check(student_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='user') and exists(select 1 from public.mentor_directory d where d.user_id=mentor_id));

create or replace function public.submit_mentor_application(p_full_name text,p_field text,p_experience text,p_languages text[],p_bio text,p_contact text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='user') then raise exception 'Only student accounts may apply'; end if;
  insert into public.mentor_applications(user_id,full_name,field,experience,languages,bio,contact)
  values(auth.uid(),btrim(p_full_name),btrim(p_field),btrim(p_experience),coalesce(p_languages,'{}'),btrim(p_bio),nullif(btrim(p_contact),'')) returning id into new_id;
  update public.profiles set display_name=btrim(p_full_name),mentor_status='pending',onboarding_completed=true,updated_at=now() where id=auth.uid();
  return new_id;
end;
$$;
grant execute on function public.submit_mentor_application(text,text,text,text[],text,text) to authenticated;

create or replace function public.review_mentor_application(application_id uuid,decision text) returns void language plpgsql security definer set search_path = '' as $$
declare app public.mentor_applications%rowtype;
begin
  if not public.is_admin() then raise exception 'Administrator role required'; end if;
  if decision not in ('approved','rejected') then raise exception 'Invalid review decision'; end if;
  select * into app from public.mentor_applications where id=application_id for update;
  if not found or app.status<>'pending' then raise exception 'Application is no longer pending'; end if;
  update public.mentor_applications set status=decision,reviewed_by=auth.uid(),reviewed_at=now() where id=application_id;
  if decision='approved' then
    update public.profiles set role='mentor',mentor_status='approved',onboarding_completed=true,display_name=app.full_name,updated_at=now() where id=app.user_id;
    insert into public.mentor_directory(user_id,full_name,field,experience,languages,bio) values(app.user_id,app.full_name,app.field,app.experience,app.languages,app.bio)
    on conflict(user_id) do update set full_name=excluded.full_name,field=excluded.field,experience=excluded.experience,languages=excluded.languages,bio=excluded.bio,approved_at=now();
  else update public.profiles set mentor_status='rejected',onboarding_completed=true,updated_at=now() where id=app.user_id;
  end if;
end;
$$;
grant execute on function public.review_mentor_application(uuid,text) to authenticated;
grant select,insert,delete on public.saved_grants to authenticated;
grant select,insert,update,delete on public.checklist to authenticated;
grant select,insert,update on public.eligibility_answers to authenticated;
grant select on public.mentor_applications to authenticated;
grant select on public.mentor_directory to anon,authenticated;
grant insert,select on public.mentor_messages to authenticated;
-- Promote an administrator from the SQL editor using their auth.users UUID:
-- update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';
