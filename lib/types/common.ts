/** Spring Boot 전 도메인 공통 응답 형식 ({ success, data, message }) */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

/** Spring Boot 페이징 목록 공통 응답 형식 (PageResponse.java와 1:1 매핑) */
export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalCount: number;
  totalPages: number;
}
