import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const db = new PGlite();
const A = "00000000-0000-4000-8000-000000000001",
  B = "00000000-0000-4000-8000-000000000002";
const query = (sql, args = []) => db.query(sql, args);
const asUser = async (id) => {
  await query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
};
const total = async () =>
  (await query("select * from public.reader_books")).rows;
try {
  await db.exec(
    "create role anon;create role authenticated;create schema auth; create table auth.users(id uuid primary key); grant usage on schema auth to authenticated;create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;",
  );
  await query("insert into auth.users values ($1),($2)", [A, B]);
  await db.exec(readFileSync("database/catalog.sql", "utf8"));
  await db.exec(
    execFileSync(process.execPath, ["database/seed.mjs"], { encoding: "utf8" }),
  );
  await db.exec(readFileSync("database/library.sql", "utf8"));
  await db.exec(
    "update public.books set is_published=false where slug='green'; set role anon",
  );
  await assert.rejects(total(), /permission denied/);
  await db.exec("reset role;set role authenticated;");
  await asUser(A);
  const save =
    "insert into public.reader_books(user_id,book_slug,saved,saved_at) values ($1,$2,true,now()) on conflict (user_id,book_slug) do update set saved=excluded.saved,saved_at=excluded.saved_at";
  await query(save, [A, "summer"]);
  await query(
    "insert into public.reader_books(user_id,book_slug,page_index,paragraph_index,read_at) values ($1,'summer',1,1,now()) on conflict (user_id,book_slug) do update set page_index=excluded.page_index,paragraph_index=excluded.paragraph_index,read_at=excluded.read_at",
    [A],
  );
  await query(save, [A, "summer"]);
  await assert.rejects(query(save, [A, "green"]), /row-level security/);
  await assert.rejects(
    query("update public.reader_books set user_id=$1", [B]),
    /row-level security/,
  );
  await asUser(B);
  assert.equal((await total()).length, 0);
  await assert.rejects(query(save, [A, "orbit"]), /row-level security/);
  assert.equal(
    (
      await query(
        "update public.reader_books set saved=false where user_id=$1 returning *",
        [A],
      )
    ).rows.length,
    0,
  );
  assert.equal(
    (
      await query(
        "delete from public.reader_books where user_id=$1 returning *",
        [A],
      )
    ).rows.length,
    0,
  );
  await query(save, [B, "summer"]);
  assert.equal((await total())[0].page_index, 0);
  await asUser(A);
  const records = await total();
  assert.equal(records.length, 1);
  assert.equal(records[0].saved, true);
  assert.equal(records[0].page_index, 1);
  assert.equal(records[0].paragraph_index, 1);
  await query(
    "update public.reader_books set saved=false where book_slug='summer'",
  );
  assert.equal((await total())[0].saved, false);
  assert.equal((await total())[0].paragraph_index, 1);
  console.log(
    "PASS: anonymous access denied, two readers isolated, unpublished books blocked, unique shelf and independent reading progress",
  );
} finally {
  await db.close();
}
