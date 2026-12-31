"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { wordApi } from "../lib/api/wordApi";
import { ApiError } from "../lib/clientApi";
import type { TopicSummary, WordListItem } from "../lib/types/word";

const DEFAULT_PAGE_SIZE = 12;

/**
 * [영어 단어(2110) 검색 상태 관리 훅]
 * - Topic 목록 조회, 선택 Topic / 확정 키워드 / 페이지 변경 시 자동 재조회
 * - 빠른 필터 전환 시 이전 응답 무시(requestIdRef)
 */
export function useWordSearch(pageSize = DEFAULT_PAGE_SIZE) {
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>("");
  const [keywordInput, setKeywordInput] = useState<string>("");
  const [appliedKeyword, setAppliedKeyword] = useState<string>("");
  const [page, setPage] = useState<number>(0);

  const [items, setItems] = useState<WordListItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  // 초기 Topic 칩 목록 1회 로드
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

  const fetchWords = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await wordApi.searchWords({
        topic: selectedTopic || undefined,
        keyword: appliedKeyword || undefined,
        page,
        size: pageSize,
      });

      if (reqId !== requestIdRef.current) return;
      setItems(res.items);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      const msg =
        err instanceof ApiError
          ? err.message
          : "단어 목록을 불러오는 중 오류가 발생했습니다.";
      setErrorMessage(msg);
      setItems([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [selectedTopic, appliedKeyword, page, pageSize]);

  useEffect(() => {
    fetchWords();
  }, [fetchWords]);

  const changeTopic = useCallback((topicCode: string) => {
    setSelectedTopic(topicCode);
    setPage(0);
  }, []);

  const submitSearch = useCallback(
    (nextKeyword?: string) => {
      const value = (nextKeyword ?? keywordInput).trim();
      setKeywordInput(value);
      setAppliedKeyword(value);
      setPage(0);
    },
    [keywordInput],
  );

  const resetFilters = useCallback(() => {
    setSelectedTopic("");
    setKeywordInput("");
    setAppliedKeyword("");
    setPage(0);
  }, []);

  return {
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
    refetch: fetchWords,
  };
}
