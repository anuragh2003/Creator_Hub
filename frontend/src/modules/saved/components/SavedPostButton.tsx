import axios from "axios";
import { Bookmark, FolderPlus, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/context/AuthContext";
import type { Post } from "../../posts/types";
import { savedApi } from "../services";
import type { SavedPostStatus } from "../types";

interface SavedPostButtonProps {
  post: Post;
  onUnsave?: () => void;
}

function getErrorMessage(error: unknown): string {
  if (
    axios.isAxiosError<{ message?: unknown }>(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message;
  }
  return "The saved-post change could not be completed.";
}

export default function SavedPostButton({ post, onUnsave }: SavedPostButtonProps) {
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inputId = useId();
  const noticeTimer = useRef<number | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [creatingCollection, setCreatingCollection] = useState(false);
  const [notice, setNotice] = useState("");
  const [requestError, setRequestError] = useState("");
  const savedIdsKey = ["saved-post-ids", user?._id] as const;
  const collectionsKey = ["saved-collections", user?._id] as const;
  const statusKey = ["saved-post-status", user?._id, post._id] as const;

  const savedIdsQuery = useQuery({
    queryKey: savedIdsKey,
    queryFn: async () => (await savedApi.getSavedPostIds()).data.data.postIds,
    enabled: Boolean(user),
    staleTime: 30_000,
  });
  const saved = Boolean(user && savedIdsQuery.data?.includes(post._id));
  const collectionsQuery = useQuery({
    queryKey: collectionsKey,
    queryFn: async () => (await savedApi.getCollections()).data.data,
    enabled: Boolean(user && manageOpen && saved),
  });
  const statusQuery = useQuery({
    queryKey: statusKey,
    queryFn: async () => (await savedApi.getSavedStatus(post._id)).data.data,
    enabled: Boolean(user && manageOpen && saved),
  });

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
      noticeTimer.current = null;
    }, 2400);
  };

  useEffect(
    () => () => {
      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    },
    []
  );

  const invalidateSavedQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["saved-post-ids", user?._id] }),
      queryClient.invalidateQueries({ queryKey: ["saved-posts", user?._id] }),
      queryClient.invalidateQueries({ queryKey: ["saved-collections", user?._id] }),
      queryClient.invalidateQueries({ queryKey: ["saved-collection-posts", user?._id] }),
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: () => savedApi.savePost(post._id),
    onSuccess: async (response) => {
      queryClient.setQueryData<string[]>(savedIdsKey, (ids = []) =>
        ids.includes(post._id) ? ids : [...ids, post._id]
      );
      queryClient.setQueryData<SavedPostStatus>(statusKey, {
        saved: true,
        collectionIds: response.data.data.collectionIds ?? [],
      });
      setManageOpen(true);
      setRequestError("");
      showNotice("Saved to All Saved");
      await invalidateSavedQueries();
    },
    onError: (error) => setRequestError(getErrorMessage(error)),
  });

  const unsaveMutation = useMutation({
    mutationFn: () => savedApi.unsavePost(post._id),
    onSuccess: async () => {
      queryClient.setQueryData<string[]>(savedIdsKey, (ids = []) =>
        ids.filter((id) => id !== post._id)
      );
      queryClient.removeQueries({ queryKey: statusKey, exact: true });
      setManageOpen(false);
      setRequestError("");
      onUnsave?.();
      showNotice("Removed from All Saved and your collections");
      await invalidateSavedQueries();
    },
    onError: (error) => setRequestError(getErrorMessage(error)),
  });

  const collectionMutation = useMutation({
    mutationFn: async ({
      collectionId,
      add,
    }: {
      collectionId: string;
      add: boolean;
    }) => {
      if (add) {
        await savedApi.addPostToCollection(collectionId, post._id);
      } else {
        await savedApi.removePostFromCollection(collectionId, post._id);
      }
    },
    onSuccess: async (_response, variables) => {
      queryClient.setQueryData<SavedPostStatus>(statusKey, (current) => ({
        saved: true,
        collectionIds: variables.add
          ? [...new Set([...(current?.collectionIds ?? []), variables.collectionId])]
          : (current?.collectionIds ?? []).filter((id) => id !== variables.collectionId),
      }));
      setRequestError("");
      showNotice(variables.add ? "Added to collection" : "Removed from collection");
      await invalidateSavedQueries();
    },
    onError: (error) => setRequestError(getErrorMessage(error)),
  });

  const handleBookmarkClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }
    if (savedIdsQuery.isLoading || savedIdsQuery.isError) {
      setRequestError(
        savedIdsQuery.isError
          ? "Saved status could not be loaded. Please retry."
          : ""
      );
      if (savedIdsQuery.isError) void savedIdsQuery.refetch();
      return;
    }
    setRequestError("");
    if (saved) {
      unsaveMutation.mutate();
    } else {
      saveMutation.mutate();
    }
  };

  const handleCreateCollection = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newCollectionName.trim();
    if (!name) {
      setRequestError("Enter a collection name.");
      return;
    }

    setCreatingCollection(true);
    setRequestError("");
    try {
      const response = await savedApi.createCollection(name);
      const collection = response.data.data;
      await savedApi.addPostToCollection(collection._id, post._id);
      setNewCollectionName("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: collectionsKey }),
        statusQuery.refetch(),
        invalidateSavedQueries(),
      ]);
      showNotice(`Added to ${collection.name}`);
    } catch (error) {
      setRequestError(getErrorMessage(error));
      await queryClient.invalidateQueries({ queryKey: collectionsKey });
    } finally {
      setCreatingCollection(false);
    }
  };

  const savedCollectionIds = statusQuery.data?.collectionIds ?? [];
  const isPending =
    saveMutation.isPending ||
    unsaveMutation.isPending ||
    collectionMutation.isPending ||
    creatingCollection;
  const buttonBusy =
    status === "loading" ||
    (Boolean(user) && (savedIdsQuery.isLoading || isPending));

  return (
    <div className="relative inline-flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={handleBookmarkClick}
        disabled={buttonBusy}
        aria-label={
          user
            ? saved
              ? "Remove post from Saved Posts"
              : "Save post"
            : "Sign in to save this post"
        }
        aria-pressed={saved}
        title={saved ? "Saved" : "Save post"}
        className={`feed-bookmark-button grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-colors disabled:cursor-wait disabled:opacity-60 ${
          saved
            ? "border-[var(--brand)] bg-[var(--brand-wash)] text-[var(--brand)]"
            : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--brand)]"
        }`}
      >
        <Bookmark size={18} className={saved ? "fill-current" : ""} aria-hidden="true" />
      </button>

      {saved && user && (
        <button
          type="button"
          onClick={() => {
            setManageOpen((open) => !open);
            setRequestError("");
          }}
          aria-label="Add post to a collection"
          aria-expanded={manageOpen}
          disabled={isPending}
          className="feed-post-action grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--brand)]"
        >
          <FolderPlus size={18} aria-hidden="true" />
        </button>
      )}

      {manageOpen && saved && user && (
        <div
          role="dialog"
          aria-label="Manage saved post collections"
          className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-left shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">Saved to All Saved</p>
              <p className="mt-1 text-xs text-[var(--muted)]">Add this post to collections</p>
            </div>
            <button
              type="button"
              onClick={() => setManageOpen(false)}
              aria-label="Close collection selector"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--paper-soft)]"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {collectionsQuery.isLoading || statusQuery.isLoading ? (
            <p className="py-4 text-sm text-[var(--muted)]" role="status">Loading collections…</p>
          ) : collectionsQuery.isError || statusQuery.isError ? (
            <p className="py-3 text-sm text-[var(--danger)]" role="alert">
              Collections couldn’t be loaded. Close and reopen to retry.
            </p>
          ) : (
            <div className="mt-3 max-h-48 space-y-1 overflow-y-auto">
              {(collectionsQuery.data ?? [])
                .filter((collection) => !collection.isDefault)
                .map((collection) => {
                  const checked = savedCollectionIds.includes(collection._id);
                  return (
                    <label
                      key={collection._id}
                      className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-[var(--ink)] hover:bg-[var(--paper-soft)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isPending}
                        onChange={(event) =>
                          collectionMutation.mutate({
                            collectionId: collection._id,
                            add: event.currentTarget.checked,
                          })
                        }
                        className="h-4 w-4 accent-[var(--brand)]"
                      />
                      <span className="min-w-0 flex-1 truncate">{collection.name}</span>
                      <span className="text-xs text-[var(--muted)]">{collection.postCount}</span>
                    </label>
                  );
                })}
              {(collectionsQuery.data ?? []).filter((collection) => !collection.isDefault).length === 0 && (
                <p className="py-2 text-sm text-[var(--muted)]">No custom collections yet.</p>
              )}
            </div>
          )}

          <form onSubmit={handleCreateCollection} className="mt-3 border-t border-[var(--line)] pt-3">
            <label htmlFor={inputId} className="text-xs font-semibold text-[var(--ink)]">
              Create a collection and add this post
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id={inputId}
                value={newCollectionName}
                onChange={(event) => setNewCollectionName(event.currentTarget.value)}
                maxLength={60}
                placeholder="Collection name"
                className="min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--field)] px-3 py-2 text-sm text-[var(--ink)]"
              />
              <button
                type="submit"
                disabled={creatingCollection || !newCollectionName.trim()}
                className="min-h-10 rounded-lg bg-[var(--brand-action)] px-3 text-sm font-semibold text-[var(--brand-action-text)] disabled:opacity-60"
              >
                {creatingCollection ? "Adding…" : "Add"}
              </button>
            </div>
          </form>

          {(requestError || collectionMutation.isError) && (
            <p className="mt-2 text-xs text-[var(--danger)]" role="alert">
              {requestError || getErrorMessage(collectionMutation.error)}
            </p>
          )}
        </div>
      )}

      {notice && (
        <span
          role="status"
          aria-live="polite"
          className="max-w-40 break-words rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] px-2 py-1.5 text-[11px] font-medium text-[var(--ink)] shadow-md"
        >
          {notice}
        </span>
      )}
      {requestError && !manageOpen && (
        <span role="alert" className="max-w-40 break-words text-[11px] text-[var(--danger)]">
          {requestError}
        </span>
      )}
    </div>
  );
}
