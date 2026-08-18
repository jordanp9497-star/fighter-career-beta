create table if not exists public.career_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot between 1 and 2),
  save_version integer not null default 2,
  career_id text,
  fighter_name text not null,
  summary jsonb not null default '{}'::jsonb,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slot)
);

alter table public.career_saves enable row level security;

create policy "Players can read their career saves"
on public.career_saves for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Players can create their career saves"
on public.career_saves for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Players can update their career saves"
on public.career_saves for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Players can delete their career saves"
on public.career_saves for delete
to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.set_career_save_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_career_save_updated_at on public.career_saves;
create trigger set_career_save_updated_at
before update on public.career_saves
for each row execute function public.set_career_save_updated_at();
