import { useRef, useState } from 'react';
import { Film, UploadCloud, Sparkles, CheckCircle2 } from 'lucide-react';

interface UploadScreenProps {
  isProcessing: boolean;
  progress: number;
  statusMessage: string;
  errorMessage?: string | null;
  whisperModel: 'tiny' | 'base' | 'small';
  onChangeWhisperModel: (m: 'tiny' | 'base' | 'small') => void;
  language: string;
  onChangeLanguage: (l: string) => void;
  onUploadFile: (file: File) => void;
  onCancelProcessing: () => void;
}

export function UploadScreen({
  isProcessing,
  progress,
  statusMessage,
  errorMessage,
  whisperModel,
  onChangeWhisperModel,
  language,
  onChangeLanguage,
  onUploadFile,
  onCancelProcessing,
}: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onUploadFile(files[0]);
  };

  if (isProcessing) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-8 items-start">
          {/* Left Shimmer Preview Canvas (ditto Adobe Express loading screen) */}
          <div className="shimmer-canvas w-full h-[540px] lg:h-[620px] rounded-xl border border-zinc-200/70" />

          {/* Right Caption Progress Sidebar */}
          <div className="pt-2">
            <h1 className="text-[22px] font-bold text-zinc-900 tracking-tight">
              Caption video
            </h1>
            <hr className="my-4 border-zinc-200" />

            <p className="text-xs font-medium text-zinc-600 mb-6">
              Hang tight while we caption your video!
            </p>

            {/* Studio Graphic Card */}
            <div className="flex flex-col items-center text-center py-6 px-4">
              <div className="relative mb-5 flex h-28 w-28 items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-indigo-100/80 blur-md" />
                <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-lg">
                  <Sparkles className="h-9 w-9 animate-pulse" />
                </div>
              </div>
              <h2 className="text-sm font-bold text-zinc-900">
                Auto-Extracting Speech Captions
              </h2>
              <p className="mt-1.5 text-xs text-zinc-500 max-w-[260px] leading-relaxed">
                Generating word-by-word timestamps locally using Whisper AI on your data drive.
              </p>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-zinc-600 mb-1.5">
                <span className="truncate pr-2">{statusMessage || 'Processing...'}</span>
                <span className="tabular-nums">{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
                <div
                  className="h-full rounded-full bg-[#3B63FB] transition-all duration-300"
                  style={{ width: `${Math.max(6, Math.min(100, progress))}%` }}
                />
              </div>

              <button
                type="button"
                onClick={onCancelProcessing}
                className="mt-5 rounded-full bg-zinc-200 hover:bg-zinc-300 px-5 py-2 text-xs font-semibold text-zinc-800 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-10 items-center">
        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition cursor-pointer min-h-[430px] ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-zinc-300 bg-zinc-50/70 hover:border-blue-500 hover:bg-blue-50/30'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm,.mkv,.m4v"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md group-hover:scale-105 transition">
            <UploadCloud className="h-8 w-8" />
          </div>

          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
            Upload a video to add captions
          </h1>
          <p className="mt-2 text-sm text-zinc-600 max-w-md">
            Drag and drop your MP4, MOV, or WebM video here, or click to browse. Speech is transcribed automatically with word-by-word timing.
          </p>

          <button
            type="button"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3B63FB] hover:bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
          >
            <Film className="h-4 w-4" />
            Upload Video
          </button>

          <p className="mt-4 text-xs text-zinc-400">
            Supports 9:16 Reels/Shorts, 16:9 YouTube, 1:1 Square • 100% Free & Local
          </p>

          {errorMessage && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Right Info & Settings Card */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Adobe-Style Auto Captions
          </span>
          <h2 className="mt-3 text-xl font-bold text-zinc-900">
            Caption video in seconds
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
            Automatically extract text from your video&apos;s audio, edit every word, pick from 12 animated styles, and export high-quality MP4 or SRT.
          </p>

          <div className="mt-6 space-y-3 border-t border-zinc-100 pt-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Whisper Model
                </label>
                <select
                  value={whisperModel}
                  onChange={(e) =>
                    onChangeWhisperModel(e.target.value as 'tiny' | 'base' | 'small')
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-800 outline-none focus:border-blue-500"
                >
                  <option value="tiny">Tiny (~75MB • Fastest)</option>
                  <option value="base">Base (~145MB • Recommended)</option>
                  <option value="small">Small (~460MB • Best Accuracy)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Spoken Language
                </label>
                <select
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-800 outline-none focus:border-blue-500"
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
            </div>
          </div>

          <ul className="mt-6 space-y-2.5 text-xs text-zinc-600">
            {[
              '12 Adobe presets: Rapid, Slant, Blocks, Loud, Ribbon, Bright & more',
              'Full color, font, size, position, casing & words-per-line customization',
              'Filmstrip timeline scrubber with trim handles & live caption editor',
              'Burned-in MP4 download + SRT / VTT subtitle export',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}

