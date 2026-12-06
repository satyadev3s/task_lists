import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useTasks } from '../../hooks/useTasks';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
    border: 'border-emerald-200',
  },
  error: {
    icon: AlertCircle,
    iconColor: 'text-red-600',
    border: 'border-red-200',
  },
  info: {
    icon: Info,
    iconColor: 'text-blue-600',
    border: 'border-blue-200',
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useTasks();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`flex items-center justify-between gap-3 rounded-lg border ${cfg.border} bg-white px-4 py-3 shadow-lg`}
          >
            <div className="flex items-center gap-2.5">
              <Icon className={`h-4 w-4 shrink-0 ${cfg.iconColor}`} />
              <p className="text-sm font-medium text-slate-800">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
