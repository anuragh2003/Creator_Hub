import { useRef, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  FileText,
  Image,
  Images,
  Palette,
  PenLine,
  Trash2,
  Upload,
} from "lucide-react";
import type { ChangeEvent } from "react";
import type { PostMediaDraft, WritingDraft, WritingUploadFormat } from "../types";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_IMAGES = 6;
const IMAGE_TYPES = new Map([
  ["image/jpeg", [".jpg", ".jpeg"]],
  ["image/png", [".png"]],
  ["image/webp", [".webp"]],
]);
const DOCUMENT_TYPES: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword"],
  ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
};

const formats: Array<{
  value: WritingUploadFormat;
  title: string;
  description: string;
  Icon: typeof PenLine;
}> = [
  { value: "text", title: "Write Text", description: "Write your piece right here.", Icon: PenLine },
  { value: "document", title: "Upload Document", description: "Share a PDF, DOC or DOCX file.", Icon: FileText },
  { value: "images", title: "Upload Images", description: "Share scans or handwritten pages.", Icon: Image },
  { value: "designed_text", title: "Designed Text Post", description: "Style a visual text card.", Icon: Palette },
  { value: "booklet", title: "Multiple Pages / Digital Booklet", description: "Arrange a page-by-page collection.", Icon: BookOpen },
];

const backgroundColors: Record<WritingDraft["design"]["background"], string> = {
  paper: "var(--surface)",
  lavender: "var(--brand-wash)",
  peach: "var(--peach)",
  midnight: "#29243a",
};
const textColors: Record<WritingDraft["design"]["textColor"], string> = {
  ink: "var(--ink)",
  brand: "var(--brand)",
  light: "#fff8f2",
};
const fontFamilies: Record<WritingDraft["design"]["font"], string> = {
  serif: "Georgia, 'Times New Roman', serif",
  sans: "inherit",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
};

function getExtension(fileName: string): string {
  return fileName.slice(fileName.lastIndexOf(".")).toLowerCase();
}

function validateSize(file: File): string {
  return file.size > MAX_FILE_SIZE ? "Each file must be 10 MB or smaller." : "";
}

function validateDocument(file: File): string {
  const extension = getExtension(file.name);
  const acceptedTypes = DOCUMENT_TYPES[extension];
  if (!acceptedTypes || (file.type && !acceptedTypes.includes(file.type) && file.type !== "application/octet-stream")) {
    return "Choose a PDF, DOC or DOCX document.";
  }
  return validateSize(file);
}

function validateImages(files: File[]): string {
  for (const file of files) {
    const acceptedExtensions = IMAGE_TYPES.get(file.type);
    if (
      !acceptedExtensions ||
      !acceptedExtensions.includes(getExtension(file.name))
    ) {
      return "Choose JPG, JPEG, PNG or WEBP images.";
    }
    const sizeError = validateSize(file);
    if (sizeError) return sizeError;
  }
  return "";
}

function createDraft(file: File): PostMediaDraft {
  return { key: globalThis.crypto.randomUUID(), file };
}

function ImageDraftPreview({
  item,
  index,
  total,
  onRemove,
  onMove,
}: {
  item: PostMediaDraft;
  index: number;
  total: number;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!item.file) return;
    const objectUrl = URL.createObjectURL(item.file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [item.file]);

  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
      <div className="aspect-square bg-[var(--paper-soft)]">
        {previewUrl && <img src={previewUrl} alt={`Page ${index + 1} preview`} className="h-full w-full object-contain" />}
      </div>
      <figcaption className="space-y-2 p-2">
        <p className="truncate text-xs text-[var(--muted)]" title={item.file?.name}>
          Page {index + 1}: {item.file?.name}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move page ${index + 1} earlier`}
            className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--line)] text-[var(--ink)] disabled:opacity-50"
          >
            <ArrowUp size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={`Move page ${index + 1} later`}
            className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--line)] text-[var(--ink)] disabled:opacity-50"
          >
            <ArrowDown size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove page ${index + 1}`}
            className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--danger-line)] text-[var(--danger)] hover:bg-[var(--danger-wash)]"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

