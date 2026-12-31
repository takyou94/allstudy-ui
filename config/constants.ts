/**
 * [지원 학습 언어 목록]
 * 현재는 영어(en)만 활성화되어 있으며, 추후 일본어(ja)·중국어(zh) 확장 시 그대로 사용
 **/
export const SUPPORTED_STUDY_LANGUAGES = ["en", "ja", "zh"] as const;
export type StudyLanguage = (typeof SUPPORTED_STUDY_LANGUAGES)[number];

/** 기본 학습 언어 */
export const DEFAULT_STUDY_LANGUAGE: StudyLanguage = "en";

/**
 * [권한 레벨 상수]
 * DB allstudy.roles.role_level과 동일한 기준값을 유지
 **/
export const ROLE_LEVEL = {
  GUEST: 0, // 회원가입 하지 않은 유저
  USER: 10, // 회원가입한 유저
  ADMIN: 90, // 관리자 권한을 가진 유저
} as const;

/**
 * [BFF 프록시 허용 경로 접두어]
 * SSRF 및 /actuator 같은 내부 관리 경로 노출을 막기 위해 /api/v1/ 허위만 중계를 허용
 **/
export const ALLOWED_PROXY_PREFIXES = ["/api/v1/"] as const;

/**
 * [기본 '준비중' 이미지 경로 상수]
 * 업로드된 PNG/JPG/GIF가 없거나 파일 로딩에 실패하면 MediaFrame이 이 경로로 자동 풀백합니다.
 **/
export const DEFAULT_PLACEHOLDER = {
  IMAGE: "/images/placeholder-image.svg",
  GIF: "/images/placeholder-gif.svg",
} as const;
