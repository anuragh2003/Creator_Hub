import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PostImageCarouselProps {
  images: string[];
  title: string;
  compact?: boolean;
}

export default function PostImageCarousel({
  images,
  title,
  compact = false,
}: PostImageCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const clickResetTimer = useRef<number | null>(null);
  const imageKey = images.join("\u0000");

  useEffect(() => {
    setActiveIndex(0);
  }, [imageKey]);

  useEffect(
    () => () => {
      if (clickResetTimer.current !== null) window.clearTimeout(clickResetTimer.current);
    },
    []
  );

  if (!images.length) return null;

  const move = (direction: -1 | 1) => {
    setActiveIndex((current) => (current + direction + images.length) % images.length);
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const difference = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(difference) < 40) return;
    suppressClick.current = true;
    if (clickResetTimer.current !== null) window.clearTimeout(clickResetTimer.current);
    clickResetTimer.current = window.setTimeout(() => {
      suppressClick.current = false;
      clickResetTimer.current = null;
    }, 500);
    move(difference < 0 ? 1 : -1);
  };

  return (
    <div
      className={`relative w-full ${compact ? "h-full" : ""}`}
      onClickCapture={(event) => {
        if (!suppressClick.current) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick.current = false;
        if (clickResetTimer.current !== null) {
          window.clearTimeout(clickResetTimer.current);
          clickResetTimer.current = null;
        }
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0].clientX;
      }}
      onTouchEnd={handleTouchEnd}
    >
      <div className={`relative w-full overflow-hidden bg-[var(--paper-soft)] ${compact ? "h-full" : "aspect-[4/3] rounded-xl"}`}>
        <img
          key={images[activeIndex]}
          src={images[activeIndex]}
          alt={`${title} image ${activeIndex + 1} of ${images.length}`}
          className="h-full w-full object-contain"
          draggable={false}
        />
        {compact && (
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                move(-1);
              }}
              aria-label="Previous image"
              className="grid h-10 w-10 place-items-center rounded-full bg-black/65 text-white focus:outline-none focus:ring-2 focus:ring-white"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <span className="rounded-full bg-black/65 px-3 py-1 text-xs font-semibold tabular-nums text-white">
              {activeIndex + 1}/{images.length}
            </span>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                move(1);
              }}
              aria-label="Next image"
              className="grid h-10 w-10 place-items-center rounded-full bg-black/65 text-white focus:outline-none focus:ring-2 focus:ring-white"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {!compact && (
      <div className="flex items-center justify-between gap-2 px-1 pt-2">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            move(-1);
          }}
          aria-label="Previous image"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:bg-[var(--brand-wash)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
          <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--muted)]">
            {activeIndex + 1}/{images.length}
          </span>
          <div className="flex min-w-0 flex-wrap justify-center gap-1.5" aria-label="Choose image">
            {images.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveIndex(index);
                }}
                aria-label={`Show image ${index + 1}`}
                aria-pressed={activeIndex === index}
                className={`h-3 w-3 rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:ring-offset-2 focus:ring-offset-[var(--paper)] ${
                  activeIndex === index ? "bg-[var(--brand)]" : "bg-[var(--line)]"
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            move(1);
          }}
          aria-label="Next image"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:bg-[var(--brand-wash)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      )}
    </div>
  );
}
