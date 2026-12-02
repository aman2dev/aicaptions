import io
import math
import subprocess
from pathlib import Path
from typing import Callable, Optional

from PIL import Image, ImageDraw, ImageFilter, ImageFont

from .config import FONTS_DIR
from .transcriber import apply_casing

FONT_FILES = {
    "Montserrat": "Montserrat-ExtraBold.ttf",
    "Inter": "Inter-Bold.ttf",
    "Poppins": "Poppins-Bold.ttf",
    "Anton": "Anton-Regular.ttf",
    "Oswald": "Oswald-Bold.ttf",
    "Roboto": "Roboto-Bold.ttf",
    "Playfair Display": "PlayfairDisplay-Bold.ttf",
}

FALLBACK_FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf",
]


def resolve_font(font_family: str, size: int) -> ImageFont.FreeTypeFont:
    """Resolve requested font family from apps/api/fonts or fallback to system bold sans."""
    filename = FONT_FILES.get(font_family)
    if filename:
        candidate = FONTS_DIR / filename
        if candidate.exists() and candidate.stat().st_size > 1000:
            try:
                return ImageFont.truetype(str(candidate), size)
            except Exception:
                pass
    for sys_font in FALLBACK_FONT_CANDIDATES:
        if Path(sys_font).exists():
            try:
                return ImageFont.truetype(sys_font, size)
            except Exception:
                pass
    return ImageFont.load_default()


def parse_hex_color(color_str: str, alpha: int = 255) -> Optional[tuple[int, int, int, int]]:
    """Convert hex color (#RRGGBB) to RGBA tuple; return None for transparent."""
    if not color_str or color_str.lower() == "transparent":
        return None
    s = color_str.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(c * 2 for c in s)
    if len(s) != 6:
        return (255, 255, 255, alpha)
    try:
        r = int(s[0:2], 16)
        g = int(s[2:4], 16)
        b = int(s[4:6], 16)
        return (r, g, b, alpha)
    except ValueError:
        return (255, 255, 255, alpha)


def chunk_segments(segments: list[dict], words_per_line: int) -> list[dict]:
    """Split transcript segments into display chunks matching the frontend chunking logic."""
    words_per_line = max(1, min(10, int(words_per_line)))
    chunks: list[dict] = []
    for seg in segments:
        words = seg.get("words") or []
        if not words:
            text = (seg.get("text") or "").strip()
            if not text:
                continue
            chunks.append(
                {
                    "start": float(seg["start"]),
                    "end": float(seg["end"]),
                    "words": [
                        {
                            "text": text,
                            "start": float(seg["start"]),
                            "end": float(seg["end"]),
                        }
                    ],
                }
            )
            continue

        for i in range(0, len(words), words_per_line):
            group = words[i : i + words_per_line]
            if not group:
                continue
            chunks.append(
                {
                    "start": float(group[0]["start"]),
                    "end": float(group[-1]["end"]),
                    "words": group,
                }
            )
    return chunks


def _draw_text_with_stroke(
    draw: ImageDraw.ImageDraw,
    pos: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    stroke_width: int,
    stroke_fill: tuple[int, int, int, int],
    shadow: bool,
):
    x, y = pos
    if shadow:
        draw.text((x + 2, y + 3), text, font=font, fill=(0, 0, 0, 160))
    if stroke_width > 0:
        draw.text(
            (x, y),
            text,
            font=font,
            fill=fill,
            stroke_width=stroke_width,
            stroke_fill=stroke_fill,
        )
    else:
        draw.text((x, y), text, font=font, fill=fill)


