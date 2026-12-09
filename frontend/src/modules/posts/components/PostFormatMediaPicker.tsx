import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Image, Images, Replace, Trash2 } from "lucide-react";
import BeforeAfterComparison from "./BeforeAfterComparison";
import { ACCEPTED_IMAGE_TYPES, getMediaFormatError, MAX_IMAGE_SIZE } from "./postMedia";
import type { PostMediaDraft, PostUploadFormat } from "../types";

interface PostFormatMediaPickerProps {
  format: PostUploadFormat | null;
  items: PostMediaDraft[];
  onFormatChange: (format: PostUploadFormat) => void;
  onItemsChange: (items: PostMediaDraft[]) => void;
  error?: string;
}

const formatOptions: {
  value: PostUploadFormat;
  title: string;
  description: string;
  Icon: typeof Image;
}[] = [
  {
    value: "single",
    title: "Single Image",
    description: "Share one image.",
    Icon: Image,
  },
  {
    value: "before_after",
    title: "Before & After",
    description: "Compare two stages with a draggable divider.",
    Icon: Replace,
  },
  {
    value: "multiple",
    title: "Multiple Images",
    description: "Arrange 2–6 images in a carousel.",
    Icon: Images,
  },
];

function createDraft(file: File, role?: PostMediaDraft["role"]): PostMediaDraft {
  return {
    key: globalThis.crypto.randomUUID(),
    file,
    ...(role ? { role } : {}),
  };
}

function useDraftUrl(item?: PostMediaDraft): string {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!item?.file) {
      setPreviewUrl(item?.url ?? "");
      return;
    }
    const objectUrl = URL.createObjectURL(item.file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [item?.file, item?.url]);

  return previewUrl;
}

