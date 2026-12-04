import { createSeedVocab } from '../data/seedData';
import type { AppSettings, MasteryLevel, VocabItem } from '../types/vocab';

const VOCAB_STORAGE_KEY = 'vocabdeck_items_v1';
const SETTINGS_STORAGE_KEY = 'vocabdeck_settings_v1';
const INITIALIZED_KEY = 'vocabdeck_initialized_v1';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function getDefaultSettings(): AppSettings {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;

  return {
    geminiApiKey: '',
    geminiModel: DEFAULT_GEMINI_MODEL,
    accent: 'en-US',
    speechRate: 1.0,
    theme: prefersDark ? 'dark' : 'light',
  };
}

export function loadSettings(): AppSettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const storedModel =
      typeof parsed.geminiModel === 'string' ? parsed.geminiModel.trim() : '';
    const geminiModel =
      !storedModel || storedModel === 'gemini-2.5-flash'
        ? defaults.geminiModel
        : storedModel;

    return {
      geminiApiKey: typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : defaults.geminiApiKey,
      geminiModel,
      accent: parsed.accent === 'en-GB' ? 'en-GB' : 'en-US',
      speechRate: parsed.speechRate === 0.8 ? 0.8 : 1.0,
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : defaults.theme,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

function isValidMastery(value: unknown): value is MasteryLevel {
  return value === 'new' || value === 'learning' || value === 'familiar';
}

export function normalizeVocabItem(raw: Partial<VocabItem>): VocabItem | null {
  const word = typeof raw.word === 'string' ? raw.word.trim() : '';
  if (!word) return null;

  const nowIso = new Date().toISOString();
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : crypto.randomUUID?.() ?? `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const tags = Array.isArray(raw.tags)
    ? Array.from(
        new Set(
          raw.tags
            .filter((t): t is string => typeof t === 'string')
            .map((t) => t.trim())
            .filter(Boolean)
        )
      )
    : [];

  return {
    id,
    word,
    phonetic: typeof raw.phonetic === 'string' ? raw.phonetic.trim() : '',
    partOfSpeech: typeof raw.partOfSpeech === 'string' ? raw.partOfSpeech.trim() : '',
    meaningZh: typeof raw.meaningZh === 'string' ? raw.meaningZh.trim() : '',
    meaningEn: typeof raw.meaningEn === 'string' ? raw.meaningEn.trim() : '',
    contextNote: typeof raw.contextNote === 'string' ? raw.contextNote.trim() : '',
    exampleEn: typeof raw.exampleEn === 'string' ? raw.exampleEn.trim() : '',
    exampleZh: typeof raw.exampleZh === 'string' ? raw.exampleZh.trim() : '',
    sourceSentence: typeof raw.sourceSentence === 'string' ? raw.sourceSentence.trim() : '',
    tags,
    mastery: isValidMastery(raw.mastery) ? raw.mastery : 'new',
    reviewCount: typeof raw.reviewCount === 'number' && raw.reviewCount >= 0 ? raw.reviewCount : 0,
    nextReviewAt:
      typeof raw.nextReviewAt === 'string' && !Number.isNaN(Date.parse(raw.nextReviewAt))
        ? raw.nextReviewAt
        : nowIso,
    createdAt:
      typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
        ? raw.createdAt
        : nowIso,
  };
}

export function loadVocabItems(): VocabItem[] {
  try {
    const raw = localStorage.getItem(VOCAB_STORAGE_KEY);
    const initialized = localStorage.getItem(INITIALIZED_KEY);

    if (raw === null) {
      const seeds = createSeedVocab();
      saveVocabItems(seeds);
      localStorage.setItem(INITIALIZED_KEY, '1');
      return seeds;
    }

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const normalized = parsed
        .map((item) => normalizeVocabItem(item as Partial<VocabItem>))
        .filter((item): item is VocabItem => item !== null);

      if (normalized.length === 0 && !initialized) {
        const seeds = createSeedVocab();
        saveVocabItems(seeds);
        localStorage.setItem(INITIALIZED_KEY, '1');
        return seeds;
      }

      if (!initialized) {
        localStorage.setItem(INITIALIZED_KEY, '1');
      }
      return normalized;
    }
  } catch {
    // Fall through to seed data on corrupted storage
  }

  const seeds = createSeedVocab();
  saveVocabItems(seeds);
  localStorage.setItem(INITIALIZED_KEY, '1');
  return seeds;
}

export function saveVocabItems(items: VocabItem[]): void {
  localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(items));
  localStorage.setItem(INITIALIZED_KEY, '1');
}

export function exportVocabToJson(items: VocabItem[]): string {
  return JSON.stringify(
    {
      app: 'VocabDeck',
      version: 1,
      exportedAt: new Date().toISOString(),
      count: items.length,
      items,
    },
    null,
    2
  );
}

export interface MergeImportResult {
  mergedItems: VocabItem[];
  addedCount: number;
  skippedCount: number;
}

export function parseAndMergeVocabJson(
  existingItems: VocabItem[],
  jsonText: string
): MergeImportResult {
  const parsed = JSON.parse(jsonText) as unknown;
  let candidateList: unknown[] = [];

  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    'items' in parsed &&
    Array.isArray((parsed as { items: unknown }).items)
  ) {
    candidateList = (parsed as { items: unknown[] }).items;
  } else {
    throw new Error('JSON 格式不符，請確認為 VocabDeck 匯出檔案或單字陣列。');
  }

  const existingIds = new Set(existingItems.map((item) => item.id));
  const addedItems: VocabItem[] = [];
  let skippedCount = 0;

  for (const candidate of candidateList) {
    if (!candidate || typeof candidate !== 'object') {
      skippedCount += 1;
      continue;
    }
    const normalized = normalizeVocabItem(candidate as Partial<VocabItem>);
    if (!normalized) {
      skippedCount += 1;
      continue;
    }
    if (existingIds.has(normalized.id)) {
      skippedCount += 1;
      continue;
    }
    existingIds.add(normalized.id);
    addedItems.push(normalized);
  }

  return {
    mergedItems: [...addedItems, ...existingItems],
    addedCount: addedItems.length,
    skippedCount,
  };
}

export function mergeSeedVocab(existingItems: VocabItem[]): MergeImportResult {
  const seedItems = createSeedVocab();
  const existingIds = new Set(existingItems.map((item) => item.id));
  const existingWords = new Set(existingItems.map((item) => item.word.trim().toLowerCase()));

  const addedItems: VocabItem[] = [];
  let skippedCount = 0;

  for (const seed of seedItems) {
    const normalizedWord = seed.word.trim().toLowerCase();
    if (existingIds.has(seed.id) || existingWords.has(normalizedWord)) {
      skippedCount += 1;
      continue;
    }
    existingIds.add(seed.id);
    existingWords.add(normalizedWord);
    addedItems.push(seed);
  }

  return {
    mergedItems: [...existingItems, ...addedItems],
    addedCount: addedItems.length,
    skippedCount,
  };
}
