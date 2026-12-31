/**
 * [계층형 사이드 메뉴 노드]
 * Spring Boot MenuNodeDto 응답과 1:1로 일치합니다.
 * - menuPath: 폴더 메뉴(학습, 영어, 공지사항 등)는 null
 * - canWrite: 현재 사용자의 roleLevel >= minWriteRoleLevel 여부
 * - children: 하위 메뉴 배열 (재귀 구조)
 */
export interface MenuNode {
  menuId: number;
  parentMenuId: number | null;
  menuCode: string;
  menuLevelCode: number;
  depth: number;
  menuName: string;
  menuPath: string | null;
  iconName: string | null;
  minReadRoleLevel: number;
  minWriteRoleLevel: number;
  sortOrder: number;
  canWrite: boolean;
  isVisible: boolean;
  children: MenuNode[];
}
