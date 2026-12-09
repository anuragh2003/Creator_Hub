import type {
  PostMediaDraft,
  PostMediaManifestEntry,
  PostUploadFormat,
} from "../types";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export function getMediaFormatError(
  format: PostUploadFormat | null,
  items: PostMediaDraft[]
): string {
  if (!format) return "Choose an upload format before selecting images.";
  if (!items.every((item) => item.file || item.url)) {
    return "Each selected item must be a valid image.";
  }
  if (items.some((item) => item.file && !ACCEPTED_IMAGE_TYPES.includes(item.file.type))) {
    return "Choose JPEG, PNG, WebP or GIF images.";
  }
  if (items.some((item) => item.file && item.file.size > MAX_IMAGE_SIZE)) {
    return "Each image must be 10 MB or smaller.";
  }
  if (format === "single" && items.length !== 1) {
    return "Single Image format requires exactly one image.";
  }
  if (format === "before_after") {
    if (items.length !== 2) return "Before & After format requires exactly two images.";
    if (items[0].role !== "before" || items[1].role !== "after") {
      return "Select one Before image and one After image.";
    }
  }
  if (format === "multiple" && (items.length < 2 || items.length > 6)) {
    return "Multiple Images format requires between 2 and 6 images.";
  }
  if (format !== "before_after" && items.some((item) => item.role)) {
    return "Before and After roles are only valid for Before & After format.";
  }
  return "";
}

export function createMediaManifest(items: PostMediaDraft[]): {
  files: File[];
  manifest: PostMediaManifestEntry[];
} {
  const files: File[] = [];
  const manifest = items.map((item): PostMediaManifestEntry => {
    if (item.file) {
      const fileIndex = files.push(item.file) - 1;
      return { source: "upload", fileIndex, ...(item.role ? { role: item.role } : {}) };
    }
    if (item.url) {
      return { source: "existing", url: item.url, ...(item.role ? { role: item.role } : {}) };
    }
    throw new Error("Cannot upload an image item without a file or saved URL.");
  });
  return { files, manifest };
}
