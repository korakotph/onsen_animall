from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent
DESIGN = ROOT.parent
SOURCE = ROOT/"source"
BLOCK, HEIGHT, FLOOR = 192, 224, 202
LANCZOS = Image.Resampling.LANCZOS
SHEETS = {
    "generated-image.png": ("guest-room", "onsen", "restaurant"),
    "generated-image2.png": ("kitchen", "souvenir-shop", "reception"),
    "generated-image3.png": ("tea-room", "laundry", "yukata-rental"),
    "generated-image4.png": ("courtyard", "massage", "workshop"),
}
ROWS = ((0,300), (301,588), (589,887))
COLUMNS = ((0,325), (326,896), (897,1774))
LAYERS = (
    ("guest-room", "onsen", "fox", "rabbit"),
    ("kitchen", "restaurant", "fox", "bear"),
    ("courtyard", "massage", "fox", "calico-cat"),
    ("reception", "souvenir-shop", "fox", "sika-deer"),
    ("workshop", "yukata-rental", "fox", "red-panda"),
)


def open_rgb(path):
    with Image.open(path) as image:
        return image.convert("RGB")


def silhouette(source):
    # All supplied panels have a closed, dark outer ink line on a light sheet.
    dark = source.getchannel("G").point(lambda value: 255 if value < 112 else 0)
    bounds = dark.getbbox()
    crop = source.crop(bounds)
    dark = dark.crop(bounds)
    alpha = Image.new("L", crop.size)
    draw = ImageDraw.Draw(alpha)
    for y in range(crop.height):
        extent = dark.crop((0, y, crop.width, y+1)).getbbox()
        if extent:
            draw.line((extent[0], y, extent[2]-1, y), fill=255)
    crop.putalpha(alpha)
    return crop


def tile(texture, width):
    result = Image.new("RGBA", (width, texture.height))
    for i,x in enumerate(range(0,width,texture.width)):
        result.paste(texture if i % 2 == 0 else ImageOps.mirror(texture), (x,0))
    return result


def material(source, box, height):
    texture = source.crop(box)
    return texture.resize((round(texture.width*height/texture.height), height), LANCZOS)


def room_wing(art, ref, width, wet, side):
    wing = Image.new("RGBA", (width,HEIGHT))
    wing.paste(tile(art.crop((55,0,112,31)),width),(0,0))
    wall = material(ref,(805,113,830,155),127)
    if wet:
        wall = ImageOps.colorize(ImageOps.grayscale(wall), "#76482c", "#dba56e")
    wall = wall.convert("RGBA")
    wing.paste(tile(wall,width),(0,31))
    shoji = material(ref,(145,80,241,124),40).convert("RGBA")
    # These are the added wall returns inside the room's original frame.
    wing.paste(tile(shoji,width),(0,39))
    draw = ImageDraw.Draw(wing)
    draw.rectangle((0,37,width-1,40), fill="#8c5838")
    draw.rectangle((0,78,width-1,81), fill="#8c5838")
    draw.rectangle((0,150,width-1,156), fill="#9a6844")
    draw.line((0,151,width-1,151), fill="#cd9a65")
    floor = material(ref,(1611,235,1653,262),49)
    if wet:
        floor = ImageOps.colorize(ImageOps.grayscale(floor), "#7f4b2c", "#e7b278")
    floor = floor.convert("RGBA")
    wing.paste(tile(floor,width),(0,156))
    edge = width-4 if side == "left" else 0
    draw.rectangle((edge,31,edge+3,155), fill="#8b5636")
    draw.line((edge+1,31,edge+1,155), fill="#bc8050")
    if wet:
        for y in (169,184,200):
            draw.line((0,y,width-1,y),fill="#9d643c")
    else:
        for x in range(23,width,61):
            shift = -8 if side == "left" else 8
            draw.line((x-shift,157,x,204), fill="#9f8d54", width=1)
    wing.paste(tile(art.crop((53,205,112,HEIGHT)),width),(0,205))
    return wing


def extend_room(panel, ref, width, wet):
    cutout = silhouette(panel)
    art = cutout.resize((round(cutout.width*HEIGHT/cutout.height),HEIGHT),LANCZOS)
    left = (width-art.width)//2
    right = width-art.width-left
    result = Image.new("RGBA", (width,HEIGHT))
    wings = (room_wing(art,ref,left,wet,"left"), room_wing(art,ref,right,wet,"right"))
    for y0,y1,margin in ((0,31,31),(31,205,21),(205,HEIGHT,21)):
        result.paste(wings[0].crop((0,y0,left,y1)),(margin,y0))
        result.paste(wings[1].crop((0,y0,right,y1)),(width-margin-right,y0))
        result.paste(art.crop((0,y0,margin,y1)),(0,y0))
        result.paste(art.crop((margin,y0,art.width-margin,y1)),(left+margin,y0))
        result.paste(art.crop((art.width-margin,y0,art.width,y1)),(width-margin,y0))
    return result, art

