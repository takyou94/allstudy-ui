/** 로그인·회원가입·/me 조회 시 백엔드에서 내려주는 사용자 프로필 (userName은 마스킹됨)*/
export interface UserProfile {
  userId: number;
  email: string;
  userName: string | null;
  nickname: string;
  profileImage: string | null;
  postalCode: string | null;
  roadAddress: string | null;
  jibunAddress: string | null;
  detailAddress: string | null;
  roleCode: string;
  roleLevel: number;
}

/** POST /api/v1/auth/login 응답 페이로드 */
export interface AuthResponse {
  accessToken: string;
  expiresInMs: number;
  user: UserProfile;
}

/** POST /api/v1/auth/signup 요청 페이로드 */
export interface SignupPayload {
  email: string;
  password: string;
  userName: string;
  nickname: string;
  postalCode?: string;
  roadAddress?: string;
  jibunAddress?: string;
  detailAddress?: string;
}

/** POST /api/v1/auth/login 요청 페이로드 */
export interface LoginPayload {
  email: string;
  password: string;
}
