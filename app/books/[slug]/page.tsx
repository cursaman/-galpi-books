import { notFound } from "next/navigation";
import { books } from "../../data";
import { Detail } from "../../ui";
export { generateStaticParams } from "../../data";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: books.find((b) => b.slug === slug)?.title };
}
export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const book = books.find((b) => b.slug === slug);
  if (!book) notFound();
  return <Detail book={book} />;
}
