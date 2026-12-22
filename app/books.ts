export interface Book {
  slug: string;
  cover: number;
  title: string;
  author: string;
  category: string;
  line: string;
  intro: string;
  chapter: string;
  page_count: number;
}

export function matches(book: Book, text: string) {
  const normalize = (s: string) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s,，.·]/g, "");
  return normalize(book.title + " " + book.author).includes(normalize(text));
}
