import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
UPLOADS_DIR = BASE_DIR / "uploads"
EXPORTS_DIR = BASE_DIR / "exports"
FONTS_DIR = BASE_DIR / "fonts"

# Ensure all HuggingFace / faster-whisper model caches stay inside the data drive
HF_CACHE_DIR = MODELS_DIR / "hf_cache"
for directory in (MODELS_DIR, HF_CACHE_DIR, UPLOADS_DIR, EXPORTS_DIR, FONTS_DIR):
    directory.mkdir(parents=True, exist_ok=True)

os.environ["HF_HOME"] = str(HF_CACHE_DIR)
os.environ["HF_HUB_CACHE"] = str(HF_CACHE_DIR)
os.environ["HUGGINGFACE_HUB_CACHE"] = str(HF_CACHE_DIR)
os.environ["XDG_CACHE_HOME"] = str(MODELS_DIR / "xdg_cache")

DEFAULT_WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "base")
CPU_THREADS = int(os.environ.get("WHISPER_CPU_THREADS", "4"))

