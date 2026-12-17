"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UploadIcon, XIcon } from "@/components/ui/icons";
import { useUpload } from "@/lib/api/upload";
import type { UploadConfirmed } from "@/lib/api/types";
import type { UploadPurpose } from "@/lib/constants";
import { cn } from "@/lib/format";

/**
 * Drop zone + progress bar for a signed Cloudinary upload. Calls `onUploaded` with the confirmed
 * record; the parent keeps the upload ids.
 */
export function UploadField({
  purpose,
  accept,
  label,
  hint,
  onUploaded,
  disabled,
  className,
}: {
  purpose: UploadPurpose;
  accept: string;
  label: string;
  hint?: string;
  onUploaded: (u: UploadConfirmed, file: File) => void;
  disabled?: boolean;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { upload, cancel, progress, error, uploading } = useUpload(purpose);
  const [over, setOver] = useState(false);

  const handle = async (file: File | undefined) => {
    if (!file || uploading) return;
    try {
      const done = await upload(file);
      onUploaded(done, file);
    } catch {
      /* error is shown from the hook */
    } finally {
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className={className}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void handle(e.dataTransfer.files[0]);
        }}
        className={cn(
          "relative flex flex-col items-center gap-2 overflow-hidden rounded-[20px] border-2 border-dashed px-4 py-6 text-center transition-colors",
          over ? "border-coral-500 bg-coral-500/10" : "border-current/20",
        )}
      >
        <UploadIcon size={22} />
        <p className="text-sm font-bold">{label}</p>
        {hint && <p className="text-xs opacity-60">{hint}</p>}
        {uploading ? (
          <div className="flex w-full max-w-xs items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-current/10" role="progressbar" aria-valuenow={progress ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
              <div className="h-full rounded-full bg-coral-500 transition-[width]" style={{ width: `${progress ?? 0}%` }} />
            </div>
            <button type="button" onClick={cancel} aria-label="Cancel upload" className="rounded-full p-1 hover:bg-current/10">
              <XIcon size={14} />
            </button>
          </div>
        ) : (
          <Button size="sm" variant="dark" disabled={disabled} onClick={() => input.current?.click()}>
            Choose file
          </Button>
        )}
        <input ref={input} type="file" accept={accept} className="sr-only" tabIndex={-1} onChange={(e) => void handle(e.target.files?.[0])} />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-coral-700">
          {error}
        </p>
      )}
    </div>
  );
}
