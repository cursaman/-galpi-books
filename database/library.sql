-- Run after catalog.sql. Readers can only see and edit their own rows.
create table public.reader_books (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_slug text not null references public.books(slug) on delete cascade,
  saved boolean not null default false,
  saved_at timestamptz,
  page_index integer not null default 0 check(page_index between 0 and 100000),
  paragraph_index integer not null default 0 check(paragraph_index between 0 and 100000),
  read_at timestamptz,
  primary key (user_id, book_slug)
);

create index reader_books_slug_idx on public.reader_books(book_slug);
alter table public.reader_books enable row level security;
revoke all on public.reader_books from public, anon, authenticated;
grant select, insert, update, delete on public.reader_books to authenticated;
create policy read_own_library on public.reader_books for select to authenticated
  using ((select auth.uid()) = user_id);
create policy add_to_own_library on public.reader_books for insert to authenticated
  with check ((select auth.uid()) = user_id and exists
    (select 1 from public.books where slug = book_slug and is_published));
create policy edit_own_library on public.reader_books for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists
    (select 1 from public.books where slug = book_slug and is_published));
create policy remove_from_own_library on public.reader_books for delete to authenticated
  using ((select auth.uid()) = user_id);
