"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Image as ImageIcon,
  Loader2,
  PlaySquare,
  Volume2,
  X,
} from "lucide-react";
import { MediaFrame } from "../custom_ui/MediaFrame";
import { useTts } from "../../hooks/useTts";
import { wordApi } from "../../lib/api/wordApi";
import { ApiError } from "next/dist/server/api-utils";
import type {
  MediaKind,
  WordDetailPopup,
  WordDetailTab,
} from "../../lib/types/word";
import { splitByHighlight } from "../../lib/util/highlight";

const POS_LABEL_MAP: Record<string, string> = {
  NOUN: "명사",
  VERB: "동사",
  ADJ: "형용사",
  ADJECTIVE: "형용사",
  ADV: "부사",
  ADVERB: "부사",
  PRON: "대명사",
  PREP: "전치사",
  CONJ: "접속사",
  INTERJ: "감탄사",
  DET: "한정사",
  NUM: "수사",
};

const FORM_TYPE_LABEL_MAP: Record<string, string> = {
  PLURAL: "복수형",
  PAST: "과거형",
  PAST_PARTICIPLE: "과거분사",
  PRESENT_PARTICIPLE: "현재분사",
  THIRD_PERSON_SINGULAR: "3인칭 단수",
  COMPARATIVE: "비교급",
  SUPERLATIVE: "최상급",
  VARIANT: "철자 변이",
};

/** 영문 품사 코드를 한글 라벨로 변환합니다. */
export function getPartOfSpeechLabel(pos: string | null | undefined): string {
  if (!pos) return "품사 미지정";
  const upper = pos.toUpperCase();
  return POS_LABEL_MAP[upper] || upper;
}

function getFormTypeLabel(formType: string): string {
  const upper = formType.toUpperCase();
  return FORM_TYPE_LABEL_MAP[upper] || formType;
}

interface WordDetailModalProps {
  lexemeId: number | null;
  onClose: () => void;
  /** 예문 화면에서 팝업을 열 때 기본 탭을 EXAMPLE로 지정 가능 */
  initialPrimaryTab?: WordDetailTab;
  initialMediaTab?: MediaKind;
}

/**
 * [영단어 상세 팝업]
 * - [영단어 / 예문] × [이미지(PNG/JPG) / GIF] 2단 전환
 * - 팝업 오픈 시 1회 API 호출로 전체 의미·활용형·미디어·예문을 묶어 조회
 * - 미등록 미디어는 MediaFrame이 자동으로 '준비중' SVG를 표시
 */
