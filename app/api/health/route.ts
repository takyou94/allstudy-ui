import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * [헬스체크 엔드포인트]
 * K8s Readiness/Liveness Probe 및 로컬 기동 상태 확인용 GET 핸들러
 */
export async function GET() {
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
