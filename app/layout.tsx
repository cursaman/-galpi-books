import type { Metadata } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/noto-serif-kr/700.css";
import "./style.css";
import { Shell } from "./ui";
import { getCatalog } from "./catalog.server";
import { SessionProvider } from "./library/state";
import "./library/library.css";
export const metadata: Metadata = {
  title: { default: "갈피 | 오늘의 전자책", template: "%s | 갈피" },
  description: "마음에 드는 책을 찾아 미리 읽고 내 서재에 담아 보세요.",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const catalog = await getCatalog().catch(() => null);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const connection =
    url && key?.startsWith("sb_publishable_") ? { url, key } : null;
  return (
    <html lang="ko">
      <body data-catalog={catalog?.source ?? "error"}>
        {catalog ? (
          <SessionProvider connection={connection}>
            <Shell books={catalog.books}>{children}</Shell>
          </SessionProvider>
        ) : (
          <main className="site empty">
            <h1>책 목록을 불러오지 못했습니다.</h1>
            <a href="/" className="primary">
              다시 시도
            </a>
          </main>
        )}
      </body>
    </html>
  );
}
