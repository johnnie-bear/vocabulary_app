import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Lightbulb,
  Play,
  Quote,
  RotateCcw,
  Sparkles,
  Tag,
  Volume2,
} from 'lucide-react';
import { calculateNextReview } from '../services/srs';
import { speakText, stopSpeaking } from '../services/speech';
import type { AppSettings, ReviewRating, VocabItem } from '../types/vocab';
import { MasteryBadge } from './MasteryBadge';

interface ReviewPageProps {
  items: VocabItem[];
  dueItems: VocabItem[];
  allTags: string[];
  settings: AppSettings;
  onRecordReview: (id: string, rating: ReviewRating) => string;
  onGoToLibrary: () => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

type ReviewScope = 'due' | 'all' | 'tag';
type ReviewStage = 'setup' | 'session' | 'complete';

interface SessionStats {
  totalTurns: number;
  uniqueWordIds: string[];
  forgot: number;
  fuzzy: number;
  familiar: number;
}

export function ReviewPage({
  items,
  dueItems,
  allTags,
  settings,
  onRecordReview,
  onGoToLibrary,
  onNotify,
}: ReviewPageProps) {
  const [stage, setStage] = useState<ReviewStage>('setup');
  const [scope, setScope] = useState<ReviewScope>(() => (dueItems.length > 0 ? 'due' : 'all'));
  const [selectedTag, setSelectedTag] = useState<string>(allTags[0] ?? '');

  // Active review queue (stores item IDs so we always read latest state)
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [initialCount, setInitialCount] = useState(0);
  const [completedUniqueCount, setCompletedUniqueCount] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showContextHint, setShowContextHint] = useState(false);
  const [requeuedIds, setRequeuedIds] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<SessionStats>({
    totalTurns: 0,
    uniqueWordIds: [],
    forgot: 0,
    fuzzy: 0,
    familiar: 0,
  });

  useEffect(() => {
    if (!selectedTag && allTags.length > 0) {
      setSelectedTag(allTags[0]);
    }
  }, [allTags, selectedTag]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const itemsById = useMemo(() => {
    const map = new Map<string, VocabItem>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      for (const tag of item.tags) {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      }
    }
    return map;
  }, [items]);

  const candidateCards = useMemo(() => {
    if (scope === 'due') return dueItems;
    if (scope === 'all') return items;
    if (scope === 'tag' && selectedTag) {
      return items.filter((item) => item.tags.includes(selectedTag));
    }
    return [];
  }, [dueItems, items, scope, selectedTag]);

  const familiarCount = useMemo(
    () => items.filter((item) => item.mastery === 'familiar').length,
    [items]
  );

  const currentCard = queueIds.length > 0 ? itemsById.get(queueIds[0]) ?? null : null;

  const startSession = () => {
    if (candidateCards.length === 0) {
      onNotify('這個範圍目前沒有可複習的單字', 'info');
      return;
    }

    // Order due items first, then gentle shuffle within same priority
    const shuffled = [...candidateCards].sort(() => Math.random() - 0.5);
    const ids = shuffled.map((c) => c.id);

    setQueueIds(ids);
    setInitialCount(ids.length);
    setCompletedUniqueCount(0);
    setIsFlipped(false);
    setShowContextHint(false);
    setRequeuedIds(new Set());
    setStats({
      totalTurns: 0,
      uniqueWordIds: [],
      forgot: 0,
      fuzzy: 0,
      familiar: 0,
    });
    setStage('session');
  };

