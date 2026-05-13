"use server";

import { UTApi } from "uploadthing/server";

const utapi = new UTApi();

export type MediaFile = {
  id: string;
  key: string;
  name: string;
  url: string;
  type: "image" | "video" | "audio" | "pdf" | "other";
};

function inferFileType(name: string): MediaFile["type"] {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";

  const imageExts = ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "ico"];
  const videoExts = ["mp4", "webm", "mov", "avi", "mkv", "m4v"];
  const audioExts = ["mp3", "wav", "ogg", "flac", "aac", "m4a", "wma"];
  const pdfExts = ["pdf"];

  if (imageExts.includes(ext)) return "image";
  if (videoExts.includes(ext)) return "video";
  if (audioExts.includes(ext)) return "audio";
  if (pdfExts.includes(ext)) return "pdf";
  return "other";
}

export async function listMediaFiles(): Promise<MediaFile[]> {
  const { files } = await utapi.listFiles({ limit: 500 });

  if (files.length === 0) return [];

  // Get URLs for all files
  const urls = await utapi.getFileUrls(files.map((f) => f.key));

  // Build a key→url map for reliable matching (order may differ)
  const urlMap = new Map<string, string>();
  for (const entry of urls.data) {
    urlMap.set(entry.key, entry.url);
  }

  return files.map((file) => {
    // Use the original filename from the API (includes proper extension)
    const name = file.name;
    return {
      id: file.id,
      key: file.key,
      name,
      url: urlMap.get(file.key) ?? "",
      type: inferFileType(name),
    };
  });
}

export async function deleteMediaFile(key: string): Promise<{ success: boolean }> {
  await utapi.deleteFiles([key]);
  return { success: true };
}

/**
 * Delete an UploadThing file by its URL.
 * UFS URLs look like: https://<app>.ufs.sh/f/<fileKey>
 * Legacy /uploads/ URLs are ignored.
 */
export async function deleteMediaByUrl(url: string): Promise<{ success: boolean }> {
  if (!url) return { success: false };

  // Skip legacy local uploads
  if (url.startsWith("/uploads/")) return { success: false };

  try {
    const parsed = new URL(url);
    // UploadThing UFS URLs have the file key after /f/
    const segments = parsed.pathname.split("/f/");
    const fileKey = segments[1];
    if (!fileKey) return { success: false };

    await utapi.deleteFiles([fileKey]);
    return { success: true };
  } catch {
    return { success: false };
  }
}
