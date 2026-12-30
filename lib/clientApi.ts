import type { ApiResponse } from "./types/common";

const CLIENT_TIMEOUT_MS = 15_000;

/**
 * API 실패 시 HTTP 상태 코드와 백엔드 메시지를 함께 전달하기 위한 커스텀 에러 클래스
 */
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * 브라우저 요청을 같은 도메인의 BFF 프록시(/api/proxy/...) 경로로 변환합니다.
 * - http://, //, .. 등 외부/상위 경로 주입을 차단해 클라이언트 측 경로 변조를 방지합니다.
 */
function buildProxyUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): string {
  const trimmed = path.trim();
  if (
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
    trimmed.startsWith("//") ||
    trimmed.includes("..")
  ) {
    throw new ApiError("허용되지 않은 API 경로 형식입니다.", 400);
  }

  const normalized = trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;
  const search = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") search.set(k, String(v));
    });
  }
  const qs = search.toString();
  return `/api/proxy/${normalized}${qs ? `?${qs}` : ""}`;
}

/**
 * 프록시 응답(JSON)을 파싱하고 공통 래퍼(ApiResponse)의 성공 여부를 검증합니다.
 */
async function parseResponse<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !json || !json.success) {
    throw new ApiError(
      json?.message || "요청 처리 중 오류가 발생했습니다.",
      res.status,
    );
  }
  return json.data;
}

/**
 * 타임아웃·동일 출처 쿠키·리다이렉트 차단이 적용된 안전한 브라우저 fetch 실행기
 */
async function safeClientFetch(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...init,
      credentials: "same-origin", // 동일 출처 세션 쿠키만 전송
      cache: "no-store", // 사용자별 응답 캐시 방지
      redirect: "error", // 예기치 않은 리다이렉트 자동 추적 차단
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(
        "서버 응답 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.",
        408,
      );
    }
    throw new ApiError("네트워크 연결을 확인해 주세요.", 0);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * [클라이언트 컴포넌트 전용 API 호출기]
 * 모든 브라우저 요청은 GET / POST / POST(FormData) 3종으로만 /api/proxy를 경유합니다.
 */
export const clientApi = {
  /** 조회용 GET 요청 (쿼리 파라미터 자동 직렬화) */
  async get<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    const res = await safeClientFetch(buildProxyUrl(path, params), {
      method: "GET",
    });
    return parseResponse<T>(res);
  },

  /** 등록·수정·삭제용 JSON POST 요청 */
  async post<T>(path: string, body?: unknown): Promise<T> {
    const res = await safeClientFetch(buildProxyUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return parseResponse<T>(res);
  },

  /** 파일 업로드(PNG/JPG/GIF)용 멀티파트 POST 요청 */
  async postForm<T>(path: string, formData: FormData): Promise<T> {
    const res = await safeClientFetch(buildProxyUrl(path), {
      method: "POST",
      body: formData,
    });
    return parseResponse<T>(res);
  },
};