def _render_caption_strip(
    width: int,
    strip_h: int,
    chunk: Optional[dict],
    active_word_idx: int,
    anim_progress: float,
    opts: dict,
    scale_factor: float,
) -> bytes:
    """Render a transparent RGBA strip containing the styled caption for the current frame."""
    img = Image.new("RGBA", (width, strip_h), (0, 0, 0, 0))
    if not chunk:
        return img.tobytes()

    style_id = opts.get("styleId", "rapid")
    casing = opts.get("casing", "original")
    font_family = opts.get("fontFamily", "Montserrat")
    base_font_size = float(opts.get("fontSize", 46))
    font_px = max(16, int(round(base_font_size * scale_factor)))
    alignment = opts.get("alignment", "center")
    corner_radius = max(0, int(round(float(opts.get("cornerRadius", 8)) * scale_factor)))
    outline_width = max(0, int(round(float(opts.get("outlineWidth", 3)) * scale_factor)))
    shadow_enabled = bool(opts.get("shadowEnabled", True))

    primary_rgba = parse_hex_color(opts.get("primaryColor", "#FFFFFF")) or (255, 255, 255, 255)
    accent_rgba = parse_hex_color(opts.get("accentColor", "#FACC15"))
    bg_rgba = parse_hex_color(opts.get("backgroundColor", "transparent"))

    # Pop animation scale for active word
    pop_scale = 1.0
    if style_id in ("rapid", "loud", "blast", "slant", "bright") and active_word_idx >= 0:
        if anim_progress < 0.5:
            pop_scale = 1.0 + 0.14 * math.sin((anim_progress / 0.5) * math.pi)
        else:
            pop_scale = 1.0

    font_normal = resolve_font(font_family, font_px)
    font_pop = resolve_font(font_family, max(font_px, int(round(font_px * pop_scale))))

    words = chunk["words"]
    display_words = [apply_casing(w["text"], casing) for w in words]

    # Measure words and wrap lines if needed
    tmp_draw = ImageDraw.Draw(img)
    space_w = max(6, int(round(font_px * 0.28)))
    word_pad_x = int(round(12 * scale_factor)) if style_id == "blocks" else 0
    word_gap = space_w + (int(round(6 * scale_factor)) if style_id == "blocks" else 0)

    max_text_width = int(width * 0.86)
    lines: list[list[tuple[int, str, int, int, ImageFont.FreeTypeFont]]] = []
    current_line: list[tuple[int, str, int, int, ImageFont.FreeTypeFont]] = []
    cur_line_w = 0

    for idx, word_text in enumerate(display_words):
        fnt = font_pop if idx == active_word_idx else font_normal
        bbox = tmp_draw.textbbox((0, 0), word_text, font=fnt)
        w_px = (bbox[2] - bbox[0]) + word_pad_x * 2
        h_px = bbox[3] - bbox[1]
        needed = w_px if not current_line else word_gap + w_px
        if current_line and cur_line_w + needed > max_text_width:
            lines.append(current_line)
            current_line = [(idx, word_text, w_px, h_px, fnt)]
            cur_line_w = w_px
        else:
            current_line.append((idx, word_text, w_px, h_px, fnt))
            cur_line_w += needed
    if current_line:
        lines.append(current_line)

    line_height = int(round(font_px * 1.32))
    total_text_h = len(lines) * line_height
    pad_x = int(round(20 * scale_factor))
    pad_y = int(round(10 * scale_factor))

    # Calculate bounding box of all lines
    line_widths = []
    for line in lines:
        lw = sum(item[2] for item in line) + max(0, len(line) - 1) * word_gap
        line_widths.append(lw)
    block_w = max(line_widths) if line_widths else 100

    center_y = strip_h // 2
    start_y = center_y - total_text_h // 2

    # Prepare drawing layer (separate canvas if slant/skew or bright glow)
    layer = Image.new("RGBA", (width, strip_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)

    # Background styles for the whole caption container
    if style_id == "stripe":
        stripe_fill = bg_rgba or (37, 99, 235, 240)
        box_top = start_y - pad_y
        box_bottom = start_y + total_text_h + pad_y
        draw.rectangle([0, box_top, width, box_bottom], fill=stripe_fill)
    elif style_id in ("basic", "loud", "modern", "ribbon", "slant") or (
        style_id in ("standard", "bright") and bg_rgba is not None
    ):
        fill_col = bg_rgba
        if fill_col is None:
            defaults = {
                "basic": (24, 24, 27, 235),
                "loud": (134, 239, 172, 255),
                "modern": (249, 115, 22, 255),
                "ribbon": (224, 242, 254, 245),
                "slant": (147, 51, 234, 255),
            }
            fill_col = defaults.get(style_id)
        if fill_col is not None:
            if alignment == "left":
                bx0 = int(width * 0.08) - pad_x
            elif alignment == "right":
                bx0 = int(width * 0.92) - block_w - pad_x
            else:
                bx0 = (width - block_w) // 2 - pad_x
            bx1 = bx0 + block_w + pad_x * 2
            by0 = start_y - pad_y
            by1 = start_y + total_text_h + pad_y
            draw.rounded_rectangle([bx0, by0, bx1, by1], radius=corner_radius, fill=fill_col)

    # Draw words line by line
    stroke_col = bg_rgba if (style_id == "outline" and bg_rgba is not None) else (0, 0, 0, 235)
    if style_id == "blast" and bg_rgba is not None:
        stroke_col = bg_rgba

    for line_idx, line in enumerate(lines):
        lw = line_widths[line_idx]
        if alignment == "left":
            x_cursor = int(width * 0.08)
        elif alignment == "right":
            x_cursor = int(width * 0.92) - lw
        else:
            x_cursor = (width - lw) // 2

        y_line = start_y + line_idx * line_height
        for w_idx, word_text, w_px, _h_px, fnt in line:
            is_active = w_idx == active_word_idx
            # Blocks style draws per-word pill
            if style_id == "blocks":
                pill_col = (
                    (accent_rgba or (6, 182, 212, 255))
                    if is_active
                    else (bg_rgba or (15, 23, 42, 190))
                )
                draw.rounded_rectangle(
                    [
                        x_cursor,
                        y_line - int(round(3 * scale_factor)),
                        x_cursor + w_px,
                        y_line + int(round(font_px * 1.15)),
                    ],
                    radius=corner_radius,
                    fill=pill_col,
                )

            if is_active and accent_rgba is not None and style_id not in ("blocks", "rapid"):
                text_fill = accent_rgba
            elif style_id == "rapid" and not is_active and accent_rgba is not None:
                text_fill = accent_rgba
            else:
                text_fill = primary_rgba

            text_x = x_cursor + word_pad_x
            _draw_text_with_stroke(
                draw,
                (text_x, y_line),
                word_text,
                fnt,
                fill=text_fill,
                stroke_width=outline_width if style_id not in ("basic", "ribbon", "stripe") else 0,
                stroke_fill=stroke_col,
                shadow=shadow_enabled and style_id not in ("outline", "stripe"),
            )
            x_cursor += w_px + word_gap

    # Apply bright glow effect
    if style_id == "bright":
        glow = layer.filter(ImageFilter.GaussianBlur(radius=max(4, int(round(10 * scale_factor)))))
        glow_combined = Image.alpha_composite(glow, layer)
        layer = glow_combined

    # Apply slant rotation/shear
    if style_id == "slant":
        layer = layer.rotate(2.2, resample=Image.BICUBIC, center=(width // 2, strip_h // 2))

    img = Image.alpha_composite(img, layer)
    return img.tobytes()


def export_captioned_video(
    video_path: Path,
    output_path: Path,
    meta: dict,
    segments: list[dict],
    opts: dict,
    trim_start: float = 0.0,
    trim_end: Optional[float] = None,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> Path:
    """Render styled animated captions onto video via cropped RGBA stream + FFmpeg overlay."""
    width = int(meta["width"])
    height = int(meta["height"])
    fps = float(meta["fps"])
    duration = float(meta["duration"])
    has_audio = bool(meta.get("has_audio", True))

    t_start = max(0.0, float(trim_start or 0.0))
    t_end = min(duration, float(trim_end)) if trim_end and trim_end > t_start else duration
    export_duration = max(0.1, t_end - t_start)

    scale_factor = height / 1080.0
    words_per_line = int(opts.get("wordsPerLine", 4))
    chunks = chunk_segments(segments, words_per_line)

    position_y_pct = max(10.0, min(92.0, float(opts.get("positionY", 78.0))))
    strip_h = min(height, max(180, int(round(height * 0.34))))
    # Make strip_h even for clean video alignment
    strip_h = strip_h - (strip_h % 2)
    center_y = int(round((position_y_pct / 100.0) * height))
    strip_y = max(0, min(height - strip_h, center_y - strip_h // 2))

    total_frames = max(1, int(math.ceil(export_duration * fps)))

    cmd = [
        "ffmpeg",
        "-y",
        "-ss",
        f"{t_start:.3f}",
        "-t",
        f"{export_duration:.3f}",
        "-i",
        str(video_path),
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgba",
        "-s",
        f"{width}x{strip_h}",
        "-r",
        f"{fps:.4f}",
        "-i",
        "pipe:0",
        "-filter_complex",
        f"[0:v][1:v]overlay=0:{strip_y}:shortest=1,format=yuv420p[v]",
        "-map",
        "[v]",
    ]
    if has_audio:
        cmd.extend(["-map", "0:a?", "-c:a", "copy"])
    cmd.extend(
        [
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "20",
            "-movflags",
            "+faststart",
            str(output_path),
        ]
    )

    proc = subprocess.Popen(
        cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )

    frame_cache: dict[tuple, bytes] = {}
    empty_frame = bytes(width * strip_h * 4)

    chunk_idx = 0
    num_chunks = len(chunks)

    try:
        assert proc.stdin is not None
        for frame_i in range(total_frames):
            cur_t = t_start + (frame_i / fps)

            while chunk_idx < num_chunks and chunks[chunk_idx]["end"] < cur_t:
                chunk_idx += 1

            active_chunk = None
            if chunk_idx < num_chunks and chunks[chunk_idx]["start"] <= cur_t <= chunks[chunk_idx]["end"]:
                active_chunk = chunks[chunk_idx]

            if not active_chunk:
                proc.stdin.write(empty_frame)
            else:
                active_word_idx = -1
                anim_step = 3
                for wi, w in enumerate(active_chunk["words"]):
                    if float(w["start"]) <= cur_t <= float(w["end"]):
                        active_word_idx = wi
                        elapsed = cur_t - float(w["start"])
                        # Quantize pop animation to 4 keyframes to maximize cache hits
                        if elapsed < 0.04:
                            anim_step = 0
                        elif elapsed < 0.08:
                            anim_step = 1
                        elif elapsed < 0.13:
                            anim_step = 2
                        else:
                            anim_step = 3
                        break

                cache_key = (chunk_idx, active_word_idx, anim_step)
                if cache_key not in frame_cache:
                    # Keep cache bounded
                    if len(frame_cache) > 64:
                        frame_cache.clear()
                    frame_cache[cache_key] = _render_caption_strip(
                        width=width,
                        strip_h=strip_h,
                        chunk=active_chunk,
                        active_word_idx=active_word_idx,
                        anim_progress=anim_step / 3.0,
                        opts=opts,
                        scale_factor=scale_factor,
                    )
                proc.stdin.write(frame_cache[cache_key])

            if progress_cb and frame_i % max(1, int(fps)) == 0:
                pct = min(96, 10 + int((frame_i / total_frames) * 86))
                progress_cb(pct, f"Rendering captioned video ({pct}%)...")

        proc.stdin.close()
    except BrokenPipeError:
        pass

    stderr_bytes = proc.stderr.read() if proc.stderr else b""
    ret = proc.wait()
    if ret != 0:
        err_msg = stderr_bytes.decode("utf-8", errors="ignore")[-800:]
        raise RuntimeError(f"FFmpeg export failed: {err_msg}")

    if progress_cb:
        progress_cb(100, "Export complete!")
    return output_path

