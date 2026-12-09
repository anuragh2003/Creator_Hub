import axios from "axios";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import PostGalleryCard from "../../posts/components/PostGalleryCard";
import { POST_CATEGORIES, POST_CATEGORY_LABELS } from "../../posts/types";
import type { PostCategory } from "../../posts/types";
import { discoveryApi } from "../services";

function getErrorMessage(error: unknown): string {
  if (
    axios.isAxiosError<{ message?: unknown }>(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message;
  }
  return "We couldn't load Explore. Check your connection and try again.";
}

export default function Explore() {
  const [category, setCategory] = useState<PostCategory | undefined>();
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
    queryKey: ["explore", category ?? "all"],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await discoveryApi.getExplore(pageParam, 20, category);
      return response.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages ? lastPage.meta.page + 1 : undefined,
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
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
          Find your next inspiration
        </p>
        <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">Explore creative work</h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Browse a visual gallery from creators across the community, then narrow it down by craft.
        </p>
      </header>

      <nav aria-label="Explore post categories" className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={category === undefined}
          onClick={() => setCategory(undefined)}
          className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
            category === undefined
              ? "border-[var(--brand-action)] bg-[var(--brand-action)] text-[var(--brand-action-text)]"
              : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)]"
          }`}
        >
          All work
        </button>
        {POST_CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
              category === item
                ? "border-[var(--brand-action)] bg-[var(--brand-action)] text-[var(--brand-action-text)]"
                : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)]"
            }`}
          >
            {POST_CATEGORY_LABELS[item]}
          </button>
        ))}
      </nav>

      {isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--danger)]" role="alert">{getErrorMessage(error)}</p>
          <Button type="button" className="mt-4" onClick={() => void refetch()}>
            Try again
          </Button>
        </Card>
      ) : posts.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="font-medium text-[var(--ink)]">
            {category
              ? `No ${POST_CATEGORY_LABELS[category].toLowerCase()} posts yet`
              : "No creative projects to explore yet"}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            New work from the community will show up here.
          </p>
        </Card>
      ) : (
        <>
          <div className="explore-feed-grid grid min-w-0 grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {posts.map((post) => <PostGalleryCard key={post._id} post={post} />)}
          </div>
          {hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                isLoading={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {isFetchingNextPage ? "Loading..." : "Load more projects"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
