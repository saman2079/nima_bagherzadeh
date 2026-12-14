"use client";

import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Upload } from "lucide-react";
import { btnGhost } from "@/components/admin/ui";

// Uploads a file straight from the browser to Vercel Blob (token from /api/admin/upload) and returns its URL.
export function FileUpload({
  accept,
  label,
  onDone,
  onFile,
}: {
  accept: string;
  label: string;
  onDone: (url: string) => void;
  onFile?: (file: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState("");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setPct(0);
    onFile?.(file);
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        multipart: file.size > 20 * 1024 * 1024,
        onUploadProgress: (e) => setPct(Math.round(e.percentage)),
      });
      onDone(blob.url);
    } catch (e) {
      setError((e as Error).message || "آپلود ناموفق بود.");
    } finally {
      setPct(null);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div className="space-y-1">
      <input ref={ref} type="file" accept={accept} hidden onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" disabled={pct !== null} onClick={() => ref.current?.click()} className={`${btnGhost} gap-2`}>
        <Upload size={16} /> {pct !== null ? `در حال آپلود… ${pct.toLocaleString("fa-IR")}٪` : label}
      </button>
      {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
