"use client";

import { useCallback, useRef, useState } from "react";
import type { UploadPurpose } from "@/lib/constants";
import { api } from "./client";
import { ApiError } from "./errors";
import type { UploadConfirmed, UploadSignature } from "./types";

/**
 * Signed direct upload to Cloudinary (implement.md §4.6):
 * sign → check size → POST the file straight to Cloudinary (with progress) → confirm with the API.
 * The file never passes through our servers.
 */
export function useUpload(purpose: UploadPurpose) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const upload = useCallback(
    async (file: File): Promise<UploadConfirmed> => {
      setError(null);
      setProgress(0);
      let signature: UploadSignature | null = null;
      try {
        signature = await api<UploadSignature>("/uploads/sign", {
          method: "POST",
          body: { purpose, content_type: file.type || "application/octet-stream", size: file.size },
        });
        if (file.size > signature.max_bytes) {
          throw new ApiError(422, `File must be at most ${Math.floor(signature.max_bytes / 1_048_576)} MB`);
        }
        const form = new FormData();
        Object.entries(signature.params).forEach(([k, v]) => form.append(k, String(v)));
        form.append("file", file);

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhrRef.current = xhr;
          xhr.open("POST", signature!.upload_url);
          xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
          xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new ApiError(xhr.status, "The upload was rejected. Check the file type and size.")));
          xhr.onerror = () => reject(new ApiError(0, "Upload failed. Check your connection."));
          xhr.onabort = () => reject(new ApiError(0, "Upload cancelled"));
          xhr.send(form);
        });

        const confirmed = await api<UploadConfirmed>("/uploads/confirm", { method: "POST", body: { upload_id: signature.upload_id } });
        setProgress(100);
        return confirmed;
      } catch (err) {
        // Clean up the half-finished record so it doesn't linger until the nightly sweep.
        if (signature) api(`/uploads/${signature.upload_id}`, { method: "DELETE" }).catch(() => {});
        setProgress(null);
        setError(err instanceof ApiError ? err.message : "Upload failed");
        throw err;
      } finally {
        xhrRef.current = null;
      }
    },
    [purpose],
  );

  const cancel = useCallback(() => xhrRef.current?.abort(), []);

  return { upload, cancel, progress, error, uploading: progress !== null && progress < 100 };
}
