import { useSocket } from '../context/SocketContext';
import StatusBadge from './StatusBadge';

export default function ToastContainer() {
  const { toasts, dismissToast } = useSocket();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="rounded-xl border border-brand-200 bg-white p-4 shadow-lg ring-1 ring-slate-900/5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
                  Live Update
                </span>
                {toast.status && <StatusBadge status={toast.status} />}
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {toast.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
