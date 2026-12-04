import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateNextReview, isDueForReview } from '../services/srs';
import {
  exportVocabToJson,
  loadVocabItems,
  mergeSeedVocab,
  parseAndMergeVocabJson,
  saveVocabItems,
  type MergeImportResult,
} from '../services/storage';
import type { ReviewRating, VocabItem } from '../types/vocab';

export interface NewVocabInput {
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
}

export function useVocabStore() {
  const [items, setItems] = useState<VocabItem[]>(() => loadVocabItems());

  useEffect(() => {
    saveVocabItems(items);
  }, [items]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const tag of item.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hant'))
      .map(([tag]) => tag);
  }, [items]);

  const dueItems = useMemo(() => {
    const now = Date.now();
    return items.filter((item) => isDueForReview(item, now));
  }, [items]);

  const addItem = useCallback((input: NewVocabInput): VocabItem => {
    const nowIso = new Date().toISOString();
    const newItem: VocabItem = {
      id:
        crypto.randomUUID?.() ??
        `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      word: input.word.trim(),
      phonetic: input.phonetic.trim(),
      partOfSpeech: input.partOfSpeech.trim(),
      meaningZh: input.meaningZh.trim(),
      meaningEn: input.meaningEn.trim(),
      contextNote: input.contextNote.trim(),
      exampleEn: input.exampleEn.trim(),
      exampleZh: input.exampleZh.trim(),
      sourceSentence: input.sourceSentence.trim(),
      tags: Array.from(new Set(input.tags.map((t) => t.trim()).filter(Boolean))),
      mastery: 'new',
      reviewCount: 0,
      nextReviewAt: nowIso,
      createdAt: nowIso,
    };

    setItems((prev) => [newItem, ...prev]);
    return newItem;
  }, []);

  const updateItem = useCallback((id: string, updates: Partial<Omit<VocabItem, 'id'>>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          ...updates,
          tags: updates.tags
            ? Array.from(new Set(updates.tags.map((t) => t.trim()).filter(Boolean)))
            : item.tags,
        };
      })
    );
  }, []);

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const recordReview = useCallback((id: string, rating: ReviewRating): string => {
    let label = '';
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const result = calculateNextReview(item, rating);
        label = result.intervalLabel;
        return {
          ...item,
          mastery: result.mastery,
          reviewCount: result.reviewCount,
          nextReviewAt: result.nextReviewAt,
        };
      })
    );
    return label;
  }, []);

  const exportJson = useCallback((): string => {
    return exportVocabToJson(items);
  }, [items]);

  const importJson = useCallback(
    (jsonText: string): MergeImportResult => {
      const result = parseAndMergeVocabJson(items, jsonText);
      if (result.addedCount > 0) {
        setItems(result.mergedItems);
      }
      return result;
    },
    [items]
  );

  const importSeedWords = useCallback((): MergeImportResult => {
    const result = mergeSeedVocab(items);
    if (result.addedCount > 0) {
      setItems(result.mergedItems);
    }
    return result;
  }, [items]);

  return {
    items,
    allTags,
    dueItems,
    addItem,
    updateItem,
    deleteItem,
    recordReview,
    exportJson,
    importJson,
    importSeedWords,
  };
}
