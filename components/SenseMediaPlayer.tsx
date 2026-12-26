"use client";

interface SenseMediaPlayerProps {
  mediaType?: string | null;
  mediaUrl?: string | null;
  mediaPosterUrl?: string | null;
  altText: string;
  className?: string;
}

export function SenseMediaPlayer({
  mediaType,
  mediaUrl,
  mediaPosterUrl,
  altText,
  className = "w-full h-56 object-cover rounded-xl bg-slate-100",
}: SenseMediaPlayerProps) {
  if (!mediaUrl) {
    return (
      <div
        className={`${className} flex items-center justify-center text-sm text-slate-400`}
      >
        미디어 미등록
      </div>
    );
  }

  if (mediaType === "VIDEO") {
    return (
      <video
        src={mediaUrl}
        poster={mediaPosterUrl ?? undefined}
        autoPlay
        loop
        muted
        playsInline
        className={className}
      />
    );
  }

  // IMAGE / GIF 공통 렌더링
  return <img src={mediaUrl} alt={altText} className={className} />;
}
