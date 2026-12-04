import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info';
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900'
      : toast.type === 'error'
        ? 'bg-rose-600 text-white'
        : 'bg-stone-800 text-stone-100 dark:bg-stone-200 dark:text-stone-900';

  const Icon =
    toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 pb-safe"
    >
      <div
        className={`flex max-w-sm items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium shadow-lg transition-all ${styles}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
