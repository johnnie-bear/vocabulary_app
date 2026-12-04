import { useRef, useState, type ChangeEvent } from 'react';
import {
  BookPlus,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Moon,
  Sparkles,
  Sun,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import { SEED_VOCAB_COUNT } from '../data/seedData';
import { testGeminiConnection } from '../services/gemini';
import { speakText } from '../services/speech';
import type { AccentOption, AppSettings, SpeechRateOption } from '../types/vocab';
import { DEFAULT_GEMINI_MODEL, type MergeImportResult } from '../services/storage';

interface SettingsPageProps {
  settings: AppSettings;
  vocabCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportJson: () => string;
  onImportJson: (jsonText: string) => MergeImportResult;
  onImportSeedWords: () => MergeImportResult;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const MODEL_PRESETS = [DEFAULT_GEMINI_MODEL];

export function SettingsPage({
  settings,
  vocabCount,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onImportSeedWords,
  onNotify,
}: SettingsPageProps) {
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    const result = await testGeminiConnection(settings.geminiApiKey, settings.geminiModel);
    setTestResult(result);
    setIsTesting(false);
  };

  const handleExport = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vocabdeck-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify(`已匯出 ${vocabCount} 筆單字備份`, 'success');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { addedCount, skippedCount } = onImportJson(text);
      if (addedCount > 0) {
        onNotify(
          `匯入完成：新增 ${addedCount} 筆${skippedCount > 0 ? `，略過重複或無效 ${skippedCount} 筆` : ''}`,
          'success'
        );
      } else {
        onNotify(`未新增單字（略過重複或無效 ${skippedCount} 筆）`, 'info');
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : '無法讀取或解析 JSON 檔案';
      onNotify(msg, 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleImportSeeds = () => {
    const { addedCount, skippedCount } = onImportSeedWords();
    if (addedCount > 0) {
      onNotify(
        `已匯入 ${addedCount} 個內建預設單字${skippedCount > 0 ? `（保留既有 ${skippedCount} 個）` : ''}`,
        'success'
      );
    } else {
      onNotify(`所有 ${SEED_VOCAB_COUNT} 個內建預設單字都已在單字庫中`, 'info');
    }
  };

  const handleTestSpeech = () => {
    const sample =
      settings.accent === 'en-GB'
        ? 'The fishing line went taut in the calm sea.'
        : 'He fished alone in a small wooden skiff.';
    const ok = speakText(sample, settings.accent, settings.speechRate);
    if (!ok) {
      onNotify('此瀏覽器不支援語音朗讀功能', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          設定與資料管理
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          管理 Gemini AI 連線、語音朗讀偏好與本機單字備份。
        </p>
      </div>

      {/* Section 1: Gemini AI Settings */}
      <section className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-stone-800 dark:bg-[#1e1e1c]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Google Gemini API 設定
          </h2>
        </div>

        {/* API Key */}
        <div className="space-y-1.5">
          <label
            htmlFor="gemini-api-key"
            className="flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Gemini API Key
          </label>
          <div className="relative">
            <input
              id="gemini-api-key"
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              placeholder="AIzaSy..."
              value={settings.geminiApiKey}
              onChange={(e) => {
                onUpdateSettings({ geminiApiKey: e.target.value });
                setTestResult(null);
              }}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] py-2.5 pr-10 pl-3.5 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100 dark:placeholder:text-stone-500"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? '隱藏 API Key' : '顯示 API Key'}
              className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-stone-400 dark:text-stone-500">
            金鑰僅儲存於您的瀏覽器 localStorage，直接向 Google Gemini API 發送請求，不會上傳至任何第三方伺服器。
          </p>
        </div>

        {/* Model Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="gemini-model"
            className="block text-xs font-medium text-stone-600 dark:text-stone-400"
          >
            模型名稱
          </label>
          <input
            id="gemini-model"
            type="text"
            value={settings.geminiModel}
            onChange={(e) => {
              onUpdateSettings({ geminiModel: e.target.value });
              setTestResult(null);
            }}
            placeholder={DEFAULT_GEMINI_MODEL}
            className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2 font-mono text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700/80 dark:bg-[#141413] dark:text-stone-100"
          />
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {MODEL_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onUpdateSettings({ geminiModel: preset });
                  setTestResult(null);
                }}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition ${
                  settings.geminiModel === preset
                    ? 'border-amber-500/70 bg-amber-50 text-amber-800 dark:border-amber-500/60 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-stone-200 bg-[#faf8f5] text-stone-500 hover:border-stone-300 dark:border-stone-700 dark:bg-[#141413] dark:text-stone-400'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Test Connection */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={isTesting || !settings.geminiApiKey.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-stone-50 transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-55 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
          >
            {isTesting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                正在測試連線...
              </>
            ) : (
              '測試連線'
            )}
          </button>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                testResult.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Speech & Appearance */}
      <section className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-stone-800 dark:bg-[#1e1e1c]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              語音朗讀與外觀
            </h2>
          </div>
          <button
            type="button"
            onClick={handleTestSpeech}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-3 py-1 text-xs font-medium text-stone-600 hover:border-amber-400 hover:text-amber-700 dark:border-stone-700 dark:text-stone-300 dark:hover:border-amber-500 dark:hover:text-amber-400"
          >
            <Volume2 className="h-3.5 w-3.5" />
            試聽
          </button>
        </div>

        {/* Accent */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-stone-600 dark:text-stone-400">朗讀口音</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: 'en-US', title: '美式英語', sub: 'en-US' },
                { value: 'en-GB', title: '英式英語', sub: 'en-GB' },
              ] as Array<{ value: AccentOption; title: string; sub: string }>
            ).map(({ value, title, sub }) => {
              const active = settings.accent === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onUpdateSettings({ accent: value })}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-amber-500 bg-amber-50/70 text-amber-900 dark:border-amber-500/80 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'border-stone-200 bg-[#faf8f5] text-stone-700 hover:border-stone-300 dark:border-stone-700 dark:bg-[#262522] dark:text-stone-200 dark:hover:border-stone-600'
                  }`}
                >
                  <p className="text-sm font-medium">{title}</p>
                  <p className="font-mono text-[11px] opacity-70">{sub}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Speech Rate */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-stone-600 dark:text-stone-400">朗讀語速</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: 0.8, title: '慢速 0.8x', sub: '適合聽清連音與重音' },
                { value: 1.0, title: '標準 1.0x', sub: '自然母語語速' },
              ] as Array<{ value: SpeechRateOption; title: string; sub: string }>
            ).map(({ value, title, sub }) => {
              const active = settings.speechRate === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onUpdateSettings({ speechRate: value })}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-amber-500 bg-amber-50/70 text-amber-900 dark:border-amber-500/80 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'border-stone-200 bg-[#faf8f5] text-stone-700 hover:border-stone-300 dark:border-stone-700 dark:bg-[#262522] dark:text-stone-200 dark:hover:border-stone-600'
                  }`}
                >
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-[11px] opacity-70">{sub}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-stone-600 dark:text-stone-400">介面主題</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                settings.theme === 'light'
                  ? 'border-amber-500 bg-amber-50/70 text-amber-900 dark:border-amber-500/80 dark:bg-amber-950/50 dark:text-amber-200'
                  : 'border-stone-200 bg-[#faf8f5] text-stone-700 hover:border-stone-300 dark:border-stone-700 dark:bg-[#262522] dark:text-stone-200 dark:hover:border-stone-600'
              }`}
            >
              <Sun className="h-4 w-4" />
              淺色紙感
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                settings.theme === 'dark'
                  ? 'border-amber-500 bg-amber-50/70 text-amber-900 dark:border-amber-500/80 dark:bg-amber-950/50 dark:text-amber-200'
                  : 'border-stone-200 bg-[#faf8f5] text-stone-700 hover:border-stone-300 dark:border-stone-700 dark:bg-[#262522] dark:text-stone-200 dark:hover:border-stone-600'
              }`}
            >
              <Moon className="h-4 w-4" />
              深色護眼
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Data Backup */}
      <section className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-stone-800 dark:bg-[#1e1e1c]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              資料備份與匯入
            </h2>
          </div>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            目前本機儲存 {vocabCount} 筆單字
          </span>
        </div>

        <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
          單字庫儲存在本機瀏覽器中。建議定期匯出 JSON 備份；匯入時採用合併模式，會自動保留既有單字且不覆蓋重複 ID。
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-[#faf8f5] px-4 py-2.5 text-sm font-medium text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-[#262522] dark:text-stone-100 dark:hover:bg-stone-700"
          >
            <Download className="h-4 w-4" />
            匯出 JSON 檔案
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-[#faf8f5] px-4 py-2.5 text-sm font-medium text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-[#262522] dark:text-stone-100 dark:hover:bg-stone-700"
          >
            <Upload className="h-4 w-4" />
            匯入 JSON 檔案（合併）
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <div className="border-t border-stone-200/70 pt-3 dark:border-stone-800">
          <button
            type="button"
            onClick={handleImportSeeds}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-2.5 text-sm font-medium text-amber-900 transition hover:bg-amber-100/80 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-200 dark:hover:bg-amber-950/60"
          >
            <BookPlus className="h-4 w-4" />
            匯入內建預設單字（《老人與海》共 {SEED_VOCAB_COUNT} 字）
          </button>
          <p className="mt-1.5 text-[11px] leading-relaxed text-stone-400 dark:text-stone-500">
            依英文單字比對合併，僅補齊尚未收錄的內建單字，不會覆蓋既有單字內容或複習進度。
          </p>
        </div>
      </section>
    </div>
  );
}
