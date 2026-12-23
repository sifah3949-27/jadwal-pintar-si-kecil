create type public.app_role as enum ('guru');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Whether a teacher account already exists (reveals only yes/no).
create or replace function public.guru_exists()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where role = 'guru')
$$;
revoke execute on function public.guru_exists() from public;
grant execute on function public.guru_exists() to anon, authenticated, service_role;

-- The first account ever created becomes the teacher.
create or replace function public.assign_first_guru()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('assign_first_guru'));
  if not exists (select 1 from public.user_roles where role = 'guru') then
    insert into public.user_roles (user_id, role) values (new.id, 'guru');
  end if;
  return new;
end;
$$;
revoke execute on function public.assign_first_guru() from public, anon, authenticated;

create trigger on_auth_user_created_assign_guru
  after insert on auth.users
  for each row execute function public.assign_first_guru();

create table public.class_settings (
  id boolean primary key default true check (id),
  class_name text not null default '',
  school_name text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.class_settings to anon, authenticated;
grant update on public.class_settings to authenticated;
grant all on public.class_settings to service_role;
alter table public.class_settings enable row level security;
create policy "Anyone can read class settings" on public.class_settings
  for select to anon, authenticated using (true);
create policy "Guru can update class settings" on public.class_settings
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'guru')))
  with check ((select public.has_role((select auth.uid()), 'guru')));

insert into public.class_settings (id, class_name, school_name) values (true, 'Kelas 3A', '');

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  day text not null check (day in ('senin','selasa','rabu','kamis','jumat','sabtu')),
  subject_id text not null,
  custom_name text not null default '',
  start_time text not null check (start_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  end_time text not null check (end_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index lessons_day_start_idx on public.lessons (day, start_time);
grant select on public.lessons to anon, authenticated;
grant insert, update, delete on public.lessons to authenticated;
grant all on public.lessons to service_role;
alter table public.lessons enable row level security;
create policy "Anyone can read lessons" on public.lessons
  for select to anon, authenticated using (true);
create policy "Guru can add lessons" on public.lessons
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'guru')));
create policy "Guru can update lessons" on public.lessons
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'guru')))
  with check ((select public.has_role((select auth.uid()), 'guru')));
create policy "Guru can delete lessons" on public.lessons
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'guru')));

insert into public.lessons (day, subject_id, start_time, end_time) values
  ('senin','upacara','07:00','07:35'),
  ('senin','matematika','07:35','08:45'),
  ('senin','istirahat','08:45','09:00'),
  ('senin','bindo','09:00','10:10'),
  ('senin','pancasila','10:10','11:20'),
  ('selasa','agama','07:00','08:10'),
  ('selasa','matematika','08:10','09:20'),
  ('selasa','istirahat','09:20','09:35'),
  ('selasa','ipas','09:35','10:45'),
  ('selasa','inggris','10:45','11:55'),
  ('rabu','pjok','07:00','08:10'),
  ('rabu','bindo','08:10','09:20'),
  ('rabu','istirahat','09:20','09:35'),
  ('rabu','matematika','09:35','10:45'),
  ('rabu','seni','10:45','11:55'),
  ('kamis','bindo','07:00','08:10'),
  ('kamis','ipas','08:10','09:20'),
  ('kamis','istirahat','09:20','09:35'),
  ('kamis','pancasila','09:35','10:45'),
  ('kamis','mulok','10:45','11:55'),
  ('jumat','agama','07:00','08:10'),
  ('jumat','matematika','08:10','09:20'),
  ('jumat','istirahat','09:20','09:35'),
  ('jumat','seni','09:35','10:45'),
  ('sabtu','pjok','07:00','08:10'),
  ('sabtu','inggris','08:10','09:20'),
  ('sabtu','istirahat','09:20','09:35'),
  ('sabtu','mulok','09:35','10:45');