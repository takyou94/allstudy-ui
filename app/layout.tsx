import type { Metadata } from "next";
import { AuthProvider } from "../auth/AuthProvider";
import { AppShell } from "../components/layout/AppShell";
import { serverApi } from "../lib/serverApi";
import type { MenuNode } from "../lib/types/menu";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AllStudy — 영어 학습 플랫폼",
  description: "정돈된 화이트 톤 학습 워크스페이스",
};

/**
 * [루트 레이아웃]
 * - 서버에서 현재 세션 권한에 맞는 초기 메뉴 트리를 조회해 AppShell에 전달합니다.
 * - /login, /signup에서는 AppShell이 사이드바·헤더를 자동으로 숨깁니다.
 */
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let initialMenus: MenuNode[] = [];
  try {
    initialMenus = await serverApi.get<MenuNode[]>("/api/v1/menus/tree");
  } catch {
    initialMenus = [];
  }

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
        <AuthProvider>
          <AppShell initialMenus={initialMenus}>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
