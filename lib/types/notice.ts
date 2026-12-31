/** 공지사항 목록 행 (NoticeItemDto) */
export interface NoticeItem {
  noticeId: number;
  title: string;
  isPinned: boolean;
  viewCount: number;
  authorUserId: number;
  authorNickname: string;
  createdAt: string;
  updatedAt: string;
}

/** 공지사항 상세 (NoticeDetailDto) */
export interface NoticeDetail extends NoticeItem {
  content: string;
}

/** POST /api/v1/notices/create 요청 */
export interface NoticeCreatePayload {
  title: string;
  content: string;
  isPinned: boolean;
}

/** POST /api/v1/notices/update 요청 */
export interface NoticeUpdatePayload {
  noticeId: number;
  title: string;
  content: string;
  isPinned: boolean;
}

/** POST /api/v1/notices/delete 요청 */
export interface NoticeDeletePayload {
  noticeId: number;
}
