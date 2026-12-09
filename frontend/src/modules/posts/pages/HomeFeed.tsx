import axios from "axios";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import { useAuth } from "../../auth/context/AuthContext";
import PostCard from "../components/PostCard";
import { postsApi } from "../services";

function shouldRetryFeedRequest(failureCount: number, error: unknown): boolean {
  if (!axios.isAxiosError(error) || failureCount >= 5) return false;
  const status = error.response?.status;
  return status === undefined || [429, 500, 502, 503, 504].includes(status);
}

function getFeedRetryDelay(attempt: number, error: unknown): number {
  const retryAfter = axios.isAxiosError(error)
    ? Number(error.response?.headers["retry-after"])
    : Number.NaN;
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    return Math.min(retryAfter * 1_000, 10_000);
  }
  return Math.min(1_000 * 2 ** attempt, 10_000);
}

function getFeedErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return "The feed request timed out. Check your connection and try again.";
    }
    if (error.response?.status === 503) {
      return "The database is temporarily reconnecting. Your session is safe; the feed will retry automatically.";
    }
    if (!error.response) {
      return "Creators Hub could not be reached. Check your connection; the feed will retry automatically.";
    }
    if (error.response.status >= 500) {
      return "The server could not load the feed right now. Please try again shortly.";
    }
    const responseMessage = error.response.data?.message;
    if (typeof responseMessage === "string") return responseMessage;
  }
  return "The feed could not be loaded. Please try again.";
}

function getAuthNotice(state: unknown): string | null {
  if (typeof state !== "object" || state === null || !("authNotice" in state)) {
    return null;
  }
  return typeof state.authNotice === "string" ? state.authNotice : null;
}

export default function HomeFeed() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    const notice = getAuthNotice(location.state);
    if (!notice) return;

    setAuthNotice(notice);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.key, location.pathname, location.state, navigate]);

  const {
    data,
    isLoading,
    failureCount,
    failureReason,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ["feed", user?._id ?? "public"],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await postsApi.getFeed(pageParam);
      return response.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages ? lastPage.meta.page + 1 : undefined,
    retry: shouldRetryFeedRequest,
    retryDelay: getFeedRetryDelay,
    refetchInterval: (query) => query.state.status === "error" ? 30_000 : false,
  });

  if (isLoading) {
    return (
      <div
        className="flex justify-center py-20"
        role="status"
        aria-label="Loading Home Feed"
      >
        <div className="space-y-3 text-center">
          <Loader size="lg" />
          {failureCount > 0 && (
            <p className="text-sm text-[var(--muted)]" aria-live="polite">
              {getFeedErrorMessage(failureReason)}
            </p>
          )}
        </div>
      </div>
    );
  }

  const posts = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--brand)]">Your creative community</p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--ink)]">Home Feed</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Recent work from creators you follow and the wider community.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isRefetching}
            onClick={() => void refetch()}
          >
            Refresh
          </Button>
          <Link
            to="/posts/create"
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[var(--brand-action)] px-4 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)]"
          >
            Upload artwork
          </Link>
        </div>
      </header>

      {authNotice && (
        <div
          className="flex items-center justify-between gap-4 rounded-xl border border-[var(--success-line)] bg-[var(--success-wash)] px-4 py-3 text-sm text-[var(--success)]"
          role="status"
          aria-live="polite"
        >
          <span>{authNotice}</span>
          <button
            type="button"
            className="font-semibold underline-offset-2 hover:underline"
            onClick={() => setAuthNotice(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--danger)]" role="alert">
            {getFeedErrorMessage(error)}
          </p>
          <Button
            type="button"
            className="mt-4"
            isLoading={isRefetching}
            onClick={() => void refetch()}
          >
            {isRefetching ? "Retrying..." : "Try again"}
          </Button>
        </Card>
      ) : posts.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-base font-medium text-[var(--ink)]">No posts in the community yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Share a creative project to get the community started.
          </p>
        </Card>
      ) : (
        <>
          <div className="home-feed-grid grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2">
            {posts.map((post) => <PostCard key={post._id} post={post} />)}
          </div>
          {hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                isLoading={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {isFetchingNextPage ? "Loading..." : "Load more posts"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
