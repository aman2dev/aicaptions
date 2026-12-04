import { useRef, useState } from 'react';
import { Pause, Play, Scissors } from 'lucide-react';
import { formatTimeShort } from '../utils/captions';

interface FilmstripTimelineProps {
  thumbnails: string[];
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  trimStart: number;
  trimEnd: number;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onChangeTrim: (start: number, end: number) => void;
}

export function FilmstripTimeline({
  thumbnails,
  duration,
  currentTime,
  isPlaying,
  trimStart,
  trimEnd,
  onTogglePlay,
  onSeek,
  onChangeTrim,
}: FilmstripTimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragMode, setDragMode] = useState<'scrub' | 'trimStart' | 'trimEnd' | null>(null);

  const safeDuration = Math.max(duration, 0.1);
  const playheadPct = Math.max(0, Math.min(100, (currentTime / safeDuration) * 100));
  const startPct = Math.max(0, Math.min(100, (trimStart / safeDuration) * 100));
  const endPct = Math.max(startPct + 2, Math.min(100, (trimEnd / safeDuration) * 100));

  const timeFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * safeDuration;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMode) return;
    const t = timeFromClientX(e.clientX);
    if (dragMode === 'scrub') {
      onSeek(t);
    } else if (dragMode === 'trimStart') {
      onChangeTrim(Math.min(t, trimEnd - 0.5), trimEnd);
    } else if (dragMode === 'trimEnd') {
      onChangeTrim(trimStart, Math.max(t, trimStart + 0.5));
    }
  };

  return (
    <div className="mt-3 flex items-center gap-3">
      <button
        type="button"
        onClick={onTogglePlay}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 transition cursor-pointer shadow-sm"
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
      </button>

      {/* Filmstrip Scrubber Bar (matching Adobe Express black timeline) */}
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          setDragMode('scrub');
          onSeek(timeFromClientX(e.clientX));
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragMode(null)}
        onPointerLeave={() => setDragMode(null)}
        className="relative flex-1 h-12 rounded-xl bg-zinc-950 overflow-hidden border-2 border-zinc-900 select-none cursor-pointer shadow-inner"
      >
        {/* Thumbnail Strip */}
        <div className="absolute inset-0 flex">
          {thumbnails.length > 0 ? (
            thumbnails.map((src, i) => (
              <img
                key={`${src}-${i}`}
                src={src}
                alt=""
                draggable={false}
                className="h-full flex-1 object-cover opacity-80"
              />
            ))
          ) : (
            <div className="h-full w-full bg-zinc-800" />
          )}
        </div>

        {/* Dimmed areas outside trim range */}
        {startPct > 0 && (
          <div
            style={{ width: `${startPct}%` }}
            className="absolute inset-y-0 left-0 bg-black/65 pointer-events-none"
          />
        )}
        {endPct < 100 && (
          <div
            style={{ width: `${100 - endPct}%` }}
            className="absolute inset-y-0 right-0 bg-black/65 pointer-events-none"
          />
        )}

        {/* Active Trim Bracket Highlight */}
        <div
          style={{ left: `${startPct}%`, width: `${endPct - startPct}%` }}
          className="absolute inset-y-0 border-y-2 border-white/80 pointer-events-none"
        />

        {/* Left Trim Handle */}
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            setDragMode('trimStart');
          }}
          style={{ left: `${startPct}%` }}
          className="absolute inset-y-0 w-3.5 -translate-x-1/2 bg-zinc-900/95 border-x border-white/70 flex items-center justify-center cursor-ew-resize z-10 hover:bg-blue-600"
          title="Drag to trim start"
        >
          <span className="h-4 w-0.5 bg-white/90 rounded-full mr-[1px]" />
          <span className="h-4 w-0.5 bg-white/90 rounded-full" />
        </div>

        {/* Right Trim Handle */}
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            setDragMode('trimEnd');
          }}
          style={{ left: `${endPct}%` }}
          className="absolute inset-y-0 w-3.5 -translate-x-1/2 bg-zinc-900/95 border-x border-white/70 flex items-center justify-center cursor-ew-resize z-10 hover:bg-blue-600"
          title="Drag to trim end"
        >
          <span className="h-4 w-0.5 bg-white/90 rounded-full mr-[1px]" />
          <span className="h-4 w-0.5 bg-white/90 rounded-full" />
        </div>

        {/* Playhead Needle */}
        <div
          style={{ left: `${playheadPct}%` }}
          className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.9)] z-20 pointer-events-none"
        >
          <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-white shadow" />
        </div>

        {/* Duration Badge */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white pointer-events-none">
          {formatTimeShort(currentTime)} / {formatTimeShort(duration)}
        </div>
      </div>

      {(trimStart > 0.1 || trimEnd < duration - 0.1) && (
        <button
          type="button"
          onClick={() => onChangeTrim(0, duration)}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-2 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 cursor-pointer"
          title="Reset trim"
        >
          <Scissors className="h-3.5 w-3.5" />
          Reset
        </button>
      )}
    </div>
  );
}

