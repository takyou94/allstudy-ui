import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { success: false, data: null, message: "미디어 스트리밍 API는 구현 준비 중입니다." },
    { status: 501 }
  );
}
