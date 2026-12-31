"use client";

import { useEffect, useState } from "react";
import { AlertCircle, RefreshCw, ShieldCheck, User } from "lucide-react";
import { useMenuTree } from "../../components/layout/AppShell";
import { useAuth } from "../../hooks/useAuth";
import { authApi } from "../../lib/api/authApi";
import type { UserProfile } from "../../lib/types/auth";

/**
 * [Step 3 대시보드]
 * - AppShell(사이드바 + 상단 헤더) 내부에서 렌더링됩니다.
 * - 현재 로그인 세션, /api/v1/auth/me JWT 검증, 메뉴별 쓰기 권한(canWrite)을 확인합니다.
 * - Step 4에서 학습 통계 요약 및 최근 공지 카드로 확장됩니다.
 */
export default function DashboardPage() {
  const { user, roleLevel, isAuthenticated, isLoading } = useAuth();
  const { findMenuByCode } = useMenuTree();

  const [meProfile, setMeProfile] = useState<UserProfile | null>(null);
  const [meStatus, setMeStatus] = useState<string>("미확인");
  const [accessDenied, setAccessDenied] = useState<boolean>(false);

  const noticeMenu = findMenuByCode("NOTICE_LIST");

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
    const params = new URLSearchParams(window.location.search);
    setAccessDenied(params.get("denied") === "1");
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      verifyMeApi();
    } else {
      setMeProfile(null);
      setMeStatus("미로그인 (비회원 Level 0)");
    }
  }, [isAuthenticated]);

  const activeUserName = meProfile?.userName ?? user?.userName;
  const activePostalCode = meProfile?.postalCode || user?.postalCode;
  const activeRoadAddress = meProfile?.roadAddress || user?.roadAddress;
  const activeDetailAddress = meProfile?.detailAddress || user?.detailAddress;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827]">
          대시보드
        </h1>
        <p className="mt-1 text-[13.5px] text-[#6B7280]">
          현재 권한 레벨에 따라 좌측 계층형 메뉴와 화면 쓰기 권한이 자동으로
          제어됩니다.
        </p>
      </div>

      {accessDenied && (
        <div className="flex items-center gap-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13.5px] text-[#B91C1C]">
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>관리자 권한이 필요한 페이지입니다.</span>
        </div>
      )}

      {/* 현재 권한 · 메뉴 연동 요약 카드 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-5">
          <p className="text-[12.5px] font-medium text-[#6B7280]">
            현재 권한 레벨
          </p>
          <p className="mt-2 text-[22px] font-semibold tabular-nums text-[#111827]">
            Level {roleLevel}
          </p>
          <p className="mt-1 text-[12.5px] text-[#6B7280]">
            {user?.roleCode ?? "ROLE_GUEST"}
          </p>
        </div>

        <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-5">
          <p className="text-[12.5px] font-medium text-[#6B7280]">
            공지목록(3100) 쓰기 권한
          </p>
          <p className="mt-2 text-[22px] font-semibold text-[#111827]">
            {noticeMenu?.canWrite ? "가능 (canWrite)" : "조회 전용"}
          </p>
          <p className="mt-1 text-[12.5px] text-[#6B7280]">
            최소 쓰기 레벨: {noticeMenu?.minWriteRoleLevel ?? 90}
          </p>
        </div>

        <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-5">
          <p className="text-[12.5px] font-medium text-[#6B7280]">
            관리자 메뉴 노출
          </p>
          <p className="mt-2 text-[22px] font-semibold text-[#111827]">
            {findMenuByCode("ADMIN_MENUS") ? "노출됨 (4000·5000)" : "숨김"}
          </p>
          <p className="mt-1 text-[12.5px] text-[#6B7280]">
            관리자(Level 90) 전용 영역
          </p>
        </div>
      </section>

      {/* 계정·JWT 상태 카드 */}
      <section className="rounded-[10px] border border-[#E5E7EB] bg-white p-6">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#6B7280]" strokeWidth={1.75} />
            <h2 className="text-[15.5px] font-semibold text-[#111827]">
              계정 및 인증 상태
            </h2>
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
            비회원(Level 0) 상태로 둘러보는 중입니다. 우측 상단에서 로그인하면
            권한에 맞는 메뉴가 즉시 반영됩니다.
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
                  {activeUserName || (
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
  );
}
