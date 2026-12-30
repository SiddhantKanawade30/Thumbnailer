import type {
  CreateJobPayload,
  CreateJobResponse,
  JobCompletedEvent,
  JobDetail,
  SubscribeToJobHandlers,
  ThumbnailFailedEvent,
  ThumbnailReadyEvent,
  UploadHeadshotResponse,
} from "./types";

const API_BASE = "/api";

async function parseErrorDetail(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: string; message?: string };
    return data.detail || data.message || fallback;
  } catch {
    return fallback;
  }
}

export async function uploadHeadshot(file: File): Promise<UploadHeadshotResponse> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${API_BASE}/upload-headshot`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const message = await parseErrorDetail(res, "Failed to upload headshot");
    throw new Error(message);
  }

  return res.json() as Promise<UploadHeadshotResponse>;
}

export async function createJob(
  payload: CreateJobPayload
): Promise<CreateJobResponse> {
  const res = await fetch(`${API_BASE}/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: payload.prompt,
      thumbnail_no: payload.thumbnail_no,
      headshot_url: payload.headshot_url,
      ...(payload.styles ? { styles: payload.styles } : {}),
    }),
  });

  if (!res.ok) {
    const message = await parseErrorDetail(res, "Failed to create generation job");
    throw new Error(message);
  }

  return res.json() as Promise<CreateJobResponse>;
}

export async function getJob(jobId: string): Promise<JobDetail> {
  const res = await fetch(`${API_BASE}/jobs/${encodeURIComponent(jobId)}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    const message = await parseErrorDetail(res, "Failed to fetch job status");
    throw new Error(message);
  }

  return res.json() as Promise<JobDetail>;
}

export function subscribeToJob(
  jobId: string,
  handlers: SubscribeToJobHandlers
): () => void {
  const es = new EventSource(
    `${API_BASE}/jobs/${encodeURIComponent(jobId)}/stream`
  );

  es.addEventListener("thumbnail_ready", (event) => {
    const parsed = JSON.parse((event as MessageEvent<string>).data) as ThumbnailReadyEvent;
    handlers.onThumbnailReady(parsed);
  });

  es.addEventListener("thumbnail_failed", (event) => {
    const parsed = JSON.parse((event as MessageEvent<string>).data) as ThumbnailFailedEvent;
    handlers.onThumbnailFailed(parsed);
  });

  es.addEventListener("job_completed", (event) => {
    const parsed = JSON.parse((event as MessageEvent<string>).data) as JobCompletedEvent;
    handlers.onJobComplete(parsed);
    es.close();
  });

  es.addEventListener("error", (event) => {
    handlers.onError(event);
    es.close();
  });

  return () => {
    es.close();
  };
}
