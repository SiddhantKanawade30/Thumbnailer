"use client";

import { Check } from "lucide-react";
import type { ThumbnailStyleId } from "@/lib/api/types";
import {
  MAX_THUMBNAILS,
  MIN_THUMBNAILS,
  THUMBNAIL_STYLES,
} from "@/lib/constants/styles";

interface StyleSelectorProps {
  count: number;
  onCountChange: (count: number) => void;
  selectedStyles: ThumbnailStyleId[];
  onToggleStyle: (id: ThumbnailStyleId) => void;
  disabled?: boolean;
}

export function StyleSelector({
  count,
  onCountChange,
  selectedStyles,
  onToggleStyle,
  disabled = false,
}: StyleSelectorProps) {
  const counts = Array.from(
    { length: MAX_THUMBNAILS - MIN_THUMBNAILS + 1 },
    (_, i) => MIN_THUMBNAILS + i
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            03 / Output Count
          </label>
          <span className="text-[11px] font-mono text-[var(--ink-muted)]">
            Max 3 per run
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {counts.map((n) => {
            const selected = count === n;
            return (
              <button
                key={n}
                type="button"
                disabled={disabled}
                onClick={() => onCountChange(n)}
                className={`flex items-center justify-center gap-1.5 border py-2 text-xs font-medium transition-colors rounded-[2px] ${
                  selected
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:border-[var(--ink)]"
                } disabled:opacity-50`}
              >
                <span className="font-mono">{n}</span>
                <span>{n === 1 ? "Image" : "Images"}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            04 / {count === 1 ? "Thumbnail Style" : "Thumbnail Styles"}
          </label>
          <span className="text-[11px] font-mono text-[var(--ink-muted)]">
            {selectedStyles.length}/{count} selected
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {THUMBNAIL_STYLES.map((style) => {
            const isSelected = selectedStyles.includes(style.id);

            return (
              <button
                key={style.id}
                type="button"
                disabled={disabled}
                onClick={() => onToggleStyle(style.id)}
                className={`flex items-start gap-2.5 border px-3 py-2.5 text-left transition-colors rounded-[2px] ${
                  isSelected
                    ? "border-[var(--ink)] bg-[var(--surface-elevated)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                } disabled:opacity-50`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border rounded-[2px] ${
                    isSelected
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]"
                      : "border-[var(--border-strong)] bg-[var(--surface)]"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ink)]">
                      {style.label}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                      {style.lighting}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                    {style.summary}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
