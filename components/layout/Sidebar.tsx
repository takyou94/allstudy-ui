"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { ROLE_LEVEL } from "../../config/constants";
import { ROUTES } from "../../config/routes";
import type { MenuNode } from "../../lib/types/menu";
import { MenuIcon } from "./MenuIcon";

/** 현재 pathname이 특정 메뉴 경로와 일치(또는 하위 경로)하는지 판별합니다. */
function isPathActive(pathname: string, menuPath: string | null): boolean {
  if (!menuPath) return false;
  return pathname === menuPath || pathname.startsWith(`${menuPath}/`);
}

/** 하위 트리 중 현재 활성화된 페이지가 포함되어 있는지 재귀 검사합니다. */
function hasActiveDescendant(node: MenuNode, pathname: string): boolean {
  if (isPathActive(pathname, node.menuPath)) return true;
  return node.children.some((child) => hasActiveDescendant(child, pathname));
}

interface SidebarItemProps {
  node: MenuNode;
  pathname: string;
  onNavigate?: () => void;
}

/**
 * [재귀 메뉴 노드]
 * - 자식이 있거나 menuPath가 null이면 펼침/접힘 아코디언 폴더로 동작
 * - menuPath가 있는 리프 메뉴면 페이지 이동 Link로 렌더링
 * - depth(1~4)에 따라 좌측 들여쓰기가 자동 계산됩니다.
 */
function SidebarItem({ node, pathname, onNavigate }: SidebarItemProps) {
  const hasChildren = node.children.length > 0;
  const isFolder = hasChildren || !node.menuPath;
  const containsActive = hasActiveDescendant(node, pathname);

  // 1~2 Depth 폴더와 현재 경로를 포함하는 폴더는 기본 펼침 상태로 시작
  const [open, setOpen] = useState<boolean>(node.depth <= 2 || containsActive);

  // depth 1: 12px, depth 2: 26px, depth 3: 40px, depth 4: 54px
  const paddingLeft = 12 + Math.max(node.depth - 1, 0) * 14;
  const isAdminMenu = node.minReadRoleLevel >= ROLE_LEVEL.ADMIN;

  if (isFolder) {
    return (
      <li>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          style={{ paddingLeft }}
          className={`flex w-full items-center justify-between rounded-md py-2 pr-3 text-left text-[13.5px] transition-colors ${
            containsActive
              ? "font-semibold text-[#111827] hover:bg-[#F3F4F6]"
              : "font-medium text-[#374151] hover:bg-[#F3F4F6] hover:text-[#111827]"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <MenuIcon
              name={node.iconName}
              isFolder
              className={`h-4 w-4 shrink-0 ${containsActive ? "text-[#111827]" : "text-[#6B7280]"}`}
            />
            <span className="truncate">{node.menuName}</span>
          </span>
          {open ? (
            <ChevronDown
              className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]"
              strokeWidth={1.75}
            />
          ) : (
            <ChevronRight
              className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]"
              strokeWidth={1.75}
            />
          )}
        </button>

        {open && hasChildren && (
          <ul className="mt-0.5 space-y-0.5">
            {node.children.map((child) => (
              <SidebarItem
                key={child.menuId}
                node={child}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  const active = isPathActive(pathname, node.menuPath);

  return (
    <li>
      <Link
        href={node.menuPath!}
        onClick={onNavigate}
        style={{ paddingLeft }}
        className={`flex items-center justify-between rounded-md py-2 pr-3 text-[13.5px] transition-colors ${
          active
            ? "bg-[#EFF6FF] font-semibold text-[#2563EB]"
            : "font-medium text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <MenuIcon
            name={node.iconName}
            className={`h-4 w-4 shrink-0 ${active ? "text-[#2563EB]" : "text-[#6B7280]"}`}
          />
          <span className="truncate">{node.menuName}</span>
        </span>
        {isAdminMenu && (
          <span className="ml-2 shrink-0 rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#6B7280]">
            ADMIN
          </span>
        )}
      </Link>
    </li>
  );
}

interface SidebarProps {
  menus: MenuNode[];
  isLoadingMenus: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/**
 * [좌측 고정 계층형 사이드바]
 * 데스크톱(lg 이상)에서는 좌측 고정 패널로, 모바일에서는 슬라이드 드로어로 동작합니다.
 */
export function Sidebar({
  menus,
  isLoadingMenus,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  // 일반 메뉴와 관리자 전용(1Depth minReadRoleLevel >= 90) 메뉴 사이에 얇은 구분선을 두기 위해 분리
  const generalMenus = menus.filter(
    (m) => m.minReadRoleLevel < ROLE_LEVEL.ADMIN,
  );
  const adminMenus = menus.filter(
    (m) => m.minReadRoleLevel >= ROLE_LEVEL.ADMIN,
  );

  const navContent = (
    <div className="flex h-full flex-col bg-white">
      {/* 브랜드 헤더 */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E5E7EB] px-4">
        <Link
          href={ROUTES.DASHBOARD}
          onClick={onCloseMobile}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#18181B] text-[12px] font-semibold text-white">
            AS
          </span>
          <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#111827]">
            AllStudy
          </span>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="메뉴 닫기"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] lg:hidden"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* 동적 계층 메뉴 목록 */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="주 메뉴">
        {isLoadingMenus && menus.length === 0 ? (
          <div className="space-y-2 px-1">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-8 animate-pulse rounded-md bg-[#F3F4F6]"
              />
            ))}
          </div>
        ) : menus.length === 0 ? (
          <p className="px-3 py-2 text-[13px] text-[#9CA3AF]">
            표시할 메뉴가 없습니다.
          </p>
        ) : (
          <>
            <ul className="space-y-0.5">
              {generalMenus.map((menu) => (
                <SidebarItem
                  key={menu.menuId}
                  node={menu}
                  pathname={pathname}
                  onNavigate={onCloseMobile}
                />
              ))}
            </ul>

            {adminMenus.length > 0 && (
              <div className="mt-5 border-t border-[#E5E7EB] pt-4">
                <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
                  관리자
                </p>
                <ul className="space-y-0.5">
                  {adminMenus.map((menu) => (
                    <SidebarItem
                      key={menu.menuId}
                      node={menu}
                      pathname={pathname}
                      onNavigate={onCloseMobile}
                    />
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* 데스크톱 고정 사이드바 */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E5E7EB] bg-white lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* 모바일 드로어 사이드바 */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/25 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] border-r border-[#E5E7EB] bg-white shadow-lg">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
