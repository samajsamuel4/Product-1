/**
 * YouTube upload stub — wire when YOUTUBE_CLIENT_ID / refresh token exist.
 * Prefer the generic UPLOAD_HOOK_URL for now (n8n can call YouTube Data API).
 */

export interface YoutubeUploadOptions {
  filePath: string;
  title: string;
  description?: string;
  tags?: string[];
  privacyStatus?: "private" | "unlisted" | "public";
}

export async function uploadToYoutube(
  opts: YoutubeUploadOptions,
): Promise<{ skipped: true; reason: string } | { id: string; url: string }> {
  const clientId = process.env.YOUTUBE_CLIENT_ID?.trim();
  const refresh = process.env.YOUTUBE_REFRESH_TOKEN?.trim();
  if (!clientId || !refresh) {
    return {
      skipped: true,
      reason:
        "Set YOUTUBE_CLIENT_ID + YOUTUBE_REFRESH_TOKEN (OAuth) or use UPLOAD_HOOK_URL. Stub only — no upload performed.",
    };
  }
  void opts;
  throw new Error(
    "YouTube Data API upload not implemented yet. Use UPLOAD_HOOK_URL or contribute oauth + videos.insert.",
  );
}