export function WordDetailModal({
  lexemeId,
  onClose,
  initialPrimaryTab = "WORD",
  initialMediaTab = "IMAGE",
}: WordDetailModalProps) {
  const [detail, setDetail] = useState<WordDetailPopup | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [primaryTab, setPrimaryTab] =
    useState<WordDetailTab>(initialPrimaryTab);
  const [mediaTab, setMediaTab] = useState<MediaKind>(initialMediaTab);

  const { playingKey, speak, stop } = useTts();

  // lexemeId가 열릴 때마다 탭 초기화 및 상세 API 1회 호출
  useEffect(() => {
    if (lexemeId === null) {
      stop();
      return;
    }

    let active = true;
    setPrimaryTab(initialPrimaryTab);
    setMediaTab(initialMediaTab);
    setDetail(null);
    setIsLoading(true);
    setErrorMessage(null);

    wordApi
      .getWordDetail(lexemeId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : "단어 상세 정보를 불러오지 못했습니다.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      stop();
    };
  }, [lexemeId, initialPrimaryTab, initialMediaTab, stop]);

  // ESC 닫기 및 모달 오픈 시 배경 스크롤 잠금
  useEffect(() => {
    if (lexemeId === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lexemeId, onClose]);

  if (lexemeId === null) return null;

  const activeWordMedia = detail
    ? mediaTab === "GIF"
      ? detail.wordGifs
      : detail.wordImages
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-detail-title"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="word-detail-title"
                className="text-2xl font-semibold tracking-tight text-[#111827]"
              >
                {detail ? detail.headword : "불러오는 중..."}
              </h2>
              {detail?.phoneticText && (
                <span className="text-sm text-[#6B7280]">
                  {detail.phoneticText}
                </span>
              )}
              {detail && (
                <button
                  type="button"
                  onClick={() =>
                    speak({
                      key: `modal-word-${detail.lexemeId}`,
                      text: detail.wordTtsText || detail.headword,
                      audioUrl: detail.wordAudioUrl,
                      locale: detail.wordTtsLocale,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                    playingKey === `modal-word-${detail.lexemeId}`
                      ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                      : "border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F9FAFB]"
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {playingKey === `modal-word-${detail.lexemeId}`
                    ? "정지"
                    : "발음 듣기"}
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="팝업 닫기"
            className="rounded-[6px] p-1.5 text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* 2단 전환 탭 ([영단어 / 예문] × [이미지 / GIF]) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-6 py-3">
          <div className="inline-flex rounded-[6px] border border-[#E5E7EB] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setPrimaryTab("WORD")}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
                primaryTab === "WORD"
                  ? "bg-[#18181B] text-white"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              영단어
            </button>
            <button
              type="button"
              onClick={() => setPrimaryTab("EXAMPLE")}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
                primaryTab === "EXAMPLE"
                  ? "bg-[#18181B] text-white"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              예문
              {detail && (
                <span className="tabular-nums text-[11px] opacity-80">
                  {detail.examples.length}
                </span>
              )}
            </button>
          </div>

          <div className="inline-flex rounded-[6px] border border-[#E5E7EB] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setMediaTab("IMAGE")}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
                mediaTab === "IMAGE"
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              이미지 (PNG/JPG)
            </button>
            <button
              type="button"
              onClick={() => setMediaTab("GIF")}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${
                mediaTab === "GIF"
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <PlaySquare className="h-3.5 w-3.5" strokeWidth={1.75} />
              GIF
            </button>
          </div>
        </div>

        {/* 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-[#6B7280]">
              <Loader2 className="h-6 w-6 animate-spin" strokeWidth={1.75} />
              <p className="mt-2.5 text-sm">단어 정보를 불러오는 중입니다...</p>
            </div>
          ) : errorMessage ? (
            <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
              {errorMessage}
            </div>
          ) : detail && primaryTab === "WORD" ? (
            <div className="space-y-6">
              {/* 영단어 미디어 영역 */}
              {activeWordMedia.length > 0 ? (
                <div
                  className={`grid gap-3 ${
                    activeWordMedia.length > 1
                      ? "sm:grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  {activeWordMedia.map((media, idx) => (
                    <MediaFrame
                      key={`${media.mediaId ?? media.assetUrl}-${idx}`}
                      src={media.assetUrl}
                      kind={mediaTab}
                      alt={media.altText || detail.headword}
                    />
                  ))}
                </div>
              ) : (
                <div className="mx-auto max-w-lg">
                  <MediaFrame
                    src={null}
                    kind={mediaTab}
                    alt={detail.headword}
                  />
                </div>
              )}

              {/* 활용형 (lexeme_forms 데이터가 있을 때만 표시) */}
              {detail.forms.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                    활용형
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {detail.forms.map((form) => (
                      <span
                        key={form.formId}
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-xs text-[#111827]"
                      >
                        <span className="text-[#6B7280]">
                          {getFormTypeLabel(form.formType)}
                        </span>
                        <span className="font-medium">{form.surfaceForm}</span>
                        {form.isIrregular && (
                          <span className="rounded bg-[#FEF2F2] px-1 text-[10px] font-medium text-[#B91C1C]">
                            불규칙
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* 품사별 뜻 · 영영 정의 · 용법 팁 */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                  의미 및 용법 ({detail.senses.length})
                </h3>
                <div className="space-y-2.5">
                  {detail.senses.map((sense, index) => (
                    <article
                      key={sense.senseId}
                      className="rounded-[8px] border border-[#E5E7EB] bg-white p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums text-xs font-medium text-[#9CA3AF]">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="rounded-[4px] bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-medium text-[#374151]">
                          {getPartOfSpeechLabel(sense.partOfSpeech)}
                        </span>
                        {sense.topicNameKo && (
                          <span className="rounded-[4px] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                            {sense.topicNameKo}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm font-medium text-[#111827]">
                        {sense.glossTextKo?.trim() ||
                          sense.definitionOrigin ||
                          "번역 준비 중입니다."}
                      </p>

                      {sense.glossTextKo?.trim() && sense.definitionOrigin && (
                        <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                          {sense.definitionOrigin}
                        </p>
                      )}

                      {sense.usageNoteKo && (
                        <p className="mt-2.5 rounded-[6px] bg-[#F9FAFB] px-3 py-2 text-xs leading-relaxed text-[#4B5563]">
                          {sense.usageNoteKo}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            </div>
          ) : detail && primaryTab === "EXAMPLE" ? (
            <div className="space-y-4">
              {detail.examples.length === 0 ? (
                <div className="rounded-[8px] border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-12 text-center text-sm text-[#6B7280]">
                  등록된 예문이 없습니다.
                </div>
              ) : (
                detail.examples.map((ex) => {
                  const mediaList = mediaTab === "GIF" ? ex.gifs : ex.images;
                  const segments = splitByHighlight(
                    ex.content,
                    ex.highlightWord,
                  );
                  const playKey = `modal-ex-${ex.sentenceId}`;

                  return (
                    <article
                      key={ex.sentenceId}
                      className="rounded-[8px] border border-[#E5E7EB] bg-white p-4"
                    >
                      {mediaList.length > 0 ? (
                        <div
                          className={`grid gap-2.5 ${
                            mediaList.length > 1
                              ? "sm:grid-cols-2"
                              : "grid-cols-1"
                          }`}
                        >
                          {mediaList.map((media, idx) => (
                            <MediaFrame
                              key={`${media.mediaId ?? media.assetUrl}-${idx}`}
                              src={media.assetUrl}
                              kind={mediaTab}
                              alt={media.altText || ex.content}
                            />
                          ))}
                        </div>
                      ) : (
                        <MediaFrame
                          src={null}
                          kind={mediaTab}
                          alt={ex.content}
                        />
                      )}

                      <div className="mt-3.5 flex items-start justify-between gap-3">
                        <p className="text-[15px] leading-relaxed text-[#111827]">
                          {segments.map((seg, idx) =>
                            seg.isMatch ? (
                              <mark
                                key={idx}
                                className="rounded bg-[#EFF6FF] px-1 font-semibold text-[#2563EB]"
                              >
                                {seg.text}
                              </mark>
                            ) : (
                              <span key={idx}>{seg.text}</span>
                            ),
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            speak({
                              key: playKey,
                              text: ex.content,
                              locale: ex.ttsLocale,
                            })
                          }
                          aria-label="예문 듣기"
                          className={`shrink-0 rounded-[6px] border p-2 transition-colors ${
                            playingKey === playKey
                              ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                              : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]"
                          }`}
                        >
                          <Volume2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>

                      <p className="mt-1.5 text-sm text-[#6B7280]">
                        {ex.translationKo?.trim() ||
                          "한국어 번역 준비 중입니다."}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
