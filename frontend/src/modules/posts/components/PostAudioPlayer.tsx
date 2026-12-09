import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

interface PostAudioPlayerProps {
  src: string;
  fileName?: string;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function getFileName(src: string): string {
  const lastPathPart = src.split(/[/?#]/).filter(Boolean).pop() ?? "Audio track";
  try {
    return decodeURIComponent(lastPathPart);
  } catch {
    return lastPathPart;
  }
}

export default function PostAudioPlayer({ src, fileName }: PostAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackError, setPlaybackError] = useState("");

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPlaybackError("");
  }, [src]);

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      if (audio.ended) audio.currentTime = 0;
      void audio.play().catch(() => {
        setPlaybackError("This audio file couldn't be played.");
      });
    } else {
      audio.pause();
    }
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--paper-soft)] p-4">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        className="sr-only"
        aria-hidden="true"
        onLoadedMetadata={(event) => {
          const loadedDuration = event.currentTarget.duration;
          setDuration(Number.isFinite(loadedDuration) ? loadedDuration : 0);
        }}
        onDurationChange={(event) => {
          const loadedDuration = event.currentTarget.duration;
          setDuration(Number.isFinite(loadedDuration) ? loadedDuration : 0);
        }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => {
          setPlaybackError("");
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setPlaybackError("This audio file couldn't be loaded.");
        }}
      />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlayback}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--brand-action)] text-[var(--brand-action-text)] transition-opacity hover:bg-[var(--brand-action-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:ring-offset-2 focus:ring-offset-[var(--paper)]"
          aria-label={isPlaying ? "Pause audio" : "Play audio"}
        >
          {isPlaying ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[var(--ink)]" title={fileName || getFileName(src)}>
            {fileName || getFileName(src)}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="w-10 text-right text-xs tabular-nums text-[var(--muted)]">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(duration, 1)}
              step={0.1}
              value={Math.min(currentTime, duration)}
              onChange={(event) => seek(Number(event.currentTarget.value))}
              disabled={!duration}
              aria-label="Audio playback progress"
              className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--brand)] disabled:cursor-not-allowed"
            />
            <span className="w-10 text-xs tabular-nums text-[var(--muted)]">
              {formatTime(duration)}
            </span>
          </div>
        </div>
      </div>
      {playbackError && (
        <p className="mt-2 text-xs text-[var(--danger)]" role="status">
          {playbackError}
        </p>
      )}
    </div>
  );
}
