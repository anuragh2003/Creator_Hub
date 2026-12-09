import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowLeft, Hash, Sparkles, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Input from "../../../components/ui/Input";
import PostMediaPicker from "../components/PostMediaPicker";
import PostFormatMediaPicker from "../components/PostFormatMediaPicker";
import WritingUploadPicker from "../components/WritingUploadPicker";
import { createMediaManifest, getMediaFormatError } from "../components/postMedia";
import { postsApi } from "../services";
import { POST_CATEGORIES, POST_CATEGORY_LABELS } from "../types";
import type {
  CreatePostInput,
  PostMediaDraft,
  PostUploadFormat,
  WritingDraft,
} from "../types";

function isImageFormatCategory(category: string): boolean {
  return category === "design" ||
    category === "photography" ||
    category === "drawing_painting";
}

function getHashtagTextLength(tags: string[], draft: string): number {
  const saved = tags.map((tag) => `#${tag}`).join(", ");
  return saved.length + (saved && draft ? 2 : 0) + draft.length;
}

const postFormSchema = z.object({
  title: z.string().trim().min(1, "Give your artwork a title").max(120, "Title must be 120 characters or fewer"),
  description: z.string().trim().max(2000, "Description must be 2,000 characters or fewer"),
  category: z.enum([...POST_CATEGORIES, ""] as const),
}).superRefine(({ category }, context) => {
  if (!category) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["category"],
      message: "Choose a category to continue.",
    });
  }
});

type PostFormValues = z.infer<typeof postFormSchema>;

function createWritingDraft(): WritingDraft {
  return {
    format: null,
    writingType: "poetry",
    textContent: "",
    designedText: "",
    document: null,
    images: [],
    pages: [],
    design: { background: "paper", font: "serif", textColor: "ink" },
  };
}

function getWritingDraftError(draft: WritingDraft): string {
  if (!draft.format) return "Choose one of the five Writing upload options.";
  if (!draft.writingType) return "Choose a writing type.";
  if (draft.format === "text" && !draft.textContent.trim()) {
    return "Write some content before publishing.";
  }
  if (draft.format === "document" && !draft.document) {
    return "Choose a PDF, DOC or DOCX document.";
  }
  if (draft.format === "images" && (draft.images.length < 1 || draft.images.length > 6)) {
    return "Upload between 1 and 6 writing images.";
  }
  if (draft.format === "designed_text" && !draft.designedText.trim()) {
    return "Add text to your design before publishing.";
  }
  if (draft.format === "booklet" && (draft.pages.length < 2 || draft.pages.length > 6)) {
    return "A digital booklet requires between 2 and 6 ordered pages.";
  }
  return "";
}

function appendHashtags(
  current: string[],
  entries: string[]
): { hashtags: string[]; error: string } {
  const hashtags = [...current];

  for (const entry of entries) {
    const hashtag = entry.trim().replace(/^#+/, "").toLowerCase();
    if (!hashtag) continue;
    if (!/^[a-z0-9_]{1,30}$/.test(hashtag)) {
      return {
        hashtags: current,
        error: "Hashtags can contain letters, numbers, and underscores (up to 30 characters).",
      };
    }
    if (hashtags.includes(hashtag)) continue;
    if (hashtags.length === 10) {
      return { hashtags: current, error: "You can add up to 10 hashtags." };
    }
    hashtags.push(hashtag);
  }

  if (getHashtagTextLength(hashtags, "") > 100) {
    return { hashtags: current, error: "Hashtags must be 100 characters or fewer." };
  }
  return { hashtags, error: "" };
}

function getRequestErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseData: unknown = error.response?.data;
    if (
      responseData &&
      typeof responseData === "object" &&
      "message" in responseData &&
      typeof responseData.message === "string"
    ) {
      return responseData.message;
    }
  }
  return "We couldn't publish your post. Please try again.";
}

