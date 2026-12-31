import { requireRoleLevel } from "../../../auth/guard";
import { ROLE_LEVEL } from "../../../config/constants";

/** [5000] 이미지 & GIF 업로드 — 관리자(Level 90) 미만 접근 시 서버에서 즉시 차단 */
export default async function AdminMediaUploadPage() {
  await requireRoleLevel(ROLE_LEVEL.ADMIN);

  return (
    <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-6">
      <h1 className="text-[18px] font-semibold text-[#111827]">
        이미지 & GIF 업로드
      </h1>
      <p className="mt-1.5 text-[13.5px] text-[#6B7280]">
        관리자 권한(Level 90) 확인 완료 — Step 5에서 단어·예문 선택형 미디어
        업로드 워크스페이스가 연결됩니다.
      </p>
    </div>
  );
}
