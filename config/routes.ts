import { DEFAULT_STUDY_LANGUAGE, type StudyLanguage } from "./constants";

/**
 * [화면 라우트 경로 상수]
 * 도메인 별(공통 / 학습 / 관리자)로 계층을 분리해 다국어 확장 시에도 경로가 헷갈리지 않게 관리합니다.
 **/
export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  DASHBOARD: "/dashboard",
  NOTICES: "/notices",

  /** 학습 도메인 경로 (언어 코드를 인자로 받아 동적 생성) */
  STUDY: {
    /** 언어 별 단어 학습 경로 반환 (예: /study/en/words, /study/ja/words) */
    words: (lang: StudyLanguage = DEFAULT_STUDY_LANGUAGE) =>
      `/study/${lang}/words`,

    /** 언어별 예문 학습 경로 반환 (예: /study/en/examples, /study/ja/examples) */
    examples: (lang: StudyLanguage = DEFAULT_STUDY_LANGUAGE) =>
      `/study/${lang}/examples`,
  },

  /** 관리자 전용 경로 */
  ADMIN: {
    MENU: "/admin/menu",
    MEDIA_UPLOAD: "/admin/media-upload",
  },
} as const;
