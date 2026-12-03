import { Captions, Plus, Sparkles } from 'lucide-react';

interface NavbarProps {
  hasJob: boolean;
  whisperModel: 'tiny' | 'base' | 'small';
  onChangeWhisperModel: (model: 'tiny' | 'base' | 'small') => void;
  language: string;
  onChangeLanguage: (lang: string) => void;
  onReset: () => void;
}

export function Navbar({
  hasJob,
  whisperModel,
  onChangeWhisperModel,
  language,
  onChangeLanguage,
  onReset,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-zinc-200 bg-white px-5 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-600 text-white shadow-sm">
            <Captions className="h-4.5 w-4.5" />
          </span>
          <span className="text-[15px] font-bold tracking-tight text-zinc-900">
            Caption Studio
          </span>
        </button>

        <div className="hidden md:flex items-center gap-2 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 font-medium text-zinc-700">
            <Sparkles className="h-3 w-3 text-blue-600" />
            Local Whisper AI
          </span>
          <span>12 Adobe-style Presets</span>
          <span>•</span>
          <span>Word-level Sync</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {!hasJob && (
          <div className="hidden sm:flex items-center gap-2">
            <label className="text-xs font-medium text-zinc-500">Model</label>
            <select
              value={whisperModel}
              onChange={(e) =>
                onChangeWhisperModel(e.target.value as 'tiny' | 'base' | 'small')
              }
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-blue-500"
            >
              <option value="tiny">Tiny (Fastest)</option>
              <option value="base">Base (Balanced)</option>
              <option value="small">Small (Most Accurate)</option>
            </select>

            <label className="text-xs font-medium text-zinc-500 ml-1">Language</label>
            <select
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-blue-500"
            >
              <option value="auto">Auto Detect</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
              <option value="ja">Japanese</option>
            </select>
          </div>
        )}

        {hasJob && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Video
          </button>
        )}
      </div>
    </header>
  );
}

