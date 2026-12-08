"""Makes the CV's row pictures (/resume/), one per deliverable.

The slot beside a CV row is small and wide (about 130 x 58px on a laptop), so
a whole mockup shrunk into it can't be read. Each picture here is composed
for that shape from the project's own artwork, and all of them the same way:
the artwork on a colour, MARGIN from the left, top and right edges, running
off the bottom.

Run from the repository root after changing a recipe (needs Pillow). Stop
the dev server first: on Windows it can hold a picture open, and the write fails:

    python scripts/cv-thumbs.py

It writes src/assets/images/resume/thumbs/<row>.jpg; the row's file in
src/cv/ points at it with `thumb:`.
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

IMAGES = Path("src/assets/images")
OUT = IMAGES / "resume" / "thumbs"
W, H = 720, 320          # 2.25 : 1, the slot's shape at every width (style.css)
MARGIN = 40              # mounted artwork: from the left, top and right edges
ACROSS = W - 2 * MARGIN  # and so this wide
CORNER = 18              # the corners of screens and windows


def art(src):
    """The artwork alone, trimmed of any empty (transparent) border, so that
    MARGIN is measured to what can be seen."""
    im = Image.open(IMAGES / src).convert("RGBA")
    return im.crop(im.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox())


def across(im, width):
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def rounded(im):
    """`im` with rounded corners, as a screen or a window has."""
    corners = Image.new("L", im.size, 0)
    ImageDraw.Draw(corners).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=CORNER, fill=255)
    im.putalpha(corners)
    return im


def mount(background, *pieces):
    """Pastes (picture, x) pieces on the colour, all from the same top."""
    tile = Image.new("RGB", (W, H), background)
    for im, x in pieces:
        tile.paste(im, (x, MARGIN), im)
    return tile


def screens(sources, background, gap=20):
    """Phone screens side by side: the top of a screen is what tells one app
    from another."""
    width = (ACROSS - (len(sources) - 1) * gap) // len(sources)
    return mount(background, *[(rounded(across(art(src), width)), MARGIN + i * (width + gap))
                               for i, src in enumerate(sources)])


def sheet(src, background, window=False, start=0, focus=0.5):
    """The top of a publication, a website (`window`: rounded), a poster, a
    photo or a chart. `start` skips that share of its height first, when what
    matters is further down. A picture too short to run off the bottom at
    this width fills the height instead and loses its sides: `focus` is
    which part is kept (0 the left, 1 the right)."""
    im = across(art(src), ACROSS)
    skip = round(start * im.height)
    if im.height - skip >= H - MARGIN:
        im = im.crop((0, skip, im.width, im.height))
    else:
        im = art(src)
        im = im.crop((0, round(start * im.height), im.width, im.height))
        im = im.resize((round(im.width * (H - MARGIN) / im.height), H - MARGIN), Image.LANCZOS)
        left = round((im.width - ACROSS) * focus)
        im = im.crop((left, 0, left + ACROSS, im.height))
    return mount(background, (rounded(im) if window else im, MARGIN))


def zoom(src, left, top, width):
    """A window onto part of a map, `width` source pixels across, at twice
    the size it will be, so that lines drawn on it come out smooth."""
    im = Image.open(IMAGES / src).convert("RGBA")
    box = (left, top, left + width, top + round(width * H / ACROSS))
    assert box[2] <= im.width and box[3] <= im.height, f"{src}: window leaves the picture"
    return im.crop(box).resize((2 * ACROSS, 2 * H), Image.LANCZOS)


def boundary(mask, width):
    """A line `width` pixels wide just outside the white areas of `mask`."""
    return ImageChops.difference(mask.filter(ImageFilter.MaxFilter(2 * width + 1)), mask)


def county(src, background, window, paper=(236, 230, 214), ink=(34, 34, 34)):
    """Zoomed satellite imagery cut to a county: the land around it left as
    plain paper and its border inked, which is what makes it read as a map
    and not an aerial photo."""
    im = zoom(src, *window)
    sheet_of_paper = Image.new("RGBA", im.size, paper + (255,))
    sheet_of_paper.alpha_composite(im)
    inside = im.getchannel("A").point(lambda a: 255 if a > 128 else 0)
    sheet_of_paper.paste(ink, (0, 0), boundary(inside, 11))
    return mount(background, (rounded(across(sheet_of_paper, ACROSS)), MARGIN))


def land_cover(src, reference, background, window, line=(255, 255, 255)):
    """Zoomed land-cover classes as the model predicted them, pixel for pixel,
    with the forest's edge from the `reference` map (same extent) drawn over
    them: the reserve to find, and what the model found."""
    im = zoom(src, *window)
    r, g, b = zoom(reference, *window).convert("RGB").split()
    forest = ImageChops.multiply(
        ImageChops.multiply(r.point(lambda v: 255 if v < 80 else 0), g.point(lambda v: 255 if v > 80 else 0)),
        b.point(lambda v: 255 if v < 80 else 0))
    # generalise the edge, as a small map does: no rings round specks
    small = forest.resize((ACROSS // 2, H // 2), Image.BILINEAR).filter(ImageFilter.MedianFilter(9))
    forest = small.resize(im.size, Image.BICUBIC).point(lambda v: 255 if v > 127 else 0)
    im.paste(line, (0, 0), boundary(forest, 13))
    return mount(background, (rounded(across(im, ACROSS)), MARGIN))


def phones(folder, name, numbers):
    return [f"resume/{folder}/{name}-phone-{n}.png" for n in numbers]


TILES = {
    # data science
    "edm": lambda: land_cover("projects/edm/karura-prediction.png", "projects/edm/karura-reference.png",
                              (80, 132, 156), (230, 30, 560)),
    "landcover": lambda: county("resume/landcover/kajiado.png", (190, 150, 80), (0, 140, 520)),
    "iucn": lambda: sheet("projects/iucn/preview-bars.png", (36, 38, 46)),
    "power": lambda: sheet("projects/ren/bills.png", (170, 190, 210)),
    # product
    "jireh-app": lambda: screens(phones("jireh", "jireh", [1, 2, 3]), (122, 20, 160)),
    "leja-product": lambda: screens(phones("leja-ui", "leja", [1, 2, 3]), (0, 112, 76)),
    "carnayo": lambda: screens(phones("carnayo", "carnayo", [1, 3, 4]), (240, 165, 0)),
    "leja-associate": lambda: sheet("resume/leja/LDA4.png", (228, 140, 188), start=0.27),
    # publications
    "unfccc": lambda: sheet("projects/aetm/spread-01-cover.jpg", (47, 156, 160), focus=0.8),
    "inable": lambda: sheet("resume/inable/inable-mockup-2.png", (232, 104, 31)),
    "ciff": lambda: sheet("resume/ciff/ciff-mockup-2.png", (47, 111, 192), focus=1),
    "sid": lambda: sheet("projects/efw/EFW hero mockup.png", (38, 52, 100)),
    "afriyoccc": lambda: sheet("resume/afriyoccc/mockup-learn-play-act.png", (194, 24, 107), focus=1),
    "belva": lambda: sheet("resume/belva/spread-architects-view.jpg", (196, 174, 124)),
    "max-messenger": lambda: sheet("projects/max/spread-opener-what-max-collects.jpg", (110, 30, 45)),
    # identity, posters, web
    "kwetu": lambda: sheet("resume/kwetu/kwetu-01.png", (158, 52, 58), window=True),
    "lcoy": lambda: sheet("resume/lcoy/poster-register-to-exhibit.jpg", (150, 205, 150)),
    "qoba": lambda: sheet("resume/qoba/qoba-01.png", (45, 170, 225), start=0.12),
    "belva-homes": lambda: sheet("resume/belva-homes/belva-homes-04.png", (110, 70, 46), focus=1),
    "lizopendwa": lambda: sheet("resume/lizopendwa/lizopendwa-01.png", (178, 112, 68), start=0.2),
    "greenpeace": lambda: sheet("resume/greenpeace/greenpeace-01.png", (112, 184, 204)),
    "herbivore-design": lambda: sheet("resume/herbivore/herbivore-01.png", (146, 178, 66)),
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for row, make in TILES.items():
        make().save(OUT / f"{row}.jpg", quality=88, optimize=True)
    print(len(TILES), f"tiles {W} x {H}")