function DraftPreview({
  item,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
}: {
  item: PostMediaDraft;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}) {
  const src = useDraftUrl(item);
  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
      <div className="aspect-square bg-[var(--paper-soft)]">
        {src && (
          <img
            src={src}
            alt={item.file?.name || "Selected image preview"}
            className="h-full w-full object-contain"
          />
        )}
      </div>
      <figcaption className="space-y-2 p-2">
        <p className="truncate text-xs text-[var(--muted)]" title={item.file?.name || item.url}>
          {item.file?.name || "Saved image"}
        </p>
        <div className="flex flex-wrap gap-1">
          {onMoveUp && (
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              aria-label="Move image earlier"
              className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--line)] text-[var(--ink)] disabled:opacity-60"
            >
              <ArrowUp size={15} aria-hidden="true" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              aria-label="Move image later"
              className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--line)] text-[var(--ink)] disabled:opacity-60"
            >
              <ArrowDown size={15} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${item.file?.name || "image"}`}
            className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--danger-line)] text-[var(--danger)] transition-colors hover:bg-[var(--danger-wash)]"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

function validateFiles(files: File[]): string {
  if (files.some((file) => !ACCEPTED_IMAGE_TYPES.includes(file.type))) {
    return "Choose JPEG, PNG, WebP or GIF images.";
  }
  if (files.some((file) => file.size > MAX_IMAGE_SIZE)) {
    return "Each image must be 10 MB or smaller.";
  }
  return "";
}

export default function PostFormatMediaPicker({
  format,
  items,
  onFormatChange,
  onItemsChange,
  error = "",
}: PostFormatMediaPickerProps) {
  const singleInput = useRef<HTMLInputElement>(null);
  const beforeInput = useRef<HTMLInputElement>(null);
  const afterInput = useRef<HTMLInputElement>(null);
  const multipleInput = useRef<HTMLInputElement>(null);
  const [selectionError, setSelectionError] = useState("");
  const beforeItem = items.find((item) => item.role === "before");
  const afterItem = items.find((item) => item.role === "after");
  const beforeUrl = useDraftUrl(beforeItem);
  const afterUrl = useDraftUrl(afterItem);
  const selectionValidation = format ? getMediaFormatError(format, items) : "";

  const handleFormatChange = (nextFormat: PostUploadFormat) => {
    if (format === nextFormat) return;
    onItemsChange([]);
    onFormatChange(nextFormat);
    setSelectionError("");
  };

  const handleSingleSelection = (files: File[]) => {
    const validation = validateFiles(files);
    if (validation) {
      setSelectionError(validation);
      return;
    }
    onItemsChange(files.map((file) => createDraft(file)));
    setSelectionError("");
  };

  const handleRoleSelection = (file: File, role: "before" | "after") => {
    const validation = validateFiles([file]);
    if (validation) {
      setSelectionError(validation);
      return;
    }
    const nextItem = createDraft(file, role);
    const next = [...items.filter((item) => item.role !== role), nextItem].sort((a, b) =>
      a.role === "before" ? -1 : b.role === "before" ? 1 : 0
    );
    onItemsChange(next);
    setSelectionError("");
  };

  const handleMultipleSelection = (files: File[]) => {
    const validation = validateFiles(files);
    if (validation) {
      setSelectionError(validation);
      return;
    }
    onItemsChange([...items, ...files.map((file) => createDraft(file))]);
    setSelectionError("");
  };

  const visibleError = selectionError || error || selectionValidation;

  return (
    <section className="space-y-4" aria-labelledby="post-upload-format-heading">
      <div>
        <h2 id="post-upload-format-heading" className="text-sm font-semibold text-[var(--ink)]">
          Choose Your Image Format
        </h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Select one format before browsing for images. JPEG, PNG, WebP and GIF are supported; each image can be up to 10 MB.
        </p>
      </div>

      <div role="radiogroup" aria-label="Post image format" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {formatOptions.map(({ value, title, description, Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={format === value}
            onClick={() => handleFormatChange(value)}
            className={`flex min-h-28 items-start gap-3 rounded-xl border p-4 text-left transition-colors duration-150 motion-reduce:transition-none ${
              format === value
                ? "border-[var(--brand)] bg-[var(--brand-wash)] ring-2 ring-[var(--brand)]/20"
                : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--brand)]"
            }`}
          >
            <Icon size={20} className="mt-0.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-[var(--ink)]">{title}</span>
              <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">{description}</span>
            </span>
          </button>
        ))}
      </div>

      {!format ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] px-4 py-8 text-center text-sm text-[var(--muted)]">
          Choose one of the three formats to browse for images.
        </div>
      ) : format === "single" ? (
        <div className="space-y-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] p-4">
          <input
            ref={singleInput}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            className="sr-only"
            aria-label="Browse for a single image"
            onChange={(event) => {
              handleSingleSelection(Array.from(event.currentTarget.files ?? []));
              event.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => singleInput.current?.click()}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--brand-action)] px-4 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)]"
          >
            {items.length ? "Replace image" : "Browse image"}
          </button>
          {items.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((item) => (
                <DraftPreview
                  key={item.key}
                  item={item}
                  onRemove={() => onItemsChange(items.filter((entry) => entry.key !== item.key))}
                />
              ))}
            </div>
          )}
        </div>
      ) : format === "before_after" ? (
        <div className="space-y-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] p-4">
          <div className="flex flex-wrap gap-2">
            <input
              ref={beforeInput}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(",")}
              className="sr-only"
              aria-label="Browse for Before image"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) handleRoleSelection(file, "before");
                event.currentTarget.value = "";
              }}
            />
            <input
              ref={afterInput}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(",")}
              className="sr-only"
              aria-label="Browse for After image"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) handleRoleSelection(file, "after");
                event.currentTarget.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => beforeInput.current?.click()}
              className="min-h-11 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:border-[var(--brand)]"
            >
              {beforeItem ? "Replace Before image" : "Browse Before image"}
            </button>
            <button
              type="button"
              onClick={() => afterInput.current?.click()}
              className="min-h-11 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:border-[var(--brand)]"
            >
              {afterItem ? "Replace After image" : "Browse After image"}
            </button>
          </div>
          <BeforeAfterComparison
            beforeUrl={beforeUrl}
            afterUrl={afterUrl}
            title="Upload preview"
          />
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
            <span>{beforeItem?.file?.name || (beforeItem ? "Before selected" : "Before image required")}</span>
            <span>{afterItem?.file?.name || (afterItem ? "After selected" : "After image required")}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] p-4">
          <input
            ref={multipleInput}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            multiple
            className="sr-only"
            aria-label="Browse for multiple images"
            onChange={(event) => {
              handleMultipleSelection(Array.from(event.currentTarget.files ?? []));
              event.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => multipleInput.current?.click()}
            disabled={items.length >= 6}
            className="min-h-11 rounded-xl bg-[var(--brand-action)] px-4 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Add images ({items.length}/6)
          </button>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((item, index) => (
              <DraftPreview
                key={item.key}
                item={item}
                onRemove={() => onItemsChange(items.filter((entry) => entry.key !== item.key))}
                onMoveUp={() => {
                  if (index === 0) return;
                  const next = [...items];
                  [next[index - 1], next[index]] = [next[index], next[index - 1]];
                  onItemsChange(next);
                }}
                onMoveDown={() => {
                  if (index >= items.length - 1) return;
                  const next = [...items];
                  [next[index + 1], next[index]] = [next[index], next[index + 1]];
                  onItemsChange(next);
                }}
                canMoveUp={index > 0}
                canMoveDown={index < items.length - 1}
              />
            ))}
          </div>
        </div>
      )}

      {visibleError && <p className="text-sm text-[var(--danger)]" role="alert">{visibleError}</p>}
    </section>
  );
}
