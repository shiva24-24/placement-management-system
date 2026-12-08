import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { ToastContext } from "./contexts";

const TOAST_STYLES = {
  success: {
    container: "bg-white border-emerald-200 text-slate-900",
    icon: "text-emerald-600",
    Icon: CheckCircle2,
  },
  error: {
    container: "bg-white border-rose-200 text-slate-900",
    icon: "text-rose-600",
    Icon: AlertCircle,
  },
  info: {
    container: "bg-white border-blue-200 text-slate-900",
    icon: "text-blue-600",
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = "info", title, description, reasons = [], duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description, reasons }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const toast = useMemo(
    () => ({
      success: (title, description) => showToast({ type: "success", title, description }),
      error: (title, description, reasons = []) =>
        showToast({ type: "error", title, description, reasons, duration: 6000 }),
      info: (title, description) => showToast({ type: "info", title, description }),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          const IconComponent = style.Icon;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg shadow-slate-900/5 transition-all ${style.container}`}
            >
              <IconComponent className={`w-5 h-5 shrink-0 mt-0.5 ${style.icon}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                {item.description && (
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{item.description}</p>
                )}
                {item.reasons?.length > 0 && (
                  <ul className="mt-1.5 space-y-0.5 text-xs text-rose-600 list-disc list-inside">
                    {item.reasons.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
