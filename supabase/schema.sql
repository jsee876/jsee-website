-- Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'New Member', title text default '', parish text default '', specialty text default '',
  organization text default '', email text default '', phone text default '', certification text default '', cert_id text default '', certified_date date, cem_since date, bio text default '',
  photo_path text default '', display_order integer default 999, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

alter table public.members enable row level security;

drop policy if exists "Public can read members" on public.members;
create policy "Public can read members" on public.members for select using (true);

drop policy if exists "Authenticated users can insert members" on public.members;
create policy "Authenticated users can insert members" on public.members for insert to authenticated with check (true);

drop policy if exists "Authenticated users can update members" on public.members;
create policy "Authenticated users can update members" on public.members for update to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can delete members" on public.members;
create policy "Authenticated users can delete members" on public.members for delete to authenticated using (true);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists set_members_updated_at on public.members;
create trigger set_members_updated_at before update on public.members for each row execute function public.set_updated_at();

insert into public.members (name,title,parish,specialty,organization,email,phone,certification,cert_id,certified_date,cem_since,bio,display_order)
select 'Energy Manager ' || i, 'Certified Energy Manager',
(array['Kingston','St. Andrew','St. Catherine','Clarendon','Manchester','St. James','St. Ann','St. Mary','Portland','St. Thomas','St. Elizabeth','Westmoreland','Hanover','Trelawny'])[((i - 1) % 14) + 1],
(array['Renewable Energy','Energy Auditing','Solar Systems','Industrial Efficiency','HVAC Optimization','Sustainability'])[((i - 1) % 6) + 1],
'JSEE Member Organization ' || i,
'member' || i || '@example.com',
'+1 (876) 000-0000',
'CEM',
'',
null,
null,
'Experienced energy professional supporting energy efficiency, sustainability, and renewable energy initiatives across Jamaica.',
i
from generate_series(1, 200) as i
where not exists (select 1 from public.members);

insert into storage.buckets (id, name, public) values ('member-photos','member-photos',true)
on conflict (id) do update set public = true;

drop policy if exists "Public can read member photos" on storage.objects;
create policy "Public can read member photos" on storage.objects for select using (bucket_id = 'member-photos');

drop policy if exists "Authenticated users can upload member photos" on storage.objects;
create policy "Authenticated users can upload member photos" on storage.objects for insert to authenticated with check (bucket_id = 'member-photos');

drop policy if exists "Authenticated users can update member photos" on storage.objects;
create policy "Authenticated users can update member photos" on storage.objects for update to authenticated using (bucket_id = 'member-photos') with check (bucket_id = 'member-photos');

drop policy if exists "Authenticated users can delete member photos" on storage.objects;
create policy "Authenticated users can delete member photos" on storage.objects for delete to authenticated using (bucket_id = 'member-photos');
