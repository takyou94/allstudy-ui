/**
 * [화이트 톤 디자인 토큰]
 * app/globals.css의 CSS 변수와 1:1로 대응하는 단일 기준표입니다.
 * 차트·Canvas·SVG 등 JS 영역에서 색상이 필요할 때 이 상수를 참조합니다.
 */
export const WHITE_THEME = {
  surface: {
    page: "#F8F9FA", // 눈부심을 줄이는 쿨 화이트 페이지 배경
    card: "#FFFFFF", // 카드·입력창·모달 순백 표면
    muted: "#F9FAFB", // 읽기 전용 필드·비활성 영역 배경
  },
  border: {
    subtle: "#E5E7EB", // 카드·구분선 기본 1px 테두리
    input: "#D1D5DB", // 입력창·보조 버튼 테두리
  },
  text: {
    primary: "#111827", // 제목·본문 주 텍스트
    secondary: "#6B7280", // 설명·보조 메타 텍스트
    muted: "#9CA3AF", // placeholder·비활성 텍스트
  },
  accent: {
    dark: "#18181B", // Primary 버튼·브랜드 마크
    darkHover: "#27272A", // Primary 버튼 호버
    blue: "#2563EB", // 활성 메뉴·링크 포인트
    blueTint: "#EFF6FF", // 안내 배너 배경
  },
  status: {
    successText: "#166534",
    successBg: "#F0FDF4",
    successBorder: "#BBF7D0",
    errorText: "#B91C1C",
    errorBg: "#FEF2F2",
    errorBorder: "#FECACA",
  },
  radius: {
    control: "6px", // 버튼·입력창
    card: "10px", // 카드·모달
  },
} as const;
