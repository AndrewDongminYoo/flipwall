-- Owner delete without accounts: the browser that creates a card keeps a
-- random token; the database keeps only its SHA-256 hash.
create table public.card_secrets (
  card_id uuid primary key references public.cards (id) on delete cascade,
  token_hash bytea not null
);

-- RLS on and no policies: only security definer functions can touch it.
alter table public.card_secrets enable row level security;

create function public.create_card(
  card uuid,
  card_name text,
  card_tagline text,
  token text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if char_length(token) < 32 then
    raise exception 'token too short';
  end if;
  insert into public.cards (id, name, tagline, front_path, back_path)
  values (card, card_name, card_tagline, card || '/front.jpg', card || '/back.jpg');
  insert into public.card_secrets (card_id, token_hash)
  values (card, sha256(convert_to(token, 'UTF8')));
  return card;
end;
$$;

create function public.delete_card(card uuid, token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.cards c
  using public.card_secrets s
  where c.id = card
    and s.card_id = c.id
    and s.token_hash = sha256(convert_to(token, 'UTF8'));
  return found;
end;
$$;

revoke execute on function public.create_card(uuid, text, text, text) from public;
revoke execute on function public.delete_card(uuid, text) from public;
grant execute on function public.create_card(uuid, text, text, text) to anon, authenticated;
grant execute on function public.delete_card(uuid, text) to anon, authenticated;

-- Photos of a deleted card can be removed: only when no card row uses the folder.
create policy "orphan card photos can be read for removal"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'cards'
    and not exists (
      select 1 from public.cards c where c.id::text = (storage.foldername(name))[1]
    )
  );

create policy "orphan card photos can be removed"
  on storage.objects for delete
  to anon, authenticated
  using (
    bucket_id = 'cards'
    and not exists (
      select 1 from public.cards c where c.id::text = (storage.foldername(name))[1]
    )
  );
