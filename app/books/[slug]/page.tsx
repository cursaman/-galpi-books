import { notFound } from "next/navigation";
import { getCatalog } from "../../catalog.server";
import { Detail } from "../../ui";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const catalog = await getCatalog().catch(() => null);
  const book = catalog?.books.find((b) => b.slug === slug);
  return { title: book?.title, description: book?.intro };
}
export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await getCatalog().catch(() => null);
  if (!catalog) return null;
  const book = catalog.books.find((b) => b.slug === slug);
  if (!book) notFound();
  return <Detail book={book} />;
}
