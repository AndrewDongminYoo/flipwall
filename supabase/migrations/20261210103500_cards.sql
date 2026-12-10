-- Cards: one row per paper card (front and back photo).
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 40),
  tagline text check (char_length(tagline) <= 80),
  front_path text not null,
  back_path text not null,
  claps integer not null default 0
);

alter table public.cards enable row level security;

create policy "cards are public"
  on public.cards for select
  to anon, authenticated
  using (true);

create policy "anyone can add a card"
  on public.cards for insert
  to anon, authenticated
  with check (claps = 0);

-- Claps go through this function so clients cannot set an arbitrary count.
create function public.clap(card uuid)
returns integer
language sql
security definer
set search_path = ''
as $$
  update public.cards set claps = claps + 1 where id = card returning claps;
$$;

revoke execute on function public.clap(uuid) from public;
grant execute on function public.clap(uuid) to anon, authenticated;

alter publication supabase_realtime add table public.cards;

-- Card photos: public read, anonymous upload of small images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cards', 'cards', true, 2097152, array['image/jpeg']);

create policy "anyone can upload card photos"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'cards');
