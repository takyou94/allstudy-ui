import { clientApi } from "../clientApi";
import type { PageResponse } from "../types/common";
import type {
  ExampleListItem,
  TopicSummary,
  WordDetailPopup,
  WordListItem,
} from "../types/word";

/**
 * [영어 단어(2110) · 영어 예문(2120) 클라이언트 API]
 * 모든 요청은 /api/proxy를 거쳐 Spring Boot /api/v1/... 로 전달됩니다.
 */
export const wordApi = {
  /** Topic 칩 목록 및 단어 수 조회 */
  getTopics() {
    return clientApi.get<TopicSummary[]>("/api/v1/words/topics");
  },

  /** Topic + 키워드 조건으로 영단어 목록 조회 (번역 완료 우선 정렬 적용) */
  searchWords(params: {
    topic?: string;
    keyword?: string;
    page?: number;
    size?: number;
  }) {
    return clientApi.get<PageResponse<WordListItem>>("/api/v1/words", params);
  },

  /** 단어 클릭 시 상세 팝업 전체 데이터 1회 조회 */
  getWordDetail(lexemeId: number) {
    return clientApi.get<WordDetailPopup>(`/api/v1/words/${lexemeId}/detail`);
  },

  /** Topic + 키워드 조건으로 영어 예문 목록 조회 (번역 완료 우선 정렬 적용) */
  searchExamples(params: {
    topic?: string;
    keyword?: string;
    page?: number;
    size?: number;
  }) {
    return clientApi.get<PageResponse<ExampleListItem>>(
      "/api/v1/examples",
      params,
    );
  },
};
