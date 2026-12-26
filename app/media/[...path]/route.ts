import { NextRequest } from "next/server";

// 브라우저의 /media/senses/12/xxx.mp4 요청을 K8s 내부 allstudy-api로 그대로 전달합니다. (Range 헤더 전달로 MP4 재생 지원)
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const backendUrl = process.env.BACKEND_API_URL || "http://localhost:8090";
  const targetUrl = `${backendUrl}/media/${path.map(encodeURIComponent).join("/")}`;

  const forwardHeaders = new Headers();
  const range = request.headers.get("range");
  if (range) forwardHeaders.set("range", range);

  const upstream = await fetch(targetUrl, {
    headers: forwardHeaders,
    cache: "no-store",
  });

  const responseHeaders = new Headers();
  for (const key of [
    "content-type",
    "content-length",
    "content-range",
    "accept-ranges",
    "cache-control",
  ]) {
    const val = upstream.headers.get(key);
    if (val) responseHeaders.set(key, val);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
