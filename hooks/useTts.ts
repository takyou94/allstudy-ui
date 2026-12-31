"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface SpeakOptions {
  /** 현재 재생 중인 버튼을 구분하기 위한 고유 키 (예: "word-1", "sentence-992") */
  key: string;
  /** MP3가 없거나 실패했을 때 읽어 줄 텍스트 */
  text: string;
  /** 원어민 녹음 MP3 URL (dictionaryapi 등) */
  audioUrl?: string | null;
  /** Web Speech API 로케일 (기본 en-US) */
  locale?: string | null;
}

/**
 * [원어민 오디오 + Web Speech API 폴백 재생 훅]
 * - 같은 key를 다시 누르면 즉시 정지(토글)합니다.
 * - 컴포넌트 언마운트 시 재생 중인 오디오를 정리합니다.
 */
export function useTts() {
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingKey(null);
  }, []);

  const speakWithWebSpeech = useCallback(
    (key: string, text: string, locale: string) => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        !text.trim()
      ) {
        setPlayingKey(null);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text.trim());
      utterance.lang = locale;
      utterance.rate = 0.95;
      utterance.onend = () => setPlayingKey(null);
      utterance.onerror = () => setPlayingKey(null);

      setPlayingKey(key);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    [],
  );

  const speak = useCallback(
    ({ key, text, audioUrl, locale }: SpeakOptions) => {
      if (playingKey === key) {
        stop();
        return;
      }
      stop();

      const safeLocale = locale || "en-US";
      const safeAudioUrl = audioUrl?.trim();

      if (safeAudioUrl) {
        const audio = new Audio(safeAudioUrl);
        audioRef.current = audio;
        setPlayingKey(key);

        audio.onended = () => {
          audioRef.current = null;
          setPlayingKey(null);
        };
        audio.onerror = () => {
          audioRef.current = null;
          speakWithWebSpeech(key, text, safeLocale);
        };

        audio.play().catch(() => {
          audioRef.current = null;
          speakWithWebSpeech(key, text, safeLocale);
        });
        return;
      }

      speakWithWebSpeech(key, text, safeLocale);
    },
    [playingKey, speakWithWebSpeech, stop],
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    playingKey,
    speak,
    stop,
  };
}
