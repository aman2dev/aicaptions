import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getStylePreset,
  type CaptionCustomization,
  type CaptionSegment,
} from '@addcaptions/caption-types';
import { applyCasing, buildDisplayChunks } from '../utils/captions';

interface CaptionOverlayProps {
  segments: CaptionSegment[];
  currentTime: number;
  customization: CaptionCustomization;
  onChangePositionY: (posY: number) => void;
}

export function CaptionOverlay({
  segments,
  currentTime,
  customization,
  onChangePositionY,
}: CaptionOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(480);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      setContainerHeight(el.clientHeight || 480);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chunks = useMemo(
    () => buildDisplayChunks(segments, customization.wordsPerLine),
    [segments, customization.wordsPerLine]
  );

  const activeChunk = useMemo(() => {
    for (const chunk of chunks) {
      if (currentTime >= chunk.start && currentTime <= chunk.end) {
        return chunk;
      }
    }
    return null;
  }, [chunks, currentTime]);

  const preset = getStylePreset(customization.styleId);
  const scale = containerHeight / 1080;
  const fontSizePx = Math.max(13, Math.round(customization.fontSize * scale));
  const cornerRadiusPx = Math.max(0, Math.round(customization.cornerRadius * scale));
  const outlinePx = Math.max(0, customization.outlineWidth * scale);
  const padX = Math.round(preset.pillPaddingX * scale);
  const padY = Math.round(preset.pillPaddingY * scale);

  const hasBg =
    customization.backgroundColor &&
    customization.backgroundColor !== 'transparent';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((e.clientY - rect.top) / rect.height) * 100;
    onChangePositionY(Math.round(Math.max(10, Math.min(92, pct))));
  };

  const justifyClass =
    customization.alignment === 'left'
      ? 'items-start text-left'
      : customization.alignment === 'right'
        ? 'items-end text-right'
        : 'items-center text-center';

  const containerTransform =
    preset.skewDeg !== 0 || preset.rotateDeg !== 0
      ? `skewX(${preset.skewDeg}deg) rotate(${preset.rotateDeg}deg)`
      : undefined;

  const isContainerBox =
    preset.id === 'basic' ||
    preset.id === 'loud' ||
    preset.id === 'modern' ||
    preset.id === 'ribbon' ||
    preset.id === 'slant' ||
    preset.id === 'stripe' ||
    ((preset.id === 'standard' || preset.id === 'bright') && hasBg);

  const strokeColor =
    preset.id === 'outline' && hasBg
      ? customization.backgroundColor
      : preset.id === 'blast' && hasBg
        ? customization.backgroundColor
        : '#000000';

  const textStrokeStyle =
    outlinePx > 0 && !['basic', 'ribbon', 'stripe'].includes(preset.id)
      ? {
          WebkitTextStroke: `${outlinePx.toFixed(1)}px ${strokeColor}`,
          paintOrder: 'stroke fill' as const,
        }
      : {};

  const shadowStyle =
    preset.id === 'bright'
      ? `0 0 ${Math.round(14 * scale)}px ${customization.primaryColor}, 0 2px 6px rgba(0,0,0,0.5)`
      : customization.shadowEnabled && !['outline', 'stripe'].includes(preset.id)
        ? '0 2px 6px rgba(0,0,0,0.65)'
        : undefined;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {activeChunk && (
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            setDragging(true);
          }}
          style={{
            top: `${customization.positionY}%`,
            transform: 'translateY(-50%)',
          }}
          className={`pointer-events-auto absolute left-0 right-0 flex flex-col px-4 cursor-ns-resize ${justifyClass}`}
          title="Drag vertically to reposition captions"
        >
          <div
            style={{
              backgroundColor:
                preset.id === 'stripe'
                  ? hasBg
                    ? customization.backgroundColor
                    : '#2563EB'
                  : isContainerBox && hasBg
                    ? customization.backgroundColor
                    : 'transparent',
              borderRadius: preset.fullWidthStripe ? 0 : `${cornerRadiusPx}px`,
              padding: isContainerBox ? `${padY}px ${padX}px` : undefined,
              width: preset.fullWidthStripe ? '100%' : 'auto',
              maxWidth: preset.fullWidthStripe ? '100%' : '90%',
              transform: containerTransform,
              fontFamily: `'${customization.fontFamily}', sans-serif`,
              fontSize: `${fontSizePx}px`,
              letterSpacing: `${customization.letterSpacing}px`,
              lineHeight: 1.24,
            }}
            className="inline-flex flex-wrap items-center justify-center gap-x-[0.28em] gap-y-1 font-extrabold transition-transform duration-75"
          >
            {activeChunk.words.map((word) => {
              const isActive =
                currentTime >= word.start && currentTime <= word.end;
              const displayWord = applyCasing(word.text, customization.casing);

              let wordColor = customization.primaryColor;
              const accentActive =
                customization.accentColor &&
                customization.accentColor !== 'transparent';

              if (preset.id === 'rapid') {
                wordColor = isActive
                  ? customization.primaryColor
                  : accentActive
                    ? customization.accentColor
                    : customization.primaryColor;
              } else if (
                isActive &&
                accentActive &&
                preset.id !== 'blocks'
              ) {
                wordColor = customization.accentColor;
              }

              const animClass =
                isActive && preset.animation === 'blast-bounce'
                  ? 'animate-blast-bounce'
                  : isActive &&
                      (preset.animation === 'rapid-word' ||
                        preset.animation === 'word-pop')
                    ? 'animate-word-pop'
                    : '';

              const blockBg =
                preset.id === 'blocks'
                  ? isActive
                    ? accentActive
                      ? customization.accentColor
                      : '#06B6D4'
                    : hasBg
                      ? customization.backgroundColor
                      : 'rgba(15, 23, 42, 0.72)'
                  : undefined;

              return (
                <span
                  key={word.id}
                  style={{
                    color: wordColor,
                    backgroundColor: blockBg,
                    borderRadius:
                      preset.id === 'blocks' ? `${cornerRadiusPx}px` : undefined,
                    padding:
                      preset.id === 'blocks'
                        ? `${Math.max(2, Math.round(3 * scale))}px ${Math.max(6, Math.round(10 * scale))}px`
                        : undefined,
                    textShadow: shadowStyle,
                    ...textStrokeStyle,
                  }}
                  className={`inline-block transition-colors duration-75 ${animClass}`}
                >
                  {displayWord}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

