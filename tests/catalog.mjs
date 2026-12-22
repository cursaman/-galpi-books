import assert from "node:assert/strict";
import { books } from "../app/data.ts";

const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
const home = await fetch(origin);
assert.equal(home.status, 200);
const html = await home.text();
assert.match(html, /data-catalog="(sample|supabase)"/);
for (const book of books) {
  const detail = await fetch(origin + "/books/" + book.slug);
  assert.equal(detail.status, 200);
  assert.ok((await detail.text()).includes(book.title));
  const preview = await fetch(origin + "/api/preview/" + book.slug);
  assert.equal(preview.status, 200);
  const { pages } = await preview.json();
  assert.deepEqual(pages, book.pages);
  assert.ok(!html.includes(pages[0].slice(0, 25)));
}
for (const slug of ["draft", "unknown-book", "summer%2Cother"]) {
  const res = await fetch(origin + "/api/preview/" + slug);
  assert.equal(res.status, 404);
}
console.log(
  "6 books verified. No draft returned. Catalog source:",
  html.match(/data-catalog="([^"]+)"/)[1],
);
