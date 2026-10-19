#!/usr/bin/env python3
"""Derive the web brand assets from the Centurion visual identity artwork.

The design deliverables live in public/assets (the raw sheets exported from the
identity work). This script turns them into the small, web-ready PNGs the
dashboard actually loads, so the oversized source artwork is never shipped to
the browser:

    public/brand/logo-lockup.png     mark + "Centurion" + tagline lockup
    public/brand/mark.png            the helmet mark alone, transparent
    public/brand/icon-192.png        navy app tile
    public/brand/app-icon-512.png    navy app tile (PWA / install icon)
    public/brand/apple-touch-icon.png
    public/brand/favicon-32.png      navy app tile
    public/brand/favicon-16.png      navy app tile
    public/brand/favicon.ico         16/32/48 multi-size icon

Source geometry, measured on "Centurion Tech Logo on Navy.png" (2172x724): the
helmet mark occupies columns 430-718, the "Centurion" wordmark columns 752-1740
rows 240-412, and the tagline "From logs to action." columns 752-1740 rows
448-522. The brand's own palette:

    navy  #021236   plate
    white #ffffff   wordmark
    blue  #0c60f0 -> cyan #00ccfc -> #00e2fa   mark gradient and tagline

Usage, from anywhere in the repository:

    python3 apps/dashboard/scripts/generate-brand-assets.py

Requires Pillow and NumPy (pip install pillow numpy).
"""

from __future__ import annotations

import os

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
DASHBOARD = os.path.dirname(HERE)
PUBLIC = os.path.join(DASHBOARD, 'public')
SRC = os.path.join(PUBLIC, 'assets')
OUT = os.path.join(PUBLIC, 'brand')

# The artwork sits on a flat navy plate; keying is done against that colour.
PLATE = np.array([1.0, 11.0, 49.0], dtype=np.float32)
TILE_NAVY = (2, 18, 54, 255)

# Measured on the source sheet: (left, top, right, bottom).
MARK_BOX = (430, 176, 718, 510)
WORD_BOX = (752, 240, 1740, 412)
TAGLINE_BOX = (752, 448, 1740, 522)

# Lockup proportions, taken from the source sheet: the mark's cap height is
# about 1.55x the wordmark's, the gap between them about 0.22x.
MARK_CAP_RATIO = 1.55
MARK_GAP_RATIO = 0.22
TAGLINE_SCALE = 0.62
RIGHT_BLEED = 6


def key_artwork(source: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    """Lift bright artwork off the navy plate; the plate becomes transparent."""
    pixels = np.array(source.crop(box)).astype(np.float32)
    distance = np.abs(pixels - PLATE).max(axis=2)
    alpha = np.clip((distance - 22.0) / (70.0 - 22.0), 0.0, 1.0) ** 0.9
    return trim(Image.fromarray(np.dstack([pixels, alpha * 255]).astype(np.uint8), 'RGBA'))


def trim(image: Image.Image, pad: float = 0.0) -> Image.Image:
    """Crop to the visible alpha and optionally add relative padding."""
    alpha = np.array(image)[..., 3]
    rows, cols = np.where(alpha > 8)
    image = image.crop(
        (int(cols.min()), int(rows.min()), int(cols.max()) + 1, int(rows.max()) + 1)
    )
    if pad:
        width, height = image.size
        inset = int(max(width, height) * pad)
        canvas = Image.new('RGBA', (width + inset * 2, height + inset * 2), (0, 0, 0, 0))
        canvas.alpha_composite(image, (inset, inset))
        image = canvas
    return image


def fit(image: Image.Image, size: int, pad: float) -> Image.Image:
    """Centre the artwork inside a square canvas of the given pixel size."""
    image = trim(image)
    inner = size * (1 - pad * 2)
    width, height = image.size
    scale = min(inner / width, inner / height)
    resized = image.resize(
        (max(1, round(width * scale)), max(1, round(height * scale))), Image.LANCZOS
    )
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(
        resized, ((size - resized.size[0]) // 2, (size - resized.size[1]) // 2)
    )
    return canvas


def quantize(image: Image.Image, colors: int = 96) -> Image.Image:
    """Shrink flat-colour artwork without visible banding."""
    pixels = np.array(image)
    rgb = (
        Image.fromarray(pixels[..., :3], 'RGB')
        .quantize(colors=colors, method=Image.MEDIANCUT)
        .convert('RGB')
    )
    return Image.fromarray(
        np.dstack([np.array(rgb), pixels[..., 3]]).astype(np.uint8), 'RGBA'
    )


def navy_tile(mark: Image.Image, size: int, pad: float, radius: float = 0.22) -> Image.Image:
    """A rounded navy app tile with the mark centred in it."""
    scaled = fit(mark, size, pad)
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size * 4 - 1, size * 4 - 1], radius=int(size * 4 * radius), fill=255
    )
    mask = mask.resize((size, size), Image.LANCZOS)
    tile = Image.new('RGBA', (size, size), TILE_NAVY)
    tile.putalpha(mask)
    tile.alpha_composite(scaled)
    return tile


