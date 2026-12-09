import axios from "axios";
import { Bookmark, FolderPlus, Music2, Pencil, Plus, Trash2, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Modal from "../../../components/ui/Modal";
import Loader from "../../../components/common/Loader";
import { useAuth } from "../../auth/context/AuthContext";
import PostGalleryCard from "../../posts/components/PostGalleryCard";
import { savedApi } from "../services";
import type { SavedCollection } from "../types";

type CollectionDialog =
  | { kind: "create" }
  | { kind: "rename"; collectionId: string }
  | null;

const ALL_SAVED_KEY = "all";

function getErrorMessage(error: unknown): string {
  if (
    axios.isAxiosError<{ message?: unknown }>(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message;
  }
  return "This action could not be completed. Please try again.";
}

function CollectionDialogView({
  dialog,
  name,
  error,
  pending,
  onNameChange,
  onClose,
  onSubmit,
}: {
  dialog: Exclude<CollectionDialog, null>;
  name: string;
  error: string;
  pending: boolean;
  onNameChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const isRename = dialog.kind === "rename";

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-collection-dialog-title"
        className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xl sm:p-6"
      >
        <h2 id="saved-collection-dialog-title" className="text-xl font-bold text-[var(--ink)]">
          {isRename ? "Rename collection" : "Create collection"}
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {isRename
            ? "Choose a new name for this collection."
            : "Give your saved posts a place to live."}
        </p>
        <form onSubmit={onSubmit} className="mt-5 space-y-3">
          <label htmlFor="saved-collection-name" className="sr-only">
            Collection name
          </label>
          <input
            ref={inputRef}
            id="saved-collection-name"
            value={name}
            onChange={(event) => onNameChange(event.currentTarget.value)}
            maxLength={60}
            placeholder="Collection name"
            className="min-h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 text-sm text-[var(--ink)] outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/30"
          />
          {error && <p className="text-sm text-[var(--danger)]" role="alert">{error}</p>}
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || pending} isLoading={pending}>
              {isRename ? "Save name" : "Create collection"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function CollectionTile({
  collection,
  selected,
  onSelect,
  onRename,
  onDelete,
}: {
  collection: SavedCollection;
  selected: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={`group flex min-w-0 items-center gap-2 rounded-xl border p-2 transition-colors ${
        selected
          ? "border-[var(--brand)] bg-[var(--brand-wash)]"
          : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--brand)]"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[var(--paper-soft)] text-[var(--brand)]">
          {collection.thumbnailMediaType === "video" && collection.thumbnailUrl ? (
            <video
              src={collection.thumbnailUrl}
              muted
              playsInline
              preload="metadata"
              aria-label=""
              className="h-full w-full object-cover"
            />
          ) : collection.thumbnailMediaType === "audio" ? (
            <Music2 size={20} aria-hidden="true" />
          ) : collection.thumbnailUrl ? (
            <img
              src={collection.thumbnailUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : collection.isDefault ? (
            <Bookmark size={20} aria-hidden="true" />
          ) : (
            <FolderPlus size={20} aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-[var(--ink)]">
            {collection.name}
          </span>
          <span className="block text-xs text-[var(--muted)]">
            {collection.postCount} {collection.postCount === 1 ? "post" : "posts"}
          </span>
        </span>
      </button>
      {!collection.isDefault && (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onRename}
            aria-label={`Rename ${collection.name}`}
            title="Rename collection"
            className="grid h-9 w-9 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--brand)]"
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${collection.name}`}
            title="Delete collection"
            className="grid h-9 w-9 place-items-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--danger-wash)] hover:text-[var(--danger)]"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function SavedPosts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedCollectionId, setSelectedCollectionId] = useState(ALL_SAVED_KEY);
  const [dialog, setDialog] = useState<CollectionDialog>(null);
  const [collectionName, setCollectionName] = useState("");
  const [collectionToDelete, setCollectionToDelete] = useState<SavedCollection | null>(null);
  const [dialogError, setDialogError] = useState("");
  const [notice, setNotice] = useState("");

  const collectionsQuery = useQuery({
    queryKey: ["saved-collections", user?._id],
    queryFn: async () => (await savedApi.getCollections()).data.data,
    enabled: Boolean(user),
    staleTime: 15_000,
  });
  const collections = collectionsQuery.data ?? [];
  const selectedCollection = collections.find(
    (collection) =>
      (selectedCollectionId === ALL_SAVED_KEY && collection.isDefault) ||
      collection._id === selectedCollectionId
  );

  useEffect(() => {
    if (!collections.length) return;
    if (
      selectedCollectionId !== ALL_SAVED_KEY &&
      !collections.some((collection) => collection._id === selectedCollectionId)
    ) {
      setSelectedCollectionId(ALL_SAVED_KEY);
    }
  }, [collections, selectedCollectionId]);

  const postsQuery = useInfiniteQuery({
    queryKey: ["saved-posts", user?._id, selectedCollectionId],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response =
        selectedCollectionId === ALL_SAVED_KEY
          ? await savedApi.getSavedPosts(pageParam)
          : await savedApi.getCollectionPosts(selectedCollectionId, pageParam);
      return response.data;
    },
    enabled: Boolean(user && selectedCollection),
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages ? lastPage.meta.page + 1 : undefined,
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => savedApi.createCollection(name),
    onSuccess: async (response) => {
      const newCollectionId = response.data.data._id;
      setDialog(null);
      setCollectionName("");
      setDialogError("");
      setSelectedCollectionId(newCollectionId);
      setNotice("Collection created");
      await queryClient.invalidateQueries({ queryKey: ["saved-collections", user?._id] });
    },
    onError: (error) => setDialogError(getErrorMessage(error)),
  });

  const renameMutation = useMutation({
    mutationFn: ({ collectionId, name }: { collectionId: string; name: string }) =>
      savedApi.renameCollection(collectionId, name),
    onSuccess: async () => {
      setDialog(null);
      setCollectionName("");
      setDialogError("");
      setNotice("Collection renamed");
      await queryClient.invalidateQueries({ queryKey: ["saved-collections", user?._id] });
    },
    onError: (error) => setDialogError(getErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (collectionId: string) => savedApi.deleteCollection(collectionId),
    onSuccess: async (_response, collectionId) => {
      if (selectedCollectionId === collectionId) setSelectedCollectionId(ALL_SAVED_KEY);
      setNotice("Collection deleted. Your saved posts remain in All Saved.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["saved-collections", user?._id] }),
        queryClient.invalidateQueries({ queryKey: ["saved-posts", user?._id] }),
      ]);
    },
  });

  const removeFromCollectionMutation = useMutation({
    mutationFn: ({ collectionId, postId }: { collectionId: string; postId: string }) =>
      savedApi.removePostFromCollection(collectionId, postId),
    onSuccess: async () => {
      setNotice("Post removed from this collection");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["saved-posts", user?._id] }),
        queryClient.invalidateQueries({ queryKey: ["saved-collections", user?._id] }),
        queryClient.invalidateQueries({ queryKey: ["saved-post-status", user?._id] }),
      ]);
    },
  });

  const openCreateDialog = () => {
    setCollectionName("");
    setDialogError("");
    createMutation.reset();
    renameMutation.reset();
    setDialog({ kind: "create" });
  };

  const openRenameDialog = (collection: SavedCollection) => {
    setCollectionName(collection.name);
    setDialogError("");
    createMutation.reset();
    renameMutation.reset();
    setDialog({ kind: "rename", collectionId: collection._id });
  };

  const handleDialogSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = collectionName.trim();
    if (!name) {
      setDialogError("Collection name is required.");
      return;
    }
    if (dialog?.kind === "create") {
      createMutation.mutate(name);
    } else if (dialog?.kind === "rename") {
      renameMutation.mutate({ collectionId: dialog.collectionId, name });
    }
  };

  const handleDeleteCollection = (collection: SavedCollection) => {
    deleteMutation.reset();
    setCollectionToDelete(collection);
  };

  const posts = postsQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const totalPosts = postsQuery.data?.pages[0]?.meta.total ?? selectedCollection?.postCount ?? 0;
  const dialogPending = createMutation.isPending || renameMutation.isPending;
  const queryError = postsQuery.error ?? collectionsQuery.error;
  const actionError = deleteMutation.error ?? removeFromCollectionMutation.error;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
            Your private library
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--ink)]">
            Saved Posts
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Keep the work you love close and organize it your way.
          </p>
        </div>
        <Button type="button" onClick={openCreateDialog} className="min-h-11">
          <span className="inline-flex items-center gap-2"><Plus size={17} />Create collection</span>
        </Button>
      </header>

      {notice && (
        <p className="rounded-xl border border-[var(--success-line)] bg-[var(--success-wash)] px-4 py-3 text-sm text-[var(--success-strong)]" role="status" aria-live="polite">
          {notice}
        </p>
      )}
      {actionError && (
        <p className="rounded-xl border border-[var(--danger-line)] bg-[var(--danger-wash)] px-4 py-3 text-sm text-[var(--danger-strong)]" role="alert">
          {getErrorMessage(actionError)}
        </p>
      )}

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3" aria-label="Saved collections">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
              Collections
            </h2>
            <button
              type="button"
              onClick={openCreateDialog}
              aria-label="Create collection"
              className="grid h-9 w-9 place-items-center rounded-lg text-[var(--brand)] hover:bg-[var(--brand-wash)]"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>

          {collectionsQuery.isLoading ? (
            <div className="flex justify-center py-8" role="status"><Loader /></div>
          ) : collectionsQuery.isError ? (
            <Card className="p-4">
              <p className="text-sm text-[var(--danger)]" role="alert">Collections could not be loaded.</p>
              <Button type="button" variant="outline" className="mt-3" onClick={() => void collectionsQuery.refetch()}>
                Try again
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {collections.map((collection) => (
                <CollectionTile
                  key={collection._id}
                  collection={collection}
                  selected={
                    selectedCollectionId === ALL_SAVED_KEY
                      ? collection.isDefault
                      : collection._id === selectedCollectionId
                  }
                  onSelect={() => setSelectedCollectionId(collection.isDefault ? ALL_SAVED_KEY : collection._id)}
                  onRename={() => openRenameDialog(collection)}
                  onDelete={() => handleDeleteCollection(collection)}
                />
              ))}
            </div>
          )}
        </aside>

        <section className="min-w-0" aria-labelledby="saved-posts-heading">
          <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="saved-posts-heading" className="text-xl font-bold text-[var(--ink)]">
                {selectedCollection?.name ?? "All Saved"}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {totalPosts} {totalPosts === 1 ? "saved post" : "saved posts"}
              </p>
            </div>
            {selectedCollection && !selectedCollection.isDefault && (
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => openRenameDialog(selectedCollection)}>
                  <span className="inline-flex items-center gap-2"><Pencil size={15} />Rename</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={deleteMutation.isPending}
                  onClick={() => handleDeleteCollection(selectedCollection)}
                >
                  <span className="inline-flex items-center gap-2"><Trash2 size={15} />Delete</span>
                </Button>
              </div>
            )}
          </header>

          {postsQuery.isLoading ? (
            <div className="flex justify-center py-16" role="status" aria-label="Loading saved posts">
              <Loader size="lg" />
            </div>
          ) : queryError ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-[var(--danger)]" role="alert">{getErrorMessage(queryError)}</p>
              <Button type="button" variant="outline" className="mt-4" onClick={() => void postsQuery.refetch()}>
                Try again
              </Button>
            </Card>
          ) : posts.length === 0 ? (
            <Card className="p-8 text-center sm:p-12">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--brand-wash)] text-[var(--brand)]">
                <Bookmark size={25} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-[var(--ink)]">
                {selectedCollection?.isDefault
                  ? "Your saved posts will appear here"
                  : "This collection is ready for inspiration"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                Save a post with its bookmark button, then add it to one or more collections.
              </p>
              <Link to="/explore" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[var(--brand-action)] px-4 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)]">
                Explore posts
              </Link>
            </Card>
          ) : (
            <>
              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {posts.map((post) => (
                  <div key={post._id} className="flex min-w-0 flex-col gap-2">
                    <PostGalleryCard
                      post={post}
                      onUnsave={() => setNotice("Removed from All Saved and your collections")}
                    />
                    {selectedCollection && !selectedCollection.isDefault && (
                      <button
                        type="button"
                        disabled={removeFromCollectionMutation.isPending}
                        onClick={() =>
                          removeFromCollectionMutation.mutate({
                            collectionId: selectedCollection._id,
                            postId: post._id,
                          })
                        }
                        className="min-h-10 rounded-lg border border-[var(--line)] px-3 text-sm font-medium text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-60"
                      >
                        Remove from this collection
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {postsQuery.hasNextPage && (
                <div className="mt-6 flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    isLoading={postsQuery.isFetchingNextPage}
                    onClick={() => void postsQuery.fetchNextPage()}
                  >
                    {postsQuery.isFetchingNextPage ? "Loading…" : "Load more"}
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {dialog && (
        <CollectionDialogView
          dialog={dialog}
          name={collectionName}
          error={dialogError}
          pending={dialogPending}
          onNameChange={setCollectionName}
          onClose={() => {
            if (dialogPending) return;
            setDialog(null);
            setDialogError("");
          }}
          onSubmit={handleDialogSubmit}
        />
      )}

      <Modal
        isOpen={Boolean(collectionToDelete)}
        onClose={() => {
          if (!deleteMutation.isPending) setCollectionToDelete(null);
        }}
        title="Delete this collection?"
      >
        <p className="text-sm leading-6 text-[var(--muted)]">
          Delete “{collectionToDelete?.name}”? Saved posts will remain in All Saved.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={() => setCollectionToDelete(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={deleteMutation.isPending}
            disabled={!collectionToDelete}
            onClick={() => {
              if (!collectionToDelete) return;
              const collectionId = collectionToDelete._id;
              deleteMutation.mutate(collectionId, {
                onSettled: () => setCollectionToDelete(null),
              });
            }}
          >
            Delete collection
          </Button>
        </div>
      </Modal>
    </div>
  );
}
