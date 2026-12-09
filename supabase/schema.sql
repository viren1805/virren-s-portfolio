create extension if not exists pgcrypto;

create table if not exists public.profile (
  id integer primary key check (id = 1),
  full_name text not null default 'Viren Patidar',
  role text not null default 'Web Developer & CS Student',
  bio text not null default 'I am a web developer and computer science student who enjoys turning thoughtful ideas into useful digital experiences.',
  skills text[] not null default '{}',
  email text not null default '',
  github_url text not null default '',
  linkedin_url text not null default '',
  avatar_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  tags text[] not null default '{}',
  live_url text not null default '',
  source_url text not null default '',
  image_url text,
  featured boolean not null default false,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.profile enable row level security;
alter table public.projects enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Public can read profile" on public.profile;
create policy "Public can read profile"
  on public.profile for select
  using (true);

drop policy if exists "Admins can manage profile" on public.profile;
create policy "Admins can manage profile"
  on public.profile for all
  using (
    exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );

drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects for select
  using (is_published = true);

drop policy if exists "Admins can manage projects" on public.projects;
create policy "Admins can manage projects"
  on public.projects for all
  using (
    exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );

drop policy if exists "Admins can read their own access" on public.admin_users;
create policy "Admins can read their own access"
  on public.admin_users for select
  using (user_id = (select auth.uid()));

insert into public.profile (id)
values (1)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media"
  on storage.objects for select
  using (bucket_id = 'portfolio-media');

drop policy if exists "Admins can upload portfolio media" on storage.objects;
create policy "Admins can upload portfolio media"
  on storage.objects for insert
  with check (
    bucket_id = 'portfolio-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );

drop policy if exists "Admins can update portfolio media" on storage.objects;
create policy "Admins can update portfolio media"
  on storage.objects for update
  using (
    bucket_id = 'portfolio-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'portfolio-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );

drop policy if exists "Admins can delete portfolio media" on storage.objects;
create policy "Admins can delete portfolio media"
  on storage.objects for delete
  using (
    bucket_id = 'portfolio-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );
