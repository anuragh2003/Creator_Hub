import axios from "axios";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Hash, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Input from "../../../components/ui/Input";
import Loader from "../../../components/common/Loader";
import { useAuth } from "../../auth/context/AuthContext";
import PostFormatMediaPicker from "../components/PostFormatMediaPicker";
import PostMediaDisplay from "../components/PostMediaDisplay";
import PostMediaPicker from "../components/PostMediaPicker";
import { createMediaManifest, getMediaFormatError } from "../components/postMedia";
import { postsApi } from "../services";
import { POST_CATEGORIES, POST_CATEGORY_LABELS } from "../types";
import type {
  Post,
  PostCategory,
  PostMediaAsset,
  PostMediaDraft,
  PostUploadFormat,
  UpdatePostInput,
} from "../types";

function isImageFormatCategory(category: PostCategory): boolean {
  return category === "design" ||
    category === "photography" ||
    category === "drawing_painting";
}

function usesLegacyIllustrationImageFormat(post: Post): boolean {
  return post.category === "illustration" &&
    (post.uploadFormat !== "single" || post.mediaType === null || post.mediaType === "image");
}

function usesImageFormatForPost(category: PostCategory, post: Post): boolean {
  if (category !== post.category) return isImageFormatCategory(category);
  if (category === "design" && post.mediaType && post.mediaType !== "image") return false;
  return isImageFormatCategory(category) || usesLegacyIllustrationImageFormat(post);
}

function getHashtagTextLength(tags: string[], draft: string): number {
  const saved = tags.map((tag) => `#${tag}`).join(", ");
  return saved.length + (saved && draft ? 2 : 0) + draft.length;
}

function getPostImageDrafts(post: Post): PostMediaDraft[] {
  const assets: PostMediaAsset[] = post.mediaAssets?.length
    ? post.mediaAssets
    : (post.mediaUrls?.length ? post.mediaUrls : post.mediaUrl ? [post.mediaUrl] : []).map((url) => ({
        url,
      }));
  return assets.map((asset, index) => ({
    key: `saved-${index}-${asset.url}`,
    url: asset.url,
    ...(asset.role ? { role: asset.role } : {}),
  }));
}

const editFormSchema = z.object({
  title: z.string().trim().min(1, "Give your artwork a title").max(120),
  description: z.string().trim().max(2000),
  category: z.enum(POST_CATEGORIES),
});

type EditFormValues = z.infer<typeof editFormSchema>;

function getErrorMessage(error: unknown): string {
  if (
    axios.isAxiosError<{ message?: unknown }>(error) &&
    typeof error.response?.data?.message === "string"
  ) {
    return error.response.data.message;
  }
  return "We couldn't update this post. Please try again.";
}

