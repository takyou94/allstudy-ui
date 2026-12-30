import { clientApi } from "../clientApi";
import type { SignupPayload, UserProfile } from "../types/auth";

/**
 * [인증 도메인 클라이언트 API 모음]
 * 화면 컴포넌트 URL 문자열 직접 알지 않도록 엔드포인트를 캡슐화
 **/
export const authApi = {
  /** 자체 회원가입 요청 (이메일·비밀번호·닉네임·선택 주소 4종) */
  signup(payload: SignupPayload) {
    return clientApi.post<UserProfile>("/api/v1/auth/signup", payload);
  },

  /** 현재 로그인 사용자의 최신 프로필 및 JWT 유효성 검증 */
  getMe() {
    return clientApi.get<UserProfile>("/api/v1/auth/me");
  },
};
