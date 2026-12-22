import Link from "next/link";
import { BookOpen } from "lucide-react";
export default function NotFound() {
  return (
    <section className="empty">
      <BookOpen size={40} />
      <h1>책을 찾을 수 없어요</h1>
      <p>주소를 확인하거나 다른 책을 찾아보세요.</p>
      <Link className="primary" href="/browse">
        도서 둘러보기
      </Link>
    </section>
  );
}
