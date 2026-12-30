import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "../../../../auth/session";
import { serverEnv } from "../../../../config/env";
import { buildSafeBackendUrl } from "../../../../lib/serverApi";

export const dynamic = "force-dynamic";

type ProxyContext = {
  params: Promise<{ path: string[] }> | { path: string[] };
};

/**
 * [경로 세그먼트 보안 검증]
 * URL 인코딩 우회(%2e%2e), 빈 세그먼트, 제어 문자 등이 섞인 비정상 경로를 사전에 차단합니다.
 */
function buildValidatedPath(segments: string[]): string {
  if (!segments || segments.length === 0) {
    throw new Error("요청 경로가 비어 있습니다.");
  }

  for (const seg of segments) {
    const decoded = decodeURIComponent(seg);
    if (
      !decoded ||
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      decoded.includes("@")
    ) {
      throw new Error("유효하지 않은 경로 세그먼트가 포함되어 있습니다.");
    }
  }

  return `/${segments.join("/")}`;
}

/**
 * [BFF 프록시 핵심 중계 함수]
 * 흐름: 브라우저(/api/proxy/api/v1/...) -> 경로·Origin 검증 -> 세션 JWT 주입 -> Spring Boot 전달 -> 보안 헤더 붙여 응답
 * - 클라이언트 원본 헤더를 그대로 전달하지 않고 필요한 헤더(Content-Type, Authorization)만 선별 생성합니다.
 *   (x-middleware-subrequest, upgrade, host 등 악성 헤더 전달 원천 차단)
 */
async function proxyRequest(
  req: NextRequest,
  context: ProxyContext,
): Promise<NextResponse> {
  let targetUrl: URL;
  try {
    const { path } = await context.params;
    const validatedPath = buildValidatedPath(path);
    targetUrl = buildSafeBackendUrl(validatedPath, req.nextUrl.search);
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        message:
          err instanceof Error ? err.message : "허용되지 않은 API 경로입니다.",
      },
      { status: 400, headers: { "Cache-Control": "no-store, private" } },
    );
  }

  const session = await getAuthSession();

  // 신뢰할 수 있는 최소 헤더만 화이트리스트로 구성
  const headers = new Headers();
  headers.set("Accept", "application/json");
  const contentType = req.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }
  if (session?.accessToken) {
    headers.set("Authorization", `Bearer ${session.accessToken}`);
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
    redirect: "manual", // 리다이렉트 추적 차단 (토큰 유출·SSRF·캐시 오염 예방)
    signal: AbortSignal.timeout(serverEnv.proxyTimeoutMs),
  };

  if (req.method === "POST") {
    init.body = await req.arrayBuffer();
  }

  try {
    const upstream = await fetch(targetUrl, init);

    if (upstream.status >= 300 && upstream.status < 400) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          message: "업스트림 리다이렉트 응답이 차단되었습니다.",
        },
        { status: 502, headers: { "Cache-Control": "no-store, private" } },
      );
    }

    const body = await upstream.arrayBuffer();
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") || "application/json",
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: isTimeout
          ? "백엔드 API 응답 시간이 초과되었습니다."
          : "백엔드 API 서버에 연결할 수 없습니다.",
      },
      {
        status: isTimeout ? 504 : 502,
        headers: { "Cache-Control": "no-store, private" },
      },
    );
  }
}

/** GET 전용 BFF 프록시 진입점 */
export async function GET(req: NextRequest, context: ProxyContext) {
  return proxyRequest(req, context);
}

/** POST 전용 BFF 프록시 진입점 (JSON 및 파일 업로드 FormData 모두 지원) */
export async function POST(req: NextRequest, context: ProxyContext) {
  return proxyRequest(req, context);
}