  const handleRate = useCallback(
    (rating: ReviewRating) => {
      if (!currentCard) return;

      stopSpeaking();
      onRecordReview(currentCard.id, rating);

      setStats((prev) => ({
        totalTurns: prev.totalTurns + 1,
        uniqueWordIds: prev.uniqueWordIds.includes(currentCard.id)
          ? prev.uniqueWordIds
          : [...prev.uniqueWordIds, currentCard.id],
        forgot: prev.forgot + (rating === 'forgot' ? 1 : 0),
        fuzzy: prev.fuzzy + (rating === 'fuzzy' ? 1 : 0),
        familiar: prev.familiar + (rating === 'familiar' ? 1 : 0),
      }));

      setIsFlipped(false);

      const rest = queueIds.slice(1);
      if (rating === 'forgot') {
        // Re-insert at the end of current session for retesting
        setRequeuedIds((prev) => new Set(prev).add(currentCard.id));
        setQueueIds([...rest, currentCard.id]);
      } else {
        setCompletedUniqueCount((prev) => prev + 1);
        if (rest.length === 0) {
          setQueueIds([]);
          setStage('complete');
        } else {
          setQueueIds(rest);
        }
      }
    },
    [currentCard, onRecordReview, queueIds]
  );

  // Desktop keyboard shortcuts: Space to flip, 1/2/3 to rate
  useEffect(() => {
    if (stage !== 'session' || !currentCard) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (isFlipped && e.key === '1') {
        handleRate('forgot');
      } else if (isFlipped && e.key === '2') {
        handleRate('fuzzy');
      } else if (isFlipped && e.key === '3') {
        handleRate('familiar');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCard, handleRate, isFlipped, stage]);

  const handleSpeak = (text: string) => {
    const ok = speakText(text, settings.accent, settings.speechRate);
    if (!ok) {
      onNotify('此瀏覽器不支援語音朗讀功能', 'error');
    }
  };

  // --- STAGE 1: SETUP ---
  if (stage === 'setup') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            翻卡複習
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            選擇複習範圍，透過間隔重複鞏固閱讀記憶。
          </p>
        </div>

        {/* Summary Stats Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-stone-200/90 bg-white p-3.5 text-center shadow-2xs dark:border-stone-800 dark:bg-[#1e1e1c]">
            <p className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
              {dueItems.length}
            </p>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">今日待複習</p>
          </div>
          <div className="rounded-2xl border border-stone-200/90 bg-white p-3.5 text-center shadow-2xs dark:border-stone-800 dark:bg-[#1e1e1c]">
            <p className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              {items.length}
            </p>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">全部單字</p>
          </div>
          <div className="rounded-2xl border border-stone-200/90 bg-white p-3.5 text-center shadow-2xs dark:border-stone-800 dark:bg-[#1e1e1c]">
            <p className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {familiarCount}
            </p>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">已熟練</p>
          </div>
        </div>

        {/* Scope Selector */}
        <section className="space-y-2.5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-stone-800 dark:bg-[#1e1e1c]">
          <h2 className="text-xs font-semibold tracking-wider text-stone-500 uppercase dark:text-stone-400">
            選擇複習範圍
          </h2>

          {/* Scope Option 1: Due Today */}
          <button
            type="button"
            onClick={() => setScope('due')}
            className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
              scope === 'due'
                ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-500/30 dark:border-amber-500/80 dark:bg-amber-950/30'
                : 'border-stone-200 bg-[#faf8f5]/60 hover:border-stone-300 dark:border-stone-800 dark:bg-[#141413]/70 dark:hover:border-stone-700'
            }`}
          >
            <div>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                今日待複習
              </p>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                依照記憶曲線安排到期與新建立的單字
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
              {dueItems.length} 張
            </span>
          </button>

          {/* Scope Option 2: All Words */}
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
              scope === 'all'
                ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-500/30 dark:border-amber-500/80 dark:bg-amber-950/30'
                : 'border-stone-200 bg-[#faf8f5]/60 hover:border-stone-300 dark:border-stone-800 dark:bg-[#141413]/70 dark:hover:border-stone-700'
            }`}
          >
            <div>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">全部單字</p>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                不受排程限制，隨機複習單字庫內的所有卡片
              </p>
            </div>
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              {items.length} 張
            </span>
          </button>

          {/* Scope Option 3: Specific Tag */}
          <div
            className={`rounded-xl border p-3.5 transition ${
              scope === 'tag'
                ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-500/30 dark:border-amber-500/80 dark:bg-amber-950/30'
                : 'border-stone-200 bg-[#faf8f5]/60 dark:border-stone-800 dark:bg-[#141413]/70'
            }`}
          >
            <button
              type="button"
              onClick={() => setScope('tag')}
              className="flex w-full items-center justify-between text-left"
            >
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
                  <Tag className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  特定標籤
                </p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                  針對單一書籍或主題集中複習
                </p>
              </div>
              {selectedTag && (
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                  {tagCounts.get(selectedTag) ?? 0} 張
                </span>
              )}
            </button>

            {allTags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {allTags.map((tag) => {
                  const active = scope === 'tag' && selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setScope('tag');
                        setSelectedTag(tag);
                      }}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? 'border-amber-600 bg-amber-600 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 dark:border-stone-700 dark:bg-[#1e1e1c] dark:text-stone-300'
                      }`}
                    >
                      #{tag} ({tagCounts.get(tag) ?? 0})
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-xs text-stone-400 dark:text-stone-500">
                目前尚無標籤，請先為單字加上標籤。
              </p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={startSession}
              disabled={candidateCards.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-stone-50 shadow-xs transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
            >
              <Play className="h-4 w-4 fill-current" />
              {candidateCards.length > 0
                ? `開始複習（${candidateCards.length} 張卡片）`
                : '此範圍目前無待複習單字'}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // --- STAGE 3: COMPLETE SUMMARY ---
  if (stage === 'complete' || !currentCard) {
    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-stone-200/90 bg-white px-6 py-10 text-center shadow-xs dark:border-stone-800 dark:bg-[#1e1e1c]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-stone-900 dark:text-stone-100">
            本次複習完成！
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            共複習 {stats.uniqueWordIds.length} 個單字（含重測共作答 {stats.totalTurns} 次），排程已自動更新。
          </p>

          <div className="mx-auto mt-6 grid max-w-sm grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-emerald-50/80 p-3 dark:bg-emerald-950/30">
              <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {stats.familiar}
              </p>
              <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">熟了</p>
            </div>
            <div className="rounded-2xl bg-amber-50/80 p-3 dark:bg-amber-950/30">
              <p className="text-xl font-bold text-amber-700 dark:text-amber-400">
                {stats.fuzzy}
              </p>
              <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-300/80">模糊</p>
            </div>
            <div className="rounded-2xl bg-rose-50/80 p-3 dark:bg-rose-950/30">
              <p className="text-xl font-bold text-rose-700 dark:text-rose-400">
                {stats.forgot}
              </p>
              <p className="mt-0.5 text-xs text-rose-800/80 dark:text-rose-300/80">忘記重測</p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-stone-50 transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              返回複習選單
            </button>
            <button
              type="button"
              onClick={onGoToLibrary}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-5 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              <BookOpen className="h-4 w-4" />
              前往單字庫
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- STAGE 2: ACTIVE FLASHCARD SESSION ---
  const progressPercent =
    initialCount > 0 ? Math.min(100, Math.round((completedUniqueCount / initialCount) * 100)) : 0;
  const isRetestCard = requeuedIds.has(currentCard.id);
  const familiarPreview = calculateNextReview(currentCard, 'familiar').intervalLabel;

  return (
    <div className="space-y-4">
      {/* Session Header & Progress */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            setStage('setup');
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-stone-500 hover:bg-stone-200/60 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          結束複習
        </button>

        <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400">
          {isRetestCard && (
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              重測卡片
            </span>
          )}
          <span>
            剩餘 {queueIds.length} 張 · 已完成 {completedUniqueCount}/{initialCount}
          </span>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
        <div
          className="h-full rounded-full bg-amber-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 3D Flip Flashcard Container */}
      <div className="flip-perspective">
        <div
          role="button"
          tabIndex={0}
          aria-label={isFlipped ? '點擊翻回正面' : '點擊卡片翻面查看解析'}
          onClick={() => setIsFlipped((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              setIsFlipped((prev) => !prev);
            }
          }}
          className={`flip-card-inner grid cursor-pointer grid-cols-1 grid-rows-1 select-none ${
            isFlipped ? 'is-flipped' : ''
          }`}
        >
          {/* FRONT FACE */}
          <div className="flip-card-face col-start-1 row-start-1 flex min-h-[320px] flex-col justify-between rounded-3xl border border-stone-200/90 bg-white p-5 shadow-sm sm:min-h-[360px] sm:p-6 dark:border-stone-800 dark:bg-[#1e1e1c]">
            {/* Top row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {currentCard.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <MasteryBadge mastery={currentCard.mastery} />
            </div>

            {/* Center word & pronunciation */}
            <div className="my-6 flex flex-col items-center text-center">
              <h2 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl dark:text-stone-100">
                {currentCard.word}
              </h2>

              <div className="mt-2.5 flex items-center gap-2">
                {currentCard.phonetic && (
                  <span className="font-mono text-sm text-stone-500 dark:text-stone-400">
                    {currentCard.phonetic}
                  </span>
                )}
                {currentCard.partOfSpeech && (
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                    {currentCard.partOfSpeech}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSpeak(currentCard.word);
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-stone-200 bg-[#faf8f5] px-4 py-2 text-xs font-medium text-stone-700 transition hover:border-amber-400 hover:text-amber-700 dark:border-stone-700 dark:bg-[#141413] dark:text-stone-200 dark:hover:border-amber-500 dark:hover:text-amber-400"
              >
                <Volume2 className="h-4 w-4" />
                朗讀發音（{settings.accent === 'en-GB' ? '英式' : '美式'}）
              </button>

              {/* Context / Source Sentence Hint Toggle */}
              <div className="mt-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setShowContextHint((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                >
                  {showContextHint ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  {showContextHint ? '隱藏原句／語境提示' : '顯示原句／語境提示'}
                </button>

                {showContextHint && (
                  <div className="mt-2.5 rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-3.5 text-left dark:border-stone-800 dark:bg-[#141413]">
                    {currentCard.sourceSentence ? (
                      <>
                        <p className="flex items-center gap-1 text-[11px] font-medium text-stone-400 dark:text-stone-500">
                          <Quote className="h-3 w-3" />
                          原句語境
                        </p>
                        <p className="mt-1 text-sm italic leading-relaxed text-stone-700 dark:text-stone-300">
                          “{currentCard.sourceSentence}”
                        </p>
                      </>
                    ) : currentCard.exampleEn ? (
                      <>
                        <p className="text-[11px] font-medium text-stone-400 dark:text-stone-500">
                          例句提示
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                          {currentCard.exampleEn}
                        </p>
                      </>
                    ) : (
                      <p className="text-center text-xs text-stone-400 dark:text-stone-500">
                        此單字尚未填寫原句或語境提示
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Flip Cue */}
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-stone-400 dark:text-stone-500">
              <Layers className="h-3.5 w-3.5" />
              點擊卡片翻面查看釋義（空白鍵）
            </p>
          </div>

          {/* BACK FACE */}
          <div className="flip-card-face flip-card-back col-start-1 row-start-1 flex min-h-[320px] flex-col justify-between rounded-3xl border border-amber-300/80 bg-white p-5 shadow-sm sm:min-h-[360px] sm:p-6 dark:border-amber-700/50 dark:bg-[#1e1e1c]">
            <div className="space-y-3">
              {/* Back Header */}
              <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3 dark:border-stone-800">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
                      {currentCard.word}
                    </h2>
                    {currentCard.phonetic && (
                      <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
                        {currentCard.phonetic}
                      </span>
                    )}
                    {currentCard.partOfSpeech && (
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                        {currentCard.partOfSpeech}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSpeak(currentCard.word);
                  }}
                  aria-label="朗讀單字"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-[#faf8f5] text-stone-600 hover:border-amber-400 hover:text-amber-700 dark:border-stone-700 dark:bg-[#141413] dark:text-stone-300"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {/* Traditional Chinese Meaning */}
              <div>
                <p className="text-[11px] font-medium tracking-wider text-stone-400 uppercase dark:text-stone-500">
                  繁中釋義
                </p>
                <p className="mt-1 text-lg font-semibold leading-snug text-stone-900 dark:text-stone-100">
                  {currentCard.meaningZh || '（未填寫中文釋義）'}
                </p>
              </div>

              {/* English Definition */}
              {currentCard.meaningEn && (
                <div>
                  <p className="text-[11px] font-medium tracking-wider text-stone-400 uppercase dark:text-stone-500">
                    英英定義
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                    {currentCard.meaningEn}
                  </p>
                </div>
              )}

              {/* Context Note Callout */}
              {currentCard.contextNote && (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-3 dark:border-amber-800/50 dark:bg-amber-950/35">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <Lightbulb className="h-3.5 w-3.5" />
                    語境提醒
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-950/90 dark:text-amber-200/90">
                    {currentCard.contextNote}
                  </p>
                </div>
              )}

              {/* Example Sentence */}
              {(currentCard.exampleEn || currentCard.exampleZh) && (
                <div className="rounded-xl bg-[#faf8f5] p-3.5 dark:bg-[#141413]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium tracking-wider text-stone-400 uppercase dark:text-stone-500">
                      例句
                    </p>
                    {currentCard.exampleEn && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSpeak(currentCard.exampleEn);
                        }}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-amber-700 hover:bg-amber-100/80 dark:text-amber-400 dark:hover:bg-amber-950/60"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        朗讀例句
                      </button>
                    )}
                  </div>
                  {currentCard.exampleEn && (
                    <p className="mt-1 text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                      {currentCard.exampleEn}
                    </p>
                  )}
                  {currentCard.exampleZh && (
                    <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                      {currentCard.exampleZh}
                    </p>
                  )}
                </div>
              )}

              {/* Source Sentence */}
              {currentCard.sourceSentence && (
                <div className="border-l-2 border-stone-300 pl-3 dark:border-stone-700">
                  <p className="text-xs italic leading-relaxed text-stone-500 dark:text-stone-400">
                    “{currentCard.sourceSentence}”
                  </p>
                </div>
              )}
            </div>

            <p className="mt-4 text-center text-[11px] text-stone-400 dark:text-stone-500">
              請點選下方記憶程度（或點擊卡片翻回正面）
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Rating Controls */}
      {isFlipped ? (
        <div className="grid grid-cols-3 gap-2.5 pt-1 pb-4">
          <button
            type="button"
            onClick={() => handleRate('forgot')}
            className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-3 py-3 text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <span className="text-sm font-semibold">忘記</span>
            <span className="mt-0.5 text-[11px] opacity-80">末尾重測</span>
          </button>

          <button
            type="button"
            onClick={() => handleRate('fuzzy')}
            className="flex flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-amber-800 transition hover:bg-amber-100 active:scale-[0.98] dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70"
          >
            <span className="text-sm font-semibold">模糊</span>
            <span className="mt-0.5 text-[11px] opacity-80">1 天後</span>
          </button>

          <button
            type="button"
            onClick={() => handleRate('familiar')}
            className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
          >
            <span className="text-sm font-semibold">熟了</span>
            <span className="mt-0.5 text-[11px] opacity-80">{familiarPreview}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsFlipped(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white py-3.5 text-sm font-medium text-stone-700 shadow-2xs transition hover:bg-stone-50 dark:border-stone-800 dark:bg-[#1e1e1c] dark:text-stone-200 dark:hover:bg-stone-800"
        >
          <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          顯示答案
        </button>
      )}
    </div>
  );
}
