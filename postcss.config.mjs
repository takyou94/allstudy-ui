/**
 * [PostCSS 설정]
 * Next.js 빌드 및 개발 서버 실행 시 app/globals.css의 @import "tailwindcss"를 컴파일합니다.
 */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