function addHashtags(current: string[], draft: string): { values: string[]; error: string } {
  const values = [...current];
  for (const entry of draft.split(",")) {
    const tag = entry.trim().replace(/^#+/, "").toLowerCase();
    if (!tag) continue;
    if (!/^[a-z0-9_]{1,30}$/.test(tag)) {
      return { values: current, error: "Use letters, numbers or underscores (up to 30 characters)." };
    }
    if (values.includes(tag)) continue;
    if (values.length >= 10) return { values: current, error: "You can add up to 10 hashtags." };
    values.push(tag);
  }
  if (getHashtagTextLength(values, "") > 100) {
    return { values: current, error: "Hashtags must be 100 characters or fewer." };
  }
  return { values, error: "" };
}

export default function EditPost() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [media, setMedia] = useState<File | null>(null);
  const [imageItems, setImageItems] = useState<PostMediaDraft[]>([]);
  const [uploadFormat, setUploadFormat] = useState<PostUploadFormat | null>(null);
  const [mediaResetByCategory, setMediaResetByCategory] = useState(false);
  const [initializedPostId, setInitializedPostId] = useState("");
  const previousCategory = useRef<PostCategory>("other");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [hashtagDraft, setHashtagDraft] = useState("");
  const [hashtagError, setHashtagError] = useState("");
  const [mediaError, setMediaError] = useState("");

  const postQuery = useQuery({
    queryKey: ["post", postId],
    queryFn: async () => {
      if (!postId) throw new Error("Post ID is missing");
      const response = await postsApi.getPostById(postId);
      return response.data.data;
    },
    enabled: Boolean(postId),
    retry: 1,
  });
  const post = postQuery.data;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editFormSchema),
    defaultValues: { title: "", description: "", category: "other" },
  });
  const selectedCategory = watch("category");

  useEffect(() => {
    if (!post) return;
    reset({
      title: post.title,
      description: post.description,
      category: post.category,
    });
    setHashtags(post.hashtags ?? []);
    const usesImageFormat = usesImageFormatForPost(post.category, post);
    setUploadFormat(usesImageFormat ? post.uploadFormat ?? "single" : null);
    setImageItems(usesImageFormat ? getPostImageDrafts(post) : []);
    setHashtagDraft("");
    setMedia(null);
    setMediaResetByCategory(false);
    previousCategory.current = post.category;
    setInitializedPostId(post._id);
  }, [post, reset]);

  useEffect(() => {
    if (!post || initializedPostId !== post._id) return;
    const previous = previousCategory.current;
    if (
      previous !== selectedCategory &&
      usesImageFormatForPost(previous, post) !== usesImageFormatForPost(selectedCategory, post)
    ) {
      setMedia(null);
      setImageItems([]);
      setUploadFormat(null);
      setMediaResetByCategory(true);
      setMediaError("Category changed. Select a compatible upload format and media.");
    }
    previousCategory.current = selectedCategory;
  }, [initializedPostId, post, selectedCategory]);

  const updateMutation = useMutation({
    mutationFn: ({
      input,
      files,
      manifest,
    }: {
      input: UpdatePostInput;
      files: File[];
      manifest?: ReturnType<typeof createMediaManifest>["manifest"];
    }) => postsApi.updatePost(post!._id, input, files, manifest),
    onSuccess: (response) => {
      const updatedPost = response.data.data;
      if (response.data.message !== "Post updated successfully") {
        window.alert(response.data.message);
      }
      queryClient.setQueryData(["post", updatedPost._id], updatedPost);
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      void queryClient.invalidateQueries({ queryKey: ["explore"] });
      void queryClient.invalidateQueries({ queryKey: ["my-posts"] });
      void queryClient.invalidateQueries({ queryKey: ["creator-posts"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-posts"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-collections"] });
      navigate(`/posts/${encodeURIComponent(updatedPost._id)}`, { replace: true });
    },
  });

  if (postQuery.isLoading) {
    return <div className="flex justify-center py-20"><Loader size="lg" /></div>;
  }

  if (postQuery.isError || !post) {
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--ink)]">Post unavailable</h1>
        <p className="mt-2 text-sm text-[var(--danger)]" role="alert">
          {getErrorMessage(postQuery.error)}
        </p>
        <Link to="/feed" className="mt-4 inline-flex text-sm font-semibold text-[var(--brand)]">
          Back to Home Feed
        </Link>
      </Card>
    );
  }

  if (!user || user._id !== post.author?._id || post.isShowcase || post.isDemo) {
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--ink)]">You can't edit this post</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Only the creator can edit their own posts.
        </p>
        <Link
          to={`/posts/${encodeURIComponent(post._id)}`}
          className="mt-4 inline-flex text-sm font-semibold text-[var(--brand)]"
        >
          Return to post
        </Link>
      </Card>
    );
  }

  const onSubmit = handleSubmit((values) => {
    const tags = addHashtags(hashtags, hashtagDraft);
    setHashtagError(tags.error);
    if (tags.error) return;
    if (values.category === "writing" && post.category !== "writing") {
      setMediaError("Create a new Writing post to choose one of its dedicated formats.");
      return;
    }

    updateMutation.reset();
    setMediaError("");
    const usesImageFormat = usesImageFormatForPost(values.category, post);
    const selectedFormat: PostUploadFormat = usesImageFormat
      ? uploadFormat ?? "single"
      : "single";
    let files: File[];
    let manifest: ReturnType<typeof createMediaManifest>["manifest"] | undefined;

    if (usesImageFormat) {
      const formatError = getMediaFormatError(uploadFormat, imageItems);
      if (formatError) {
        setMediaError(formatError);
        return;
      }
      const selection = createMediaManifest(imageItems);
      files = selection.files;
      manifest = selection.manifest;
    } else if (media) {
      files = [media];
      manifest = [{ source: "upload", fileIndex: 0 }];
    } else {
      if (mediaResetByCategory) {
        setMediaError("Choose new media after changing this post's category.");
        return;
      }
      files = [];
    }

    const input: UpdatePostInput = {
      ...values,
      uploadFormat: selectedFormat,
      hashtags: tags.values,
    };
    updateMutation.mutate({ input, files, manifest });
  });

  const usesImageFormat = usesImageFormatForPost(selectedCategory, post);
  const mediaUrl = post.mediaUrl || post.mediaUrls?.[0] || "";
  const hashtagCharacterCount = getHashtagTextLength(hashtags, hashtagDraft);
  const mediaErrorMessage = updateMutation.isError
    ? getErrorMessage(updateMutation.error)
    : "";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <header className="space-y-2">
        <Link to={`/posts/${encodeURIComponent(post._id)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand)] hover:underline">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to post
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">Edit post</h1>
        <p className="text-sm text-[var(--muted)]">Update your caption, category, hashtags or media.</p>
      </header>

      <Card className="!overflow-hidden !bg-transparent">
        <form onSubmit={onSubmit} noValidate style={{ backgroundColor: "var(--surface)" }}>
          <div className="space-y-7 p-4 sm:p-8">
            {!usesImageFormat && !media && !mediaResetByCategory && (mediaUrl || post.writingFormat) && (
              <section className="space-y-2">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Current media</h2>
                <PostMediaDisplay post={post} />
              </section>
            )}

            {usesImageFormat ? (
              <PostFormatMediaPicker
                format={uploadFormat}
                items={imageItems}
                error={mediaError}
                onFormatChange={(format) => {
                  setUploadFormat(format);
                  setMediaError("");
                  setMediaResetByCategory(false);
                  updateMutation.reset();
                }}
                onItemsChange={(items) => {
                  setImageItems(items);
                  setMediaError("");
                  setMediaResetByCategory(false);
                  updateMutation.reset();
                }}
              />
            ) : post.category === "writing" && selectedCategory === "writing" ? (
              <p className="rounded-xl border border-[var(--line)] bg-[var(--paper-soft)] p-4 text-sm text-[var(--muted)]">
                The original Writing format and content are preserved while you edit the shared post details.
              </p>
            ) : (
              <PostMediaPicker
                file={media}
                error={mediaError}
                onChange={(file) => {
                  setMedia(file);
                  setMediaError("");
                  setMediaResetByCategory(false);
                  updateMutation.reset();
                }}
                onRemove={() => {
                  setMedia(null);
                  setMediaError("");
                }}
              />
            )}

            <div className="space-y-1.5">
              <label htmlFor="edit-post-title" className="text-sm font-medium text-[var(--ink)]">
                Title
              </label>
              <Input
                id="edit-post-title"
                maxLength={120}
                error={errors.title?.message}
                style={{ backgroundColor: "var(--field)", color: "var(--ink)", borderColor: "var(--line)" }}
                {...register("title")}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-post-description" className="text-sm font-medium text-[var(--ink)]">
                Description
              </label>
              <textarea
                id="edit-post-description"
                rows={5}
                maxLength={2000}
                className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30"
                style={{ backgroundColor: "var(--field)", color: "var(--ink)", borderColor: "var(--line)" }}
                aria-invalid={Boolean(errors.description)}
                {...register("description")}
              />
              {errors.description?.message && (
                <p className="text-xs text-[var(--danger)]" role="alert">{errors.description.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-post-category" className="text-sm font-medium text-[var(--ink)]">
                Creative category
              </label>
              <select
                id="edit-post-category"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30"
                style={{ backgroundColor: "var(--field)", color: "var(--ink)", borderColor: "var(--line)" }}
                {...register("category")}
              >
                {POST_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{POST_CATEGORY_LABELS[category]}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="edit-post-hashtags" className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                <Hash size={15} aria-hidden="true" />
                Hashtags
              </label>
              <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--field)] px-3 py-2">
                {hashtags.map((hashtag) => (
                  <span key={hashtag} className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-wash)] px-2.5 py-1 text-xs font-medium text-[var(--brand)]">
                    #{hashtag}
                    <button
                      type="button"
                      aria-label={`Remove hashtag ${hashtag}`}
                      className="rounded-full p-1 hover:bg-black/10"
                      onClick={() => setHashtags((current) => current.filter((value) => value !== hashtag))}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <input
                  id="edit-post-hashtags"
                  value={hashtagDraft}
                  maxLength={100}
                  placeholder={hashtags.length ? "Add another..." : "e.g. #illustration"}
                  className="min-w-[140px] flex-1 border-0 bg-transparent px-1 py-1 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    if (!value.includes(",")) {
                      if (getHashtagTextLength(hashtags, value) > 100) {
                        setHashtagError("Hashtags must be 100 characters or fewer.");
                        return;
                      }
                      setHashtagDraft(value);
                      setHashtagError("");
                      return;
                    }
                    const result = addHashtags(hashtags, value.slice(0, value.lastIndexOf(",")));
                    const draft = value.slice(value.lastIndexOf(",") + 1);
                    if (!result.error && getHashtagTextLength(result.values, draft) > 100) {
                      result.error = "Hashtags must be 100 characters or fewer.";
                    }
                    setHashtagError(result.error);
                    if (!result.error) {
                      setHashtags(result.values);
                      setHashtagDraft(draft);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    const result = addHashtags(hashtags, hashtagDraft);
                    setHashtagError(result.error);
                    if (!result.error) {
                      setHashtags(result.values);
                      setHashtagDraft("");
                    }
                  }}
                  aria-invalid={Boolean(hashtagError)}
                />
              </div>
              <p className="text-xs text-[var(--muted)]" aria-live="polite">
                {hashtagCharacterCount}/100
              </p>
              {hashtagError && <p className="text-xs text-[var(--danger)]" role="alert">{hashtagError}</p>}
            </div>
          </div>

          {mediaErrorMessage && (
            <p className="mx-4 mb-4 rounded-xl border border-[var(--danger-line)] bg-[var(--danger-wash)] px-4 py-3 text-sm text-[var(--danger-strong)] sm:mx-8" role="alert">
              {mediaErrorMessage}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--line)] bg-[var(--paper-soft)] p-4 sm:flex-row sm:justify-end sm:px-8 sm:py-5">
            <Button
              type="button"
              variant="outline"
              disabled={updateMutation.isPending}
              onClick={() => navigate(`/posts/${encodeURIComponent(post._id)}`)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={updateMutation.isPending} className="sm:min-w-40">
              {updateMutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
