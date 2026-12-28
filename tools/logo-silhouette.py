"""
Partner / client logos -> one single-colour silhouette each.

Logos arrive however the brand sent them: JPEG on white, PNG on black, a
link-share card, artwork on transparency. Dropped in as-is they read as pasted
screenshots, and dark marks vanish on a dark ground. A uniform one-colour wall
is the standard treatment, so each mark is reduced to a silhouette in one
colour with its background knocked out to transparency.

Requires Pillow (pip install pillow). Usage:

    python tools/logo-silhouette.py --colour "#1c1c1c"

Sources are read from docs/logos/ and written to src/assets/logos/<slug>.png.
List them in SOURCES below. Use the identity's text colour (or ground colour,
for a reversed wall) as --colour.

Height is normalised to 240px, twice what a wall usually renders, so the
browser always downscales and the marks stay crisp on a 2x display. Optical
balance between a square crest and a wide wordmark is the layout's job (equal
cells, see docs/LESSONS.md "Logos"), not this script's.

If a brand's guidelines require its exact colours, put its official mono or
reversed asset straight into src/assets/logos and leave it out of SOURCES.
Always hold written permission to display each mark.
"""

import argparse
from pathlib import Path

from PIL import Image

TARGET_H = 240
FLOOR = 0.06  # JPEG ringing around type; below this is noise, not artwork
GAIN = 1.35  # lifts mid-tones to solid without hardening anti-aliased edges

ROOT = Path(__file__).resolve().parent.parent

# slug -> options.
#   file:  source filename in docs/logos/
#   gain:  raise for pastel or thin line marks that key to a ghost (2.0-4.5)
#   inset: pixels to crop off each edge first, for screenshot frames; a 1px
#          grey border keys to a half-opaque rectangle that becomes the
#          bounding box, i.e. a visible panel around the logo
SOURCES: dict[str, dict] = {
    # "acme": {"file": "Acme logo.png"},
    # "pastel-brand": {"file": "pastel.jpeg", "gain": 3.0},
    # "screenshot-brand": {"file": "screenshot.png", "inset": 2},
}


def luminance(px: tuple[int, ...]) -> float:
    r, g, b = px[:3]
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255


def mask_for(im: Image.Image, gain: float) -> Image.Image:
    """Alpha mask of the artwork, whatever it was drawn on."""
    w, h = im.size
    corners = [im.getpixel(p) for p in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2))]

    # Transparent source: the alpha channel already IS the silhouette.
    if all(c[3] < 128 for c in corners):
        return im.getchannel("A")

    # Otherwise: distance from the BACKGROUND tone, normalised by how far the
    # artwork could travel from it. Keying against the source's own background
    # rather than against black is what keeps a white wordmark on a grey card
    # a wordmark instead of a solid slab.
    bg = sum(luminance(c) for c in corners) / len(corners)
    on_light = bg > 0.5
    span = bg if on_light else (1.0 - bg)
    if span < 0.05:
        raise ValueError("background tone leaves no contrast to key against")

    px = im.load()
    out = Image.new("L", (w, h))
    op = out.load()
    for y in range(h):
        for x in range(w):
            lum = luminance(px[x, y])
            m = (bg - lum) / span if on_light else (lum - bg) / span
            m = max(0.0, (m - FLOOR) / (1.0 - FLOOR)) * gain
            op[x, y] = min(255, int(m * 255))
    return out


def convert(slug: str, opts: dict, colour: tuple[int, int, int]) -> None:
    src = ROOT / "docs" / "logos" / opts["file"]
    im = Image.open(src).convert("RGBA")

    inset = opts.get("inset", 0)
    if inset:
        im = im.crop((inset, inset, im.width - inset, im.height - inset))

    alpha = mask_for(im, opts.get("gain", GAIN))
    box = alpha.point(lambda v: 255 if v > 8 else 0).getbbox()
    if box:
        alpha = alpha.crop(box)

    w, h = alpha.size
    alpha = alpha.resize((max(1, round(w * TARGET_H / h)), TARGET_H), Image.LANCZOS)

    # Transparent pixels keep the silhouette's RGB, so there is no dark halo
    # when the browser interpolates during downscale.
    out = Image.new("RGBA", alpha.size, (*colour, 0))
    out.paste(Image.new("RGBA", alpha.size, (*colour, 255)), (0, 0), alpha)
    out.putalpha(alpha)

    dest = ROOT / "src" / "assets" / "logos" / f"{slug}.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    out.save(dest, optimize=True)
    print(f"{slug:16s} {im.size} -> {out.size}  {dest.relative_to(ROOT)}")


def hex_colour(value: str) -> tuple[int, int, int]:
    h = value.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--colour", required=True, help="silhouette colour, e.g. #1c1c1c")
    args = parser.parse_args()

    if not SOURCES:
        print("No logos listed. Add entries to SOURCES in tools/logo-silhouette.py.")
    for slug, opts in SOURCES.items():
        convert(slug, opts, hex_colour(args.colour))
