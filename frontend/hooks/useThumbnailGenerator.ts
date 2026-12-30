"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createJob, getJob, subscribeToJob, uploadHeadshot } from "@/lib/api/client";
import type {
  JobStatus,
  ThumbnailItem,
  ThumbnailStyleId,
} from "@/lib/api/types";
import {
  MAX_THUMBNAILS,
  MIN_THUMBNAILS,
  THUMBNAIL_STYLES,
  buildImageKitVariantUrl,
} from "@/lib/constants/styles";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const POLL_INTERVAL_MS = 3500;

export interface UseThumbnailGeneratorReturn {
  headshotFile: File | null;
  headshotPreviewUrl: string | null;
  headshotUrl: string | null;
  isUploadingHeadshot: boolean;
  uploadError: string | null;
  prompt: string;
  setPrompt: (value: string) => void;
  thumbnailCount: number;
  setThumbnailCount: (count: number) => void;
  selectedStyles: ThumbnailStyleId[];
  toggleStyle: (id: ThumbnailStyleId) => void;
  jobId: string | null;
  jobStatus: JobStatus | "idle";
  thumbnails: ThumbnailItem[];
  isGenerating: boolean;
  generationError: string | null;
  selectHeadshot: (file: File) => Promise<void>;
  clearHeadshot: () => void;
  generate: () => Promise<void>;
  resetJob: () => void;
}

function buildPendingPlaceholders(styles: ThumbnailStyleId[]): ThumbnailItem[] {
  return styles.map((styleId, index) => ({
    id: `pending-${styleId}-${index}`,
    style_name: styleId,
    status: "generating",
    imagekit_url: null,
    error_message: null,
    variants: null,
  }));
}

function isTerminalThumbnailStatus(status: string): boolean {
  return status === "uploaded" || status === "failed" || status === "error";
}

