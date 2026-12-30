/** Spring Boot 전 도메인 공통 응답 형식 ({ success, data, message }) */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}