def build_lockup(mark: Image.Image, word: Image.Image, tagline: Image.Image) -> Image.Image:
    """Stack mark | (wordmark over tagline), keeping the sheet's proportions."""
    word_height = word.size[1]
    mark_height = round(word_height * MARK_CAP_RATIO)
    mark_width = max(1, round(mark.size[0] * mark_height / mark.size[1]))
    mark_scaled = mark.resize((mark_width, mark_height), Image.LANCZOS)
    gap = round(word_height * MARK_GAP_RATIO)

    tagline_scaled = tagline.resize(
        (max(1, round(tagline.size[0] * TAGLINE_SCALE)), max(1, round(tagline.size[1] * TAGLINE_SCALE))),
        Image.LANCZOS,
    )
    tagline_gap = round(tagline_scaled.size[1] * 0.30)

    text_block_height = word_height + tagline_gap + tagline_scaled.size[1]
    height = max(mark_height, text_block_height)
    width = mark_width + gap + max(word.size[0], tagline_scaled.size[0]) + RIGHT_BLEED

    lockup = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    lockup.alpha_composite(mark_scaled, (0, (height - mark_height) // 2))
    text_top = (height - text_block_height) // 2
    lockup.alpha_composite(word, (mark_width + gap, text_top))
    lockup.alpha_composite(tagline_scaled, (mark_width + gap, text_top + word_height + tagline_gap))
    return lockup


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    plate = Image.open(os.path.join(SRC, 'Centurion Tech Logo on Navy.png')).convert('RGB')

    mark = key_artwork(plate, MARK_BOX)
    word = key_artwork(plate, WORD_BOX)
    tagline = key_artwork(plate, TAGLINE_BOX)
    print('source: mark %dx%d  word %dx%d  tagline %dx%d' % (*mark.size, *word.size, *tagline.size))

    lockup = build_lockup(mark, word, tagline)
    target_width = 640
    if lockup.size[0] > target_width:
        lockup = lockup.resize(
            (target_width, max(1, round(lockup.size[1] * target_width / lockup.size[0]))),
            Image.LANCZOS,
        )
    quantize(lockup).save(os.path.join(OUT, 'logo-lockup.png'), optimize=True)
    print('logo-lockup.png            %dx%d' % lockup.size)

    mark_badge = fit(mark, 256, 0.02)
    quantize(mark_badge).save(os.path.join(OUT, 'mark.png'), optimize=True)
    print('mark.png                   %dx%d' % mark_badge.size)

    tiles = [
        (512, 0.16, 'app-icon-512.png'),
        (192, 0.16, 'icon-192.png'),
        (180, 0.16, 'apple-touch-icon.png'),
        (32, 0.14, 'favicon-32.png'),
        # 16px needs every pixel it can get: a tighter inset keeps the helmet
        # readable instead of dissolving into the tile.
        (16, 0.01, 'favicon-16.png'),
    ]
    for size, pad, name in tiles:
        navy_tile(mark, size, pad).save(os.path.join(OUT, name), optimize=True)
        print('%-26s %dx%d' % (name, size, size))

    navy_tile(mark, 64, 0.14).save(
        os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)]
    )
    print('favicon.ico                16/32/48')


if __name__ == '__main__':
    main()
