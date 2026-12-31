import { clientApi } from "../clientApi";
import type { PageResponse } from "../types/common";
import type {
  NoticeCreatePayload,
  NoticeDeletePayload,
  NoticeDetail,
  NoticeItem,
  NoticeUpdatePayload,
} from "../types/notice";

/**
 * [공지목록(3100) 클라이언트 API]
 * - 조회(GET): 누구나 호출 가능
 * - 작성·수정·삭제(POST): 백엔드 @RequireRoleLevel(90)에서 관리자 여부 2중 검증
 */
export const noticeApi = {
  /** 공지사항 목록 조회 (고정 공지 우선 + 최신순) */
  getNotices(params: { keyword?: string; page?: number; size?: number }) {
    return clientApi.get<PageResponse<NoticeItem>>("/api/v1/notices", params);
  },

  /** 공지사항 상세 조회 (호출 시 서버에서 viewCount +1 증가) */
  getNoticeDetail(noticeId: number) {
    return clientApi.get<NoticeDetail>(`/api/v1/notices/${noticeId}`);
  },

  /** [관리자] 공지사항 등록 */
  createNotice(payload: NoticeCreatePayload) {
    return clientApi.post<number>("/api/v1/notices/create", payload);
  },

  /** [관리자] 공지사항 수정 */
  updateNotice(payload: NoticeUpdatePayload) {
    return clientApi.post<null>("/api/v1/notices/update", payload);
  },

  /** [관리자] 공지사항 삭제 (Soft Delete) */
  deleteNotice(payload: NoticeDeletePayload) {
    return clientApi.post<null>("/api/v1/notices/delete", payload);
  },
};
