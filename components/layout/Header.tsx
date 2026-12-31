"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, LogOut, Menu } from "lucide-react";
import { ROUTES } from "../../config/routes";
import { useAuth } from "../../hooks/useAuth";
import type { MenuNode } from "../../lib/types/menu";

/** 현재 경로에 해당하는 메뉴 계층 경로(예: 학습 > 영어 > 영어 단어)를 트리에서 탐색합니다. */
function findBreadcrumb(nodes: MenuNode[], pathname: string): MenuNode[] {
  for (const node of nodes) {
    if (
      node.menuPath &&
      (pathname === node.menuPath || pathname.startsWith(`${node.menuPath}/`))
    ) {
      return [node];
    }
    if (node.children.length > 0) {
      const childTrail = findBreadcrumb(node.children, pathname);
      if (childTrail.length > 0) {
        return [node, ...childTrail];
      }
    }
  }
  return [];
}

interface HeaderProps {
  menus: MenuNode[];
  onOpenMobileSidebar: () => void;
}

/**
 * [상단 공통 헤더]
 * - 좌측: 모바일 사이드바 버튼 + 현재 위치 Breadcrumb
 * - 우측: 권한 배지·사용자 닉네임·로그아웃 (비회원 시 로그인/회원가입 버튼)
 */
export function Header({ menus, onOpenMobileSidebar }: HeaderProps) {
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, isLoading, logout } = useAuth();
  const breadcrumb = findBreadcrumb(menus, pathname);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 lg:px-6">
      {/* 좌측: 모바일 토글 + 현재 메뉴 Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="메뉴 열기"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB] lg:hidden"
        >
          <Menu className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <nav
          aria-label="현재 위치"
          className="flex min-w-0 items-center gap-1 text-[13.5px]"
        >
          {breadcrumb.length > 0 ? (
            breadcrumb.map((item, idx) => {
              const isLast = idx === breadcrumb.length - 1;
              return (
                <span
                  key={item.menuId}
                  className="flex min-w-0 items-center gap-1"
                >
                  {idx > 0 && (
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]"
                      strokeWidth={1.75}
                    />
                  )}
                  <span
                    className={
                      isLast
                        ? "truncate font-semibold text-[#111827]"
                        : "truncate text-[#6B7280]"
                    }
                  >
                    {item.menuName}
                  </span>
                </span>
              );
            })
          ) : (
            <span className="font-semibold text-[#111827]">AllStudy</span>
          )}
        </nav>
      </div>

      {/* 우측: 로그인 사용자 정보 및 인증 액션 */}
      <div className="flex shrink-0 items-center gap-2.5">
        {isLoading ? (
          <div className="h-8 w-28 animate-pulse rounded-md bg-[#F3F4F6]" />
        ) : isAuthenticated && user ? (
          <>
            <div className="hidden items-center gap-2 sm:flex">
              <span
                className={`rounded-md px-2 py-0.5 text-[11.5px] font-medium ${
                  isAdmin
                    ? "border border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563]"
                }`}
              >
                {isAdmin ? "관리자" : "일반회원"}
              </span>
              <span className="text-[13.5px] font-medium text-[#111827]">
                {user.nickname}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 text-[12.5px] font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>로그아웃</span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href={ROUTES.LOGIN}
              className="inline-flex h-8 items-center rounded-md border border-[#D1D5DB] bg-white px-3 text-[12.5px] font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
            >
              로그인
            </Link>
            <Link
              href={ROUTES.SIGNUP}
              className="inline-flex h-8 items-center rounded-md bg-[#18181B] px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-[#27272A]"
            >
              회원가입
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
