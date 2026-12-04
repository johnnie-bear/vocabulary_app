import { useState, type FormEvent } from 'react';
import { Save, X } from 'lucide-react';
import type { MasteryLevel, VocabItem } from '../types/vocab';

interface EditWordModalProps {
  item: VocabItem;
  onSave: (id: string, updates: Partial<Omit<VocabItem, 'id'>>) => void;
  onClose: () => void;
}

export function EditWordModal({ item, onSave, onClose }: EditWordModalProps) {
  const [word, setWord] = useState(item.word);
  const [phonetic, setPhonetic] = useState(item.phonetic);
  const [partOfSpeech, setPartOfSpeech] = useState(item.partOfSpeech);
  const [meaningZh, setMeaningZh] = useState(item.meaningZh);
  const [meaningEn, setMeaningEn] = useState(item.meaningEn);
  const [contextNote, setContextNote] = useState(item.contextNote);
  const [exampleEn, setExampleEn] = useState(item.exampleEn);
  const [exampleZh, setExampleZh] = useState(item.exampleZh);
  const [sourceSentence, setSourceSentence] = useState(item.sourceSentence);
  const [tagsText, setTagsText] = useState(item.tags.join(', '));
  const [mastery, setMastery] = useState<MasteryLevel>(item.mastery);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return;

    const parsedTags = tagsText
      .split(/[,，、]/)
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    onSave(item.id, {
      word: word.trim(),
      phonetic: phonetic.trim(),
      partOfSpeech: partOfSpeech.trim(),
      meaningZh: meaningZh.trim(),
      meaningEn: meaningEn.trim(),
      contextNote: contextNote.trim(),
      exampleEn: exampleEn.trim(),
      exampleZh: exampleZh.trim(),
      sourceSentence: sourceSentence.trim(),
      tags: parsedTags,
      mastery,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="編輯單字"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-white shadow-2xl sm:rounded-2xl dark:border-stone-800 dark:bg-[#1e1e1c]"
      >
        <div className="flex items-center justify-between border-b border-stone-200/80 px-5 py-3.5 dark:border-stone-800">
          <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            編輯單字卡
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 overflow-y-auto px-5 py-4 pb-safe">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              英文單字／片語 *
            </label>
            <input
              type="text"
              required
              value={word}
              onChange={(e) => setWord(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm font-medium text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                音標
              </label>
              <input
                type="text"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                詞性
              </label>
              <input
                type="text"
                value={partOfSpeech}
                onChange={(e) => setPartOfSpeech(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              繁體中文釋義
            </label>
            <input
              type="text"
              value={meaningZh}
              onChange={(e) => setMeaningZh(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              英英定義
            </label>
            <textarea
              rows={2}
              value={meaningEn}
              onChange={(e) => setMeaningEn(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              語境提醒
            </label>
            <textarea
              rows={2}
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              英文例句
            </label>
            <textarea
              rows={2}
              value={exampleEn}
              onChange={(e) => setExampleEn(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              例句中譯
            </label>
            <textarea
              rows={2}
              value={exampleZh}
              onChange={(e) => setExampleZh(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              原句／出處
            </label>
            <textarea
              rows={2}
              value={sourceSentence}
              onChange={(e) => setSourceSentence(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                標籤（以逗號分隔）
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="老人與海, 文學閱讀"
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                熟練度
              </label>
              <select
                value={mastery}
                onChange={(e) => setMastery(e.target.value as MasteryLevel)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-[#141413] dark:text-stone-100"
              >
                <option value="new">新字</option>
                <option value="learning">學習中</option>
                <option value="familiar">已熟練</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
            >
              <Save className="h-4 w-4" />
              儲存變更
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
