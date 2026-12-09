import { FileText, Music2 } from "lucide-react";
import PostAudioPlayer from "./PostAudioPlayer";
import BeforeAfterComparison from "./BeforeAfterComparison";
import PostImageCarousel from "./PostImageCarousel";
import type { Post, PostMediaAsset } from "../types";

interface PostMediaDisplayProps {
  post: Post;
  compact?: boolean;
}

export default function PostMediaDisplay({ post, compact = false }: PostMediaDisplayProps) {
  const assets: PostMediaAsset[] = post.mediaAssets?.length
    ? post.mediaAssets
    : (post.mediaUrls?.length ? post.mediaUrls : post.mediaUrl ? [post.mediaUrl] : []).map((url) => ({
        url,
      }));
  const primaryUrl = assets[0]?.url || post.mediaUrl || "";

  if (
    post.category === "writing" &&
    (post.writingFormat === "text" || post.writingFormat === "designed_text") &&
    post.contentText
  ) {
    const backgrounds = {
      paper: "var(--surface)",
      lavender: "var(--brand-wash)",
      peach: "var(--peach)",
      midnight: "#29243a",
    } as const;
    const colors = {
      ink: "var(--ink)",
      brand: "var(--brand)",
      light: "#fff8f2",
    } as const;
    const fonts = {
      serif: "Georgia, 'Times New Roman', serif",
      sans: "inherit",
      mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
    } as const;
    const design = post.writingDesign;

    return (
      <div
        className={`overflow-hidden rounded-2xl p-6 sm:p-8 ${compact ? "max-h-72" : ""}`}
        style={{
          backgroundColor: post.writingFormat === "designed_text"
            ? backgrounds[design?.background ?? "paper"]
            : "var(--paper-soft)",
          color: post.writingFormat === "designed_text"
            ? colors[design?.textColor ?? "ink"]
            : "var(--ink)",
          fontFamily: post.writingFormat === "designed_text"
            ? fonts[design?.font ?? "serif"]
            : "inherit",
        }}
      >
        {post.writingType && (
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider opacity-75">
            {post.writingType}
          </p>
        )}
        <p className="whitespace-pre-wrap break-words leading-7">
          {post.contentText}
        </p>
      </div>
    );
  }

  if (post.category === "writing" && post.writingFormat === "document" && primaryUrl) {
    return (
      <a
        href={primaryUrl}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--paper-soft)] p-5 text-[var(--ink)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-wash)]"
        aria-label={`Open ${post.mediaFileName || "writing document"}`}
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--brand-wash)] text-[var(--brand)]">
          <FileText size={23} aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">
            {post.mediaFileName || "Open writing document"}
          </span>
          <span className="mt-1 block text-sm text-[var(--muted)]">Open or download document</span>
        </span>
      </a>
    );
  }

  if (post.uploadFormat === "before_after" && assets.length >= 2) {
    const before = assets.find((asset) => asset.role === "before") ?? assets[0];
    const after = assets.find((asset) => asset.role === "after") ?? assets.find((asset) => asset !== before);
    if (after) {
      return (
        <BeforeAfterComparison
          beforeUrl={before.url}
          afterUrl={after.url}
          title={post.title}
          className={compact ? "h-full aspect-auto rounded-none" : ""}
        />
      );
    }
  }

  if (post.uploadFormat === "multiple" && assets.length > 1) {
    return (
      <PostImageCarousel
        images={assets.map((asset) => asset.url)}
        title={post.title}
        compact={compact}
      />
    );
  }

  if (post.mediaType === "audio" && primaryUrl) {
    return compact ? (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-[var(--brand-wash)] px-4 text-center text-[var(--brand)]">
        <Music2 size={34} aria-hidden="true" />
        <span className="max-w-full break-words text-sm font-semibold">
          {post.mediaFileName || "Audio post"}
        </span>
      </div>
    ) : (
      <PostAudioPlayer src={primaryUrl} fileName={post.mediaFileName} />
    );
  }

  if (!primaryUrl) return null;

  if (post.mediaType === "video") {
    return (
      <video
        src={primaryUrl}
        controls
        playsInline
        preload="metadata"
        className={
          compact
            ? "h-full w-full bg-black object-contain"
            : "max-h-[520px] w-full rounded-xl bg-black object-contain"
        }
        aria-label={`Video for ${post.title}`}
      />
    );
  }

  return (
    <img
      src={primaryUrl}
      alt={post.title}
      loading="lazy"
      className={
        compact
          ? "h-full w-full object-cover"
          : "max-h-[520px] w-full rounded-xl bg-[var(--paper-soft)] object-contain"
      }
    />
  );
}
