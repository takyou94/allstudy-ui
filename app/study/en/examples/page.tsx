"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  PlaySquare,
  RotateCcw,
  Search,
  Volume2,
} from "lucide-react";
import { MediaFrame } from "../../../../components/custom_ui/MediaFrame";
import { WordDetailModal } from "../../../../components/words/WordDetailModal";
import { useTts } from "../../../../hooks/useTts";
import { wordApi } from "../../../../lib/api/wordApi";
import { ApiError } from "next/dist/server/api-utils";
import type {
  ExampleListItem,
  MediaKind,
  TopicSummary,
} from "../../../../lib/types/word";
import { splitByHighlight } from "../../../../lib/util/highlight";
import { pickFirstMediaUrl } from "../../../../lib/util/media";

const PAGE_SIZE = 9;

export default function EnglishExamplesPage() {
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>("");
  const [keywordInput, setKeywordInput] = useState<string>("");
  const [appliedKeyword, setAppliedKeyword] = useState<string>("");
  const [mediaKind, setMediaKind] = useState<MediaKind>("IMAGE");
  const [page, setPage] = useState<number>(0);

  const [items, setItems] = useState<ExampleListItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedLexemeId, setSelectedLexemeId] = useState<number | null>(null);

  const requestIdRef = useRef(0);
  const { playingKey, speak } = useTts();

  useEffect(() => {
    let active = true;
    wordApi
      .getTopics()
      .then((data) => {
        if (active) setTopics(data);
      })
      .catch(() => {
        if (active) setTopics([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchExamples = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await wordApi.searchExamples({
        topic: selectedTopic || undefined,
        keyword: appliedKeyword || undefined,
        page,
        size: PAGE_SIZE,
      });

      if (reqId !== requestIdRef.current) return;
      setItems(res.items);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "예문 목록을 불러오는 중 오류가 발생했습니다.",
      );
      setItems([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [selectedTopic, appliedKeyword, page]);

  useEffect(() => {
    fetchExamples();
  }, [fetchExamples]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = keywordInput.trim();
    setKeywordInput(trimmed);
    setAppliedKeyword(trimmed);
    setPage(0);
  };

  const resetFilters = () => {
    setSelectedTopic("");
    setKeywordInput("");
    setAppliedKeyword("");
    setPage(0);
  };

  return (
    <div className="space-y-5">
      {/* 상단 제목 + 이미지/GIF 전환 토글 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
            영어 예문
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            핵심 어형이 강조된 예문을 듣고, 연결된 단어의 상세 팝업까지 바로
            열어 보세요.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="tabular-nums text-xs text-[#6B7280]">
            총{" "}
            <span className="font-semibold text-[#111827]">
              {totalCount.toLocaleString()}
            </span>
            개
          </span>
          <div className="inline-flex rounded-[6px] border border-[#E5E7EB] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setMediaKind("IMAGE")}
              className={`inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-xs font-medium transition-colors ${
                mediaKind === "IMAGE"
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              이미지
            </button>
            <button
              type="button"
              onClick={() => setMediaKind("GIF")}
              className={`inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-xs font-medium transition-colors ${
                mediaKind === "GIF"
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <PlaySquare className="h-3.5 w-3.5" strokeWidth={1.75} />
              GIF
            </button>
          </div>
        </div>
      </div>

      {/* 검색 + Topic 칩 */}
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
              placeholder="단어, 영문 예문 또는 한국어 해석을 검색하세요"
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

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedTopic("");
              setPage(0);
            }}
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
              onClick={() => {
                setSelectedTopic(topic.topicCode);
                setPage(0);
              }}
              className={`rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedTopic === topic.topicCode
                  ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                  : "border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563] hover:bg-[#F3F4F6]"
              }`}
            >
              {topic.topicNameKo}
            </button>
          ))}
        </div>
      </section>

      {errorMessage && (
        <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {errorMessage}
        </div>
      )}

      {/* 예문 카드 목록 */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-[10px] border border-[#E5E7EB] bg-white p-4"
            >
              <div className="aspect-video w-full rounded-[8px] bg-[#F3F4F6]" />
              <div className="mt-3 h-4 w-full rounded bg-[#F3F4F6]" />
              <div className="mt-2 h-4 w-2/3 rounded bg-[#F3F4F6]" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#D1D5DB] bg-white px-6 py-16 text-center text-sm text-[#6B7280]">
          조건에 맞는 예문이 없습니다.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const mediaSrc = pickFirstMediaUrl(
              mediaKind === "GIF" ? item.gifs : item.images,
            );
            const segments = splitByHighlight(item.content, item.highlightWord);
            const playKey = `example-${item.sentenceId}`;

            return (
              <article
                key={item.sentenceId}
                className="flex flex-col rounded-[10px] border border-[#E5E7EB] bg-white p-4"
              >
                <MediaFrame
                  src={mediaSrc}
                  kind={mediaKind}
                  alt={item.content}
                />

                <div className="mt-3 flex-1">
                  <p className="text-sm font-medium leading-relaxed text-[#111827]">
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
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280]">
                    {item.translationKo?.trim() || "한국어 번역 준비 중입니다."}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F3F4F6] pt-3">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {item.topicNameKo && (
                      <span className="shrink-0 rounded-[4px] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                        {item.topicNameKo}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedLexemeId(item.lexemeId)}
                      className="inline-flex min-w-0 items-center gap-1 truncate text-xs font-medium text-[#374151] hover:text-[#2563EB]"
                    >
                      <span className="truncate">{item.headword}</span>
                      <ExternalLink
                        className="h-3 w-3 shrink-0"
                        strokeWidth={1.75}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      speak({
                        key: playKey,
                        text: item.content,
                        locale: item.ttsLocale,
                      })
                    }
                    aria-label="예문 듣기"
                    className={`shrink-0 rounded-[6px] border p-1.5 transition-colors ${
                      playingKey === playKey
                        ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                        : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]"
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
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

      {/* 예문에서 연결된 단어 상세 팝업(기본 탭: 예문) */}
      <WordDetailModal
        lexemeId={selectedLexemeId}
        onClose={() => setSelectedLexemeId(null)}
        initialPrimaryTab="EXAMPLE"
        initialMediaTab={mediaKind}
      />
    </div>
  );
}
