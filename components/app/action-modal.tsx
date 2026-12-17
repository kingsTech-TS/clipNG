"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { ApiError, errorMessage } from "@/lib/api/errors";

export interface ActionInput {
  reason: string;
  password: string;
}

/**
 * Admin/brand action dialog: an optional reason (with the backend's minimum length) and, for
 * high-risk actions, the user's password for X-Confirm-Password. Errors stay inside the dialog.
 */
export function ActionModal({
  open,
  onClose,
  title,
  description,
  confirmLabel = "Confirm",
  reason = "required",
  reasonLabel = "Reason",
  reasonMin = 3,
  requirePassword = false,
  danger,
  children,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  reason?: "required" | "optional" | "none";
  reasonLabel?: string;
  reasonMin?: number;
  requirePassword?: boolean;
  danger?: boolean;
  children?: ReactNode;
  onSubmit: (input: ActionInput) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setText("");
    setPassword("");
    setError(null);
    onClose();
  };

  const tooShort = reason === "required" && text.trim().length < reasonMin;

  return (
    <Modal open={open} onClose={close} title={title}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await onSubmit({ reason: text.trim(), password });
            setText("");
            setPassword("");
            onClose();
          } catch (err) {
            setError(err instanceof ApiError && err.status === 403 && requirePassword ? "That password didn't work, or you don't have permission." : errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        {description && <div className="text-sm opacity-80">{description}</div>}
        {children}
        {reason !== "none" && (
          <Field label={reasonLabel} hint={reason === "required" ? `At least ${reasonMin} characters. Saved in the audit log.` : "Optional"}>
            {(p) => <Textarea {...p} rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} required={reason === "required"} />}
          </Field>
        )}
        {requirePassword && (
          <Field label="Your password" hint="Required for this action. Sent once, never stored.">
            {(p) => <Input {...p} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
        )}
        {error && (
          <p role="alert" className="rounded-[16px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant={danger ? "dark" : "primary"} loading={busy} disabled={tooShort || (requirePassword && !password)}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
