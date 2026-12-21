import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";

const DURATION = 5_000;
const ToastContext = createContext<(text: string) => void>(() => {});

/** Shows a short confirmation that survives a change of page. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string }>();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), DURATION);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((text: string) => setToast({ text }), []);
  return (
    <ToastContext value={notify}>
      {children}
      <div className="toasts" role="status">
        {toast && <p className="toast">{toast.text}</p>}
      </div>
    </ToastContext>
  );
}

export const useToast = () => useContext(ToastContext);
