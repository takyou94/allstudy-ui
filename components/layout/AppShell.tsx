"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { ROUTES } from "../../config/routes";
import { useAuth } from "../../hooks/useAuth";
import { menuApi } from "../../lib/api/menuApi";
import type { MenuNode } from "../../lib/types/menu";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

/** 사이드바와 헤더를 숨기는 인증 전용 경로 */
const AUTH_ONLY_PREFIXES = [ROUTES.LOGIN, ROUTES.SIGNUP];

interface MenuContextValue {
  menus: MenuNode[];
  isLoadingMenus: boolean;
  refreshMenus: () => Promise<void>;
  findMenuByCode: (menuCode: string) => MenuNode | null;
}

const MenuContext = createContext<MenuContextValue>({
  menus: [],
  isLoadingMenus: false,
  refreshMenus: async () => {},
  findMenuByCode: () => null,
});

function searchByCode(nodes: MenuNode[], menuCode: string): MenuNode | null {
  for (const node of nodes) {
    if (node.menuCode === menuCode) return node;
    const found = searchByCode(node.children, menuCode);
    if (found) return found;
  }
  return null;
}

/** 하위 화면에서 현재 메뉴 트리나 특정 메뉴의 canWrite 여부를 조회하는 훅 */
export function useMenuTree() {
  return useContext(MenuContext);
}

interface AppShellProps {
  initialMenus: MenuNode[];
  children: React.ReactNode;
}

/**
 * [전역 앱 셸]
 * - /login, /signup에서는 사이드바·헤더 없이 순수 children만 렌더링
 * - 그 외 경로에서는 좌측 계층형 Sidebar + 상단 Header + 메인 콘텐츠 영역을 구성
 */
export function AppShell({ initialMenus, children }: AppShellProps) {
  const pathname = usePathname();
  const { roleLevel, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [menus, setMenus] = useState<MenuNode[]>(initialMenus);
  const [isLoadingMenus, setIsLoadingMenus] = useState<boolean>(
    initialMenus.length === 0,
  );
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  const isAuthPage = AUTH_ONLY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  const refreshMenus = useCallback(async () => {
    setIsLoadingMenus(true);
    try {
      const tree = await menuApi.getTree();
      setMenus(tree);
    } catch {
      // API 일시 장애 시 기존 메뉴 상태 유지
    } finally {
      setIsLoadingMenus(false);
    }
  }, []);

  // 로그인·로그아웃으로 roleLevel이나 인증 상태가 바뀌면 메뉴 트리를 즉시 재조회
  useEffect(() => {
    if (isAuthLoading || isAuthPage) return;
    refreshMenus();
  }, [isAuthLoading, isAuthenticated, roleLevel, isAuthPage, refreshMenus]);

  const findMenuByCode = useCallback(
    (menuCode: string) => searchByCode(menus, menuCode),
    [menus],
  );

  const contextValue: MenuContextValue = {
    menus,
    isLoadingMenus,
    refreshMenus,
    findMenuByCode,
  };

  if (isAuthPage) {
    return (
      <MenuContext.Provider value={contextValue}>
        {children}
      </MenuContext.Provider>
    );
  }

  return (
    <MenuContext.Provider value={contextValue}>
      <div className="flex min-h-screen bg-[#F8F9FA] text-[#111827]">
        <Sidebar
          menus={menus}
          isLoadingMenus={isLoadingMenus}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            menus={menus}
            onOpenMobileSidebar={() => setMobileOpen(true)}
          />
          <main className="flex-1 px-4 py-6 lg:px-8 lg:py-7">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </MenuContext.Provider>
  );
}
