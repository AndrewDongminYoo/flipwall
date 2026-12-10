-- Cards are created only through create_card, which also stores the owner
-- token hash and fixes the photo paths to the card's own folder.
drop policy "anyone can add a card" on public.cards;
