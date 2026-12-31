import { DEFAULT_PLACEHOLDER } from "../../config/constants";
import type { MediaItem, MediaKind } from "../types/word";

/** 미디어 종류(IMAGE / GIF)에 따른 기본 '준비중' SVG 경로 반환 */
export function getPlaceholderSrc(kind: MediaKind): string {
  return kind === "GIF" ? DEFAULT_PLACEHOLDER.GIF : DEFAULT_PLACEHOLDER.IMAGE;
}

/**
 * 허용된 안전한 이미지 URL인지 검증하고 반환합니다.
 * - 동일 출처 상대 경로(/api/media/...) 또는 http/https만 허용 (javascript:, // 등 차단)
 */
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/** 미디어 배열에서 첫 번째 유효 URL을 추출합니다 (없으면 null → MediaFrame이 준비중 표시) */
export function pickFirstMediaUrl(
  items: MediaItem[] | null | undefined,
): string | null {
  if (!items || items.length === 0) return null;
  for (const item of items) {
    const resolved = resolveMediaUrl(item.assetUrl);
    if (resolved) return resolved;
  }
  return null;
}
