import { getAuthSession } from "../auth/session";
import { ALLOWED_PROXY_PREFIXES } from "../config/constants";
import { serverEnv } from "../config/env";
import type { ApiResponse } from "./types/common";

/**
 * [SSRF 방어용 백엔드 URL 검증 및 조립기]
 * - /api/v1/ 접두어 화이트리스트 검사
 * - 경로 탐색(..), 백슬래시(\), 호스트 혼동(@) 차단
 * - 최종 조립된 URL의 origin이 설정된 backendApiUrl과 100% 일치하는지 재검증
 */
export function buildSafeBackendUrl(path: string, queryString = ""): URL {
  const normalized = path.startsWith("/") ? path : `/${path}`;

  if (
    normalized.includes("..") ||
    normalized.includes("\\") ||
    normalized.includes("@") ||
    normalized.includes("//") ||
    /[\r\n\0]/.test(normalized)
  ) {
    throw new Error("허용되지 않은 백엔드 요청 경로입니다.");
  }

  const isAllowed = ALLOWED_PROXY_PREFIXES.some((prefix) =>
    normalized.startsWith(prefix),
  );
  if (!isAllowed) {
    throw new Error("접근이 제한된 API 경로입니다.");
  }

  const base = new URL(serverEnv.backendApiURl);
  const target = new URL(`${normalized}${queryString}`, base);

  // 파서 차이(parser differential)로 호스트가 바뀌는 SSRF 공격 최종 차단
  if (target.origin !== base.origin) {
    throw new Error("허용되지 않은 대상 호스트입니다.");
  }

  return target;
}

/**
 * [서버 컴포넌트 전용 백엔드 요청 실행기]
 * HttpOnly 세션에서 AccessToken을 꺼내 Authorization 헤더로 주입하고,
 * undici/fetch 취약점 대응 옵션(no-store, redirect: manual, timeout)을 강제 적용합니다.
 */
async function request<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
): Promise<T> {
  const targetUrl = buildSafeBackendUrl(path);
  const session = await getAuthSession();

  const headers: Record<string, string> = { Accept: "application/json" };
  if (session?.accessToken) {
    headers.Authorization = `Bearer ${session.accessToken}`;
  }
  if (method === "POST" && body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(targetUrl, {
    method,
    headers,
    body:
      method === "POST" && body !== undefined
        ? JSON.stringify(body)
        : undefined,
    cache: "no-store",
    redirect: "manual", // 리다이렉트 시 Authorization 헤더 타 도메인 유출 및 캐시 오염 차단
    signal: AbortSignal.timeout(serverEnv.apiTimeoutMs),
  });

  if (res.status >= 300 && res.status < 400) {
    throw new Error("예기치 않은 백엔드 리다이렉트 응답이 차단되었습니다.");
  }

  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !json || !json.success) {
    throw new Error(json?.message || `백엔드 요청 실패 (${res.status})`);
  }
  return json.data;
}

/**
 * [Server Component 공용 API 클라이언트]
 * Next.js 서버에서 Spring Boot API를 직접 호출할 때 사용합니다.
 */
export const serverApi = {
  /** 서버 측 조회용 GET 요청 */
  get: <T>(path: string) => request<T>("GET", path),
  /** 서버 측 변경용 POST 요청 */
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
};
