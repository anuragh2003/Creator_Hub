import { useEffect, useRef, useState } from "react";
import { FileAudio, Film, ImagePlus, Trash2, Upload } from "lucide-react";
import type { DragEvent } from "react";

const ACCEPTED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/aac",
  "audio/flac",
  "audio/webm",
];
const MAX_MEDIA_SIZE = 10 * 1024 * 1024;
const ACCEPT_ATTRIBUTE = ACCEPTED_MEDIA_TYPES.join(",");

interface PostMediaPickerProps {
  file: File | null;
  error: string;
  onChange: (file: File) => void;
  onRemove: () => void;
}

export default function PostMediaPicker({
  file,
  error,
  onChange,
  onRemove,
}: PostMediaPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const isVideo = file?.type.startsWith("video/") ?? false;
  const isAudio = file?.type.startsWith("audio/") ?? false;

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const chooseFile = (candidate?: File) => {
    if (!candidate) return;
    if (!ACCEPTED_MEDIA_TYPES.includes(candidate.type)) {
      setSelectionError("Choose a supported image, MP4/WebM video, or audio file.");
      return;
    }
    if (candidate.size > MAX_MEDIA_SIZE) {
      setSelectionError("Media must be 10 MB or smaller.");
      return;
    }
    setSelectionError("");
    onChange(candidate);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    chooseFile(event.dataTransfer.files[0]);
  };

  const displayedError = error || selectionError;

  return (
    <section className="space-y-2">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h2 className="text-sm font-semibold text-[var(--ink)]">Post media</h2>
        <span className="text-xs text-[var(--muted)]">One image, video or audio file · up to 10 MB</span>
      </div>

      <div
        className={`rounded-2xl border-2 border-dashed p-4 transition-colors sm:p-5 ${
          displayedError
            ? "border-[var(--danger)] bg-[var(--danger-wash)]"
            : "border-[var(--line)] bg-[var(--paper-soft)] hover:border-[var(--brand)]"
        }`}
        style={displayedError
          ? undefined
          : { backgroundColor: "var(--paper-soft)", borderColor: "var(--line)" }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        {file && previewUrl ? (
          <div className="space-y-4">
            {isAudio ? (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--field)] p-4">
                <audio
                  src={previewUrl}
                  controls
                  preload="metadata"
                  className="w-full"
                  aria-label={`Preview of ${file.name}`}
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl bg-black">
                {isVideo ? (
                  <video
                    src={previewUrl}
                    controls
                    className="max-h-[420px] w-full object-contain"
                    aria-label={`Preview of ${file.name}`}
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={`Preview of ${file.name}`}
                    className="max-h-[420px] w-full object-contain"
                  />
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2 text-sm text-[var(--ink)]">
                {isAudio ? (
                  <FileAudio size={17} aria-hidden="true" />
                ) : isVideo ? (
                  <Film size={17} aria-hidden="true" />
                ) : (
                  <ImagePlus size={17} aria-hidden="true" />
                )}
                <span className="truncate">{file.name}</span>
                <span className="shrink-0 text-xs text-[var(--muted)]">
                  {(file.size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--brand-wash)]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} aria-hidden="true" />
                  Replace
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--danger-line)] px-3 py-2 text-xs font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger-wash)]"
                  onClick={() => {
                    setSelectionError("");
                    onRemove();
                  }}
                  aria-label="Remove selected artwork"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-56 flex-col items-center justify-center px-4 py-8 text-center">
            <span
              className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[var(--brand-wash)] text-[var(--brand)]"
              style={{ backgroundColor: "var(--brand-wash)", color: "var(--brand)" }}
            >
              <ImagePlus size={25} aria-hidden="true" />
            </span>
            <p className="font-semibold text-[var(--ink)]">Drop your artwork here</p>
            <p className="mt-1 text-sm text-[var(--muted)]">Images, videos and audio are welcome.</p>
            <button
              type="button"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--brand-action)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-action-text)] transition-colors hover:bg-[var(--brand-action-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:ring-offset-2 focus:ring-offset-[var(--paper)]"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} aria-hidden="true" />
              Browse files
            </button>
            <p className="mt-3 text-xs text-[var(--muted)]">JPEG, PNG, WebP, GIF, MP4/WebM or audio</p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          className="sr-only"
          aria-label="Choose an image, video or audio file for your post"
          onChange={(event) => {
            chooseFile(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </div>

      {displayedError && (
        <p className="text-xs text-[var(--danger)]" role="alert">
          {displayedError}
        </p>
      )}
    </section>
  );
}
