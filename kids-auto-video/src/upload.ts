import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export interface UploadHookPayload {
  topic: string;
  title: string;
  lang: string;
  filePath: string;
  fileName: string;
  bytes: number;
  generatedAt: string;
}

/**
 * Optional post-generate hook. Set UPLOAD_HOOK_URL to enable.
 * Does not upload to YouTube by itself — call your own endpoint / n8n / Zapier.
 */
export async function maybeUploadHook(
  filePath: string,
  meta: { topic: string; title: string; lang: string },
): Promise<{ skipped: boolean; status?: number; body?: string }> {
  const url = process.env.UPLOAD_HOOK_URL?.trim();
  if (!url) {
    return { skipped: true };
  }

  const info = await stat(filePath);
  const payload: UploadHookPayload = {
    topic: meta.topic,
    title: meta.title,
    lang: meta.lang,
    filePath,
    fileName: path.basename(filePath),
    bytes: info.size,
    generatedAt: new Date().toISOString(),
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = process.env.UPLOAD_HOOK_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Multipart with JSON meta + file bytes (base64) so any webhook can store it
  const bytes = await readFile(filePath);
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      ...payload,
      fileBase64: bytes.toString("base64"),
    }),
  });
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`Upload hook failed (${res.status}): ${body.slice(0, 500)}`);
  }
  return { skipped: false, status: res.status, body: body.slice(0, 500) };
}
