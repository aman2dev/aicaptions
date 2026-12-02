import shutil
import threading
import uuid
from pathlib import Path
from typing import Any, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse
from pydantic import BaseModel

from .config import DEFAULT_WHISPER_MODEL, EXPORTS_DIR, FONTS_DIR, MODELS_DIR, UPLOADS_DIR
from .renderer import export_captioned_video
from .transcriber import (
    extract_audio,
    extract_thumbnails,
    probe_video,
    segments_to_srt,
    segments_to_vtt,
    transcribe_audio,
)

app = FastAPI(title="AddCaptions Studio API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

JOBS: dict[str, dict[str, Any]] = {}
EXPORTS: dict[str, dict[str, Any]] = {}
LOCK = threading.Lock()


class ExportRequest(BaseModel):
    segments: list[dict]
    customization: dict
    trimStart: float = 0.0
    trimEnd: Optional[float] = None


class SubtitleRequest(BaseModel):
    segments: list[dict]
    format: str = "srt"
    casing: str = "original"


def _set_job(job_id: str, **updates: Any) -> None:
    with LOCK:
        if job_id in JOBS:
            JOBS[job_id].update(updates)


def _set_export(export_id: str, **updates: Any) -> None:
    with LOCK:
        if export_id in EXPORTS:
            EXPORTS[export_id].update(updates)


def _process_video_job(job_id: str, video_path: Path, model_size: str, language: str) -> None:
    job_dir = video_path.parent
    try:
        if JOBS.get(job_id, {}).get("cancelled"):
            return

        _set_job(job_id, status="extracting", progress=12, message="Inspecting video & building timeline...")
        meta = probe_video(video_path)
        _set_job(
            job_id,
            duration=meta["duration"],
            width=meta["width"],
            height=meta["height"],
            fps=meta["fps"],
            has_audio=meta["has_audio"],
        )

        thumbs_dir = job_dir / "thumbs"
        thumb_names = extract_thumbnails(video_path, thumbs_dir, meta["duration"], count=14)
        thumb_urls = [f"/api/jobs/{job_id}/thumbs/{name}" for name in thumb_names]
        _set_job(job_id, thumbnails=thumb_urls, progress=24, message="Extracting audio stream...")

        if JOBS.get(job_id, {}).get("cancelled"):
            return

        if not meta["has_audio"]:
            _set_job(
                job_id,
                status="ready",
                progress=100,
                message="No audio stream detected. You can still add captions manually.",
                segments=[],
                language="en",
            )
            return

        wav_path = job_dir / "audio.wav"
        has_wav = extract_audio(video_path, wav_path)
        if not has_wav:
            _set_job(
                job_id,
                status="ready",
                progress=100,
                message="Audio track was empty.",
                segments=[],
                language="en",
            )
            return

        _set_job(job_id, status="transcribing", progress=32, message="Loading speech recognition model...")

        def on_progress(pct: int, msg: str) -> None:
            if not JOBS.get(job_id, {}).get("cancelled"):
                _set_job(job_id, status="transcribing", progress=pct, message=msg)

        segments, detected_lang = transcribe_audio(
            wav_path=wav_path,
            duration=meta["duration"],
            model_size=model_size,
            language=language,
            progress_cb=on_progress,
        )

        if JOBS.get(job_id, {}).get("cancelled"):
            return

        _set_job(
            job_id,
            status="ready",
            progress=100,
            message="Captions ready!",
            segments=segments,
            language=detected_lang,
        )
    except Exception as exc:
        _set_job(
            job_id,
            status="error",
            progress=0,
            message="Failed to process video.",
            error=str(exc),
        )


def _process_export_job(export_id: str, job: dict, req: ExportRequest) -> None:
    video_path = Path(job["videoPath"])
    output_path = EXPORTS_DIR / f"{export_id}.mp4"
    try:
        def on_progress(pct: int, msg: str) -> None:
            _set_export(export_id, progress=pct, message=msg)

        export_captioned_video(
            video_path=video_path,
            output_path=output_path,
            meta={
                "width": job["width"],
                "height": job["height"],
                "fps": job["fps"],
                "duration": job["duration"],
                "has_audio": job.get("has_audio", True),
            },
            segments=req.segments,
            opts=req.customization,
            trim_start=req.trimStart,
            trim_end=req.trimEnd,
            progress_cb=on_progress,
        )
        _set_export(
            export_id,
            status="ready",
            progress=100,
            message="Download ready!",
            outputPath=str(output_path),
            downloadUrl=f"/api/exports/{export_id}/download",
        )
    except Exception as exc:
        _set_export(
            export_id,
            status="error",
            progress=0,
            message="Export failed.",
            error=str(exc),
        )


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "modelsDir": str(MODELS_DIR),
        "defaultModel": DEFAULT_WHISPER_MODEL,
    }


