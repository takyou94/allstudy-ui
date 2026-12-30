import { getServerSession } from "next-auth";
import { authOptions } from "./authOptions";

/**
 * [서버 전용 세션 조회 헬퍼]
 * Server Component 및 Route Handler(BFF 프록시)에서 현재 로그인 세션과 AccessToken을 안전하게 읽습니다.
 * Middleware에만 의존하지 않고, 서버 단에서 직접 세션을 검증하기 위한 핵심 진입점
 **/
export async function getAuthSession() {
  return getServerSession(authOptions);
}
