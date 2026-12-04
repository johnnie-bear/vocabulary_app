import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  KeyRound,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  Volume2,
  X,
} from 'lucide-react';
import { generateVocabWithGemini } from '../services/gemini';
import { speakText } from '../services/speech';
import type { AppSettings, VocabItem } from '../types/vocab';
import type { NewVocabInput } from '../hooks/useVocabStore';

interface AddPageProps {
  settings: AppSettings;
  existingItems: VocabItem[];
  allTags: string[];
  onSaveWord: (input: NewVocabInput) => void;
  onGoToSettings: () => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function AddPage({
  settings,
  existingItems,
  allTags,
  onSaveWord,
  onGoToSettings,
  onNotify,
}: AddPageProps) {
  const [word, setWord] = useState('');
  const [sourceSentence, setSourceSentence] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Preview / editable card fields
  const [phonetic, setPhonetic] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('');
  const [meaningZh, setMeaningZh] = useState('');
  const [meaningEn, setMeaningEn] = useState('');
  const [contextNote, setContextNote] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [exampleZh, setExampleZh] = useState('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [hasAiDraft, setHasAiDraft] = useState(false);

  const hasApiKey = settings.geminiApiKey.trim().length > 0;

  const duplicateWord = useMemo(() => {
    const cleaned = word.trim().toLowerCase();
    if (!cleaned) return null;
    return existingItems.find((item) => item.word.toLowerCase() === cleaned) ?? null;
  }, [existingItems, word]);

  const addTag = (raw: string) => {
    const cleaned = raw.trim().replace(/^#/, '');
    if (!cleaned) return;
    setSelectedTags((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
    setTagInput('');
  };

  const toggleExistingTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const handleReset = () => {
    setWord('');
    setSourceSentence('');
    setSelectedTags([]);
    setTagInput('');
    setPhonetic('');
    setPartOfSpeech('');
    setMeaningZh('');
    setMeaningEn('');
    setContextNote('');
    setExampleEn('');
    setExampleZh('');
    setAiError(null);
    setHasAiDraft(false);
  };

  const handleAiGenerate = async () => {
    const trimmedWord = word.trim();
    if (!trimmedWord) {
      onNotify('請先輸入英文單字或片語', 'info');
      return;
    }

    if (!hasApiKey) {
      onNotify('請先在設定頁填入 Gemini API Key', 'info');
      return;
    }

    setIsGenerating(true);
    setAiError(null);

    try {
      const result = await generateVocabWithGemini({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        word: trimmedWord,
        sourceSentence,
        tags: selectedTags,
      });

      setPhonetic(result.phonetic);
      setPartOfSpeech(result.partOfSpeech);
      setMeaningZh(result.meaningZh);
      setMeaningEn(result.meaningEn);
      setContextNote(result.contextNote);
      setExampleEn(result.exampleEn);
      setExampleZh(result.exampleZh);
      setHasAiDraft(true);
      onNotify('AI 整理完成！可微調後儲存', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'AI 生成失敗，請稍後再試';
      setAiError(msg);
      onNotify('AI 整理失敗', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedWord = word.trim();
    if (!trimmedWord) {
      onNotify('請輸入英文單字或片語', 'error');
      return;
    }

    // Also include any pending text in tagInput
    const finalTags = tagInput.trim()
      ? Array.from(new Set([...selectedTags, tagInput.trim().replace(/^#/, '')]))
      : selectedTags;

    onSaveWord({
      word: trimmedWord,
      phonetic,
      partOfSpeech,
      meaningZh,
      meaningEn,
      contextNote,
      exampleEn,
      exampleZh,
      sourceSentence,
      tags: finalTags,
    });

    onNotify(`已儲存「${trimmedWord}」至單字庫`, 'success');
    handleReset();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          快速新增單字
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          輸入閱讀時遇到的單字與原句，交給 AI 整理語境釋義，或直接手動建立卡片。
        </p>
      </div>

      {/* API Key Missing Guidance Banner */}
      {!hasApiKey && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-800/50 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
            <div className="space-y-0.5 text-sm">
              <p className="font-medium text-amber-950 dark:text-amber-200">
                尚未設定 Gemini API Key
              </p>
              <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/80">
                設定後即可一鍵生成音標、繁中釋義、語境備註與例句；您也可以直接手動填寫下方欄位並儲存。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToSettings}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-amber-700 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
          >
            前往設定
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Core Input Card */}
        <section className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-stone-800 dark:bg-[#1e1e1c]">
          {/* Word / Phrase */}
          <div className="space-y-1.5">
            <label
              htmlFor="vocab-word"
              className="flex items-center justify-between text-xs font-medium text-stone-600 dark:text-stone-400"
            >
              <span>
                英文單字／片語 <span className="text-rose-500">*</span>
              </span>
              {word.trim() && (
                <button
                  type="button"
                  onClick={() => speakText(word, settings.accent, settings.speechRate)}
                  className="inline-flex items-center gap-1 text-amber-700 hover:underline dark:text-amber-400"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  發音
                </button>
              )}
            </label>
            <input
              id="vocab-word"
              type="text"
              required
              autoComplete="off"
              autoCapitalize="none"
              placeholder="例如：skiff、taut、take for granted"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-base font-medium text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-amber-500 dark:focus:bg-[#191917]"
            />
            {duplicateWord && (
              <p className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                單字庫中已有「{duplicateWord.word}」（{duplicateWord.meaningZh || '未填釋義'}），仍可新增不同語境卡片。
              </p>
            )}
          </div>

          {/* Context / Source Sentence */}
          <div className="space-y-1.5">
            <label
              htmlFor="vocab-source"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400"
            >
              語境或原句（選填）
            </label>
            <textarea
              id="vocab-source"
              rows={2}
              placeholder="貼上書中句子，或簡短註明出處（例如：老人與海）"
              value={sourceSentence}
              onChange={(e) => setSourceSentence(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-amber-500 dark:focus:bg-[#191917]"
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label
              htmlFor="vocab-tag-input"
              className="flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400"
            >
              <Tag className="h-3.5 w-3.5" />
              標籤 Tags
            </label>

            {selectedTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 text-xs font-medium text-stone-50 dark:bg-amber-500/20 dark:text-amber-300"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => toggleExistingTag(tag)}
                      aria-label={`移除標籤 ${tag}`}
                      className="rounded-full p-0.5 hover:bg-white/20"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                id="vocab-tag-input"
                type="text"
                placeholder="輸入新標籤後按 Enter（如：老人與海）"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                className="flex-1 rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-amber-500 dark:focus:bg-[#191917]"
              />
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                disabled={!tagInput.trim()}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-100 px-3 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-200 disabled:opacity-40 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                <Plus className="h-3.5 w-3.5" />
                加入
              </button>
            </div>

            {allTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-stone-400 dark:text-stone-500">常用：</span>
                {allTags.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleExistingTag(tag)}
                      className={`rounded-full border px-2.5 py-0.5 text-xs transition ${
                        active
                          ? 'border-amber-500/60 bg-amber-50 text-amber-800 dark:border-amber-500/50 dark:bg-amber-950/50 dark:text-amber-300'
                          : 'border-stone-200 bg-[#faf8f5] text-stone-600 hover:border-stone-300 dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-400 dark:hover:border-stone-600'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* AI Auto-Organize Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleAiGenerate}
              disabled={isGenerating || !word.trim() || !hasApiKey}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-medium text-stone-50 shadow-xs transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gemini 正在整理單字卡（{settings.geminiModel}）...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  AI 自動整理
                </>
              )}
            </button>

            {aiError && (
              <div className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                {aiError}
              </div>
            )}
          </div>
        </section>

        {/* Editable Preview / Manual Entry Card */}
        <section
          className={`space-y-4 rounded-2xl border bg-white p-4 shadow-2xs transition sm:p-5 dark:bg-[#1e1e1c] ${
            hasAiDraft
              ? 'border-amber-300/90 ring-1 ring-amber-400/20 dark:border-amber-700/70'
              : 'border-stone-200/90 dark:border-stone-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {hasAiDraft ? 'AI 整理結果預覽（可微調）' : '單字卡詳細內容（支援手動輸入）'}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {hasAiDraft
                  ? '確認內容無誤後，按下下方「儲存單字」即可加入單字庫。'
                  : '不透過 AI 時，也能直接在此填入釋義與例句。'}
              </p>
            </div>
            {hasAiDraft && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                AI 已填入
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                音標（IPA）
              </label>
              <input
                type="text"
                placeholder="/skɪf/"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                詞性
              </label>
              <input
                type="text"
                placeholder="n. / v. / adj. / phr."
                value={partOfSpeech}
                onChange={(e) => setPartOfSpeech(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              繁體中文釋義
            </label>
            <input
              type="text"
              placeholder="簡明精準的中文解釋"
              value={meaningZh}
              onChange={(e) => setMeaningZh(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              英英定義
            </label>
            <textarea
              rows={2}
              placeholder="Concise English definition..."
              value={meaningEn}
              onChange={(e) => setMeaningEn(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
              語境提醒／易誤讀備註（選填）
            </label>
            <textarea
              rows={2}
              placeholder="若有特殊語境、文化背景或易混淆含義可記在這裡"
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                英文例句
              </label>
              <textarea
                rows={2}
                placeholder="An example sentence in English..."
                value={exampleEn}
                onChange={(e) => setExampleEn(e.target.value)}
                className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                例句中譯
              </label>
              <textarea
                rows={2}
                placeholder="對應的繁體中文翻譯"
                value={exampleZh}
                onChange={(e) => setExampleZh(e.target.value)}
                className="w-full resize-none rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
              />
            </div>
          </div>

          {/* Save / Reset Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <RotateCcw className="h-4 w-4" />
              清空
            </button>
            <button
              type="submit"
              disabled={!word.trim()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
            >
              <Save className="h-4 w-4" />
              儲存單字
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
