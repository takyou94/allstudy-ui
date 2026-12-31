import { requireRoleLevel } from "../../../auth/guard";
import { ROLE_LEVEL } from "../../../config/constants";

/** [4000] 메뉴 권한 관리 — 관리자(Level 90) 미만 접근 시 서버에서 즉시 차단 */
export default async function AdminMenuPage() {
  await requireRoleLevel(ROLE_LEVEL.ADMIN);

  return (
    <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-6">
      <h1 className="text-[18px] font-semibold text-[#111827]">
        메뉴 권한 관리
      </h1>
      <p className="mt-1.5 text-[13.5px] text-[#6B7280]">
        관리자 권한(Level 90) 확인 완료 — Step 5에서 계층형 메뉴 편집기가
        연결됩니다.
      </p>
    </div>
  );
}
