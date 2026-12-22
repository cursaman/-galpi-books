import { cache } from "react";
import type { Book } from "./books";
import { books as samples } from "./data";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
const demo = !url && !key;
const metadata =
  "slug,cover,title,author,category,line,intro,chapter,page_count";

async function select<T>(columns: string, slug?: string): Promise<T[]> {
  if (!url || !key?.startsWith("sb_publishable_"))
    throw new Error("Missing Supabase URL or publishable key");
  const endpoint = new URL("/rest/v1/books", url);
  endpoint.searchParams.set("select", columns);
  endpoint.searchParams.set("order", "cover.asc,slug.asc");
  endpoint.searchParams.set("is_published", "eq.true");
  if (slug) endpoint.searchParams.set("slug", "eq." + slug);
  const response = await fetch(endpoint, {
    headers: { apikey: key },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok)
    throw new Error("Catalog query failed (" + response.status + ")");
  return response.json();
}

// A single render shares this query. Page text is only loaded by the reader.
export const getCatalog = cache(async () => {
  const books: Book[] = demo
    ? samples.map(({ pages, ...record }) => ({
        ...record,
        page_count: pages.length,
      }))
    : await select<Book>(metadata);
  return { books, source: demo ? "sample" : "supabase" };
});

export async function getPreview(slug: string) {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  if (demo) return samples.find((book) => book.slug === slug)?.pages ?? null;
  const [entry] = await select<{ pages: string[] }>("pages", slug);
  return entry?.pages ?? null;
}
