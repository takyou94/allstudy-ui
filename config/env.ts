/**
 * [서버 전용 환경변수]
 * 브라우저로 노출되지 않는 서버 전용 설정값을 한 곳에서 관리합니다.
 * BACKEND_API_URL이 잘못된 형식이면 기동/요청 시 즉시 감지하도록 URL 유효성을 검증합니다.
 */
function resolveBackendOrigin(): string {
  const raw = (process.env.BACKEND_API_URL || "http://localhost:8090").trim();
  const parsed = new URL(raw);
  return parsed.origin;
}

export const serverEnv = {
  /** Spring Boot API 기본 Origin (예: http://localhost:8090 또는 K8s ClusterIP 주소) */
  backendApiUrl: resolveBackendOrigin(),
  /** 서버→백엔드 일반 API 요청 타임아웃 (ms) */
  apiTimeoutMs: 10_000,
  /** 파일 업로드(FormData) 포함 프록시 요청 타임아웃 (ms) */
  proxyTimeoutMs: 15_000,
} as const;