export default function CreatePost() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [media, setMedia] = useState<File | null>(null);
  const [imageItems, setImageItems] = useState<PostMediaDraft[]>([]);
  const [uploadFormat, setUploadFormat] = useState<PostUploadFormat | null>(null);
  const [writingDraft, setWritingDraft] = useState<WritingDraft>(createWritingDraft);
  const [mediaError, setMediaError] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [hashtagDraft, setHashtagDraft] = useState("");
  const [hashtagError, setHashtagError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: { title: "", description: "", category: "" },
  });
  const selectedCategory = watch("category");
  const previousCategory = useRef(selectedCategory);

  useEffect(() => {
    const previous = previousCategory.current;
    const categoryChanged = previous !== selectedCategory;
    const writingBoundaryChanged =
      (previous === "writing") !== (selectedCategory === "writing");
    if (
      categoryChanged &&
      (!previous ||
        !selectedCategory ||
        writingBoundaryChanged ||
        isImageFormatCategory(previous) !== isImageFormatCategory(selectedCategory))
    ) {
      setMedia(null);
      setImageItems([]);
      setUploadFormat(null);
      setMediaError("");
      if (writingBoundaryChanged) setWritingDraft(createWritingDraft());
    }
    previousCategory.current = selectedCategory;
  }, [selectedCategory]);

  const createPostMutation = useMutation({
    mutationFn: ({
      input,
      files,
      manifest,
    }: {
      input: CreatePostInput;
      files: File[];
      manifest?: ReturnType<typeof createMediaManifest>["manifest"];
    }) => postsApi.createPost(input, files, manifest),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      void queryClient.invalidateQueries({ queryKey: ["my-posts"] });
      void queryClient.invalidateQueries({ queryKey: ["explore"] });
      void queryClient.invalidateQueries({ queryKey: ["creator-posts"] });
    },
  });

  const handleHashtagInput = (value: string) => {
    const entries = value.split(",");
    if (entries.length === 1) {
      if (getHashtagTextLength(hashtags, value) > 100) {
        setHashtagError("Hashtags must be 100 characters or fewer.");
        return;
      }
      setHashtagDraft(value);
      setHashtagError("");
      return;
    }

    const result = appendHashtags(hashtags, entries.slice(0, -1));
    if (!result.error && getHashtagTextLength(result.hashtags, entries[entries.length - 1]) > 100) {
      result.error = "Hashtags must be 100 characters or fewer.";
    }
    setHashtagError(result.error);
    if (!result.error) {
      setHashtags(result.hashtags);
      setHashtagDraft(entries[entries.length - 1]);
    } else {
      setHashtagDraft(value);
    }
  };

  const addHashtagDraft = () => {
    const result = appendHashtags(hashtags, hashtagDraft.split(","));
    setHashtagError(result.error);
    if (result.error) return false;
    setHashtags(result.hashtags);
    setHashtagDraft("");
    return true;
  };

  const onSubmit = handleSubmit(async (values) => {
    const category = POST_CATEGORIES.find((candidate) => candidate === values.category);
    if (!category) return;
    createPostMutation.reset();
    setSuccessMessage("");
    setMediaError("");

    const result = appendHashtags(hashtags, hashtagDraft.split(","));
    setHashtagError(result.error);
    if (result.error) return;

    const isWriting = category === "writing";
    const writingError = isWriting ? getWritingDraftError(writingDraft) : "";
    if (writingError) {
      setMediaError(writingError);
      return;
    }

    const usesImageFormat = isImageFormatCategory(category);
    const usesWritingGallery = isWriting &&
      (writingDraft.format === "images" || writingDraft.format === "booklet");
    const selectedFormat: PostUploadFormat = usesImageFormat
      ? uploadFormat ?? "single"
      : usesWritingGallery
        ? "multiple"
        : "single";
    let files: File[];
    let manifest: ReturnType<typeof createMediaManifest>["manifest"] | undefined;
    if (isWriting) {
      if (writingDraft.format === "document" && writingDraft.document) {
        files = [writingDraft.document];
        manifest = [{ source: "upload", fileIndex: 0 }];
      } else if (writingDraft.format === "images") {
        const selection = createMediaManifest(writingDraft.images);
        files = selection.files;
        manifest = selection.manifest;
      } else if (writingDraft.format === "booklet") {
        const selection = createMediaManifest(writingDraft.pages);
        files = selection.files;
        manifest = selection.manifest;
      } else {
        files = [];
        manifest = [];
      }
    } else if (usesImageFormat) {
      const formatError = getMediaFormatError(uploadFormat, imageItems);
      if (formatError) {
        setMediaError(formatError);
        return;
      }
      const selection = createMediaManifest(imageItems);
      files = selection.files;
      manifest = selection.manifest;
    } else {
      if (!media) {
        setMediaError("Choose an image, video or audio file to publish.");
        return;
      }
      files = [media];
      manifest = [{ source: "upload", fileIndex: 0 }];
    }

    const input: CreatePostInput = {
      ...values,
      category,
      uploadFormat: selectedFormat,
      hashtags: result.hashtags,
      ...(isWriting
        ? {
            writingFormat: writingDraft.format!,
            writingType: writingDraft.writingType,
            ...(writingDraft.format === "text"
              ? { contentText: writingDraft.textContent }
              : writingDraft.format === "designed_text"
                ? {
                    contentText: writingDraft.designedText,
                    writingDesign: writingDraft.design,
                  }
                : {}),
          }
        : {}),
    };

    try {
      await createPostMutation.mutateAsync({ input, files, manifest });
      setSuccessMessage("Your artwork has been published.");
      previousCategory.current = "";
      reset();
      setMedia(null);
      setImageItems([]);
      setUploadFormat(null);
      setWritingDraft(createWritingDraft());
      setMediaError("");
      setHashtags([]);
      setHashtagDraft("");
      setHashtagError("");
    } catch {
      // The mutation error is rendered below.
    }
  });

  const requestError = createPostMutation.error
    ? getRequestErrorMessage(createPostMutation.error)
    : "";
  const hashtagCharacterCount = getHashtagTextLength(hashtags, hashtagDraft);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-[var(--brand)]">
          <Sparkles size={16} aria-hidden="true" />
          Your creative corner
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)]">Share your work</h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Give your latest creation a home. Add a little context and let the community see what you made.
        </p>
      </header>

      <Card className="!overflow-hidden !bg-transparent">
        <form
          onSubmit={onSubmit}
          noValidate
          style={{ backgroundColor: "var(--surface)" }}
        >
          <div className="space-y-7 p-5 sm:p-8">
            <div className="flex flex-col gap-1.5 text-left">
              <label htmlFor="post-category" className="text-sm font-medium text-[var(--ink)]">
                Creative category
              </label>
              <select
                id="post-category"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30"
                style={{
                  backgroundColor: "var(--field)",
                  color: "var(--ink)",
                  borderColor: "var(--line)",
                }}
                {...register("category")}
              >
                <option value="">Choose a category</option>
                {POST_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {POST_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
              {errors.category?.message && (
                <p className="text-xs text-[var(--danger)]" role="alert">{errors.category.message}</p>
              )}
            </div>

            {selectedCategory ? (
              <>
                {isImageFormatCategory(selectedCategory) ? (
                  <PostFormatMediaPicker
                    format={uploadFormat}
                    items={imageItems}
                    error={mediaError}
                    onFormatChange={(format) => {
                      setUploadFormat(format);
                      setMediaError("");
                      setSuccessMessage("");
                      createPostMutation.reset();
                    }}
                    onItemsChange={(items) => {
                      setImageItems(items);
                      setMediaError("");
                      setSuccessMessage("");
                      createPostMutation.reset();
                    }}
                  />
                ) : selectedCategory === "writing" ? (
                  <WritingUploadPicker
                    value={writingDraft}
                    error={mediaError}
                    onChange={(draft) => {
                      setWritingDraft(draft);
                      setMediaError("");
                      setSuccessMessage("");
                      createPostMutation.reset();
                    }}
                  />
                ) : (
                  <PostMediaPicker
                    file={media}
                    error={mediaError}
                    onChange={(file) => {
                      setMedia(file);
                      setMediaError("");
                      setSuccessMessage("");
                      createPostMutation.reset();
                    }}
                    onRemove={() => {
                      setMedia(null);
                      setMediaError("");
                    }}
                  />
                )}

                <div className="space-y-1.5">
                  <label htmlFor="post-title" className="text-sm font-medium text-[var(--ink)]">
                    Title
                  </label>
                  <Input
                    id="post-title"
                    placeholder="Give your project a title"
                    maxLength={120}
                    error={errors.title?.message}
                    style={{
                      backgroundColor: "var(--field)",
                      color: "var(--ink)",
                      borderColor: "var(--line)",
                    }}
                    {...register("title")}
                  />
                </div>

                <div className="flex flex-col gap-1.5 text-left">
                  <label htmlFor="post-description" className="text-sm font-medium text-[var(--ink)]">
                    Description
                  </label>
                  <textarea
                    id="post-description"
                    rows={5}
                    maxLength={2000}
                    placeholder="Tell the community about your creative process..."
                    className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-sm text-[var(--ink)] transition-colors placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30"
                    style={{
                      backgroundColor: "var(--field)",
                      color: "var(--ink)",
                      borderColor: "var(--line)",
                    }}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? "post-description-error" : undefined}
                    {...register("description")}
                  />
                  {errors.description?.message && (
                    <p id="post-description-error" className="text-xs text-[var(--danger)]" role="alert">
                      {errors.description.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2 text-left">
                  <label htmlFor="post-hashtags" className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                    <Hash size={15} aria-hidden="true" />
                    Hashtags
                  </label>
                  <div
                    className="flex min-h-12 flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--field)] px-3 py-2 focus-within:ring-2 focus-within:ring-[var(--brand)]/30"
                    style={{ backgroundColor: "var(--field)", borderColor: "var(--line)" }}
                  >
                    {hashtags.map((hashtag) => (
                      <span
                        key={hashtag}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-wash)] px-2.5 py-1 text-xs font-medium text-[var(--brand)]"
                        style={{ backgroundColor: "var(--brand-wash)", color: "var(--brand)" }}
                      >
                        #{hashtag}
                        <button
                          type="button"
                          aria-label={`Remove hashtag ${hashtag}`}
                          className="rounded-full p-0.5 hover:bg-black/10"
                          onClick={() => {
                            setHashtags((current) => current.filter((value) => value !== hashtag));
                            setHashtagError("");
                          }}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    <input
                      id="post-hashtags"
                      value={hashtagDraft}
                      maxLength={100}
                      placeholder={hashtags.length ? "Add another..." : "e.g. #illustration"}
                      className="min-w-[150px] flex-1 border-0 bg-transparent px-1 py-1 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                      style={{ backgroundColor: "transparent", color: "var(--ink)" }}
                      onChange={(event) => handleHashtagInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                          event.preventDefault();
                          addHashtagDraft();
                        }
                      }}
                      aria-invalid={Boolean(hashtagError)}
                      aria-describedby={hashtagError ? "post-hashtag-error" : "post-hashtag-hint"}
                    />
                  </div>
                  <p id="post-hashtag-hint" className="text-xs text-[var(--muted)]">
                    Press Enter or type a comma to add a hashtag. Up to 10, 30 characters each.
                    <span className="ml-2 tabular-nums" aria-live="polite">
                      {hashtagCharacterCount}/100
                    </span>
                  </p>
                  {hashtagError && (
                    <p id="post-hashtag-error" className="text-xs text-[var(--danger)]" role="alert">
                      {hashtagError}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] px-4 py-5 text-sm text-[var(--muted)]">
                Choose a category to continue to the upload options.
              </p>
            )}
          </div>

          {(requestError || successMessage) && (
            <div className="px-5 sm:px-8" aria-live="polite">
              {requestError && (
                <p className="rounded-xl border border-[var(--danger-line)] bg-[var(--danger-wash)] px-4 py-3 text-sm text-[var(--danger-strong)]" role="alert">
                  {requestError}
                </p>
              )}
              {successMessage && (
                <p className="rounded-xl border border-[var(--success-line)] bg-[var(--success-wash)] px-4 py-3 text-sm text-[var(--success-strong)]" role="status">
                  {successMessage}
                </p>
              )}
            </div>
          )}

          <div
            className="mt-6 flex flex-col-reverse gap-3 border-t border-[var(--line)] bg-[var(--paper-soft)] p-5 sm:flex-row sm:justify-end sm:px-8"
            style={{ backgroundColor: "var(--paper-soft)", borderColor: "var(--line)" }}
          >
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/feed")}
              disabled={createPostMutation.isPending}
              className="!border-[var(--line)] !text-[var(--ink)] hover:!bg-[var(--brand-wash)]"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Cancel
            </Button>
            <Button type="submit" isLoading={createPostMutation.isPending} className="sm:min-w-44">
              {createPostMutation.isPending ? "Publishing..." : "Publish Post"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
