import { STYLE_PRESETS, type CaptionStyleId, type StylePreset } from '@addcaptions/caption-types';

interface StyleGridProps {
  selectedId: CaptionStyleId;
  onSelect: (id: CaptionStyleId) => void;
}

function renderPresetThumbnail(preset: StylePreset) {
  switch (preset.id) {
    case 'standard':
      return (
        <span
          className="text-lg font-extrabold text-white"
          style={{
            textShadow: '0 1px 4px rgba(0,0,0,0.45)',
          }}
        >
          Ag
        </span>
      );
    case 'basic':
      return (
        <span className="rounded-md bg-zinc-900 px-2.5 py-0.5 text-lg font-bold text-white shadow-sm">
          Ag
        </span>
      );
    case 'blast':
      return (
        <span
          className="text-lg font-black tracking-wide text-white"
          style={{
            WebkitTextStroke: '1px #3B82F6',
            textShadow: '0 2px 6px rgba(59,130,246,0.45)',
          }}
        >
          AG
        </span>
      );
    case 'blocks':
      return (
        <span className="rounded bg-cyan-500 px-2 py-0.5 text-base font-black text-white shadow-sm">
          AG
        </span>
      );
    case 'loud':
      return (
        <span className="rounded-md bg-emerald-300 px-2.5 py-0.5 text-lg font-black text-zinc-950">
          AG
        </span>
      );
    case 'modern':
      return (
        <span className="rounded-lg bg-orange-500 px-2.5 py-0.5 text-lg font-bold text-white shadow-sm">
          Ag
        </span>
      );
    case 'outline':
      return (
        <span
          className="text-lg font-black text-white"
          style={{
            WebkitTextStroke: '1.8px #09090B',
          }}
        >
          Ag
        </span>
      );
    case 'ribbon':
      return (
        <span className="w-full bg-sky-100 py-0.5 text-center text-base font-bold text-slate-900">
          Ag
        </span>
      );
    case 'rapid':
      return (
        <span
          className="text-lg font-extrabold text-white"
          style={{
            textShadow: '0 1px 4px rgba(0,0,0,0.55)',
            WebkitTextStroke: '0.8px #18181B',
          }}
        >
          Ag
        </span>
      );
    case 'slant':
      return (
        <span
          className="rounded-md bg-purple-600 px-2.5 py-0.5 text-base font-extrabold text-white shadow-sm"
          style={{ transform: 'skewX(-10deg) rotate(-3deg)' }}
        >
          Ag
        </span>
      );
    case 'stripe':
      return (
        <span className="w-full bg-blue-600 py-0.5 text-center text-base font-bold text-white">
          Ag
        </span>
      );
    case 'bright':
      return (
        <span
          className="text-lg font-extrabold text-yellow-300"
          style={{
            textShadow: '0 0 8px rgba(250,204,21,0.9), 0 1px 2px rgba(0,0,0,0.25)',
          }}
        >
          Ag
        </span>
      );
  }
}

export function StyleGrid({ selectedId, onSelect }: StyleGridProps) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {STYLE_PRESETS.map((preset) => {
        const isSelected = preset.id === selectedId;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset.id)}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <div
              className={`flex h-12 w-full items-center justify-center overflow-hidden rounded-lg bg-zinc-200/80 transition ${
                isSelected
                  ? 'ring-2 ring-zinc-900 ring-offset-1 bg-zinc-200'
                  : 'border border-zinc-200 group-hover:border-zinc-400'
              }`}
            >
              {renderPresetThumbnail(preset)}
            </div>
            <span
              className={`text-[11px] leading-tight ${
                isSelected ? 'font-bold text-zinc-900' : 'font-medium text-zinc-600'
              }`}
            >
              {preset.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

