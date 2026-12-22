import type { Metadata } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/noto-serif-kr/700.css";
import "./style.css";
import { Shell } from "./ui";
export const metadata: Metadata = {
  title: { default: "갈피 | 오늘의 전자책", template: "%s | 갈피" },
  description: "마음에 드는 책을 찾아 미리 읽고 내 서재에 담아 보세요.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
