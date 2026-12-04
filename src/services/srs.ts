import type { MasteryLevel, ReviewRating, VocabItem } from '../types/vocab';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isDueForReview(item: VocabItem, nowMs: number = Date.now()): boolean {
  const nextMs = Date.parse(item.nextReviewAt);
  if (Number.isNaN(nextMs)) return true;
  return nextMs <= nowMs;
}

export function calculateNextReview(
  item: VocabItem,
  rating: ReviewRating,
  nowMs: number = Date.now()
): {
  mastery: MasteryLevel;
  reviewCount: number;
  nextReviewAt: string;
  intervalLabel: string;
} {
  const nextReviewCount = item.reviewCount + 1;

  if (rating === 'forgot') {
    return {
      mastery: 'new',
      reviewCount: nextReviewCount,
      nextReviewAt: new Date(nowMs + 10 * MINUTE_MS).toISOString(),
      intervalLabel: '10 分鐘後 / 本次末尾重測',
    };
  }

  if (rating === 'fuzzy') {
    return {
      mastery: 'learning',
      reviewCount: nextReviewCount,
      nextReviewAt: new Date(nowMs + 1 * DAY_MS).toISOString(),
      intervalLabel: '1 天後',
    };
  }

  // rating === 'familiar'
  let nextDays = 4;
  if (item.mastery === 'familiar') {
    const existingNextMs = Date.parse(item.nextReviewAt);
    const remainingDays = Number.isNaN(existingNextMs)
      ? 0
      : Math.round((existingNextMs - nowMs) / DAY_MS);

    if (remainingDays >= 4) {
      nextDays = Math.min(64, remainingDays * 2);
    } else {
      const power = Math.min(4, Math.max(1, item.reviewCount));
      nextDays = Math.min(64, 4 * Math.pow(2, power));
    }
  }

  return {
    mastery: 'familiar',
    reviewCount: nextReviewCount,
    nextReviewAt: new Date(nowMs + nextDays * DAY_MS).toISOString(),
    intervalLabel: `${nextDays} 天後`,
  };
}

export function formatNextReviewLabel(isoDate: string): string {
  const targetMs = Date.parse(isoDate);
  if (Number.isNaN(targetMs)) return '待複習';

  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) return '今日待複習';

  const diffMinutes = Math.ceil(diffMs / MINUTE_MS);
  if (diffMinutes < 60) return `${diffMinutes} 分鐘後`;

  const diffHours = Math.ceil(diffMs / (60 * MINUTE_MS));
  if (diffHours < 24) return `${diffHours} 小時後`;

  const diffDays = Math.ceil(diffMs / DAY_MS);
  return `${diffDays} 天後`;
}
