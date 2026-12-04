import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  Ban,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  ListVideo,
  SlidersHorizontal,
} from 'lucide-react';
import {
  FONT_OPTIONS,
  type CaptionAlignment,
  type CaptionCasing,
  type CaptionCustomization,
  type CaptionFontFamily,
  type CaptionSegment,
  type CaptionStyleId,
} from '@addcaptions/caption-types';
import { StyleGrid } from './StyleGrid';
import { formatTimeShort } from '../utils/captions';

interface CustomizerPanelProps {
  segments: CaptionSegment[];
  activeSegment: CaptionSegment | null;
  customization: CaptionCustomization;
  exportStatus: {
    active: boolean;
    progress: number;
    message: string;
    error?: string | null;
  };
  onEditSegmentText: (segmentId: string, text: string) => void;
  onSeekTo: (time: number) => void;
  onSelectStyle: (styleId: CaptionStyleId) => void;
  onUpdateCustomization: (patch: Partial<CaptionCustomization>) => void;
  onDownloadVideo: () => void;
  onDownloadSubtitle: (fmt: 'srt' | 'vtt') => void;
}

export function CustomizerPanel({
  segments,
  activeSegment,
  customization,
  exportStatus,
  onEditSegmentText,
  onSeekTo,
  onSelectStyle,
  onUpdateCustomization,
  onDownloadVideo,
  onDownloadSubtitle,
}: CustomizerPanelProps) {
  const [showAllSegments, setShowAllSegments] = useState(false);
  const [showExtra, setShowExtra] = useState(true);

  const displayedSegment = activeSegment ?? segments[0] ?? null;

  const swapColors = () => {
    const nextPrimary =
      customization.accentColor === 'transparent'
        ? '#FFFFFF'
        : customization.accentColor;
    onUpdateCustomization({
      customizeColors: true,
      primaryColor: nextPrimary,
      accentColor: customization.primaryColor,
    });
  };

  return (
    <aside className="flex flex-col">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-bold text-zinc-900 tracking-tight">
          Caption video
        </h1>
        <button
          type="button"
          onClick={() => setShowAllSegments((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
        >
          <ListVideo className="h-3.5 w-3.5" />
          {showAllSegments ? 'Current line' : `All (${segments.length})`}
        </button>
      </div>

      <hr className="my-3.5 border-zinc-200" />

      {/* Edit Caption Text (matching Screenshot 2) */}
      <div>
        <label className="block text-xs font-medium text-zinc-600 mb-1.5">
          Edit caption text
        </label>

        {!showAllSegments ? (
          displayedSegment ? (
            <textarea
              rows={2}
              value={displayedSegment.text}
              onChange={(e) =>
                onEditSegmentText(displayedSegment.id, e.target.value)
              }
              placeholder="Caption text..."
              className="w-full resize-none rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          ) : (
            <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-3 text-xs text-zinc-500">
              No speech segments detected in this video.
            </div>
          )
        ) : (
          <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
            {segments.map((seg) => {
              const isCur = activeSegment?.id === seg.id;
              return (
                <div
                  key={seg.id}
                  className={`rounded-lg border p-2 transition ${
                    isCur
                      ? 'border-blue-500 bg-blue-50/40'
                      : 'border-zinc-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSeekTo(seg.start + 0.02)}
                    className="mb-1 text-[10px] font-bold text-blue-600 hover:underline cursor-pointer tabular-nums"
                  >
                    {formatTimeShort(seg.start)} → {formatTimeShort(seg.end)}
                  </button>
                  <input
                    type="text"
                    value={seg.text}
                    onChange={(e) => onEditSegmentText(seg.id, e.target.value)}
                    className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 outline-none focus:border-blue-500"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Choose a style (12 Adobe presets 6x2 grid) */}
      <div className="mt-5">
        <label className="block text-xs font-medium text-zinc-600 mb-2">
          Choose a style
        </label>
        <StyleGrid
          selectedId={customization.styleId}
          onSelect={onSelectStyle}
        />
      </div>

      {/* Customize colors (matching Adobe Express toggle + 3 swatches) */}
      <div className="mt-5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={customization.customizeColors}
            onClick={() =>
              onUpdateCustomization({
                customizeColors: !customization.customizeColors,
              })
            }
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              customization.customizeColors ? 'bg-zinc-900' : 'bg-zinc-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                customization.customizeColors ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="text-xs font-semibold text-zinc-800">
            Customize colors
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2.5">
          {/* Primary Text Color */}
          <label
            className="relative h-8 w-8 rounded-lg border border-zinc-300 shadow-sm cursor-pointer overflow-hidden"
            style={{ backgroundColor: customization.primaryColor }}
            title="Primary text color"
          >
            <input
              type="color"
              value={customization.primaryColor}
              onChange={(e) =>
                onUpdateCustomization({
                  customizeColors: true,
                  primaryColor: e.target.value,
                })
              }
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>

          {/* Swap Text & Highlight Colors */}
          <button
            type="button"
            onClick={swapColors}
            className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
            title="Swap text and highlight colors"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>

          {/* Accent / Active Word Color */}
          <div className="flex items-center gap-1">
            <label
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 shadow-sm cursor-pointer overflow-hidden bg-white"
              style={{
                backgroundColor:
                  customization.accentColor === 'transparent'
                    ? '#FFFFFF'
                    : customization.accentColor,
              }}
              title="Active word / highlight color"
            >
              {customization.accentColor === 'transparent' && (
                <Ban className="h-4 w-4 text-zinc-700" />
              )}
              <input
                type="color"
                value={
                  customization.accentColor === 'transparent'
                    ? '#FACC15'
                    : customization.accentColor
                }
                onChange={(e) =>
                  onUpdateCustomization({
                    customizeColors: true,
                    accentColor: e.target.value,
                  })
                }
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
            {customization.accentColor !== 'transparent' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomization({
                    customizeColors: true,
                    accentColor: 'transparent',
                  })
                }
                className="text-[10px] text-zinc-400 hover:text-zinc-700 cursor-pointer"
                title="Disable highlight color"
              >
                ×
              </button>
            )}
          </div>

          {/* Background / Outline Color */}
          <div className="flex items-center gap-1 ml-1">
            <label
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 shadow-sm cursor-pointer overflow-hidden"
              style={{
                backgroundColor:
                  customization.backgroundColor === 'transparent'
                    ? '#18181B'
                    : customization.backgroundColor,
              }}
              title="Background / Outline color"
            >
              {customization.backgroundColor === 'transparent' && (
                <Ban className="h-4 w-4 text-zinc-300" />
              )}
              <input
                type="color"
                value={
                  customization.backgroundColor === 'transparent'
                    ? '#000000'
                    : customization.backgroundColor
                }
                onChange={(e) =>
                  onUpdateCustomization({
                    customizeColors: true,
                    backgroundColor: e.target.value,
                  })
                }
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
            {customization.backgroundColor !== 'transparent' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomization({
                    customizeColors: true,
                    backgroundColor: 'transparent',
                  })
                }
                className="text-[10px] text-zinc-400 hover:text-zinc-700 cursor-pointer"
                title="Clear background color"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Extra Customizations Section */}
      <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50/70">
        <button
          type="button"
          onClick={() => setShowExtra((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-zinc-800 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
            Extra customization
          </span>
          {showExtra ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          )}
        </button>

        {showExtra && (
          <div className="border-t border-zinc-200 px-3.5 py-3 space-y-3">
            {/* Font & Casing */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                  Font family
                </label>
                <select
                  value={customization.fontFamily}
                  onChange={(e) =>
                    onUpdateCustomization({
                      fontFamily: e.target.value as CaptionFontFamily,
                    })
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-blue-500"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                  Text casing
                </label>
                <select
                  value={customization.casing}
                  onChange={(e) =>
                    onUpdateCustomization({
                      casing: e.target.value as CaptionCasing,
                    })
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-blue-500"
                >
                  <option value="original">Original</option>
                  <option value="uppercase">UPPERCASE</option>
                  <option value="lowercase">lowercase</option>
                  <option value="title">Title Case</option>
                </select>
              </div>
            </div>

            {/* Sliders: Font Size & Vertical Position */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] font-medium text-zinc-600 mb-1">
                  <span>Size</span>
                  <span className="tabular-nums">{customization.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={26}
                  max={76}
                  value={customization.fontSize}
                  onChange={(e) =>
                    onUpdateCustomization({ fontSize: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-medium text-zinc-600 mb-1">
                  <span>Position Y</span>
                  <span className="tabular-nums">{customization.positionY}%</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={90}
                  value={customization.positionY}
                  onChange={(e) =>
                    onUpdateCustomization({ positionY: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Words per line & Alignment */}
            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <div className="flex justify-between text-[11px] font-medium text-zinc-600 mb-1">
                  <span>Words / line</span>
                  <span className="tabular-nums">{customization.wordsPerLine}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={7}
                  value={customization.wordsPerLine}
                  onChange={(e) =>
                    onUpdateCustomization({
                      wordsPerLine: Number(e.target.value),
                    })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                  Align
                </label>
                <div className="grid grid-cols-3 rounded-lg border border-zinc-200 bg-white p-0.5">
                  {(
                    [
                      ['left', AlignLeft],
                      ['center', AlignCenter],
                      ['right', AlignRight],
                    ] as [CaptionAlignment, typeof AlignLeft][]
                  ).map(([val, Icon]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUpdateCustomization({ alignment: val })}
                      className={`flex items-center justify-center rounded-md py-1 cursor-pointer ${
                        customization.alignment === val
                          ? 'bg-zinc-900 text-white'
                          : 'text-zinc-600 hover:bg-zinc-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Outline, Corner Radius & Shadow */}
            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <div className="flex justify-between text-[11px] font-medium text-zinc-600 mb-1">
                  <span>Outline</span>
                  <span className="tabular-nums">{customization.outlineWidth}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={8}
                  value={customization.outlineWidth}
                  onChange={(e) =>
                    onUpdateCustomization({
                      outlineWidth: Number(e.target.value),
                    })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-medium text-zinc-600 mb-1">
                  <span>Corner radius</span>
                  <span className="tabular-nums">{customization.cornerRadius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={customization.cornerRadius}
                  onChange={(e) =>
                    onUpdateCustomization({
                      cornerRadius: Number(e.target.value),
                    })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={customization.shadowEnabled}
                onChange={(e) =>
                  onUpdateCustomization({ shadowEnabled: e.target.checked })
                }
                className="rounded border-zinc-300 accent-blue-600"
              />
              Drop shadow
            </label>
          </div>
        )}
      </div>

      {/* Export / Download Actions (matching Screenshot 2 pills) */}
      <div className="mt-5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exportStatus.active}
            onClick={onDownloadVideo}
            className="inline-flex items-center gap-2 rounded-full bg-[#3B63FB] hover:bg-blue-700 disabled:opacity-60 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exportStatus.active ? 'Rendering MP4...' : 'Download'}
          </button>

          <button
            type="button"
            onClick={() => onDownloadSubtitle('srt')}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white hover:bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-800 transition cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            Export .SRT
          </button>

          <button
            type="button"
            onClick={() => onDownloadSubtitle('vtt')}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white hover:bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-800 transition cursor-pointer"
          >
            .VTT
          </button>
        </div>

        {exportStatus.active && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3">
            <div className="flex justify-between text-[11px] font-semibold text-blue-900 mb-1">
              <span>{exportStatus.message}</span>
              <span className="tabular-nums">{exportStatus.progress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-200">
              <div
                className="h-full rounded-full bg-[#3B63FB] transition-all duration-300"
                style={{ width: `${Math.max(5, exportStatus.progress)}%` }}
              />
            </div>
          </div>
        )}

        {exportStatus.error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {exportStatus.error}
          </div>
        )}
      </div>
    </aside>
  );
}

