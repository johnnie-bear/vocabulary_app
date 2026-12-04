export type MasteryLevel = 'new' | 'learning' | 'familiar';

export interface VocabItem {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaningZh: string;
  meaningEn: string;
  contextNote: string;
  exampleEn: string;
  exampleZh: string;
  sourceSentence: string;
  tags: string[];
  mastery: MasteryLevel;
  reviewCount: number;
  nextReviewAt: string; // ISO string
  createdAt: string; // ISO string
}

export type AccentOption = 'en-US' | 'en-GB';
export type SpeechRateOption = 0.8 | 1.0;
export type ThemeMode = 'light' | 'dark';

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  accent: AccentOption;
  speechRate: SpeechRateOption;
  theme: ThemeMode;
}

export interface GeminiVocabResult {
  phonetic: string;
  partOfSpeech: string;
  meaningZh: string;
  meaningEn: string;
  contextNote: string;
  exampleEn: string;
  exampleZh: string;
}

export type ReviewRating = 'forgot' | 'fuzzy' | 'familiar';

export type TabId = 'add' | 'library' | 'review' | 'settings';
