export interface HighlightSegment {
  text: string;
  isMatch: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 예문 문장 안에서 highlightWord(어형)를 안전하게 분리해 강조 여부를 표시합니다.
 * - 정규식 특수문자 이스케이프 처리
 * - 영문 단어 경계(\b)를 적용해 다른 단어 내부의 부분 일치(예: she in wishes) 방지
 * - highlightWord가 문장에 그대로 없으면(예: travel vs traveling) 오류 없이 평문으로 폴백
 */
export function splitByHighlight(
  content: string,
  highlightWord: string | null | undefined,
): HighlightSegment[] {
  const target = highlightWord?.trim();
  if (!content || !target) {
    return [{ text: content, isMatch: false }];
  }

  const escaped = escapeRegExp(target);
  const startsWithWord = /^[A-Za-z0-9_]/.test(target);
  const endsWithWord = /[A-Za-z0-9_]$/.test(target);
  const pattern = `${startsWithWord ? "\\b" : ""}${escaped}${endsWithWord ? "\\b" : ""}`;

  const regex = new RegExp(`(${pattern})`, "gi");
  const parts = content.split(regex);

  // 캡처 그룹으로 split하면 홀수 인덱스가 매칭된 조각입니다.
  if (parts.length <= 1) {
    return [{ text: content, isMatch: false }];
  }

  return parts
    .filter((text) => text.length > 0)
    .map((text) => ({
      text,
      isMatch: text.toLowerCase() === target.toLowerCase(),
    }));
}