@app.post("/api/jobs")
async def create_job(
    file: UploadFile = File(...),
    model_size: str = Form(DEFAULT_WHISPER_MODEL),
    language: str = Form("auto"),
) -> dict:
    if model_size not in ("tiny", "base", "small"):
        model_size = DEFAULT_WHISPER_MODEL

    job_id = uuid.uuid4().hex[:12]
    job_dir = UPLOADS_DIR / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    ext = Path(file.filename or "video.mp4").suffix.lower() or ".mp4"
    if ext not in (".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"):
        ext = ".mp4"
    video_path = job_dir / f"input{ext}"

    with video_path.open("wb") as out:
        shutil.copyfileobj(file.file, out)

    with LOCK:
        JOBS[job_id] = {
            "jobId": job_id,
            "status": "queued",
            "progress": 5,
            "message": "Uploading media...",
            "videoPath": str(video_path),
            "videoUrl": f"/api/jobs/{job_id}/video",
            "filename": file.filename or f"video{ext}",
            "duration": 0.0,
            "width": 1280,
            "height": 720,
            "fps": 30.0,
            "has_audio": True,
            "thumbnails": [],
            "segments": [],
            "language": language,
            "cancelled": False,
        }

    t = threading.Thread(
        target=_process_video_job,
        args=(job_id, video_path, model_size, language),
        daemon=True,
    )
    t.start()

    return {"jobId": job_id}


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str) -> dict:
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return {k: v for k, v in job.items() if k not in ("videoPath", "cancelled")}


@app.delete("/api/jobs/{job_id}")
def cancel_job(job_id: str) -> dict:
    job = JOBS.get(job_id)
    if not job:
        return {"ok": True}
    _set_job(job_id, cancelled=True)
    job_dir = UPLOADS_DIR / job_id
    if job_dir.exists():
        shutil.rmtree(job_dir, ignore_errors=True)
    with LOCK:
        JOBS.pop(job_id, None)
    return {"ok": True}


@app.get("/api/jobs/{job_id}/video")
def stream_video(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    video_path = Path(job["videoPath"])
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Video file missing")
    return FileResponse(path=video_path)


@app.get("/api/jobs/{job_id}/thumbs/{thumb_name}")
def get_thumbnail(job_id: str, thumb_name: str):
    safe_name = Path(thumb_name).name
    thumb_path = UPLOADS_DIR / job_id / "thumbs" / safe_name
    if not thumb_path.exists():
        raise HTTPException(status_code=404, detail="Thumbnail not found")
    return FileResponse(path=thumb_path, media_type="image/jpeg")


@app.post("/api/jobs/{job_id}/export")
def start_export(job_id: str, req: ExportRequest) -> dict:
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    export_id = f"{job_id}_{uuid.uuid4().hex[:8]}"
    with LOCK:
        EXPORTS[export_id] = {
            "exportId": export_id,
            "status": "rendering",
            "progress": 5,
            "message": "Preparing caption overlay renderer...",
            "downloadUrl": None,
            "error": None,
        }

    t = threading.Thread(
        target=_process_export_job,
        args=(export_id, dict(job), req),
        daemon=True,
    )
    t.start()
    return {"exportId": export_id}


@app.get("/api/exports/{export_id}")
def get_export_status(export_id: str) -> dict:
    exp = EXPORTS.get(export_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Export not found")
    return {k: v for k, v in exp.items() if k != "outputPath"}


@app.get("/api/exports/{export_id}/download")
def download_export(export_id: str):
    exp = EXPORTS.get(export_id)
    if not exp or exp.get("status") != "ready":
        raise HTTPException(status_code=404, detail="Export not ready")
    out_path = Path(exp["outputPath"])
    if not out_path.exists():
        raise HTTPException(status_code=404, detail="Export file missing")
    return FileResponse(
        path=out_path,
        media_type="video/mp4",
        filename=f"captioned_{export_id}.mp4",
    )


@app.post("/api/jobs/{job_id}/subtitles")
def export_subtitles(job_id: str, req: SubtitleRequest):
    if job_id not in JOBS:
        raise HTTPException(status_code=404, detail="Job not found")
    fmt = req.format.lower()
    if fmt == "vtt":
        content = segments_to_vtt(req.segments, req.casing)
        return PlainTextResponse(
            content=content,
            media_type="text/vtt",
            headers={"Content-Disposition": f'attachment; filename="captions_{job_id}.vtt"'},
        )
    content = segments_to_srt(req.segments, req.casing)
    return PlainTextResponse(
        content=content,
        media_type="application/x-subrip",
        headers={"Content-Disposition": f'attachment; filename="captions_{job_id}.srt"'},
    )


@app.get("/api/fonts/{filename}")
def get_font(filename: str):
    safe_name = Path(filename).name
    font_path = FONTS_DIR / safe_name
    if not font_path.exists():
        raise HTTPException(status_code=404, detail="Font not found")
    return FileResponse(path=font_path, media_type="font/ttf")

