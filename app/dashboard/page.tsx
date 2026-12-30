"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, RefreshCw, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { authApi } from "../../lib/api/authApi";
import type { UserProfile } from "../../lib/types/auth";
import { ROUTES } from "../../config/routes";

/**
 * [Step 1-2 인증 검증용 임시 대시보드]
 * - NextAuth 세션 유지 여부와 BFF 프록시를 통한 Spring Boot /api/v1/auth/me JWT 검증을 확인합니다.
 * - Step 3~4에서 계층형 사이드바 및 학습 통계 카드로 교체됩니다.
 */
export default function DashboardPage() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [meProfile, setMeProfile] = useState<UserProfile | null>(null);
  const [meStatus, setMeStatus] = useState<string>("미확인");

  /** BFF 프록시(/api/proxy/api/v1/auth/me)를 호출해 서버에 보관된 JWT가 유효한지 재검증합니다. */
  async function verifyMeApi() {
    setMeStatus("조회 중...");
    try {
      const profile = await authApi.getMe();
      setMeProfile(profile);
      setMeStatus("JWT 인증 성공 (/api/v1/auth/me)");
    } catch (err) {
      setMeProfile(null);
      setMeStatus(err instanceof Error ? err.message : "인증 확인 실패");
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      verifyMeApi();
    }
  }, [isAuthenticated]);

  const activeUserName = meProfile?.userName ?? user?.userName;
  const activePostalCode = meProfile?.postalCode || user?.postalCode;
  const activeRoadAddress = meProfile?.roadAddress || user?.roadAddress;
  const activeDetailAddress = meProfile?.detailAddress || user?.detailAddress;

  return (
    <div className="min-h-screen bg-[#F8F9FA] px-6 py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex items-center justify-between border-b border-[#E5E7EB] pb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#18181B] text-[13px] font-semibold text-white">
              AS
            </span>
            <span className="text-[18px] font-semibold tracking-[-0.02em] text-[#111827]">
              AllStudy
            </span>
          </div>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 text-[13px] font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>로그아웃</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href={ROUTES.LOGIN}
                className="inline-flex h-9 items-center rounded-md border border-[#D1D5DB] bg-white px-3.5 text-[13px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
              >
                로그인
              </Link>
              <Link
                href={ROUTES.SIGNUP}
                className="inline-flex h-9 items-center rounded-md bg-[#18181B] px-3.5 text-[13px] font-medium text-white hover:bg-[#27272A]"
              >
                회원가입
              </Link>
            </div>
          )}
        </header>

        <section className="rounded-[10px] border border-[#E5E7EB] bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#6B7280]" strokeWidth={1.75} />
              <h1 className="text-[16px] font-semibold text-[#111827]">
                현재 로그인 상태
              </h1>
            </div>
            {isAuthenticated && (
              <button
                type="button"
                onClick={verifyMeApi}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-[12.5px] font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>/me 재검증</span>
              </button>
            )}
          </div>

          {isLoading ? (
            <p className="text-[13.5px] text-[#6B7280]">세션 확인 중...</p>
          ) : !isAuthenticated || !user ? (
            <div className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-[13.5px] text-[#6B7280]">
              로그인되어 있지 않습니다. 우측 상단에서 회원가입 후 로그인해
              주세요.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-md border border-[#DBEAFE] bg-[#EFF6FF] px-3.5 py-2.5 text-[13px] text-[#1D4ED8]">
                <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{meStatus}</span>
              </div>

              <dl className="divide-y divide-[#F3F4F6] text-[13.5px]">
                <div className="grid grid-cols-3 py-2.5">
                  <dt className="text-[#6B7280]">이메일</dt>
                  <dd className="col-span-2 font-medium text-[#111827]">
                    {user.email}
                  </dd>
                </div>
                <div className="grid grid-cols-3 py-2.5">
                  <dt className="text-[#6B7280]">이름</dt>
                  <dd className="col-span-2 font-medium text-[#111827]">
                    {activeUserName ? (
                      activeUserName
                    ) : (
                      <span className="text-[#9CA3AF]">미등록</span>
                    )}
                  </dd>
                </div>
                <div className="grid grid-cols-3 py-2.5">
                  <dt className="text-[#6B7280]">닉네임</dt>
                  <dd className="col-span-2 font-medium text-[#111827]">
                    {user.nickname}
                  </dd>
                </div>
                <div className="grid grid-cols-3 py-2.5">
                  <dt className="text-[#6B7280]">권한</dt>
                  <dd className="col-span-2 tabular-nums text-[#111827]">
                    {user.roleCode} (Level {user.roleLevel})
                  </dd>
                </div>
                <div className="grid grid-cols-3 py-2.5">
                  <dt className="text-[#6B7280]">주소</dt>
                  <dd className="col-span-2 text-[#111827]">
                    {activeRoadAddress ? (
                      <>
                        [{activePostalCode}] {activeRoadAddress}{" "}
                        {activeDetailAddress || ""}
                      </>
                    ) : (
                      <span className="text-[#9CA3AF]">미등록</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
