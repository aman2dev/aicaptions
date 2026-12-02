import json
import subprocess
import wave
from pathlib import Path
from typing import Callable, Optional

import numpy as np
from faster_whisper import WhisperModel

from .config import CPU_THREADS, DEFAULT_WHISPER_MODEL, MODELS_DIR

_MODEL_CACHE: dict[str, WhisperModel] = {}


def get_whisper_model(model_size: str = DEFAULT_WHISPER_MODEL) -> WhisperModel:
    """Load and cache faster-whisper model strictly inside MODELS_DIR on the data drive."""
    if model_size not in _MODEL_CACHE:
        _MODEL_CACHE[model_size] = WhisperModel(
            model_size,
            device="cpu",
            compute_type="int8",
            cpu_threads=CPU_THREADS,
            download_root=str(MODELS_DIR),
        )
    return _MODEL_CACHE[model_size]


def probe_video(video_path: Path) -> dict:
    """Inspect video metadata (dimensions, duration, fps, audio presence) using ffprobe."""
    cmd = [
        "ffprobe",
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        str(video_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    data = json.loads(res.stdout)

    video_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
    audio_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
    if not video_stream:
        raise ValueError("Uploaded file does not contain a valid video stream.")

    width = int(video_stream.get("width", 1280))
    height = int(video_stream.get("height", 720))

    # Handle rotation metadata on phone/vertical videos
    rotation = 0
    tags = video_stream.get("tags") or {}
    if "rotate" in tags:
        try:
            rotation = int(tags["rotate"])
        except ValueError:
            rotation = 0
    for side_data in video_stream.get("side_data_list", []):
        if "rotation" in side_data:
            try:
                rotation = int(side_data["rotation"])
            except ValueError:
                pass
    if abs(rotation) in (90, 270):
        width, height = height, width

    fps_raw = video_stream.get("r_frame_rate", "30/1")
    try:
        num, den = fps_raw.split("/")
        fps = float(num) / float(den) if float(den) != 0 else 30.0
    except Exception:
        fps = 30.0
    fps = max(12.0, min(fps, 60.0))

    duration = float(data.get("format", {}).get("duration") or video_stream.get("duration") or 0.0)

    return {
        "width": width,
        "height": height,
        "duration": duration,
        "fps": fps,
        "has_audio": audio_stream is not None,
    }


def extract_thumbnails(video_path: Path, out_dir: Path, duration: float, count: int = 12) -> list[str]:
    """Extract evenly spaced JPEG thumbnails for the editor filmstrip timeline."""
    out_dir.mkdir(parents=True, exist_ok=True)
    if duration <= 0.1:
        count = 1

    # Single-pass fps filter is fast on CPU
    fps_expr = max(count / max(duration, 0.5), 0.05)
    pattern = out_dir / "thumb_%03d.jpg"
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(video_path),
        "-vf",
        f"fps={fps_expr:.4f},scale=180:-1",
        "-frames:v",
        str(count),
        "-q:v",
        "4",
        str(pattern),
    ]
    subprocess.run(cmd, capture_output=True, text=True)
    files = sorted(out_dir.glob("thumb_*.jpg"))
    return [f.name for f in files]


def extract_audio(video_path: Path, wav_path: Path) -> bool:
    """Extract 16kHz mono PCM WAV audio from video for Whisper transcription."""
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(video_path),
        "-vn",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-ac",
        "1",
        str(wav_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    return res.returncode == 0 and wav_path.exists() and wav_path.stat().st_size > 100


def _load_wav_float32(wav_path: Path) -> np.ndarray:
    """Load 16kHz mono PCM16 WAV into float32 array without PyAV dependency quirks."""
    with wave.open(str(wav_path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def transcribe_audio(
    wav_path: Path,
    duration: float,
    model_size: str = DEFAULT_WHISPER_MODEL,
    language: Optional[str] = None,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> tuple[list[dict], str]:
    """Run local faster-whisper transcription with word-level timestamps."""
    if progress_cb:
        progress_cb(35, f"Loading Whisper ({model_size}) model on data drive...")

    model = get_whisper_model(model_size)
    audio_array = _load_wav_float32(wav_path)

    if progress_cb:
        progress_cb(50, "Extracting spoken words & timestamps...")

    lang_arg = language if language and language != "auto" else None
    segments_gen, info = model.transcribe(
        audio_array,
        word_timestamps=True,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 350},
        language=lang_arg,
    )
    raw_segments = list(segments_gen)

    # Fallback without VAD if audio is soft or music-heavy
    if not raw_segments:
        segments_gen, info = model.transcribe(
            audio_array,
            word_timestamps=True,
            vad_filter=False,
            language=lang_arg,
        )
        raw_segments = list(segments_gen)

    formatted_segments: list[dict] = []
    for seg_idx, seg in enumerate(raw_segments):
        words = []
        if seg.words:
            for w_idx, w in enumerate(seg.words):
                text = (w.word or "").strip()
                if not text:
                    continue
                w_start = max(0.0, float(w.start))
                w_end = max(w_start + 0.05, float(w.end))
                words.append(
                    {
                        "id": f"w-{seg_idx}-{w_idx}",
                        "text": text,
                        "start": round(w_start, 3),
                        "end": round(w_end, 3),
                    }
                )

        seg_text = (seg.text or "").strip()
        if not words and seg_text:
            # Distribute segment duration evenly across words if word timestamps missing
            tokens = seg_text.split()
            seg_start = max(0.0, float(seg.start))
            seg_end = max(seg_start + 0.2, float(seg.end))
            step = (seg_end - seg_start) / max(len(tokens), 1)
            for w_idx, tok in enumerate(tokens):
                ws = seg_start + w_idx * step
                we = ws + step
                words.append(
                    {
                        "id": f"w-{seg_idx}-{w_idx}",
                        "text": tok,
                        "start": round(ws, 3),
                        "end": round(we, 3),
                    }
                )

        if not words:
            continue

        formatted_segments.append(
            {
                "id": f"seg-{seg_idx}",
                "start": round(words[0]["start"], 3),
                "end": round(words[-1]["end"], 3),
                "text": " ".join(w["text"] for w in words),
                "words": words,
            }
        )

        if progress_cb and duration > 0:
            pct = min(94, 50 + int((words[-1]["end"] / duration) * 44))
            progress_cb(pct, "Generating timed captions...")

    detected_lang = getattr(info, "language", None) or "en"
    return formatted_segments, detected_lang


def _format_ts(seconds: float, comma: bool = True) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    hours = ms_total // 3_600_000
    minutes = (ms_total % 3_600_000) // 60_000
    secs = (ms_total % 60_000) // 1000
    ms = ms_total % 1000
    sep = "," if comma else "."
    return f"{hours:02d}:{minutes:02d}:{secs:02d}{sep}{ms:03d}"


def apply_casing(text: str, casing: str) -> str:
    if casing == "uppercase":
        return text.upper()
    if casing == "lowercase":
        return text.lower()
    if casing == "title":
        return text.title()
    return text


def segments_to_srt(segments: list[dict], casing: str = "original") -> str:
    lines = []
    for idx, seg in enumerate(segments, start=1):
        lines.append(str(idx))
        lines.append(f"{_format_ts(seg['start'], True)} --> {_format_ts(seg['end'], True)}")
        lines.append(apply_casing(seg["text"], casing))
        lines.append("")
    return "\n".join(lines)


def segments_to_vtt(segments: list[dict], casing: str = "original") -> str:
    lines = ["WEBVTT", ""]
    for seg in segments:
        lines.append(f"{_format_ts(seg['start'], False)} --> {_format_ts(seg['end'], False)}")
        lines.append(apply_casing(seg["text"], casing))
        lines.append("")
    return "\n".join(lines)

