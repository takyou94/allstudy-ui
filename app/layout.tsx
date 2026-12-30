import type { Metadata } from "next";
import { AuthProvider } from "../auth/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "AllStudy — 다국어 학습 플랫폼",
  description: "정돈된 화이트 톤 학습 워크스페이스",
};

/**
 * [루트 레이아웃]
 * Pretendard 웹폰트, 화이트 톤 기본 배경(#F8F9FA), NextAuth 세션 공급자(AuthProvider)를 전역 적용합니다.
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen bg-[#F8F9FA] text-[#111827] antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
