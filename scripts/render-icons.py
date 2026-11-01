"""Render the Iqamah pin mark. Source of truth for store, adaptive, and notification icons."""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / "assets" / "brand"
IMAGES = ROOT / "assets" / "images"

GREEN = (15, 76, 69, 255)
SAND = (246, 244, 238, 255)
AMBER = (184, 116, 26, 255)
WHITE = (255, 255, 255, 255)


def pin_layer(size: int, fill: tuple[int, int, int, int], amber: bool) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    cx = size / 2
    radius = size * 0.20
    top = size * 0.24
    draw.ellipse((cx - radius, top, cx + radius, top + radius * 2), fill=fill)
    shoulder = top + radius * 1.25
    draw.polygon(
        [
            (cx - radius * 0.86, shoulder),
            (cx + radius * 0.86, shoulder),
            (cx, size * 0.80),
        ],
        fill=fill,
    )

    dome = Image.new("L", (size, size), 0)
    dome_draw = ImageDraw.Draw(dome)
    dome_w = radius * 1.15
    dome_h = radius * 0.95
    left = cx - dome_w / 2
    dome_top = top + radius * 0.62
    dome_draw.rounded_rectangle(
        (left, dome_top, left + dome_w, dome_top + dome_h),
        radius=dome_w / 2,
        fill=255,
    )
    # Keep only the upper arch plus a short stem so the cutout reads as a dome.
    stem = Image.new("L", (size, size), 0)
    ImageDraw.Draw(stem).rectangle(
        (left, dome_top + dome_h * 0.42, left + dome_w, dome_top + dome_h),
        fill=255,
    )
    arch = Image.new("L", (size, size), 0)
    ImageDraw.Draw(arch).pieslice(
        (left, dome_top, left + dome_w, dome_top + dome_h * 0.95),
        180,
        360,
        fill=255,
    )
    from PIL import ImageChops

    hole = ImageChops.lighter(arch, stem)
    alpha = ImageChops.subtract(image.getchannel("A"), hole)
    image.putalpha(alpha)

    if amber:
        dot = radius * 0.16
        dot_y = top + radius * 0.42
        draw = ImageDraw.Draw(image)
        draw.ellipse((cx - dot, dot_y - dot, cx + dot, dot_y + dot), fill=AMBER)
    return image


def compose(size: int, background: tuple[int, int, int, int] | None, fill: tuple[int, int, int, int], amber: bool) -> Image.Image:
    base = Image.new("RGBA", (size, size), background or (0, 0, 0, 0))
    base.alpha_composite(pin_layer(size, fill, amber))
    return base


def main() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    IMAGES.mkdir(parents=True, exist_ok=True)

    master = compose(1024, GREEN, SAND, amber=True)
    light = compose(1024, SAND, GREEN, amber=True)
    adaptive = compose(1024, None, SAND, amber=True)
    glyph = compose(96, None, WHITE, amber=False)

    master.save(BRAND / "icon-1024.png")
    light.save(BRAND / "light.png")
    adaptive.save(BRAND / "adaptive-foreground.png")
    glyph.save(BRAND / "notification-glyph.png")
    compose(96, GREEN, SAND, amber=True).save(BRAND / "icon-96.png")
    compose(60, GREEN, SAND, amber=True).save(BRAND / "icon-60.png")
    compose(40, GREEN, SAND, amber=False).save(BRAND / "icon-40.png")

    master.save(IMAGES / "icon.png")
    adaptive.save(IMAGES / "android-icon-foreground.png")
    Image.new("RGBA", (1024, 1024), GREEN).save(IMAGES / "android-icon-background.png")
    glyph.resize((1024, 1024), Image.Resampling.NEAREST).save(IMAGES / "android-icon-monochrome.png")
    light.resize((200, 200), Image.Resampling.LANCZOS).save(IMAGES / "splash-icon.png")
    master.resize((48, 48), Image.Resampling.LANCZOS).save(IMAGES / "favicon.png")


if __name__ == "__main__":
    main()
