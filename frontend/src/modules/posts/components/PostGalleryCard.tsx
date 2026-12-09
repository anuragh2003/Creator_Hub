import { useState } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Card from "../../../components/ui/Card";
import PostAudioPlayer from "./PostAudioPlayer";
import PostMediaDisplay from "./PostMediaDisplay";
import PostOwnerActions from "./PostOwnerActions";
import SavedPostButton from "../../saved/components/SavedPostButton";
import { POST_CATEGORY_LABELS } from "../types";
import type { Post } from "../types";

interface PostGalleryCardProps {
  post: Post;
  onUnsave?: () => void;
}

function formatPostDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function PostGalleryCard({ post, onUnsave }: PostGalleryCardProps) {
  const navigate = useNavigate();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const mediaUrl = post.mediaUrl || post.mediaUrls?.[0] || "";
  const authorName = post.author?.displayName || post.author?.username || "Creator";
  const profilePath = post.author?.username
    ? `/users/${encodeURIComponent(post.author.username)}`
    : "";
  const postPath = `/posts/${encodeURIComponent(post._id)}`;

  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("a, button, input, select, textarea, video, audio, [role='button']")
    ) {
      return;
    }
    navigate(postPath);
  };

  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      navigate(postPath);
    }
  };

  return (
    <Card className="post-card explore-post-card min-w-0">
      <article
        className="h-full min-w-0 cursor-pointer"
        onClick={handleCardClick}
        onKeyDown={handleCardKeyDown}
        tabIndex={0}
        aria-label={`${post.title} by ${authorName}. Open post details.`}
      >
        <div className="explore-post-media relative aspect-[4/3] overflow-hidden rounded-t-2xl bg-[var(--paper-soft)]">
          <PostMediaDisplay post={post} compact />
        </div>

        <div className="space-y-3 p-4">
          <div className="flex min-w-0 items-center gap-2">
            {profilePath ? (
              <Link
                to={profilePath}
                onClick={(event) => event.stopPropagation()}
                aria-label={`View ${authorName}'s profile`}
                className="feed-creator-avatar grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--brand-wash)] text-sm font-bold text-[var(--brand)]"
              >
                {post.author.avatarUrl && !avatarFailed ? (
                  <img
                    src={post.author.avatarUrl}
                    alt=""
                    loading="lazy"
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  authorName.charAt(0).toUpperCase()
                )}
              </Link>
            ) : (
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--brand-wash)] text-sm font-bold text-[var(--brand)]">
                {authorName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              {profilePath ? (
                <Link
                  to={profilePath}
                  onClick={(event) => event.stopPropagation()}
                  className="feed-creator-name block truncate text-sm font-semibold text-[var(--ink)] hover:text-[var(--brand)]"
                >
                  {authorName}
                </Link>
              ) : (
                <p className="truncate text-sm font-semibold text-[var(--ink)]">{authorName}</p>
              )}
              <time dateTime={post.createdAt} className="block text-xs text-[var(--muted)]">
                {formatPostDate(post.createdAt)}
              </time>
            </div>
          </div>

          <div>
            <p className="break-words font-semibold leading-snug text-[var(--ink)]">{post.title}</p>
            <span className="mt-2 inline-flex rounded-full bg-[var(--brand-wash)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand)]">
              {POST_CATEGORY_LABELS[post.category] ?? "Other"}
            </span>
          </div>

          {post.description && (
            <p className="break-words text-sm leading-5 text-[var(--muted)]">
              {post.description}
            </p>
          )}

          {post.hashtags?.length > 0 && (
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {post.hashtags.map((hashtag) => (
                <span key={hashtag} className="break-all text-xs font-medium text-[var(--brand)]">
                  #{hashtag}
                </span>
              ))}
            </div>
          )}

          {post.mediaType === "audio" && mediaUrl && (
            <PostAudioPlayer src={mediaUrl} fileName={post.mediaFileName} />
          )}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
            <div className="flex items-center gap-1">
              <SavedPostButton post={post} onUnsave={onUnsave} />
              <PostOwnerActions post={post} />
            </div>
            <Link
              to={postPath}
              onClick={(event) => event.stopPropagation()}
              className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[var(--brand)] hover:underline"
            >
              Open post <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </footer>
        </div>
      </article>
    </Card>
  );
}
