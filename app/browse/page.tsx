import { Browse } from "../ui";
import { Suspense } from "react";
export const metadata = { title: "둘러보기" };
export default function Page() {
  return (
    <Suspense fallback={<p className="empty">책 목록을 불러오는 중입니다…</p>}>
      <Browse />
    </Suspense>
  );
}
