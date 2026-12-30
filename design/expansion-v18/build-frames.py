from pathlib import Path
from PIL import Image, ImageOps

project = Path(__file__).resolve().parents[2]
design = project / "design"
source = design / "expansion-v17"
dest = design / "expansion-v18"
reference = Image.open(source / "rooms/guest-room-2b.png").convert("RGBA")

def frame(image):
    width, height = image.size
    result = image.convert("RGBA")
    # Copy the posts and corner ornaments at their original pixel size.
    for left, right, target in ((0, 25, 0), (359, 384, width - 25)):
        post = reference.crop((left, 0, right, height))
        # The innermost pixels of the reference include the room's tatami.
        # Carry the wood grain to the cut line before reusing the post.
        inside = (19, 25, 13) if left == 0 else (0, 6, 6)
        start, end, grain = inside
        post.paste(post.crop((grain, 29, grain + end - start, 211)), (start, 29))
        result.paste(post, (target, 0))
    # Repeat the grain at native scale using a mirrored strip. Every tile uses
    # the same beam profile, so its edge meets the next tile at the same height.
    for y0, y1 in ((0, 29), (211, height)):
        strip = reference.crop((95, y0, 285, y1))
        for i, x in enumerate(range(25, width - 25, strip.width)):
            grain = ImageOps.mirror(strip) if i % 2 else strip
            result.paste(grain.crop((0, 0, min(grain.width, width - 25 - x), grain.height)), (x, y0))
    assert result.crop((25,29,width-25,211)).tobytes() == image.convert("RGBA").crop((25,29,width-25,211)).tobytes()
    return result

assets = {}
for path in sorted(source.glob("rooms/*.png")) + [source / "stairs/straight.png"]:
    relative = path.relative_to(source)
    image = frame(Image.open(path))
    output = dest / relative
    output.parent.mkdir(parents=True, exist_ok=True)
    image.save(output)
    if relative.parts[0] == "rooms":
        room, blocks = path.stem.rsplit("-", 1)
        count = int(blocks[0])
        assert image.size == (count * 192, 224)
        game = (project / "game/assets/rooms") / f"{room}-{count//2}u.png"
    else:
        assert image.size == (192, 224)
        game = project / "game/assets/stairs/straight.png"
    game.write_bytes(output.read_bytes())
    assets[path.stem] = image
assert len(assets) == 37
preview = Image.new("RGBA", (1728, 672), "#f5e7ce")
for y, names in enumerate((
    ("guest-room-2b","straight","kitchen-6b"),
    ("tea-room-4b","straight","reception-4b"),
    ("courtyard-6b","straight","souvenir-shop-2b"),
)):
    x = 0
    for name in names:
        image = assets[name]
        preview.alpha_composite(image,(x,y*224))
        x += image.width
    assert x == preview.width
preview.convert("RGB").save(dest / "preview-shared-wood.png")
