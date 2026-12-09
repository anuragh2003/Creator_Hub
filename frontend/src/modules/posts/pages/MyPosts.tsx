import axios from "axios";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import { useAuth } from "../../auth/context/AuthContext";
import PostCard from "../components/PostCard";
import { postsApi } from "../services";

function getLoadErrorMessage(error: unknown): string {
  if (
    axios.isAxiosError<{ message?: unknown }>(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message;
  }
  return "We couldn't load your posts. Check your connection and try again.";
}

export default function MyPosts() {
  const { user } = useAuth();
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["my-posts", user?._id ?? "anonymous"],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await postsApi.getMyPosts(pageParam);
      return response.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages ? lastPage.meta.page + 1 : undefined,
    enabled: Boolean(user?._id),
    retry: 1,
  });

  const posts = data?.pages.flatMap((page) => page.data) ?? [];

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)]">My Posts</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Your published work, all in one place.
          </p>
        </div>
        <Link
          to="/posts/create"
          className="rounded-xl bg-[var(--brand-action)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)]"
        >
          Create a post
        </Link>
      </header>

      {isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--danger)]" role="alert">
            {getLoadErrorMessage(error)}
          </p>
          <Button type="button" className="mt-4" onClick={() => void refetch()}>
            Try again
          </Button>
        </Card>
      ) : posts.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="font-semibold text-[var(--ink)]">You haven't published any posts yet.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Share an image, video, GIF or audio track to get started.
          </p>
          <Link
            to="/posts/create"
            className="mt-4 inline-flex rounded-xl bg-[var(--brand-action)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)]"
          >
            Create your first post
          </Link>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
