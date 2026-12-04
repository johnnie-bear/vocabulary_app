import { useCallback, useRef, useState } from 'react';
import { AddPage } from './components/AddPage';
import { Layout } from './components/Layout';
import { LibraryPage } from './components/LibraryPage';
import { ReviewPage } from './components/ReviewPage';
import { SettingsPage } from './components/SettingsPage';
import { Toast, type ToastMessage } from './components/Toast';
import { useSettings } from './hooks/useSettings';
import { useVocabStore } from './hooks/useVocabStore';
import type { TabId } from './types/vocab';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('library');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const { settings, updateSettings, toggleTheme } = useSettings();
  const {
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
  } = useVocabStore();

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      dueCount={dueItems.length}
      totalCount={items.length}
      theme={settings.theme}
      onToggleTheme={toggleTheme}
    >
      {activeTab === 'add' && (
        <AddPage
          settings={settings}
          existingItems={items}
          allTags={allTags}
          onSaveWord={addItem}
          onGoToSettings={() => setActiveTab('settings')}
          onNotify={notify}
        />
      )}

      {activeTab === 'library' && (
        <LibraryPage
          items={items}
          allTags={allTags}
          settings={settings}
          onUpdateWord={updateItem}
          onDeleteWord={deleteItem}
          onGoToAdd={() => setActiveTab('add')}
          onNotify={notify}
        />
      )}

      {activeTab === 'review' && (
        <ReviewPage
          items={items}
          dueItems={dueItems}
          allTags={allTags}
          settings={settings}
          onRecordReview={recordReview}
          onGoToLibrary={() => setActiveTab('library')}
          onNotify={notify}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsPage
          settings={settings}
          vocabCount={items.length}
          onUpdateSettings={updateSettings}
          onExportJson={exportJson}
          onImportJson={importJson}
          onImportSeedWords={importSeedWords}
          onNotify={notify}
        />
      )}

      <Toast toast={toast} />
    </Layout>
  );
}