export function useThumbnailGenerator(): UseThumbnailGeneratorReturn {
  const [headshotFile, setHeadshotFile] = useState<File | null>(null);
  const [headshotPreviewUrl, setHeadshotPreviewUrl] = useState<string | null>(null);
  const [headshotUrl, setHeadshotUrl] = useState<string | null>(null);
  const [isUploadingHeadshot, setIsUploadingHeadshot] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [prompt, setPrompt] = useState("");
  const [thumbnailCount, setThumbnailCountState] = useState<number>(3);
  const [selectedStyles, setSelectedStyles] = useState<ThumbnailStyleId[]>(() =>
    THUMBNAIL_STYLES.slice(0, 3).map((s) => s.id)
  );

  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<JobStatus | "idle">("idle");
  const [thumbnails, setThumbnails] = useState<ThumbnailItem[]>([]);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const unsubscribeRef = useRef<(() => void) | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const stopStreams = useCallback(() => {
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopStreams();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, [stopStreams]);

  const setThumbnailCount = useCallback((count: number) => {
    const clamped = Math.max(MIN_THUMBNAILS, Math.min(MAX_THUMBNAILS, count));
    setThumbnailCountState(clamped);
    setSelectedStyles((prev) => {
      if (prev.length > clamped) {
        return prev.slice(0, clamped);
      }
      if (prev.length < clamped) {
        const next = [...prev];
        for (const style of THUMBNAIL_STYLES) {
          if (next.length >= clamped) break;
          if (!next.includes(style.id)) {
            next.push(style.id);
          }
        }
        return next;
      }
      return prev;
    });
  }, []);

  const toggleStyle = useCallback(
    (id: ThumbnailStyleId) => {
      setSelectedStyles((prev) => {
        if (thumbnailCount === 1) {
          return [id];
        }
        if (prev.includes(id)) {
          return prev.filter((item) => item !== id);
        }
        if (prev.length < thumbnailCount) {
          return [...prev, id];
        }
        return [...prev.slice(0, thumbnailCount - 1), id];
      });
    },
    [thumbnailCount]
  );

  const clearHeadshot = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setHeadshotFile(null);
    setHeadshotPreviewUrl(null);
    setHeadshotUrl(null);
    setUploadError(null);
  }, []);

  const selectHeadshot = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (PNG, JPG, or WEBP).");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError("Image must be 10 MB or smaller.");
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setHeadshotFile(file);
    setHeadshotPreviewUrl(objectUrl);
    setHeadshotUrl(null);
    setUploadError(null);
    setIsUploadingHeadshot(true);

    try {
      const res = await uploadHeadshot(file);
      setHeadshotUrl(res.url);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload headshot.";
      setUploadError(message);
    } finally {
      setIsUploadingHeadshot(false);
    }
  }, []);

  const resetJob = useCallback(() => {
    stopStreams();
    setJobId(null);
    setJobStatus("idle");
    setThumbnails([]);
    setGenerationError(null);
  }, [stopStreams]);

  const generate = useCallback(async () => {
    const trimmedPrompt = prompt.trim();
    if (!headshotUrl) {
      setGenerationError("Upload a headshot image before generating.");
      return;
    }
    if (!trimmedPrompt) {
      setGenerationError("Enter an image prompt describing your thumbnail.");
      return;
    }
    if (selectedStyles.length !== thumbnailCount) {
      setGenerationError(
        `Select ${thumbnailCount} ${thumbnailCount === 1 ? "style" : "styles"} to continue.`
      );
      return;
    }

    stopStreams();
    setGenerationError(null);
    setJobStatus("pending");
    setThumbnails(buildPendingPlaceholders(selectedStyles));

    try {
      const { job_id } = await createJob({
        prompt: trimmedPrompt,
        thumbnail_no: thumbnailCount,
        headshot_url: headshotUrl,
        styles: selectedStyles,
      });

      setJobId(job_id);
      setJobStatus("processing");

      const updateFromServer = async () => {
        try {
          const detail = await getJob(job_id);
          if (detail.thumbnails && detail.thumbnails.length > 0) {
            setThumbnails((prev) =>
              prev.map((item) => {
                const match = detail.thumbnails.find(
                  (t) => t.style_name === item.style_name || t.id === item.id
                );
                if (!match) return item;
                const variants =
                  match.variants ||
                  (match.imagekit_url
                    ? {
                        youtube: buildImageKitVariantUrl(match.imagekit_url, "youtube"),
                        shorts: buildImageKitVariantUrl(match.imagekit_url, "shorts"),
                        square: buildImageKitVariantUrl(match.imagekit_url, "square"),
                      }
                    : null);
                return { ...match, variants };
              })
            );
          }

          const allDone =
            detail.status === "completed" ||
            detail.status === "failed" ||
            (detail.thumbnails.length > 0 &&
              detail.thumbnails.every((t) => isTerminalThumbnailStatus(t.status)));

          if (allDone) {
            setJobStatus(detail.status === "failed" ? "failed" : "completed");
            stopStreams();
          }
        } catch {
          // Transient poll errors are ignored while SSE/next tick retries.
        }
      };

      unsubscribeRef.current = subscribeToJob(job_id, {
        onThumbnailReady: (data) => {
          setThumbnails((prev) =>
            prev.map((item) => {
              if (item.style_name !== data.style_name && item.id !== data.thumbnail_id) {
                return item;
              }
              const variants =
                data.variants ||
                data.varients ||
                (data.imagekit_url
                  ? {
                      youtube: buildImageKitVariantUrl(data.imagekit_url, "youtube"),
                      shorts: buildImageKitVariantUrl(data.imagekit_url, "shorts"),
                      square: buildImageKitVariantUrl(data.imagekit_url, "square"),
                    }
                  : null);
              return {
                id: data.thumbnail_id,
                style_name: data.style_name,
                status: "uploaded",
                imagekit_url: data.imagekit_url,
                error_message: null,
                variants,
              };
            })
          );
        },
        onThumbnailFailed: (data) => {
          setThumbnails((prev) =>
            prev.map((item) =>
              item.style_name === data.style_name || item.id === data.thumbnail_id
                ? {
                    ...item,
                    id: data.thumbnail_id,
                    status: "failed",
                    error_message: data.error || "Thumbnail generation failed",
                  }
                : item
            )
          );
        },
        onJobComplete: (data) => {
          setJobStatus(data.status || "completed");
          stopStreams();
        },
        onError: () => {
          // Keep fallback polling active if SSE disconnects prematurely.
        },
      });

      pollTimerRef.current = setInterval(updateFromServer, POLL_INTERVAL_MS);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to start thumbnail generation.";
      setGenerationError(message);
      setJobStatus("failed");
      setThumbnails([]);
    }
  }, [headshotUrl, prompt, selectedStyles, stopStreams, thumbnailCount]);

  const isGenerating = jobStatus === "pending" || jobStatus === "processing";

  return {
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
  };
}
