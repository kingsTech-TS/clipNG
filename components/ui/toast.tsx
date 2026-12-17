"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/format";

type ToastTone = "success" | "error" | "info";
interface Toast {
  id: number;
  title: string;
  body?: string;
  tone: ToastTone;
}

interface ToastApi {
  show: (title: string, opts?: { body?: string; tone?: ToastTone }) => void;
  success: (title: string, body?: string) => void;
  error: (title: string, body?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback<ToastApi["show"]>(
    (title, opts) => {
      const id = nextId++;
      setToasts((t) => [...t.slice(-3), { id, title, body: opts?.body, tone: opts?.tone ?? "info" }]);
      setTimeout(() => dismiss(id), opts?.tone === "error" ? 7000 : 4500);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (title, body) => show(title, { body, tone: "success" }),
      error: (title, body) => show(title, { body, tone: "error" }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              role={t.tone === "error" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto w-full max-w-sm rounded-[20px] px-4 py-3 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.5)]",
                t.tone === "error" && "bg-coral-500 text-navy-900",
                t.tone === "success" && "bg-cream-100 text-navy-900",
                t.tone === "info" && "bg-navy-700 text-cream-100",
              )}
            >
              <button type="button" onClick={() => dismiss(t.id)} className="block w-full text-left">
                <p className="text-sm font-bold">{t.title}</p>
                {t.body && <p className="mt-0.5 text-sm opacity-80">{t.body}</p>}
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
