"use client";

import { useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  PlaySquare,
  RotateCcw,
  Search,
  Volume2,
} from "lucide-react";
import {
  WordDetailModal,
  getPartOfSpeechLabel,
} from "../../../../components/words/WordDetailModal";
import { useTts } from "../../../../hooks/useTts";
import { useWordSearch } from "../../../../hooks/useWordSearch";

export default function EnglishWordsPage() {
  const {
    topics,
    selectedTopic,
    keywordInput,
    setKeywordInput,
    appliedKeyword,
    page,
    setPage,
    items,
    totalCount,
    totalPages,
    isLoading,
    errorMessage,
    changeTopic,
    submitSearch,
    resetFilters,
  } = useWordSearch(12);

  const { playingKey, speak } = useTts();
  const [selectedLexemeId, setSelectedLexemeId] = useState<number | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitSearch();
  };

  return (
    <div className="space-y-5">
      {/* 상단 제목 */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
            영어 단어
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            주제별 단어를 검색하고 카드를 눌러 발음·활용형·예문·이미지/GIF를
            확인하세요.
          </p>
        </div>
        <p className="tabular-nums text-xs text-[#6B7280]">
          총{" "}
          <span className="font-semibold text-[#111827]">
            {totalCount.toLocaleString()}
          </span>
          개
        </p>
      </div>

      {/* 검색 + Topic 칩 영역 */}
      <section className="space-y-3 rounded-[10px] border border-[#E5E7EB] bg-white p-4">
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="영단어 또는 한국어 뜻을 입력하세요"
              className="h-9 w-full rounded-[6px] border border-[#D1D5DB] bg-white pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-[6px] bg-[#18181B] px-4 text-sm font-medium text-white transition-colors hover:bg-[#27272A]"
          >
            검색
          </button>
          {(selectedTopic || appliedKeyword) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#D1D5DB] bg-white px-3 text-sm text-[#4B5563] transition-colors hover:bg-[#F9FAFB]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              초기화
            </button>
          )}
        </form>

        {/* Topic 필터 칩 */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => changeTopic("")}
            className={`rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors ${
              selectedTopic === ""
                ? "border-[#18181B] bg-[#18181B] text-white"
                : "border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563] hover:bg-[#F3F4F6]"
            }`}
          >
            전체
          </button>
          {topics.map((topic) => (
            <button
              key={topic.topicCode}
              type="button"
              onClick={() => changeTopic(topic.topicCode)}
              className={`rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedTopic === topic.topicCode
                  ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                  : "border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563] hover:bg-[#F3F4F6]"
              }`}
            >
              {topic.topicNameKo}{" "}
              <span className="tabular-nums opacity-70">{topic.wordCount}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 오류 표시 */}
      {errorMessage && (
        <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {errorMessage}
        </div>
      )}

      {/* 단어 카드 그리드 */}
      {isLoading ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[156px] animate-pulse rounded-[10px] border border-[#E5E7EB] bg-white p-4"
            >
              <div className="h-5 w-28 rounded bg-[#F3F4F6]" />
              <div className="mt-3 h-4 w-full rounded bg-[#F3F4F6]" />
              <div className="mt-2 h-4 w-2/3 rounded bg-[#F3F4F6]" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#D1D5DB] bg-white px-6 py-16 text-center text-sm text-[#6B7280]">
          조건에 맞는 단어가 없습니다. 다른 주제나 검색어를 입력해 보세요.
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((word) => {
            const playKey = `card-word-${word.lexemeId}`;
            const displayMeaning =
              word.glossTextKo?.trim() ||
              word.definitionOrigin ||
              "번역 준비 중입니다.";

            return (
              <article
                key={word.lexemeId}
                onClick={() => setSelectedLexemeId(word.lexemeId)}
                className="group flex cursor-pointer flex-col justify-between rounded-[10px] border border-[#E5E7EB] bg-white p-4 transition-colors hover:border-[#2563EB]/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold tracking-tight text-[#111827] group-hover:text-[#2563EB]">
                        {word.headword}
                      </h2>
                      {word.phoneticText && (
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          {word.phoneticText}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speak({
                          key: playKey,
                          text: word.headword,
                          audioUrl: word.wordAudioUrl,
                          locale: word.wordTtsLocale,
                        });
                      }}
                      aria-label={`${word.headword} 발음 듣기`}
                      className={`shrink-0 rounded-[6px] border p-1.5 transition-colors ${
                        playingKey === playKey
                          ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                          : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]"
                      }`}
                    >
                      <Volume2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#374151]">
                    {displayMeaning}
                  </p>
                </div>

                {/* 하단 메타 배지 */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F4F6] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {word.topicNameKo && (
                      <span className="rounded-[4px] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                        {word.topicNameKo}
                      </span>
                    )}
                    <span className="rounded-[4px] bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-medium text-[#4B5563]">
                      {getPartOfSpeechLabel(word.partOfSpeech)}
                    </span>
                    <span className="tabular-nums text-[11px] text-[#9CA3AF]">
                      의미 {word.senseCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <span
                      title={word.hasImage ? "이미지 등록됨" : "이미지 준비중"}
                      className={`inline-flex items-center rounded-[4px] p-1 ${
                        word.hasImage
                          ? "bg-[#F0FDF4] text-[#166534]"
                          : "bg-[#F9FAFB] text-[#D1D5DB]"
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                    <span
                      title={word.hasGif ? "GIF 등록됨" : "GIF 준비중"}
                      className={`inline-flex items-center rounded-[4px] p-1 ${
                        word.hasGif
                          ? "bg-[#F0FDF4] text-[#166534]"
                          : "bg-[#F9FAFB] text-[#D1D5DB]"
                      }`}
                    >
                      <PlaySquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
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
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
          >
            다음
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* 상세 팝업 */}
      <WordDetailModal
        lexemeId={selectedLexemeId}
        onClose={() => setSelectedLexemeId(null)}
      />
    </div>
  );
}
