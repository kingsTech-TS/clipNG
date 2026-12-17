"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/format";
import { Button } from "./button";
import { Field, PasswordInput } from "./form";
import { XIcon } from "./icons";

/**
 * Dialog that becomes a bottom sheet on small screens. Esc and backdrop close it; focus moves in on
 * open and returns on close.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  // Portal target only exists in the browser; false during SSR and hydration, true after.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // Callers pass inline arrows; keep the latest in a ref so re-renders (e.g. a list refetch while
  // open) don't re-run the open effect, which would steal focus and toggle the scroll lock.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      const focusable = panel.current?.querySelector<HTMLElement>("input, textarea, select, button:not([data-close])");
      (focusable ?? panel.current)?.focus();
    }, 30);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open]);

  if (!mounted) return null;

  // Portalled to <body>: a modal opened from inside the sticky header (notifications, search) would
  // otherwise be trapped by the header's backdrop-filter, which makes it the containing block for
  // `position: fixed` and caps its stacking order at the header's z-index.
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-navy-950/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative max-h-[90vh] w-full overflow-y-auto rounded-t-[28px] bg-cream-100 p-6 text-navy-900 outline-none sm:max-w-lg sm:rounded-[28px]",
              className,
            )}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id={titleId} className="text-xl font-extrabold">
                {title}
              </h2>
              <button
                type="button"
                data-close
                onClick={onClose}
                aria-label="Close"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-900/[0.07] hover:bg-navy-900/15"
              >
                <XIcon size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

const noopSubscribe = () => () => {};

/**
 * Asks for the admin's current password before a high-risk action (X-Confirm-Password).
 * The password is passed to `onConfirm` and never stored.
 */
export function ConfirmPasswordModal({
  open,
  onClose,
  title,
  description,
  confirmLabel = "Confirm",
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  onConfirm: (password: string) => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setPassword("");
    onClose();
  };
  return (
    <Modal open={open} onClose={close} title={title}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await onConfirm(password);
            setPassword("");
          } finally {
            setBusy(false);
          }
        }}
        className="flex flex-col gap-4"
      >
        <div className="text-sm opacity-80">{description}</div>
        <Field label="Your password" hint="Required for this action. It is sent once and not stored.">
          {(p) => <PasswordInput {...p} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={busy} disabled={!password}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
