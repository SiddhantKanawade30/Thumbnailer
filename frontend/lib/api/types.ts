export type ThumbnailStyleId =
  | "bold_dramatic"
  | "clean_minimal"
  | "vibrant_energetic"
  | "tech_futuristic"
  | "warm_storytelling";

export type ThumbnailStatus =
  | "pending"
  | "generating"
  | "uploaded"
  | "failed"
  | "error";

export type JobStatus = "pending" | "processing" | "completed" | "failed";

export type ThumbnailVariantKey = "youtube" | "shorts" | "square";

export type ThumbnailVariants = Record<ThumbnailVariantKey, string>;

export interface UploadHeadshotResponse {
  url: string;
}

export interface CreateJobPayload {
  prompt: string;
  thumbnail_no: number;
  headshot_url: string;
  styles?: ThumbnailStyleId[];
}

export interface CreateJobResponse {
  job_id: string;
}

export interface ThumbnailItem {
  id: string | number;
  style_name: ThumbnailStyleId | string;
  status: ThumbnailStatus;
  imagekit_url: string | null;
  error_message: string | null;
  variants: Partial<ThumbnailVariants> | null;
}

export interface JobDetail {
  id: string | number;
  prompt: string;
  num_thumbnails: number;
  headshot_url: string;
  status: JobStatus;
  thumbnails: ThumbnailItem[];
}

export interface ThumbnailReadyEvent {
  thumbnail_id: string;
  style_name: ThumbnailStyleId | string;
  imagekit_url: string;
  varients?: Partial<ThumbnailVariants>;
  variants?: Partial<ThumbnailVariants>;
}

export interface ThumbnailFailedEvent {
  thumbnail_id: string;
  style_name: ThumbnailStyleId | string;
  error: string | null;
}

export interface JobCompletedEvent {
  job_id: string;
  status: JobStatus;
}

export interface SubscribeToJobHandlers {
  onThumbnailReady: (data: ThumbnailReadyEvent) => void;
  onThumbnailFailed: (data: ThumbnailFailedEvent) => void;
  onJobComplete: (data: JobCompletedEvent) => void;
  onError: (event: Event) => void;
}
