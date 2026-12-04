import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Edit3,
  Lightbulb,
  Plus,
  Quote,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { formatNextReviewLabel } from '../services/srs';
import { speakText } from '../services/speech';
import type { AppSettings, MasteryLevel, VocabItem } from '../types/vocab';
import { EditWordModal } from './EditWordModal';
import { MasteryBadge } from './MasteryBadge';

interface LibraryPageProps {
  items: VocabItem[];
  allTags: string[];
  settings: AppSettings;
  onUpdateWord: (id: string, updates: Partial<Omit<VocabItem, 'id'>>) => void;
  onDeleteWord: (id: string) => void;
  onGoToAdd: () => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

type MasteryFilter = 'all' | MasteryLevel;

export function LibraryPage({
  items,
  allTags,
  settings,
  onUpdateWord,
  onDeleteWord,
  onGoToAdd,
  onNotify,
}: LibraryPageProps) {
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<VocabItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const masteryCounts = useMemo(() => {
    const counts = { all: items.length, new: 0, learning: 0, familiar: 0 };
    for (const item of items) {
      counts[item.mastery] += 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedTag !== 'all' && !item.tags.includes(selectedTag)) {
        return false;
      }
      if (masteryFilter !== 'all' && item.mastery !== masteryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaningZh.toLowerCase().includes(q) ||
        item.meaningEn.toLowerCase().includes(q) ||
        item.sourceSentence.toLowerCase().includes(q) ||
        item.contextNote.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [items, masteryFilter, query, selectedTag]);

  const handleSpeak = (text: string) => {
    const ok = speakText(text, settings.accent, settings.speechRate);
    if (!ok) {
      onNotify('此瀏覽器不支援語音朗讀功能', 'error');
    }
  };

  const handleDelete = (item: VocabItem) => {
    if (confirmDeleteId === item.id) {
      onDeleteWord(item.id);
      setConfirmDeleteId(null);
      if (expandedId === item.id) setExpandedId(null);
      onNotify(`已刪除「${item.word}」`, 'info');
    } else {
      setConfirmDeleteId(item.id);
    }
  };

  const hasActiveFilters = query.trim() !== '' || selectedTag !== 'all' || masteryFilter !== 'all';

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            我的單字庫
          </h1>
          <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
            共 {items.length} 個單字
            {hasActiveFilters ? `，符合條件 ${filteredItems.length} 個` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToAdd}
          className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50 dark:border-stone-800 dark:bg-[#1e1e1c] dark:text-stone-200 dark:hover:bg-stone-800"
        >
          <Plus className="h-3.5 w-3.5" />
          新增
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋英文單字、中文釋義或原句..."
          className="w-full rounded-2xl border border-stone-200/90 bg-white py-2.5 pr-9 pl-10 text-sm text-stone-900 shadow-2xs placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-800 dark:bg-[#1e1e1c] dark:text-stone-100 dark:placeholder:text-stone-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="清除搜尋"
            className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Mastery Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: '全部' },
            { id: 'new', label: '新字' },
            { id: 'learning', label: '學習中' },
            { id: 'familiar', label: '已熟練' },
          ] as Array<{ id: MasteryFilter; label: string }>
        ).map(({ id, label }) => {
          const active = masteryFilter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMasteryFilter(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900'
                  : 'border border-stone-200/90 bg-white text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#1e1e1c] dark:text-stone-300 dark:hover:border-stone-700'
              }`}
            >
              <span>{label}</span>
              <span className={`text-[11px] ${active ? 'opacity-75' : 'text-stone-400'}`}>
                {masteryCounts[id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Horizontal Tag Filter Strip */}
      {allTags.length > 0 && (
        <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedTag('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
              selectedTag === 'all'
                ? 'border-amber-500/70 bg-amber-50 text-amber-800 dark:border-amber-500/60 dark:bg-amber-950/50 dark:text-amber-300'
                : 'border-stone-200/90 bg-white text-stone-500 hover:text-stone-800 dark:border-stone-800 dark:bg-[#1e1e1c] dark:text-stone-400 dark:hover:text-stone-200'
            }`}
          >
            全部標籤
          </button>
          {allTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(active ? 'all' : tag)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-amber-500/70 bg-amber-50 text-amber-800 dark:border-amber-500/60 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-stone-200/90 bg-white text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#1e1e1c] dark:text-stone-400 dark:hover:border-stone-700'
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      )}

      {/* Word Cards List */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center dark:border-stone-800 dark:bg-[#1e1e1c]/50">
          <BookOpen className="h-8 w-8 text-stone-300 dark:text-stone-600" />
          <p className="mt-3 text-sm font-medium text-stone-700 dark:text-stone-300">
            {items.length === 0 ? '單字庫目前是空的' : '找不到符合條件的單字'}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            {items.length === 0
              ? '前往「新增」頁面建立你的第一個單字卡吧！'
              : '試著調整搜尋關鍵字或清除篩選條件。'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedTag('all');
                setMasteryFilter('all');
              }}
              className="mt-4 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
            >
              清除篩選條件
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToAdd}
              className="mt-4 rounded-xl bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-stone-950"
            >
              新增第一個單字
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isExpanded = expandedId === item.id;
            const isConfirmingDelete = confirmDeleteId === item.id;

            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-2xs transition hover:border-stone-300 dark:border-stone-800 dark:bg-[#1e1e1c] dark:hover:border-stone-700"
              >
                {/* Collapsed Summary Header (Click to Expand) */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  onClick={() => {
                    setExpandedId(isExpanded ? null : item.id);
                    setConfirmDeleteId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedId(isExpanded ? null : item.id);
                      setConfirmDeleteId(null);
                    }
                  }}
                  className="cursor-pointer p-4 focus:outline-none"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
                          {item.word}
                        </h2>
                        {item.phonetic && (
                          <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
                            {item.phonetic}
                          </span>
                        )}
                        {item.partOfSpeech && (
                          <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                            {item.partOfSpeech}
                          </span>
                        )}
                      </div>

                      {item.meaningZh && (
                        <p className="mt-1.5 text-sm leading-relaxed text-stone-700 dark:text-stone-200">
                          {item.meaningZh}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <MasteryBadge mastery={item.mastery} />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSpeak(item.word);
                        }}
                        aria-label={`朗讀 ${item.word}`}
                        title="發音"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200/80 bg-[#faf8f5] text-stone-600 transition hover:border-amber-400 hover:text-amber-700 dark:border-stone-700 dark:bg-[#141413] dark:text-stone-300 dark:hover:border-amber-500 dark:hover:text-amber-400"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Meta Row */}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-500 dark:bg-stone-800/90 dark:text-stone-400"
                        >
                          #{tag}
                        </span>
                      ))}
                      {item.contextNote && !isExpanded && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                          <Lightbulb className="h-3 w-3" />
                          語境備註
                        </span>
                      )}
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-stone-400 dark:text-stone-500">
                      {formatNextReviewLabel(item.nextReviewAt)}
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="space-y-3.5 border-t border-stone-100 bg-[#faf8f5]/60 px-4 py-4 dark:border-stone-800/80 dark:bg-[#171715]/60">
                    {item.meaningEn && (
                      <div>
                        <p className="text-[11px] font-medium tracking-wider text-stone-400 uppercase dark:text-stone-500">
                          English Definition
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                          {item.meaningEn}
                        </p>
                      </div>
                    )}

                    {item.contextNote && (
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 p-3 dark:border-amber-800/50 dark:bg-amber-950/30">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                          <Lightbulb className="h-3.5 w-3.5" />
                          語境提醒
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-amber-950/90 dark:text-amber-200/90">
                          {item.contextNote}
                        </p>
                      </div>
                    )}

                    {(item.exampleEn || item.exampleZh) && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-medium tracking-wider text-stone-400 uppercase dark:text-stone-500">
                            例句
                          </p>
                          {item.exampleEn && (
                            <button
                              type="button"
                              onClick={() => handleSpeak(item.exampleEn)}
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-amber-700 hover:bg-amber-100/70 dark:text-amber-400 dark:hover:bg-amber-950/50"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              朗讀例句
                            </button>
                          )}
                        </div>
                        {item.exampleEn && (
                          <p className="text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                            {item.exampleEn}
                          </p>
                        )}
                        {item.exampleZh && (
                          <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                            {item.exampleZh}
                          </p>
                        )}
                      </div>
                    )}

                    {item.sourceSentence && (
                      <div className="border-l-2 border-stone-300 pl-3 dark:border-stone-700">
                        <p className="flex items-center gap-1 text-[11px] font-medium text-stone-400 dark:text-stone-500">
                          <Quote className="h-3 w-3" />
                          原句／出處
                        </p>
                        <p className="mt-0.5 text-sm italic leading-relaxed text-stone-600 dark:text-stone-300">
                          “{item.sourceSentence}”
                        </p>
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="flex items-center justify-between border-t border-stone-200/70 pt-3 dark:border-stone-800">
                      <span className="text-xs text-stone-400 dark:text-stone-500">
                        已複習 {item.reviewCount} 次
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingItem(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          編輯
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                            isConfirmingDelete
                              ? 'bg-rose-600 text-white hover:bg-rose-700'
                              : 'border border-stone-200 bg-white text-rose-600 hover:border-rose-200 hover:bg-rose-50 dark:border-stone-700 dark:bg-stone-800 dark:text-rose-400 dark:hover:bg-rose-950/40'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {isConfirmingDelete ? '確認刪除' : '刪除'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {editingItem && (
        <EditWordModal
          item={editingItem}
          onSave={(id, updates) => {
            onUpdateWord(id, updates);
            onNotify('已更新單字卡', 'success');
          }}
          onClose={() => setEditingItem(null)}
        />
      )}
    </div>
  );
}
