import type { ReactNode } from 'react';
import { BookOpen, Layers, Moon, PlusCircle, Settings, Sun } from 'lucide-react';
import type { TabId, ThemeMode } from '../types/vocab';

interface LayoutProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  dueCount: number;
  totalCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof PlusCircle }> = [
  { id: 'add', label: '新增', icon: PlusCircle },
  { id: 'library', label: '單字庫', icon: BookOpen },
  { id: 'review', label: '複習', icon: Layers },
  { id: 'settings', label: '設定', icon: Settings },
];

export function Layout({
  activeTab,
  onTabChange,
  dueCount,
  totalCount,
  theme,
  onToggleTheme,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-dvh bg-[#faf8f5] text-stone-900 transition-colors duration-200 dark:bg-[#141413] dark:text-stone-100">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf8f5]/85 backdrop-blur-md pt-safe dark:border-stone-800/80 dark:bg-[#141413]/85">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => onTabChange('library')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <img
              src="/favicon.svg"
              alt="VocabDeck"
              className="h-7 w-7 rounded-lg shadow-xs"
            />
            <div className="flex items-baseline gap-2">
              <span className="text-base font-semibold tracking-tight text-stone-900 dark:text-stone-100">
                VocabDeck
              </span>
              <span className="hidden text-xs text-stone-400 sm:inline dark:text-stone-500">
                {totalCount} 字
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {dueCount > 0 && activeTab !== 'review' && (
              <button
                type="button"
                onClick={() => onTabChange('review')}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 transition hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                待複習 {dueCount}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? '切換淺色模式' : '切換深色模式'}
              title={theme === 'dark' ? '切換淺色模式' : '切換深色模式'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200/80 bg-white text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 dark:border-stone-800 dark:bg-[#1e1e1c] dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-2xl px-4 pt-5 pb-nav-safe">{children}</main>

      {/* Mobile-First Bottom Navigation Bar */}
      <nav
        aria-label="主導覽"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/80 bg-[#faf8f5]/92 backdrop-blur-lg pb-safe dark:border-stone-800/80 dark:bg-[#141413]/92"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-4 px-2 py-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            const showBadge = id === 'review' && dueCount > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-medium transition ${
                  isActive
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                }`}
              >
                <span
                  className={`relative flex h-7 w-12 items-center justify-center rounded-full transition ${
                    isActive ? 'bg-amber-500/12 dark:bg-amber-400/15' : ''
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />
                  {showBadge && (
                    <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-semibold text-white dark:bg-amber-500 dark:text-stone-950">
                      {dueCount > 99 ? '99+' : dueCount}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
