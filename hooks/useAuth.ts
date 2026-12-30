"use client";

import { useSession, signOut } from "next-auth/react";
import { ROLE_LEVEL } from "../config/constants";
import { ROUTES } from "../config/routes";

/**
 * [클라이언트 인증·권한 상태 커스텀 훅]
 * NextAuth 세션을 단순한 불리언·숫자 권한 형태로 가공해 UI 분기를 깔끔하게 만듭니다.
 */
export function useAuth() {
  const { data: session, status } = useSession();
  const user = session?.user ?? null;
  const roleLevel = user?.roleLevel ?? ROLE_LEVEL.GUEST;

  return {
    /** 현재 로그인 사용자 프로필 (미로그인 시 null) */
    user,
    /** 숫자 권한 레벨 (0: 비회원, 10: 일반회원, 90: 관리자) */
    roleLevel,
    /** 로그인 완료 여부 */
    isAuthenticated: status === "authenticated" && !!user,
    /** 관리자 여부 (roleLevel >= 90) */
    isAdmin: roleLevel >= ROLE_LEVEL.ADMIN,
    /** 세션 초기 로딩 여부 */
    isLoading: status === "loading",
    /** 로그아웃 처리 후 로그인 화면으로 이동 */
    logout: () => signOut({ callbackUrl: ROUTES.LOGIN }),
  };
}
