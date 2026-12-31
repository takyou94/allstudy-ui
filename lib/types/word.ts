/** 미디어 1건 (백엔드 MediaItemDto와 1:1 매핑) */
export interface MediaItem {
  mediaId: number | null;
  mimeType: string;
  assetUrl: string;
  thumbUrl: string | null;
  altText: string | null;
}

/** Topic 선택 칩 목록 (TopicSummaryDto) */
export interface TopicSummary {
  topicCode: string;
  topicNameKo: string;
  wordCount: number;
}

/** 영어 단어 목록(2110) 카드 1건 (WordListItemDto) */
export interface WordListItem {
  lexemeId: number;
  headword: string;
  topicCode: string | null;
  topicNameKo: string | null;
  partOfSpeech: string | null;
  glossTextKo: string | null;
  definitionOrigin: string | null;
  phoneticText: string | null;
  wordAudioUrl: string | null;
  wordTtsLocale: string | null;
  senseCount: number;
  hasImage: boolean;
  hasGif: boolean;
}

/** 단어 활용형 1건 (LexemeFormDto) */
export interface LexemeForm {
  formId: number;
  partOfSpeech: string | null;
  formType: string;
  surfaceForm: string;
  localeCode: string | null;
  isIrregular: boolean;
}

/** 단어 상세 팝업 내 의미(품사) 1건 */
export interface WordSense {
  senseId: number;
  partOfSpeech: string | null;
  definitionOrigin: string | null;
  glossTextKo: string | null;
  usageNoteKo: string | null;
  topicCode: string | null;
  topicNameKo: string | null;
}

/** 단어 상세 팝업 내 예문 1건 */
export interface WordExampleItem {
  sentenceId: number;
  content: string;
  translationKo: string | null;
  highlightWord: string | null;
  ttsLocale: string | null;
  images: MediaItem[];
  gifs: MediaItem[];
}

/** 단어 상세 팝업 전체 응답 (WordDetailPopupDto) */
export interface WordDetailPopup {
  lexemeId: number;
  headword: string;
  phoneticText: string | null;
  wordAudioUrl: string | null;
  wordTtsLocale: string | null;
  wordTtsText: string | null;
  forms: LexemeForm[];
  senses: WordSense[];
  wordImages: MediaItem[];
  wordGifs: MediaItem[];
  examples: WordExampleItem[];
}

/** 영어 예문 목록(2120) 카드 1건 (ExampleListItemDto) */
export interface ExampleListItem {
  sentenceId: number;
  lexemeId: number;
  headword: string;
  topicCode: string | null;
  topicNameKo: string | null;
  content: string;
  translationKo: string | null;
  highlightWord: string | null;
  ttsLocale: string | null;
  images: MediaItem[];
  gifs: MediaItem[];
}

/** 미디어 탭 구분자 */
export type MediaKind = "IMAGE" | "GIF";

/** 상세 팝업 상위 탭 구분자 */
export type WordDetailTab = "WORD" | "EXAMPLE";
