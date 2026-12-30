"use client";

import { SessionProvider } from "next-auth/react";

/**
 * [클라이언트 인증 세션 공급자]
 * app/layout.tsx 최상단을 감싸 하위 클라이언트 컴포넌트에서 useAuth()로 로그인 상태를 읽게 합니다.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
