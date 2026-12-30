"use client";

import { useRef, useState } from "react";
import { Check, Loader2, Upload, X } from "lucide-react";

interface HeadshotUploaderProps {
  file: File | null;
  previewUrl: string | null;
  uploadedUrl: string | null;
  isUploading: boolean;
  error: string | null;
  disabled?: boolean;
  onSelectFile: (file: File) => void;
  onClear: () => void;
}

export function HeadshotUploader({
  file,
  previewUrl,
  uploadedUrl,
  isUploading,
  error,
  disabled = false,
  onSelectFile,
  onClear,
}: HeadshotUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return;
    onSelectFile(files[0]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
          01 / Reference Headshot
        </label>
        {uploadedUrl && !isUploading && (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--ink)]">
            <Check className="h-3 w-3" />
            Ready
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {previewUrl ? (
        <div className="flex items-center gap-3 border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 rounded-[2px]">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden border border-[var(--border)] bg-[var(--surface)] rounded-[2px]">
            <img
              src={previewUrl}
              alt="Headshot preview"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-xs font-medium text-[var(--ink)]">
              {file?.name || "headshot.png"}
            </p>
            <p className="text-[11px] font-mono text-[var(--ink-muted)]">
              {isUploading
                ? "Uploading to studio storage..."
                : uploadedUrl
                ? "Uploaded · Auto-resized < 512px"
                : "Upload failed"}
            </p>
          </div>

          <div className="flex items-center gap-1">
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[var(--ink-muted)]" />
            ) : (
              <button
                type="button"
                onClick={onClear}
                disabled={disabled}
                aria-label="Remove headshot"
                className="inline-flex h-8 w-8 items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] disabled:opacity-40 rounded-[2px]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`flex w-full flex-col items-center justify-center gap-2 border border-dashed px-4 py-6 text-center transition-colors rounded-[2px] ${
            isDragging
              ? "border-[var(--ink)] bg-[var(--surface-elevated)]"
              : "border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:border-[var(--ink)]"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Upload className="h-4 w-4 text-[var(--ink)]" />
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[var(--ink)]">
              Drop headshot or click to browse
            </p>
            <p className="text-[11px] text-[var(--ink-muted)]">
              PNG, JPG or WEBP · Clear front-facing portrait works best
            </p>
          </div>
        </button>
      )}

      {error && (
        <p className="text-xs text-[var(--ink)] border-l-2 border-[var(--ink)] pl-2 py-0.5">
          {error}
        </p>
      )}
    </div>
  );
}
