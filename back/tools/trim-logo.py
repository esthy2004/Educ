"""Detoure le logo EDUFLOW (fond blanc -> transparent) et exporte les assets de l'app.

Entree : back/images/Logo Eduflow _ apprendre, gérer, réussir.png

Sorties :
  frontend/src/assets/branding/eduflow-mark.png        embleme detoure (vert d'origine, fonds clairs)
  frontend/src/assets/branding/eduflow-mark-light.png  embleme detoure et eclairci (fonds sombres)
  frontend/public/favicon.png                         icone d'onglet (fond blanc, lisible partout)
  frontend/public/apple-touch-icon.png                icone Apple (fond blanc, iOS ignore l'alpha)

Lancer depuis la racine du projet : python back/tools/trim-logo.py
"""

from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "back" / "images" / "Logo Eduflow _ apprendre, gérer, réussir.png"
OUT = ROOT / "frontend" / "src" / "assets" / "branding"
PUBLIC = ROOT / "frontend" / "public"

# Un pixel est "fond" s'il est quasi blanc et neutre (le vert clair du dessin est plus sature).
WHITE_MIN = 232
NEUTRAL_SPREAD = 14


def is_background(pixel: tuple[int, int, int]) -> bool:
    r, g, b = pixel[:3]
    return min(r, g, b) >= WHITE_MIN and (max(r, g, b) - min(r, g, b)) <= NEUTRAL_SPREAD


def remove_white_matte(image: Image.Image) -> Image.Image:
    """Rend transparents les blancs relies au bord, puis adoucit la frange anti-aliasee."""
    image = image.convert("RGB")
    width, height = image.size
    pixels = image.load()
    alpha = Image.new("L", (width, height), 255)
    alpha_pixels = alpha.load()

    # 1. Propagation depuis le bord : seul le fond exterieur devient transparent.
    seen = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()
    for x in range(width):
        queue.append((x, 0))
        queue.append((x, height - 1))
    for y in range(height):
        queue.append((0, y))
        queue.append((width - 1, y))
    while queue:
        x, y = queue.popleft()
        if not (0 <= x < width and 0 <= y < height):
            continue
        index = y * width + x
        if seen[index]:
            continue
        seen[index] = 1
        if not is_background(pixels[x, y]):
            continue
        alpha_pixels[x, y] = 0
        queue.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))

    # 2. Blancs purs restants (interstices internes du dessin).
    for y in range(height):
        for x in range(width):
            if alpha_pixels[x, y] and min(pixels[x, y]) >= 250:
                alpha_pixels[x, y] = 0

    # 3. Frange anti-aliasee : alpha progressif + couleur "deblanchie".
    soft_pixels = alpha.load()
    for y in range(height):
        for x in range(width):
            if alpha_pixels[x, y] == 0:
                continue
            touches_background = any(
                0 <= x + dx < width
                and 0 <= y + dy < height
                and alpha_pixels[x + dx, y + dy] == 0
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
            )
            if not touches_background:
                continue
            r, g, b = pixels[x, y]
            whiteness = min(r, g, b)
            if whiteness < 170:
                continue
            coverage = max(0.0, min(1.0, (255 - whiteness) / 85))
            soft_pixels[x, y] = int(round(255 * coverage))
            if coverage > 0.02:
                pixels[x, y] = tuple(
                    max(0, min(255, int(round((channel - (1 - coverage) * 255) / coverage))))
                    for channel in (r, g, b)
                )

    result = image.convert("RGBA")
    result.putalpha(alpha)
    return result


def trim_to_content(image: Image.Image, pad: int = 8) -> Image.Image:
    box = image.getbbox()
    if box is None:
        return image
    left, top, right, bottom = box
    return image.crop(
        (
            max(0, left - pad),
            max(0, top - pad),
            min(image.width, right + pad),
            min(image.height, bottom + pad),
        )
    )


def lighten(image: Image.Image, amount: float = 0.68) -> Image.Image:
    """Eclaircit le dessin pour le poser sur un fond sombre."""
    result = image.copy()
    pixels = result.load()
    for y in range(result.height):
        for x in range(result.width):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            pixels[x, y] = (
                int(round(r + (255 - r) * amount)),
                int(round(g + (255 - g) * amount)),
                int(round(b + (255 - b) * amount)),
                a,
            )
    return result


def on_white(image: Image.Image, size: int, pad_ratio: float = 0.12) -> Image.Image:
    """Icone opaque : iOS ignore l'alpha, on aplatit donc sur blanc."""
    canvas = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    inner = round(size * (1 - 2 * pad_ratio))
    scaled = image.copy()
    scaled.thumbnail((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(
        scaled, ((size - scaled.width) // 2, (size - scaled.height) // 2)
    )
    return canvas.convert("RGB")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    source = Image.open(SRC)

    # Embleme seul (sans le texte EDUFLOW ni la baseline), recadre sur le dessin.
    scale = source.width / 512
    emblem = source.crop(
        (
            int(30 * scale),
            int(15 * scale),
            int(485 * scale),
            int(295 * scale),
        )
    )
    mark = trim_to_content(remove_white_matte(emblem))
    mark = mark.resize((round(mark.width * 0.6), round(mark.height * 0.6)), Image.LANCZOS)
    mark.save(OUT / "eduflow-mark.png", optimize=True)
    mark_light = lighten(mark)
    mark_light.save(OUT / "eduflow-mark-light.png", optimize=True)
    on_white(mark, 192).save(PUBLIC / "favicon.png", optimize=True)
    on_white(mark, 180).save(PUBLIC / "apple-touch-icon.png", optimize=True)
    print("mark", mark.size)


if __name__ == "__main__":
    main()
