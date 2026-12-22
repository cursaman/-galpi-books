-- Run once in an empty Galpi database. This table contains public sample text only.
create table public.books (
 slug text primary key check (slug ~ '^[a-z0-9-]{1,80}$'),
 cover smallint not null check (cover >= 0),
 title text not null,
 author text not null,
 category text not null,
 line text not null,
 intro text not null,
 chapter text not null,
 pages text[] not null check (cardinality(pages) > 0 and array_position(pages,null) is null),
 page_count integer generated always as (cardinality(pages)) stored,
 is_published boolean not null default false
);
alter table public.books enable row level security;
revoke all on table public.books from public, anon, authenticated;
grant select on table public.books to anon, authenticated;
create policy read_published_books on public.books
for select to anon, authenticated using (is_published);