def stairs(template):
    # Assemble a single painting inside the matching four room-frame pieces.
    painting = open_rgb(SOURCE/"staircase.png")
    core = painting.crop((30,101,1131,1279)).resize((158,181),LANCZOS)
    result = Image.new("RGBA",(BLOCK,HEIGHT))
    result.paste(core,(17,26))
    result.paste(tile(template.crop((40,0,117,26)),BLOCK),(0,0))
    result.paste(tile(template.crop((40,207,117,HEIGHT)),BLOCK),(0,207))
    result.paste(template.crop((0,0,29,29)),(0,0))
    result.paste(template.crop((template.width-29,0,template.width,29)),(BLOCK-29,0))
    result.paste(template.crop((0,29,17,207)),(0,29))
    result.paste(template.crop((template.width-17,29,template.width,207)),(BLOCK-17,29))
    result.paste(template.crop((0,207,17,HEIGHT)),(0,207))
    result.paste(template.crop((template.width-17,207,template.width,HEIGHT)),(BLOCK-17,207))
    return result


def character(species):
    if species == "fox":
        path = DESIGN.parent/"game/assets/animals/fox-staff.png"
    else:
        path = DESIGN/"expansion-v2/animals"/f"{species}-staff.png"
    with Image.open(path) as image:
        return image.convert("RGBA").resize((154,154),LANCZOS)


def preview(assets, stair):
    margin = 24
    width = 5*BLOCK+2*margin
    height = len(LAYERS)*HEIGHT+2*margin
    result = Image.new("RGBA", (width,height), "#f5e6cd")
    for floor,(left,right,left_species,right_species) in enumerate(LAYERS):
        y = margin+floor*HEIGHT
        for asset,x in ((assets[left,2],margin),
                        (stair,margin+2*BLOCK),
                        (assets[right,2],margin+3*BLOCK)):
            result.alpha_composite(asset,(x,y))
        for species,x in ((left_species,margin+305),(right_species,margin+3*BLOCK+84)):
            feet = y+FLOOR
            ImageDraw.Draw(result).ellipse((x-22,feet-3,x+22,feet+2), fill="#876243")
            result.alpha_composite(character(species), (x-77,feet-144))
    result.convert("RGB").save(ROOT/"preview-rooms-stairs.png")


def verify_assets(assets, stair, source_at_scale):
    assert len(assets) == 36
    for key, image in assets.items():
        _, blocks = key
        assert image.size == (BLOCK*blocks,HEIGHT), key
        assert image.getbbox() == (0,0,BLOCK*blocks,HEIGHT), key
        original = source_at_scale[key]
        # The pictured room, left and right frame trim are transferred at a uniform scale.
        left = (image.width-original.width)//2
        for y0,y1,margin in ((0,31,31),(31,205,21),(205,HEIGHT,21)):
            original_core = original.crop((margin,y0,original.width-margin,y1))
            final_core = image.crop((left+margin,y0,left+original.width-margin,y1))
            assert original_core.tobytes() == final_core.tobytes(), key
            for x, ox in ((0,0),(image.width-margin,original.width-margin)):
                assert image.crop((x,y0,x+margin,y1)).tobytes() == original.crop(
                    (ox,y0,ox+margin,y1)).tobytes(), key
    assert stair.size == (BLOCK,HEIGHT)
    for floor in (30,110,200,212):
        assert stair.getpixel((8,floor))[3] == 255
        assert stair.getpixel((BLOCK-9,floor))[3] == 255


def inventory():
    files = {p.relative_to(ROOT).as_posix(): "" for p in ROOT.rglob("*") if p.is_file()}
    files["file-list.txt"] = ""
    for file in files:
        if file.endswith(".png"):
            with Image.open(ROOT/file) as image:
                files[file] = f" | {image.width} x {image.height} px"
    (ROOT/"file-list.txt").write_text(
        "\n".join(name+files[name] for name in sorted(files))+"\n",encoding="utf-8")


if __name__ == "__main__":
    (ROOT/"rooms").mkdir(exist_ok=True)
    (ROOT/"stairs").mkdir(exist_ok=True)
    assets, scaled = {}, {}
    reference = open_rgb(SOURCE/"generated-image.png")
    for file, names in SHEETS.items():
        sheet = open_rgb(SOURCE/file)
        for name, (top,bottom) in zip(names,ROWS):
            for blocks,(left,right) in zip((2,4,6),COLUMNS):
                panel = sheet.crop((left,top,right,bottom))
                asset, original = extend_room(panel,reference,blocks*BLOCK,
                                              name in ("onsen","laundry"))
                assets[name,blocks] = asset
                scaled[name,blocks] = original
                asset.save(ROOT/f"rooms/{name}-{blocks}b.png")
    stair = stairs(scaled["guest-room",2])
    stair.save(ROOT/"stairs/straight.png")
    verify_assets(assets, stair, scaled)
    preview(assets, stair)
    inventory()



