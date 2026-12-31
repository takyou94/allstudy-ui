import { clientApi } from "../clientApi";
import type { MenuNode } from "../types/menu";

/**
 * [메뉴 도메인 클라이언트 API]
 * BFF 프록시(/api/proxy)를 통해 현재 세션 권한에 맞는 메뉴 트리를 조회합니다.
 */
export const menuApi = {
  /** 사이드바 노출용: 현재 사용자 권한 레벨 기준 계층형 메뉴 트리 조회 */
  getTree() {
    return clientApi.get<MenuNode[]>("/api/v1/menus/tree");
  },

  /** [관리자 전용(4000)] 숨김 메뉴 포함 전체 활성 메뉴 트리 조회 */
  getAdminMenus() {
    return clientApi.get<MenuNode[]>("/api/v1/admin/menus");
  },
};
