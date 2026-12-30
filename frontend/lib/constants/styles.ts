import type { ThumbnailStyleId, ThumbnailVariantKey } from "@/lib/api/types";

export interface StyleDefinition {
  id: ThumbnailStyleId;
  label: string;
  summary: string;
  lighting: string;
  orderIndex: number;
}

/**
 * Mirrors `STYLE_ORDER` and `STYLES` in `backend/services/generator.py`.
 */
export const THUMBNAIL_STYLES: StyleDefinition[] = [
  {
    id: "bold_dramatic",
    label: "Bold Dramatic",
    summary: "High-contrast chiaroscuro lighting with a dark atmospheric backdrop and strong rim light.",
    lighting: "Chiaroscuro / Rim Light",
    orderIndex: 1,
  },
  {
    id: "clean_minimal",
    label: "Clean Minimal",
    summary: "Bright softbox studio look with crisp editorial balance and generous negative space.",
    lighting: "Softbox Studio",
    orderIndex: 2,
  },
  {
    id: "vibrant_energetic",
    label: "Vibrant Energetic",
    summary: "Punchy high-energy composition with vivid accents, edge highlights, and dynamic framing.",
    lighting: "Punchy / Pop Accent",
    orderIndex: 3,
  },
  {
    id: "tech_futuristic",
    label: "Tech Futuristic",
    summary: "Sleek charcoal scene with cool key lighting, subtle UI depth, and sharp subject focus.",
    lighting: "Cool Key / Neon Rim",
    orderIndex: 4,
  },
  {
    id: "warm_storytelling",
    label: "Warm Storytelling",
    summary: "Golden-hour documentary film still with natural warmth, soft grain, and shallow depth.",
    lighting: "Golden Hour / Natural",
    orderIndex: 5,
  },
];

export const STYLE_BY_ID: Record<string, StyleDefinition> = Object.fromEntries(
  THUMBNAIL_STYLES.map((style) => [style.id, style])
);

export const MIN_THUMBNAILS = 1;
export const MAX_THUMBNAILS = 3;

export interface VariantOption {
  key: ThumbnailVariantKey;
  label: string;
  dimensions: string;
  aspectClass: string;
}

/**
 * Mirrors `get_varients` in `backend/services/imagekit_service.py`.
 */
export const THUMBNAIL_VARIANTS: VariantOption[] = [
  {
    key: "youtube",
    label: "YouTube 16:9",
    dimensions: "1280 × 720",
    aspectClass: "aspect-video",
  },
  {
    key: "shorts",
    label: "Shorts 9:16",
    dimensions: "1080 × 1920",
    aspectClass: "aspect-[9/16]",
  },
  {
    key: "square",
    label: "Square 1:1",
    dimensions: "1080 × 1080",
    aspectClass: "aspect-square",
  },
];

export function buildImageKitVariantUrl(
  baseUrl: string,
  variant: ThumbnailVariantKey
): string {
  const cleanBase = baseUrl.split("?")[0];
  switch (variant) {
    case "youtube":
      return `${cleanBase}?tr=w-1280,h-720,c-maintain_ratio,fo-auto`;
    case "shorts":
      return `${cleanBase}?tr=w-1080,h-1920,c-maintain_ratio,fo-auto`;
    case "square":
      return `${cleanBase}?tr=w-1080,h-1080,c-maintain_ratio,fo-auto`;
  }
}
