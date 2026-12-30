"use client";

import type { ThumbnailStyleId } from "@/lib/api/types";
import {
  MAX_THUMBNAILS,
  MIN_THUMBNAILS,
  THUMBNAIL_STYLES,
} from "@/lib/constants/styles";

interface StyleSelectorProps {
  count: number;
  onCountChange: (count: number) => void;
  activeStyleId: ThumbnailStyleId;
  onSelectStyle: (id: ThumbnailStyleId) => void;
  disabled?: boolean;
}

export function StyleSelector({
  count,
  onCountChange,
  activeStyleId,
  onSelectStyle,
  disabled = false,
}: StyleSelectorProps) {
  const counts = Array.from(
    { length: MAX_THUMBNAILS - MIN_THUMBNAILS + 1 },
    (_, i) => MIN_THUMBNAILS + i
  );

  const activeStyle =
    THUMBNAIL_STYLES.find((s) => s.id === activeStyleId) ?? THUMBNAIL_STYLES[0];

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
            04 / Style Pipeline
          </label>
          <span className="text-[11px] font-mono text-[var(--ink-muted)]">
            {count} active
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {THUMBNAIL_STYLES.map((style, index) => {
            const isQueued = index < count;
            const isSelected = style.id === activeStyleId;

            return (
              <button
                key={style.id}
                type="button"
                onClick={() => onSelectStyle(style.id)}
                className={`flex items-center justify-between border px-3 py-2 text-left transition-colors rounded-[2px] ${
                  isSelected
                    ? "border-[var(--ink)] bg-[var(--surface-elevated)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                      0{style.orderIndex}
                    </span>
                    <span className="text-xs font-medium text-[var(--ink)]">
                      {style.label}
                    </span>
                  </div>
                </div>

                <span
                  className={`shrink-0 border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider rounded-[2px] ${
                    isQueued
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]"
                      : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)]"
                  }`}
                >
                  {isQueued ? "Queued" : "Catalog"}
                </span>
              </button>
            );
          })}
        </div>

        <div className="border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 rounded-[2px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--ink)]">
              {activeStyle.label}
            </span>
            <span className="font-mono text-[10px] text-[var(--ink-muted)]">
              {activeStyle.lighting}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
            {activeStyle.summary}
          </p>
        </div>
      </div>
    </div>
  );
}
