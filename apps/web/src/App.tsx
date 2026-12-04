import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createCustomizationForPreset,
  type CaptionCustomization,
  type CaptionSegment,
  type CaptionStyleId,
  type VideoJobResponse,
} from '@addcaptions/caption-types';
import { Navbar } from './components/Navbar';
import { UploadScreen } from './components/UploadScreen';
import { CaptionOverlay } from './components/CaptionOverlay';
import { FilmstripTimeline } from './components/FilmstripTimeline';
import { CustomizerPanel } from './components/CustomizerPanel';
import {
  findActiveSegment,
  updateSegmentTextPreservingTiming,
} from './utils/captions';

export function App() {
  const [whisperModel, setWhisperModel] = useState<'tiny' | 'base' | 'small'>('base');
  const [language, setLanguage] = useState<string>('auto');

  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<VideoJobResponse | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [segments, setSegments] = useState<CaptionSegment[]>([]);
  const [customization, setCustomization] = useState<CaptionCustomization>(() =>
    createCustomizationForPreset('rapid')
  );

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);

  const [exportStatus, setExportStatus] = useState<{
    active: boolean;
    progress: number;
    message: string;
    error?: string | null;
  }>({ active: false, progress: 0, message: '', error: null });

  const abortUploadRef = useRef<XMLHttpRequest | null>(null);

  // Smooth 60fps playhead tracking for crisp word-by-word animations
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const vid = videoRef.current;
      if (vid && !vid.paused && !vid.ended) {
        const t = vid.currentTime;
        if (trimEnd > 0 && t >= trimEnd) {
          vid.pause();
          vid.currentTime = trimStart;
          setCurrentTime(trimStart);
          setIsPlaying(false);
          return;
        }
        setCurrentTime(t);
        rafId = requestAnimationFrame(tick);
      }
    };
    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, trimStart, trimEnd]);

  // Poll backend transcription job
  useEffect(() => {
    if (!jobId) return;
    let active = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) return;
        const data: VideoJobResponse = await res.json();
        if (!active) return;
        setJob(data);
        if (data.status === 'ready') {
          setSegments(data.segments ?? []);
          setTrimStart(0);
          setTrimEnd(data.duration || 0);
          setCurrentTime(0);
          clearInterval(interval);
        } else if (data.status === 'error') {
          setErrorMessage(data.error || data.message || 'Processing failed.');
          setJobId(null);
          setJob(null);
          clearInterval(interval);
        }
      } catch {
        // Ignore transient network poll failures
      }
    }, 650);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [jobId]);

  const handleUploadFile = useCallback(
    (file: File) => {
      setErrorMessage(null);
      setIsUploading(true);
      setUploadProgress(4);

      const form = new FormData();
      form.append('file', file);
      form.append('model_size', whisperModel);
      form.append('language', language);

      const xhr = new XMLHttpRequest();
      abortUploadRef.current = xhr;

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      };

      xhr.onload = () => {
        setIsUploading(false);
        if (xhr.status >= 200 && xhr.status < 300) {
          const parsed = JSON.parse(xhr.responseText);
          setJobId(parsed.jobId);
          setJob({
            jobId: parsed.jobId,
            status: 'queued',
            progress: 10,
            message: 'Uploading media...',
            videoUrl: `/api/jobs/${parsed.jobId}/video`,
            duration: 0,
            width: 1280,
            height: 720,
            thumbnails: [],
            segments: [],
          });
        } else {
          setErrorMessage('Upload failed. Make sure the API server is running.');
        }
      };

      xhr.onerror = () => {
        setIsUploading(false);
        setErrorMessage('Could not connect to the backend API server.');
      };

      xhr.open('POST', '/api/jobs');
      xhr.send(form);
    },
    [whisperModel, language]
  );

  const handleCancelProcessing = async () => {
    if (abortUploadRef.current) {
      abortUploadRef.current.abort();
      abortUploadRef.current = null;
    }
    if (jobId) {
      await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' }).catch(() => {});
    }
    setIsUploading(false);
    setUploadProgress(0);
    setJobId(null);
    setJob(null);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setJobId(null);
    setJob(null);
    setSegments([]);
    setErrorMessage(null);
    setExportStatus({ active: false, progress: 0, message: '', error: null });
  };

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      if (vid.currentTime < trimStart || (trimEnd > 0 && vid.currentTime >= trimEnd)) {
        vid.currentTime = trimStart;
      }
      vid.play();
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (time: number) => {
    const vid = videoRef.current;
    const clamped = Math.max(0, Math.min(job?.duration || 0, time));
    if (vid) {
      vid.currentTime = clamped;
    }
    setCurrentTime(clamped);
  };

  const handleEditSegmentText = (segmentId: string, newText: string) => {
    setSegments((prev) =>
      prev.map((seg) =>
        seg.id === segmentId ? updateSegmentTextPreservingTiming(seg, newText) : seg
      )
    );
  };

  const handleSelectStyle = (styleId: CaptionStyleId) => {
    setCustomization((prev) => createCustomizationForPreset(styleId, prev));
  };

  const handleUpdateCustomization = (patch: Partial<CaptionCustomization>) => {
    setCustomization((prev) => ({ ...prev, ...patch }));
  };

  const handleDownloadVideo = async () => {
    if (!job) return;
    setExportStatus({
      active: true,
      progress: 5,
      message: 'Starting export...',
      error: null,
    });

    try {
      const res = await fetch(`/api/jobs/${job.jobId}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          segments,
          customization,
          trimStart,
          trimEnd: trimEnd || job.duration,
        }),
      });
      if (!res.ok) {
        throw new Error('Failed to start export');
      }
      const { exportId } = await res.json();

      const poll = setInterval(async () => {
        try {
          const stRes = await fetch(`/api/exports/${exportId}`);
          if (!stRes.ok) return;
          const st = await stRes.json();
          if (st.status === 'ready' && st.downloadUrl) {
            clearInterval(poll);
            setExportStatus({
              active: false,
              progress: 100,
              message: 'Download started!',
              error: null,
            });
            const a = document.createElement('a');
            a.href = st.downloadUrl;
            a.download = `captioned_${job.jobId}.mp4`;
            document.body.appendChild(a);
            a.click();
            a.remove();
          } else if (st.status === 'error') {
            clearInterval(poll);
            setExportStatus({
              active: false,
              progress: 0,
              message: '',
              error: st.error || 'Export failed',
            });
          } else {
            setExportStatus({
              active: true,
              progress: st.progress ?? 20,
              message: st.message || 'Rendering video...',
              error: null,
            });
          }
        } catch {
          // retry next tick
        }
      }, 650);
    } catch (err) {
      setExportStatus({
        active: false,
        progress: 0,
        message: '',
        error: err instanceof Error ? err.message : 'Export error',
      });
    }
  };

  const handleDownloadSubtitle = async (fmt: 'srt' | 'vtt') => {
    if (!job) return;
    const res = await fetch(`/api/jobs/${job.jobId}/subtitles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        segments,
        format: fmt,
        casing: customization.casing,
      }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `captions_${job.jobId}.${fmt}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const activeSegment = useMemo(
    () => findActiveSegment(segments, currentTime),
    [segments, currentTime]
  );

  const isProcessing =
    isUploading ||
    (job !== null && job.status !== 'ready' && job.status !== 'error');

  const processingProgress = isUploading
    ? Math.min(25, Math.round(uploadProgress * 0.25))
    : job?.progress ?? 15;

  const processingMessage = isUploading
    ? 'Uploading media...'
    : job?.message ?? 'Processing video...';

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <Navbar
        hasJob={job?.status === 'ready'}
        whisperModel={whisperModel}
        onChangeWhisperModel={setWhisperModel}
        language={language}
        onChangeLanguage={setLanguage}
        onReset={handleReset}
      />

      {!job || job.status !== 'ready' ? (
        <UploadScreen
          isProcessing={isProcessing}
          progress={processingProgress}
          statusMessage={processingMessage}
          errorMessage={errorMessage}
          whisperModel={whisperModel}
          onChangeWhisperModel={setWhisperModel}
          language={language}
          onChangeLanguage={setLanguage}
          onUploadFile={handleUploadFile}
          onCancelProcessing={handleCancelProcessing}
        />
      ) : (
        <main className="mx-auto max-w-[1440px] px-6 py-5">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 items-start">
            {/* Left Video Preview + Filmstrip Timeline (matching Screenshot 2) */}
            <section className="flex flex-col">
              <div className="relative flex items-center justify-center rounded-xl bg-zinc-100 p-0 overflow-hidden border border-zinc-200">
                <div className="w-full bg-black flex items-center justify-center h-[520px] lg:h-[580px]">
                  <div
                    className="relative inline-flex max-h-full max-w-full items-center justify-center overflow-hidden"
                    style={{
                      aspectRatio: `${job.width} / ${job.height}`,
                      height: job.height >= job.width ? '100%' : 'auto',
                      width: job.width > job.height ? '100%' : 'auto',
                    }}
                  >
                    <video
                      ref={videoRef}
                      src={job.videoUrl}
                      onClick={handleTogglePlay}
                      onEnded={() => setIsPlaying(false)}
                      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                      playsInline
                      className="h-full w-full object-contain cursor-pointer"
                    />
                    <CaptionOverlay
                      segments={segments}
                      currentTime={currentTime}
                      customization={customization}
                      onChangePositionY={(posY) =>
                        handleUpdateCustomization({ positionY: posY })
                      }
                    />
                  </div>
                </div>
              </div>

              <FilmstripTimeline
                thumbnails={job.thumbnails}
                duration={job.duration}
                currentTime={currentTime}
                isPlaying={isPlaying}
                trimStart={trimStart}
                trimEnd={trimEnd || job.duration}
                onTogglePlay={handleTogglePlay}
                onSeek={handleSeek}
                onChangeTrim={(s, e) => {
                  setTrimStart(s);
                  setTrimEnd(e);
                }}
              />
            </section>

            {/* Right "Caption video" Studio Panel */}
            <CustomizerPanel
              segments={segments}
              activeSegment={activeSegment}
              customization={customization}
              exportStatus={exportStatus}
              onEditSegmentText={handleEditSegmentText}
              onSeekTo={handleSeek}
              onSelectStyle={handleSelectStyle}
              onUpdateCustomization={handleUpdateCustomization}
              onDownloadVideo={handleDownloadVideo}
              onDownloadSubtitle={handleDownloadSubtitle}
            />
          </div>
        </main>
      )}
    </div>
  );
}

export default App;

