import { redirect } from "next/navigation";
import { ROUTES } from "../config/routes";

/**
 * [루트 진입 페이지]
 * '/' 접속 시 기본 메인 화면인 대시보드(/dashboard)로 즉시 이동시킵니다.
 */
export default function HomePage() {
  redirect(ROUTES.DASHBOARD);
}
