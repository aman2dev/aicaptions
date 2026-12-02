import type { CaptionCasing, CaptionSegment, CaptionWord } from '@addcaptions/caption-types';

export interface DisplayChunk {
  id: string;
  segmentId: string;
  start: number;
  end: number;
  words: CaptionWord[];
}

export function applyCasing(text: string, casing: CaptionCasing): string {
  if (casing === 'uppercase') return text.toUpperCase();
  if (casing === 'lowercase') return text.toLowerCase();
  if (casing === 'title') {
    return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return text;
}

export function buildDisplayChunks(
  segments: CaptionSegment[],
  wordsPerLine: number
): DisplayChunk[] {
  const step = Math.max(1, Math.min(10, Math.round(wordsPerLine)));
  const chunks: DisplayChunk[] = [];

  for (const seg of segments) {
    const words = seg.words ?? [];
    if (words.length === 0) {
      if (seg.text.trim()) {
        chunks.push({
          id: `${seg.id}-0`,
          segmentId: seg.id,
          start: seg.start,
          end: seg.end,
          words: [
            {
              id: `${seg.id}-w0`,
              text: seg.text.trim(),
              start: seg.start,
              end: seg.end,
            },
          ],
        });
      }
      continue;
    }

    for (let i = 0; i < words.length; i += step) {
      const slice = words.slice(i, i + step);
      if (slice.length === 0) continue;
      chunks.push({
        id: `${seg.id}-c${i}`,
        segmentId: seg.id,
        start: slice[0].start,
        end: slice[slice.length - 1].end,
        words: slice,
      });
    }
  }

  return chunks;
}

export function findActiveSegment(
  segments: CaptionSegment[],
  currentTime: number
): CaptionSegment | null {
  for (const seg of segments) {
    if (currentTime >= seg.start - 0.05 && currentTime <= seg.end + 0.05) {
      return seg;
    }
  }
  return null;
}

export function updateSegmentTextPreservingTiming(
  segment: CaptionSegment,
  newText: string
): CaptionSegment {
  const tokens = newText.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return {
      ...segment,
      text: '',
      words: [],
    };
  }

  const oldWords = segment.words ?? [];
  // If word count matches, preserve exact per-word timestamps!
  if (oldWords.length === tokens.length) {
    return {
      ...segment,
      text: tokens.join(' '),
      words: oldWords.map((w, idx) => ({
        ...w,
        text: tokens[idx],
      })),
    };
  }

  // Otherwise redistribute timestamps evenly over the segment's span
  const span = Math.max(0.25, segment.end - segment.start);
  const step = span / tokens.length;
  const words: CaptionWord[] = tokens.map((tok, idx) => ({
    id: `${segment.id}-w${idx}`,
    text: tok,
    start: Number((segment.start + idx * step).toFixed(3)),
    end: Number((segment.start + (idx + 1) * step).toFixed(3)),
  }));

  return {
    ...segment,
    text: tokens.join(' '),
    words,
  };
}

export function formatTimeShort(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

