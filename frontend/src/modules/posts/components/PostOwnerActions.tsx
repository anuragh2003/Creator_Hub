import axios from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/context/AuthContext";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import { postsApi } from "../services";
import type { Post } from "../types";

interface PostOwnerActionsProps {
  post: Post;
}

function getDeleteErrorMessage(error: unknown): string {
  if (
    axios.isAxiosError<{ message?: unknown }>(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message;
  }
  return "We couldn't delete this post. Please try again.";
}

export default function PostOwnerActions({ post }: PostOwnerActionsProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const canManage = Boolean(
    user && user._id === post.author?._id && !post.isShowcase && !post.isDemo
  );

  const deleteMutation = useMutation({
    mutationFn: () => postsApi.deletePost(post._id),
    onSuccess: async (response) => {
      if (response.data.data.mediaCleanupFailed) {
        window.alert(response.data.message);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["feed"] }),
        queryClient.invalidateQueries({ queryKey: ["explore"] }),
        queryClient.invalidateQueries({ queryKey: ["my-posts"] }),
        queryClient.invalidateQueries({ queryKey: ["creator-posts"] }),
        queryClient.invalidateQueries({ queryKey: ["saved-posts"] }),
        queryClient.invalidateQueries({ queryKey: ["saved-collections"] }),
        queryClient.invalidateQueries({ queryKey: ["saved-post-ids"] }),
      ]);
      queryClient.removeQueries({ queryKey: ["post", post._id], exact: true });
      if (location.pathname === `/posts/${post._id}`) {
        navigate("/feed", { replace: true });
      }
    },
  });

  if (!canManage) return null;

  const handleDelete = () => {
    if (deleteMutation.isPending) return;
    setConfirmDeleteOpen(true);
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Link
        to={`/posts/${encodeURIComponent(post._id)}/edit`}
        onClick={(event) => event.stopPropagation()}
        className="feed-post-action inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--brand-wash)]"
      >
        <Pencil size={14} aria-hidden="true" />
        Edit
      </Link>
      <Button
        type="button"
        size="sm"
        variant="danger"
        isLoading={deleteMutation.isPending}
        disabled={deleteMutation.isPending}
        onClick={(event) => {
          event.stopPropagation();
          handleDelete();
        }}
        className="feed-post-action min-h-10"
      >
        <Trash2 size={14} aria-hidden="true" />
        Delete
      </Button>
      {deleteMutation.isError && (
        <p className="basis-full text-right text-xs text-[var(--danger)]" role="alert">
          {getDeleteErrorMessage(deleteMutation.error)}
        </p>
      )}
      <Modal
        isOpen={confirmDeleteOpen}
        onClose={() => {
          if (!deleteMutation.isPending) setConfirmDeleteOpen(false);
        }}
        title="Delete this post?"
      >
        <p className="text-sm leading-6 text-[var(--muted)]">
          Delete “{post.title}”? This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={() => setConfirmDeleteOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={deleteMutation.isPending}
            onClick={() => {
              setConfirmDeleteOpen(false);
              deleteMutation.mutate();
            }}
          >
            Delete post
          </Button>
        </div>
      </Modal>
    </div>
  );
}
