import { redirect } from "next/navigation";
import { getAuthSession } from "./session";
import { ROLE_LEVEL } from "../config/constants";
import { ROUTES } from "../config/routes";

/**
 * [서버 컴포넌트 전용 로그인 가드]
 * 미로그인 상태라면 로그인 페이지로 즉시 리다이렉트합니다.
 */
export async function requireAuth() {
  const session = await getAuthSession();
  if (!session?.user) {
    redirect(ROUTES.LOGIN);
  }
  return session;
}

/**
 * [서버 컴포넌트 전용 권한 레벨 가드]
 * - 미로그인 시 /login 이동
 * - 권한 부족 시(예: 일반회원이 /admin/menu 직접 입력) /dashboard?denied=1 이동
 */
export async function requireRoleLevel(minRoleLevel: number) {
  const session = await requireAuth();
  const userRoleLevel = session.user.roleLevel ?? ROLE_LEVEL.GUEST;

  if (userRoleLevel < minRoleLevel) {
    redirect(`${ROUTES.DASHBOARD}?denied=1`);
  }
  return session;
}
