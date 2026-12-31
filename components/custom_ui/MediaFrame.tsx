"use client";

import { useState } from "react";
import type { MediaKind } from "../../lib/types/word";
import { getPlaceholderSrc, resolveMediaUrl } from "../../lib/util/media";
//import { getPlaceholderSrc, resolveMediaUrl } from "@/lib/util/media";

interface MediaFrameProps {
  /** DB에서 내려온 이미지/GIF URL (없거나 null이면 준비중 SVG 자동 표시) */
  src?: string | null;
  /** 이미지 영역인지 GIF 영역인지 구분 */
  kind: MediaKind;
  alt: string;
  className?: string;
}

/**
 * [공통 미디어 프레임]
 * 단어 상세 팝업·예문 목록·향후 관리자 업로드 미리보기에서 공통 사용합니다.
 * - src가 없거나 이미지 로드 실패 시 깨진 아이콘 대신 '이미지 준비중' / 'GIF 준비중' SVG로 폴백합니다.
 */
export function MediaFrame({
  src,
  kind,
  alt,
  className = "",
}: MediaFrameProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const safeSrc = resolveMediaUrl(src);
  const isError = safeSrc !== null && failedSrc === safeSrc;
  const isPlaceholder = !safeSrc || isError;
  const displaySrc = isPlaceholder ? getPlaceholderSrc(kind) : safeSrc;

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-[#F8FAFC] ${className}`}
    >
      <img
        src={displaySrc}
        alt={
          isPlaceholder ? `${kind === "GIF" ? "GIF" : "이미지"} 준비중` : alt
        }
        loading="lazy"
        onError={() => {
          if (safeSrc) setFailedSrc(safeSrc);
        }}
        className={`h-full w-full ${isPlaceholder ? "object-cover" : "object-contain"}`}
      />
      {!isPlaceholder && kind === "GIF" && (
        <span className="absolute right-2 top-2 rounded bg-[#18181B]/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
          GIF
        </span>
      )}
    </div>
  );
}
