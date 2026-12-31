"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMenuTree } from "../../components/layout/AppShell";
import { useAuth } from "../../hooks/useAuth";
import { noticeApi } from "../../lib/api/noticeApi";
import { ApiError } from "next/dist/server/api-utils";
import type { NoticeDetail, NoticeItem } from "../../lib/types/notice";
import { formatDate, formatDateTime } from "../../lib/util/date";

const PAGE_SIZE = 10;

export default function NoticesPage() {
  const { isAdmin } = useAuth();
  const { findMenuByCode } = useMenuTree();
  const noticeMenu = findMenuByCode("NOTICE_LIST");
  // 실제 권한 차단 주체는 백엔드 @RequireRoleLevel(90)이며, UI는 버튼 노출만 제어합니다.
  const canManageNotice = isAdmin || Boolean(noticeMenu?.canWrite);

  const [keywordInput, setKeywordInput] = useState<string>("");
  const [appliedKeyword, setAppliedKeyword] = useState<string>("");
  const [page, setPage] = useState<number>(0);

  const [items, setItems] = useState<NoticeItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 상세 모달 상태
  const [detail, setDetail] = useState<NoticeDetail | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // 작성·수정 모달 상태
  const [editorMode, setEditorMode] = useState<"CREATE" | "EDIT" | null>(null);
  const [editingNoticeId, setEditingNoticeId] = useState<number | null>(null);
  const [formTitle, setFormTitle] = useState<string>("");
  const [formContent, setFormContent] = useState<string>("");
  const [formPinned, setFormPinned] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const fetchNotices = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await noticeApi.getNotices({
        keyword: appliedKeyword || undefined,
        page,
        size: PAGE_SIZE,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "공지사항 목록을 불러오지 못했습니다.",
      );
      setItems([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, [appliedKeyword, page]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = keywordInput.trim();
    setKeywordInput(trimmed);
    setAppliedKeyword(trimmed);
    setPage(0);
  };

  const openDetail = async (noticeId: number) => {
    setIsDetailOpen(true);
    setIsDetailLoading(true);
    setDetail(null);
    setDetailError(null);
    setConfirmDelete(false);

    try {
      const data = await noticeApi.getNoticeDetail(noticeId);
      setDetail(data);
      // 목록 화면의 조회수도 즉시 동기화
      setItems((prev) =>
        prev.map((row) =>
          row.noticeId === noticeId
            ? { ...row, viewCount: data.viewCount }
            : row,
        ),
      );
    } catch (err) {
      setDetailError(
        err instanceof ApiError
          ? err.message
          : "공지 상세 내용을 불러오지 못했습니다.",
      );
    } finally {
      setIsDetailLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditorMode("CREATE");
    setEditingNoticeId(null);
    setFormTitle("");
    setFormContent("");
    setFormPinned(false);
    setFormError(null);
  };

  const openEditModal = (target: NoticeDetail) => {
    setIsDetailOpen(false);
    setConfirmDelete(false);
    setEditorMode("EDIT");
    setEditingNoticeId(target.noticeId);
    setFormTitle(target.title);
    setFormContent(target.content);
    setFormPinned(target.isPinned);
    setFormError(null);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const title = formTitle.trim();
    const content = formContent.trim();

    if (!title) {
      setFormError("공지 제목을 입력해 주세요.");
      return;
    }
    if (!content) {
      setFormError("공지 내용을 입력해 주세요.");
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      if (editorMode === "CREATE") {
        await noticeApi.createNotice({ title, content, isPinned: formPinned });
        setPage(0);
      } else if (editorMode === "EDIT" && editingNoticeId !== null) {
        await noticeApi.updateNotice({
          noticeId: editingNoticeId,
          title,
          content,
          isPinned: formPinned,
        });
      }
      setEditorMode(null);
      await fetchNotices();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "공지사항 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!detail) return;
    setIsDeleting(true);
    setDetailError(null);
    try {
      await noticeApi.deleteNotice({ noticeId: detail.noticeId });
      setIsDetailOpen(false);
      setDetail(null);
      setConfirmDelete(false);
      await fetchNotices();
    } catch (err) {
      setDetailError(
        err instanceof ApiError
          ? err.message
          : "공지사항 삭제 중 오류가 발생했습니다.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 상단 제목 & 관리자 작성 버튼 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
            공지목록
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            서비스 업데이트와 학습 콘텐츠 안내 사항을 확인할 수 있습니다.
          </p>
        </div>
        {canManageNotice && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#18181B] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#27272A]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            공지 작성
          </button>
        )}
      </div>

      {/* 검색 바 */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E5E7EB] bg-white p-4">
        <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="제목 또는 내용 검색"
              className="h-9 w-full rounded-[6px] border border-[#D1D5DB] bg-white pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-[6px] border border-[#D1D5DB] bg-white px-3.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
          >
            검색
          </button>
        </form>
        <p className="tabular-nums text-xs text-[#6B7280]">
          총 <span className="font-semibold text-[#111827]">{totalCount}</span>
          건
        </p>
      </section>

      {errorMessage && (
        <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {errorMessage}
        </div>
      )}

      {/* 목록 테이블 */}
      <section className="overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-sm text-[#6B7280]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />
            공지사항을 불러오는 중입니다...
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-[#6B7280]">
            등록된 공지사항이 없습니다.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-medium text-[#6B7280]">
                <tr>
                  <th className="w-20 px-4 py-3 text-center">구분</th>
                  <th className="px-4 py-3">제목</th>
                  <th className="w-32 px-4 py-3">작성자</th>
                  <th className="w-24 px-4 py-3 text-center">조회</th>
                  <th className="w-28 px-4 py-3 text-center">등록일</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {items.map((item) => (
                  <tr
                    key={item.noticeId}
                    onClick={() => openDetail(item.noticeId)}
                    className="cursor-pointer transition-colors hover:bg-[#F9FAFB]"
                  >
                    <td className="px-4 py-3 text-center">
                      {item.isPinned ? (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                          <Pin className="h-3 w-3" strokeWidth={1.75} />
                          고정
                        </span>
                      ) : (
                        <span className="tabular-nums text-xs text-[#9CA3AF]">
                          {item.noticeId}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#111827]">
                      {item.title}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B7280]">
                      {item.authorNickname}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-center text-xs text-[#6B7280]">
                      {item.viewCount}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-center text-xs text-[#6B7280]">
                      {formatDate(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            이전
          </button>
          <span className="tabular-nums px-2 text-xs text-[#6B7280]">
            <span className="font-semibold text-[#111827]">{page + 1}</span> /{" "}
            {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
          >
            다음
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* 공지 상세 모달 */}
      {isDetailOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4 backdrop-blur-[1px]"
          onClick={() => {
            setIsDetailOpen(false);
            setConfirmDelete(false);
          }}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] px-6 py-4">
              <div className="min-w-0">
                {detail?.isPinned && (
                  <span className="mb-1.5 inline-flex items-center gap-1 rounded-[4px] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                    <Pin className="h-3 w-3" strokeWidth={1.75} />
                    고정 공지
                  </span>
                )}
                <h2 className="text-lg font-semibold text-[#111827]">
                  {detail ? detail.title : "공지 상세"}
                </h2>
                {detail && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                    <span>{detail.authorNickname}</span>
                    <span className="tabular-nums">
                      {formatDateTime(detail.createdAt)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {detail.viewCount}
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsDetailOpen(false);
                  setConfirmDelete(false);
                }}
                aria-label="상세 닫기"
                className="rounded-[6px] p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {isDetailLoading ? (
                <div className="flex items-center justify-center py-12 text-sm text-[#6B7280]">
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                    strokeWidth={1.75}
                  />
                  불러오는 중...
                </div>
              ) : detailError ? (
                <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
                  {detailError}
                </div>
              ) : (
                detail && (
                  <div className="whitespace-pre-wrap text-sm leading-7 text-[#1F2937]">
                    {detail.content}
                  </div>
                )
              )}
            </div>

            {canManageNotice && detail && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB] px-6 py-3">
                {confirmDelete ? (
                  <>
                    <span className="text-xs font-medium text-[#B91C1C]">
                      이 공지사항을 삭제하시겠습니까?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="h-8 rounded-[6px] border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB]"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={handleDelete}
                        className="h-8 rounded-[6px] bg-[#B91C1C] px-3 text-xs font-medium text-white hover:bg-[#991B1B] disabled:opacity-50"
                      >
                        {isDeleting ? "삭제 중..." : "삭제 확인"}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#FECACA] bg-white px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      삭제
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(detail)}
                      className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#18181B] px-3 text-xs font-medium text-white hover:bg-[#27272A]"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      수정
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 공지 작성·수정 모달 */}
      {editorMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4 backdrop-blur-[1px]"
          onClick={() => {
            if (!isSaving) setEditorMode(null);
          }}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-2xl flex-col overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
              <h2 className="text-base font-semibold text-[#111827]">
                {editorMode === "CREATE" ? "공지사항 작성" : "공지사항 수정"}
              </h2>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setEditorMode(null)}
                aria-label="작성 창 닫기"
                className="rounded-[6px] p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              {formError && (
                <div className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="notice-title"
                  className="mb-1.5 block text-xs font-medium text-[#374151]"
                >
                  제목
                </label>
                <input
                  id="notice-title"
                  type="text"
                  maxLength={200}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="공지 제목을 입력하세요 (최대 200자)"
                  className="h-9 w-full rounded-[6px] border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="notice-content"
                  className="mb-1.5 block text-xs font-medium text-[#374151]"
                >
                  본문
                </label>
                <textarea
                  id="notice-content"
                  rows={8}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="공지 내용을 입력하세요"
                  className="w-full rounded-[6px] border border-[#D1D5DB] bg-white p-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#374151]">
                <input
                  type="checkbox"
                  checked={formPinned}
                  onChange={(e) => setFormPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D1D5DB] accent-[#18181B]"
                />
                목록 상단에 고정
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB] px-6 py-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setEditorMode(null)}
                className="h-9 rounded-[6px] border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-9 rounded-[6px] bg-[#18181B] px-4 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
              >
                {isSaving
                  ? "저장 중..."
                  : editorMode === "CREATE"
                    ? "등록"
                    : "저장"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
