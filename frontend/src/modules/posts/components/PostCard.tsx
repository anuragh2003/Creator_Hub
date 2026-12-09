import { useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { MessageCircle, ThumbsUp } from "lucide-react";
import Card from "../../../components/ui/Card";
import PostMediaDisplay from "./PostMediaDisplay";
import PostOwnerActions from "./PostOwnerActions";
import SavedPostButton from "../../saved/components/SavedPostButton";
import { POST_CATEGORY_LABELS } from "../types";
import type { Post } from "../types";

interface PostCardProps {
  post: Post;
}

function formatPostDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function PostCard({ post }: PostCardProps) {
  const navigate = useNavigate();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const mediaUrl = post.mediaUrl || post.mediaUrls?.[0] || "";
  const hasMedia = Boolean(mediaUrl || post.mediaAssets?.length || post.writingFormat);
  const authorName = post.author?.displayName || post.author?.username || "Creator";
  const username = post.author?.username || "";
  const profilePath = username ? `/users/${encodeURIComponent(username)}` : "";
  const postDetailsPath = `/posts/${encodeURIComponent(post._id)}`;

  const handleCardClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("a, button, input, select, textarea, video, audio, [role='button']")
    ) {
      return;
    }
    navigate(postDetailsPath);
  };

  return (
    <Card className="post-card min-w-0">
      <article
        onClick={handleCardClick}
        className="min-w-0 cursor-pointer"
      >
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {profilePath ? (
                <Link
                  to={profilePath}
                  onClick={(event) => event.stopPropagation()}
                  aria-label={`View ${authorName}'s profile`}
                  className="feed-creator-avatar shrink-0"
                >
                  {post.author.avatarUrl && !avatarFailed ? (
                    <img
                      src={post.author.avatarUrl}
                      alt=""
                      loading="lazy"
                      onError={() => setAvatarFailed(true)}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand-wash)] text-sm font-bold text-[var(--brand)]">
                      {authorName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </Link>
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--brand-wash)] text-sm font-bold text-[var(--brand)]">
                  {authorName.charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                {profilePath ? (
                  <Link
                    to={profilePath}
                    onClick={(event) => event.stopPropagation()}
                    className="feed-creator-name block truncate text-xs font-semibold text-[var(--brand)] hover:underline"
                  >
                    {authorName}
                  </Link>
                ) : (
                  <p className="truncate text-xs font-semibold text-[var(--brand)]">{authorName}</p>
                )}
                {username && (
                  <p className="truncate text-xs text-[var(--muted)]">@{username}</p>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <time
                dateTime={post.createdAt}
                className="block text-xs text-[var(--muted)]"
              >
                {formatPostDate(post.createdAt)}
              </time>
              <span className="mt-2 inline-block rounded-full bg-[var(--brand-wash)] px-2.5 py-1 text-[11px] font-semibold capitalize text-[var(--brand)]">
                {POST_CATEGORY_LABELS[post.category] ?? "Artwork"}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Link
              to={postDetailsPath}
              onClick={(event) => event.stopPropagation()}
              className="min-w-0 flex-1 break-words text-lg font-bold text-[var(--ink)] hover:text-[var(--brand)]"
            >
              {post.title}
            </Link>
            <div className="flex shrink-0 items-center gap-1">
              <SavedPostButton post={post} />
              <PostOwnerActions post={post} />
            </div>
          </div>
          {post.description && (
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[var(--muted)]">
              {post.description}
            </p>
          )}
          {post.category === "writing" && post.writingType && (
            <p className="text-xs font-semibold capitalize text-[var(--brand)]">
              {post.writingType}
            </p>
          )}
        </div>

        {hasMedia && (
          <div className="feed-post-media px-4 pb-4 sm:px-5">
            <PostMediaDisplay post={post} />
          </div>
        )}

        {post.hashtags?.length > 0 && (
          <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-5">
            {post.hashtags.map((hashtag) => (
              <span key={hashtag} className="text-xs font-medium text-[var(--brand)]">
                #{hashtag}
              </span>
            ))}
          </div>
        )}

        <footer className="flex items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 text-xs text-[var(--muted)] sm:px-5">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <ThumbsUp size={14} aria-hidden="true" />
              {post.likesCount ?? 0}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle size={14} aria-hidden="true" />
              {post.commentsCount ?? 0}
            </span>
          </div>
          <Link
            to={postDetailsPath}
            onClick={(event) => event.stopPropagation()}
            className="font-semibold text-[var(--brand)] hover:underline"
          >
            View Details
          </Link>
        </footer>
      </article>
    </Card>
  );
}