export default function WritingUploadPicker({
  value,
  onChange,
  error = "",
}: {
  value: WritingDraft;
  onChange: (value: WritingDraft) => void;
  error?: string;
}) {
  const documentInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const bookletInput = useRef<HTMLInputElement>(null);
  const [selectionError, setSelectionError] = useState("");
  const activeItems = value.format === "images" ? value.images : value.pages;

  const setFormat = (format: WritingUploadFormat) => {
    onChange({ ...value, format });
    setSelectionError("");
  };

  const addImages = (
    event: ChangeEvent<HTMLInputElement>,
    field: "images" | "pages"
  ) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;

    const validation = validateImages(files);
    const currentItems = value[field];
    if (validation) {
      setSelectionError(validation);
      return;
    }
    if (currentItems.length + files.length > MAX_IMAGES) {
      setSelectionError("You can add up to 6 pages.");
      return;
    }

    onChange({ ...value, [field]: [...currentItems, ...files.map(createDraft)] });
    setSelectionError("");
  };

  const updateItems = (field: "images" | "pages", items: PostMediaDraft[]) => {
    onChange({ ...value, [field]: items });
    setSelectionError("");
  };

  const allowedTextColors = value.design.background === "midnight"
    ? ["brand", "light"] as const
    : ["ink", "brand"] as const;

  return (
    <section className="space-y-4" aria-labelledby="writing-upload-heading">
      <div>
        <h2 id="writing-upload-heading" className="text-sm font-semibold text-[var(--ink)]">
          Choose Your Writing Format
        </h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Choose how you want to share your writing. You can switch formats without losing its draft.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Writing upload options">
        {formats.map(({ value: format, title, description, Icon }) => (
          <button
            key={format}
            type="button"
            aria-pressed={value.format === format}
            onClick={() => setFormat(format)}
            className={`flex min-h-28 items-start gap-3 rounded-xl border p-4 text-left transition-colors duration-150 motion-reduce:transition-none ${
              value.format === format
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

      <div className="space-y-1.5">
        <label htmlFor="writing-type" className="text-sm font-medium text-[var(--ink)]">
          Writing Type
        </label>
        <select
          id="writing-type"
          value={value.writingType}
          onChange={(event) => onChange({ ...value, writingType: event.target.value as WritingDraft["writingType"] })}
          className="w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-sm text-[var(--ink)]"
        >
          <option value="poetry">Poetry</option>
          <option value="story">Story</option>
          <option value="article">Article</option>
          <option value="lyrics">Lyrics</option>
          <option value="essay">Essay</option>
          <option value="other">Other</option>
        </select>
      </div>

      {!value.format ? (
        <p className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] px-4 py-6 text-sm text-[var(--muted)]">
          Select one of the five writing options to begin.
        </p>
      ) : value.format === "text" ? (
        <div className="space-y-2">
          <label htmlFor="writing-text" className="text-sm font-medium text-[var(--ink)]">Your writing</label>
          <textarea
            id="writing-text"
            value={value.textContent}
            onChange={(event) => onChange({ ...value, textContent: event.target.value })}
            rows={12}
            maxLength={20_000}
            placeholder="Start writing here..."
            className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-sm leading-7 text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30"
          />
          <p className="text-right text-xs text-[var(--muted)]" aria-live="polite">
            {value.textContent.length}/20,000
          </p>
        </div>
      ) : value.format === "document" ? (
        <div className="space-y-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] p-4">
          <input
            ref={documentInput}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            aria-label="Choose a PDF, DOC or DOCX document"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (!file) return;
              const validation = validateDocument(file);
              if (validation) {
                setSelectionError(validation);
                return;
              }
              onChange({ ...value, document: file });
              setSelectionError("");
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--muted)]">PDF, DOC or DOCX · up to 10 MB</p>
            <button
              type="button"
              onClick={() => documentInput.current?.click()}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--brand-action)] px-4 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)]"
            >
              <Upload size={15} aria-hidden="true" />
              {value.document ? "Replace document" : "Choose document"}
            </button>
          </div>
          {value.document && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
              <div className="flex min-w-0 items-center gap-2 text-sm text-[var(--ink)]">
                <FileText size={18} className="shrink-0 text-[var(--brand)]" aria-hidden="true" />
                <span className="truncate" title={value.document.name}>{value.document.name}</span>
                <span className="shrink-0 text-xs text-[var(--muted)]">
                  {(value.document.size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </div>
              <button
                type="button"
                aria-label="Remove selected document"
                onClick={() => onChange({ ...value, document: null })}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--danger-line)] text-[var(--danger)] hover:bg-[var(--danger-wash)]"
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      ) : value.format === "images" || value.format === "booklet" ? (
        <div className="space-y-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper-soft)] p-4">
          <input
            ref={value.format === "images" ? imageInput : bookletInput}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            aria-label={value.format === "booklet" ? "Choose ordered booklet pages" : "Choose writing images"}
            onChange={(event) => addImages(event, value.format === "images" ? "images" : "pages")}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--muted)]">
              {value.format === "booklet" ? "Add 2–6 page images, then arrange their reading order." : "Add 1–6 images of handwritten or scanned pages."}
            </p>
            <button
              type="button"
              disabled={activeItems.length >= MAX_IMAGES}
              onClick={() => (value.format === "booklet" ? bookletInput : imageInput).current?.click()}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--brand-action)] px-4 text-sm font-semibold text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Images size={15} aria-hidden="true" />
              Add images ({activeItems.length}/6)
            </button>
          </div>
          {activeItems.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {activeItems.map((item, index) => (
                <ImageDraftPreview
                  key={item.key}
                  item={item}
                  index={index}
                  total={activeItems.length}
                  onRemove={() => updateItems(
                    value.format === "images" ? "images" : "pages",
                    activeItems.filter((entry) => entry.key !== item.key)
                  )}
                  onMove={(direction) => {
                    const target = index + direction;
                    if (target < 0 || target >= activeItems.length) return;
                    const reordered = [...activeItems];
                    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
                    updateItems(value.format === "images" ? "images" : "pages", reordered);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium text-[var(--ink)]">
              Background
              <select
                value={value.design.background}
                onChange={(event) => {
                  const background = event.target.value as WritingDraft["design"]["background"];
                  onChange({
                    ...value,
                    design: {
                      ...value.design,
                      background,
                      textColor: background === "midnight" ? "light" : "ink",
                    },
                  });
                }}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-3 py-2.5 text-sm text-[var(--ink)]"
              >
                <option value="paper">Studio paper</option>
                <option value="lavender">Lavender</option>
                <option value="peach">Peach</option>
                <option value="midnight">Midnight</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-[var(--ink)]">
              Font style
              <select
                value={value.design.font}
                onChange={(event) => onChange({
                  ...value,
                  design: { ...value.design, font: event.target.value as WritingDraft["design"]["font"] },
                })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-3 py-2.5 text-sm text-[var(--ink)]"
              >
                <option value="serif">Editorial serif</option>
                <option value="sans">Modern sans</option>
                <option value="mono">Typewriter</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-[var(--ink)]">
              Text color
              <select
                value={value.design.textColor}
                onChange={(event) => onChange({
                  ...value,
                  design: { ...value.design, textColor: event.target.value as WritingDraft["design"]["textColor"] },
                })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-3 py-2.5 text-sm text-[var(--ink)]"
              >
                {allowedTextColors.map((color) => (
                  <option key={color} value={color}>
                    {color === "ink" ? "Studio ink" : color === "brand" ? "Brand accent" : "Light"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label htmlFor="designed-writing-text" className="block space-y-1.5 text-sm font-medium text-[var(--ink)]">
            Text for your design
            <textarea
              id="designed-writing-text"
              value={value.designedText}
              onChange={(event) => onChange({ ...value, designedText: event.target.value })}
              rows={5}
              maxLength={2_000}
              placeholder="A short passage, poem or quote..."
              className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-sm leading-6 text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
          </label>
          <div
            className="min-h-48 whitespace-pre-wrap break-words rounded-2xl p-6 text-center shadow-sm sm:p-10"
            style={{
              backgroundColor: backgroundColors[value.design.background],
              color: textColors[value.design.textColor],
              fontFamily: fontFamilies[value.design.font],
              fontSize: value.design.font === "serif" ? "1.25rem" : "1.05rem",
            }}
            aria-label="Designed text preview"
          >
            {value.designedText || "Your designed writing preview will appear here."}
          </div>
        </div>
      )}

      {(selectionError || error) && (
        <p className="text-sm text-[var(--danger)]" role="alert">{selectionError || error}</p>
      )}
    </section>
  );
}
