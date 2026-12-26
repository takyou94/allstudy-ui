"use client";

import { useEffect, useState, useCallback } from "react";
import { SenseMediaPlayer } from "../../../components/SenseMediaPlayer";

interface AdminSenseItem {
  senseId: number;
  headword: string;
  topicCode: string | null;
  topicNameKo: string | null;
  partOfSpeech: string;
  definitionOrigin: string | null;
  exampleContent: string | null;
  mediaId: number | null;
  mediaType: string | null;
  mediaUrl: string | null;
  mediaPosterUrl: string | null;
  aiPrompt: string | null;
}

export default function AdminMediaPage() {
  const [items, setItems] = useState<AdminSenseItem[]>([]);
  const [filter, setFilter] = useState<"missing" | "all" | "done">("missing");
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);

  const [selected, setSelected] = useState<AdminSenseItem | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [poster, setPoster] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (filter === "missing") params.set("hasMedia", "false");
      if (filter === "done") params.set("hasMedia", "true");
      if (topic.trim()) params.set("topic", topic.trim());

      const res = await fetch(`/api/admin/senses?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`조회 실패 (${res.status})`);
      const data: AdminSenseItem[] = await res.json();
      setItems(data);
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "목록 조회 중 오류가 발생했습니다.",
      );
    } finally {
      setLoading(false);
    }
  }, [filter, topic]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleSelectItem = (item: AdminSenseItem) => {
    setSelected(item);
    setFile(null);
    setPoster(null);
    setPreviewUrl(null);
    setAiPrompt(item.aiPrompt ?? "");
    setAltText(
      `${item.headword} - ${item.topicNameKo ?? item.topicCode ?? "study"}`,
    );
    setMessage(null);
  };

  const handleFileChange = (picked: File | null) => {
    setFile(picked);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(picked ? URL.createObjectURL(picked) : null);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !file) return;

    setUploading(true);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (poster) formData.append("poster", poster);

      const query = new URLSearchParams({
        sourceCode: "AI_GENERATED",
        setPrimary: "true",
      });
      if (altText.trim()) query.set("altText", altText.trim());
      if (aiPrompt.trim()) query.set("aiPrompt", aiPrompt.trim());

      const res = await fetch(
        `/api/admin/senses/${selected.senseId}/media?${query.toString()}`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`업로드 실패 (${res.status}): ${errText}`);
      }

      setMessage(`"${selected.headword}" 미디어 등록 완료!`);
      handleFileChange(null);
      setPoster(null);
      await fetchList();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "업로드 오류");
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold">AI 미디어 관리자 업로드</h1>
          <p className="text-sm text-slate-500">
            PNG · JPG · WebP · GIF · MP4 · WebM 파일을 단어 의미에 바로
            등록합니다.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as "missing" | "all" | "done")
            }
            className="border rounded-lg px-3 py-2 text-sm"
          >
            <option value="missing">미디어 미등록</option>
            <option value="done">미디어 등록 완료</option>
            <option value="all">전체 보기</option>
          </select>

          <input
            type="text"
            placeholder="주제 코드 (예: travel)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm w-44"
          />

          <button
            onClick={fetchList}
            className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm hover:bg-slate-700"
          >
            새로고침
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 왼쪽: 단어 목록 */}
        <section className="space-y-2 max-h-[75vh] overflow-y-auto pr-1">
          {loading && <p className="text-sm text-slate-500">불러오는 중...</p>}
          {!loading && items.length === 0 && (
            <p className="text-sm text-slate-500">
              조건에 해당하는 단어가 없습니다.
            </p>
          )}
          {items.map((item) => (
            <button
              key={item.senseId}
              type="button"
              onClick={() => handleSelectItem(item)}
              className={`w-full text-left p-4 rounded-xl border transition ${
                selected?.senseId === item.senseId
                  ? "border-blue-600 bg-blue-50"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-lg">{item.headword}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                  {item.topicCode ?? "no-topic"} · {item.partOfSpeech}
                </span>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2 mt-1">
                {item.definitionOrigin}
              </p>
              <div className="mt-2 text-xs text-slate-500">
                {item.mediaUrl ? `등록됨 (${item.mediaType})` : "미디어 미등록"}
              </div>
            </button>
          ))}
        </section>

        {/* 오른쪽: 업로드 폼 */}
        <section className="border rounded-xl p-5 bg-white h-fit sticky top-6">
          {!selected ? (
            <p className="text-sm text-slate-500">
              왼쪽 목록에서 미디어를 등록할 단어를 선택하세요.
            </p>
          ) : (
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold">
                  {selected.headword}{" "}
                  <span className="text-sm font-normal text-slate-500">
                    (#{selected.senseId})
                  </span>
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {selected.definitionOrigin}
                </p>
                {selected.exampleContent && (
                  <p className="text-xs text-slate-500 mt-1 italic">
                    &ldquo;{selected.exampleContent}&rdquo;
                  </p>
                )}
              </div>

              {/* 현재 등록된 미디어 미리보기 */}
              {selected.mediaUrl && !previewUrl && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    현재 등록된 미디어
                  </p>
                  <SenseMediaPlayer
                    mediaType={selected.mediaType}
                    mediaUrl={selected.mediaUrl}
                    mediaPosterUrl={selected.mediaPosterUrl}
                    altText={selected.headword}
                  />
                </div>
              )}

              {/* 새로 선택한 파일 미리보기 */}
              {previewUrl && file && (
                <div>
                  <p className="text-xs font-medium text-blue-600 mb-1">
                    업로드할 파일 미리보기
                  </p>
                  <SenseMediaPlayer
                    mediaType={
                      file.type.startsWith("video/") ? "VIDEO" : "IMAGE"
                    }
                    mediaUrl={previewUrl}
                    altText={selected.headword}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">
                  AI 미디어 파일 (PNG / WebP / GIF / MP4 / WebM)
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                  onChange={(e) =>
                    handleFileChange(e.target.files?.[0] ?? null)
                  }
                  required
                  className="block w-full text-sm"
                />
              </div>

              {file?.type.startsWith("video/") && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    동영상 정지 썸네일 이미지 (선택, PNG/JPG/WebP)
                  </label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setPoster(e.target.files?.[0] ?? null)}
                    className="block w-full text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">
                  대체 텍스트 (altText)
                </label>
                <input
                  type="text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  AI 생성 프롬프트 기록 (선택)
                </label>
                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="예: cozy minimalist illustration of a traveler boarding a plane..."
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              {message && (
                <p className="text-sm font-medium text-blue-700 bg-blue-50 px-3 py-2 rounded-lg">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={!file || uploading}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading ? "업로드 중..." : "업로드 및 대표 미디어 등록"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
