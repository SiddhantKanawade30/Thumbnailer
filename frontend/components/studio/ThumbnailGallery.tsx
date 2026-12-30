"use client";

import { useState } from "react";
import {
  AlertCircle,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  X,
} from "lucide-react";
import type {
  JobStatus,
  ThumbnailItem,
  ThumbnailVariantKey,
} from "@/lib/api/types";
import {
  STYLE_BY_ID,
  THUMBNAIL_VARIANTS,
  buildImageKitVariantUrl,
} from "@/lib/constants/styles";

interface ThumbnailGalleryProps {
  thumbnails: ThumbnailItem[];
  jobStatus: JobStatus | "idle";
  jobId: string | null;
}

export function ThumbnailGallery({
  thumbnails,
  jobStatus,
  jobId,
}: ThumbnailGalleryProps) {
  const [selectedVariant, setSelectedVariant] =
    useState<ThumbnailVariantKey>("youtube");
  const [previewItem, setPreviewItem] = useState<ThumbnailItem | null>(null);

  const activeVariantMeta =
    THUMBNAIL_VARIANTS.find((v) => v.key === selectedVariant) ??
    THUMBNAIL_VARIANTS[0];

  const getDisplayUrl = (item: ThumbnailItem): string | null => {
    if (!item.imagekit_url) return null;
    return (
      item.variants?.[selectedVariant] ||
      buildImageKitVariantUrl(item.imagekit_url, selectedVariant)
    );
  };

  if (jobStatus === "idle" && thumbnails.length === 0) {
    return (
      <div className="flex h-full min-h-[460px] flex-col items-center justify-center border border-[var(--border)] bg-[var(--surface-elevated)] p-8 text-center rounded-[2px]">
        <div className="flex h-10 w-10 items-center justify-center border border-[var(--border-strong)] bg-[var(--surface)] rounded-[2px]">
          <ImageIcon className="h-4 w-4 text-[var(--ink-muted)]" />
        </div>
        <h2 className="mt-4 text-sm font-medium text-[var(--ink)]">
          Output Canvas
        </h2>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--ink-muted)]">
          Upload a headshot, enter an image prompt for your thumbnail, and
          select 1 to 3 thumbnails. Each render outputs YouTube (16:9), Shorts
          (9:16), and Square (1:1) formats.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            Generated Output
          </span>
          {jobId && (
            <span className="border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-muted)] rounded-[2px]">
              #{jobId.slice(0, 8)}
            </span>
          )}
          <span className="font-mono text-[11px] uppercase text-[var(--ink)]">
            {jobStatus}
          </span>
        </div>

        <div className="flex items-center gap-1 border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5 rounded-[2px]">
          {THUMBNAIL_VARIANTS.map((variant) => {
            const active = selectedVariant === variant.key;
            return (
              <button
                key={variant.key}
                type="button"
                onClick={() => setSelectedVariant(variant.key)}
                className={`px-2.5 py-1 text-[11px] font-medium transition-colors rounded-[2px] ${
                  active
                    ? "bg-[var(--ink)] text-[var(--surface)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {variant.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {thumbnails.map((item) => {
          const styleInfo = STYLE_BY_ID[item.style_name];
          const displayUrl = getDisplayUrl(item);
          const isFailed = item.status === "failed" || item.status === "error";
          const isReady = item.status === "uploaded" && Boolean(displayUrl);

          return (
            <article
              key={String(item.id)}
              className="flex flex-col border border-[var(--border)] bg-[var(--surface-elevated)] rounded-[2px]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--ink)]">
                    {styleInfo?.label || item.style_name}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                    {activeVariantMeta.dimensions}
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  {item.status}
                </span>
              </div>

              <div
                className={`relative flex w-full items-center justify-center overflow-hidden bg-[var(--surface)] ${
                  selectedVariant === "shorts"
                    ? "aspect-[9/16] max-h-[420px]"
                    : selectedVariant === "square"
                    ? "aspect-square max-h-[380px]"
                    : "aspect-video"
                }`}
              >
                {isReady && displayUrl ? (
                  <>
                    <img
                      src={displayUrl}
                      alt={`${styleInfo?.label || item.style_name} thumbnail`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      aria-label="Expand preview"
                      className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center border border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--surface)] rounded-[2px]"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : isFailed ? (
                  <div className="flex flex-col items-center gap-2 p-6 text-center">
                    <AlertCircle className="h-5 w-5 text-[var(--ink)]" />
                    <p className="text-xs font-medium text-[var(--ink)]">
                      Generation failed
                    </p>
                    {item.error_message && (
                      <p className="max-w-xs text-[11px] text-[var(--ink-muted)]">
                        {item.error_message}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 p-6 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-[var(--ink)]" />
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      Rendering {styleInfo?.label || item.style_name}...
                    </p>
                  </div>
                )}
              </div>

              {isReady && displayUrl && (
                <div className="flex items-center justify-between border-t border-[var(--border)] px-3 py-2">
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    {activeVariantMeta.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={displayUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] rounded-[2px]"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Open
                    </a>
                    <a
                      href={displayUrl}
                      download={`thumbnail-${item.style_name}-${selectedVariant}.png`}
                      className="inline-flex items-center gap-1 border border-[var(--ink)] bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium text-[var(--surface)] transition-opacity hover:opacity-90 rounded-[2px]"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </a>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {previewItem && getDisplayUrl(previewItem) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-5xl border border-[var(--border)] bg-[var(--surface)] p-3 rounded-[2px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between border-b border-[var(--border)] pb-2">
              <span className="text-xs font-medium text-[var(--ink)]">
                {STYLE_BY_ID[previewItem.style_name]?.label ||
                  previewItem.style_name}{" "}
                · {activeVariantMeta.label}
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="inline-flex h-7 w-7 items-center justify-center border border-[var(--border)] text-[var(--ink)] hover:border-[var(--ink)] rounded-[2px]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <img
              src={getDisplayUrl(previewItem) || ""}
              alt="Full thumbnail preview"
              className="max-h-[78vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
