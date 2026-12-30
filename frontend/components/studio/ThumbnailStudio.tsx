"use client";

import { ArrowRight, Loader2, RotateCcw } from "lucide-react";
import { useThumbnailGenerator } from "@/hooks/useThumbnailGenerator";
import { HeadshotUploader } from "./HeadshotUploader";
import { StyleSelector } from "./StyleSelector";
import { ThumbnailGallery } from "./ThumbnailGallery";

export function ThumbnailStudio() {
  const {
    headshotFile,
    headshotPreviewUrl,
    headshotUrl,
    isUploadingHeadshot,
    uploadError,
    prompt,
    setPrompt,
    thumbnailCount,
    setThumbnailCount,
    selectedStyles,
    toggleStyle,
    jobId,
    jobStatus,
    thumbnails,
    isGenerating,
    generationError,
    selectHeadshot,
    clearHeadshot,
    generate,
    resetJob,
  } = useThumbnailGenerator();

  const canGenerate =
    Boolean(headshotUrl) &&
    prompt.trim().length > 0 &&
    selectedStyles.length === thumbnailCount &&
    !isUploadingHeadshot &&
    !isGenerating;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canGenerate) {
      void generate();
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--ink)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-6 w-6 items-center justify-center bg-[var(--ink)] text-[11px] font-mono font-bold text-[var(--surface)] rounded-[2px]">
              TM
            </div>
            <h1 className="text-sm font-semibold tracking-tight text-[var(--ink)]">
              Thumbnail Maker
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[11px] text-[var(--ink-muted)] sm:inline">
              FLUX.2 Klein 4B · 1–3 Renders
            </span>
            {thumbnails.length > 0 && !isGenerating && (
              <button
                type="button"
                onClick={resetJob}
                className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] rounded-[2px]"
              >
                <RotateCcw className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <section className="lg:col-span-4">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 rounded-[2px]"
          >
            <HeadshotUploader
              file={headshotFile}
              previewUrl={headshotPreviewUrl}
              uploadedUrl={headshotUrl}
              isUploading={isUploadingHeadshot}
              error={uploadError}
              disabled={isGenerating}
              onSelectFile={(file) => void selectHeadshot(file)}
              onClear={clearHeadshot}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="thumbnail-prompt"
                  className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]"
                >
                  02 / Image Prompt
                </label>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {prompt.length} chars
                </span>
              </div>
              <textarea
                id="thumbnail-prompt"
                rows={4}
                disabled={isGenerating}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the thumbnail image you want (e.g. Shocked developer staring at a glowing terminal screen, clean desk setup)..."
                className="w-full resize-none border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none disabled:opacity-50 rounded-[2px]"
              />
            </div>

            <StyleSelector
              count={thumbnailCount}
              onCountChange={setThumbnailCount}
              selectedStyles={selectedStyles}
              onToggleStyle={toggleStyle}
              disabled={isGenerating}
            />

            {generationError && (
              <p className="border-l-2 border-[var(--ink)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--ink)]">
                {generationError}
              </p>
            )}

            <button
              type="submit"
              disabled={!canGenerate}
              className="flex w-full items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-[var(--surface)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 rounded-[2px]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating {thumbnailCount}{" "}
                  {thumbnailCount === 1 ? "Thumbnail" : "Thumbnails"}
                </>
              ) : (
                <>
                  Generate {thumbnailCount}{" "}
                  {thumbnailCount === 1 ? "Thumbnail" : "Thumbnails"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>
        </section>

        <section className="lg:col-span-8">
          <ThumbnailGallery
            thumbnails={thumbnails}
            jobStatus={jobStatus}
            jobId={jobId}
          />
        </section>
      </main>
    </div>
  );
}
