import axios from "axios";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import PostMediaDisplay from "../components/PostMediaDisplay";
import PostOwnerActions from "../components/PostOwnerActions";
import SavedPostButton from "../../saved/components/SavedPostButton";
import { postsApi } from "../services";
import { POST_CATEGORY_LABELS } from "../types";

export default function PostDetails() {
  const { postId } = useParams<{ postId: string }>();

  const { data: post, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["post", postId],
    queryFn: async () => {
      if (!postId) throw new Error("Post ID is missing");
      const response = await postsApi.getPostById(postId);
      return response.data.data;
    },
    enabled: Boolean(postId),
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader size="lg" />
      </div>
    );
  }

  const errorMessage = axios.isAxiosError<{ message?: unknown }>(error)
    ? typeof error.response?.data?.message === "string"
      ? error.response.data.message
      : error.response?.status === 404
        ? "This post could not be found."
        : "We couldn't load this post. Check your connection and try again."
    : error instanceof Error
      ? error.message
      : "We couldn't load this post. Please try again.";

  if (!post || isError) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card className="p-8 text-center">
          <h1 className="text-xl font-bold text-[var(--ink)]">Post unavailable</h1>
          <p className="mt-2 text-sm text-[var(--muted)]" role="alert">
            {errorMessage}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {isError && (
              <Button type="button" variant="outline" onClick={() => void refetch()}>
                Try again
              </Button>
            )}
            <Link
              to="/feed"
              className="inline-flex items-center rounded-xl bg-[var(--brand-action)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)]"
            >
              Back to Home Feed
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const authorName = post.author?.displayName || post.author?.username || "Creator";
  const mediaUrl = post.mediaUrl || post.mediaUrls?.[0] || "";
  const profilePath = post.author?.username
    ? `/users/${encodeURIComponent(post.author.username)}`
    : "";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <Link to="/feed" className="inline-flex text-sm font-semibold text-[var(--brand)] hover:underline">
        ← Back to Home Feed
      </Link>
      <Card className="overflow-hidden">
        <article>
          <div className="space-y-4 p-4 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex rounded-full bg-[var(--brand-wash)] px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--brand)]">
                {POST_CATEGORY_LABELS[post.category] ?? "Artwork"}
              </span>
              {post.category === "writing" && post.writingType && (
                <span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs font-semibold capitalize text-[var(--muted)]">
                  {post.writingType}
                </span>
              )}
              <SavedPostButton post={post} />
            </div>
            <h1 className="break-words text-2xl font-bold text-[var(--ink)] sm:text-3xl">{post.title}</h1>
            <p className="text-sm text-[var(--muted)]">
              Created by{" "}
              {profilePath ? (
                <Link to={profilePath} className="font-semibold text-[var(--brand)] hover:underline">
                  {authorName}
                </Link>
              ) : (
                <span className="font-semibold text-[var(--brand)]">{authorName}</span>
              )}
              {post.author?.username && <span> (@{post.author.username})</span>}
              <span> · {new Date(post.createdAt).toLocaleDateString()}</span>
            </p>
            {post.description && (
              <p className="whitespace-pre-wrap break-words leading-relaxed text-[var(--ink)]">
                {post.description}
              </p>
            )}
            {post.hashtags?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {post.hashtags.map((hashtag) => (
                  <span key={hashtag} className="text-sm font-medium text-[var(--brand)]">
                    #{hashtag}
                  </span>
                ))}
              </div>
            )}
            <PostOwnerActions post={post} />
          </div>
          {(mediaUrl || post.writingFormat) && (
            <div className="px-4 pb-4 sm:px-8 sm:pb-8">
              <PostMediaDisplay post={post} />
            </div>
          )}
        </article>
      </Card>
    </div>
  );
}
