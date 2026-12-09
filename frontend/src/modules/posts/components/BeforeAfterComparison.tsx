import { useState } from "react";

interface BeforeAfterComparisonProps {
  beforeUrl?: string;
  afterUrl?: string;
  title?: string;
  className?: string;
}

export default function BeforeAfterComparison({
  beforeUrl,
  afterUrl,
  title = "Before and after image comparison",
  className = "",
}: BeforeAfterComparisonProps) {
  const [position, setPosition] = useState(50);

  return (
    <div
      className={`relative isolate aspect-[4/3] w-full overflow-hidden rounded-xl bg-[var(--paper-soft)] ${className}`}
      onClick={(event) => event.stopPropagation()}
    >
      {beforeUrl ? (
        <img
          src={beforeUrl}
          alt={`Before: ${title}`}
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-sm text-[var(--muted)]">
          Select the Before image
        </div>
      )}

      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 0 0 ${position}%)` }}
        aria-hidden="true"
      >
        {afterUrl ? (
          <img
            src={afterUrl}
            alt=""
            className="h-full w-full object-contain"
            draggable={false}
          />
        ) : (
          <div className="grid h-full place-items-center bg-[var(--surface)] text-sm text-[var(--muted)]">
            Select the After image
          </div>
        )}
      </div>

      <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">
        Before
      </span>
      <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">
        After
      </span>

      <div
        className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.65)]"
        style={{ left: `${position}%` }}
      >
        <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-[var(--brand-action)] text-lg font-bold text-[var(--brand-action-text)] shadow-lg">
          ↔
        </span>
      </div>

      <input
        type="range"
        min="0"
        max="100"
        value={position}
        onChange={(event) => setPosition(Number(event.currentTarget.value))}
        onClick={(event) => event.stopPropagation()}
        aria-label="Drag to compare Before and After images"
        aria-valuetext={`${position}% reveal`}
        className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0 touch-none"
      />
    </div>
  );
}
