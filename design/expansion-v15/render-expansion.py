from pathlib import Path
import runpy

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent
V14 = ROOT.parent/"expansion-v14"
BASE = runpy.run_path(str(V14/"render-expansion.py"))
BLOCK, HEIGHT, FLOOR = 192, 224, 202
LANCZOS = Image.Resampling.LANCZOS
SHEETS = BASE["SHEETS"]
ROWS, COLUMNS = BASE["ROWS"], BASE["COLUMNS"]
NAMES = (
    ("guest-room","ห้องพัก"), ("onsen","ออนเซ็น"), ("restaurant","ห้องอาหาร"),
    ("kitchen","ครัว"), ("souvenir-shop","ร้านของฝาก"), ("reception","ต้อนรับ"),
    ("tea-room","ห้องชา"), ("laundry","ซักรีด"), ("yukata-rental","เช่ายูกาตะ"),
    ("courtyard","สวน"), ("massage","ห้องนวด"), ("workshop","เวิร์กช็อป"),
)
PLAN = (
    ((("guest-room",4),("tea-room",2)), (("onsen",6),)),
    ((("kitchen",6),), (("massage",2),("restaurant",4))),
    ((("laundry",2),("workshop",4)), (("courtyard",6),)),
    ((("reception",4),("souvenir-shop",2)), (("yukata-rental",6),)),
    ((("restaurant",6),), (("guest-room",2),("massage",4))),
)
ATLAS = ROOT/"source/furnishing-atlas.png"


def modules():
    image = BASE["open_rgb"](ATLAS)
    result = {}
    for index,(name,_) in enumerate(NAMES):
        row,column = divmod(index,4)
        # Trim the baked atlas beams. The room source supplies the finished frame.
        x0,x1 = column*362+6,(column+1)*362-6
        y0,y1 = ((40,358),(402,720),(765,1083))[row]
        tile = image.crop((x0,y0,x1,y1))
        height = 174
        width = round(tile.width*height/tile.height)
        result[name] = tile.resize((width,height),LANCZOS).convert("RGBA")
    return result


def fitted_bay(tile,width,left,level):
    # Fit by cropping the scene or reflecting a small amount of edge margin.
    # The scale of windows, furniture and illustration lines is constant.
    center = tile.width*(.25 if left else .75) if level == 2 else tile.width*.5
    max_start = max(0,tile.width-width)
    if width <= tile.width:
        start = max(0,min(max_start,round(center-width/2)))
        section = tile.crop((start,0,start+width,tile.height))
    else:
        pad = width-tile.width
        before = pad//2
        after = pad-before
        section = Image.new("RGBA",(width,tile.height))
        if before:
            section.paste(ImageOps.mirror(tile.crop((0,0,before,tile.height))),(0,0))
        section.paste(tile,(before,0))
        if after:
            section.paste(ImageOps.mirror(tile.crop(
                (tile.width-after,0,tile.width,tile.height))),(before+tile.width,0))
    if not left and level != 2:
        section = ImageOps.mirror(section)
    return section


def decorate_panel(raw,tile,blocks):
    isolated = BASE["silhouette"](raw)
    original = isolated.resize((round(isolated.width*HEIGHT/isolated.height),HEIGHT),LANCZOS)
    width = blocks*BLOCK
    left = (width-original.width)//2
    right = width-original.width-left
    result = Image.new("RGBA",(width,HEIGHT))
    grain = BASE["tile"]
    for y0,y1,margin in ((0,31,31),(31,205,21),(205,HEIGHT,21)):
        if y0 == 31:
            addition_l = fitted_bay(tile,left,True,blocks)
            addition_r = fitted_bay(tile,right,False,blocks)
        else:
            beam = original.crop((56,y0,112,y1))
            addition_l = grain(beam,left)
            addition_r = grain(ImageOps.mirror(beam),right)
        result.paste(addition_l,(margin,y0))
        result.paste(addition_r,(width-margin-right,y0))
        result.paste(original.crop((0,y0,margin,y1)),(0,y0))
        result.paste(original.crop((margin,y0,original.width-margin,y1)),(left+margin,y0))
        result.paste(original.crop((original.width-margin,y0,original.width,y1)),(width-margin,y0))
        if y0 == 31:
            draw = ImageDraw.Draw(result)
            # A slim wooden mullion at each seam visually joins the furnished bays.
            for x in (left+margin-3,width-margin-right):
                draw.line((x,y0,x,y1-2),fill="#63432d",width=1)
                draw.line((x+1,y0,x+1,y1-2),fill="#b97949",width=2)
    # Compare the core minus the new mullions and verify the retained corner faces.
    assert result.crop((left+21,31,width-right-21,205)).tobytes() == original.crop(
        (21,31,original.width-21,205)).tobytes()
    assert result.crop((0,0,28,29)).tobytes() == original.crop((0,0,28,29)).tobytes()
    assert result.crop((width-28,0,width,29)).tobytes() == original.crop(
        (original.width-28,0,original.width,29)).tobytes()
    return result


def save_rooms():
    destination = ROOT/"rooms"
    destination.mkdir(exist_ok=True)
    supplements = modules()
    rooms = {}
    for filename, names in SHEETS.items():
        sheet = BASE["open_rgb"](ROOT/"source"/filename)
        for name,(top,bottom) in zip(names,ROWS):
            for blocks,(left,right) in zip((2,4,6),COLUMNS):
                panel = sheet.crop((left,top,right,bottom))
                asset = decorate_panel(panel,supplements[name],blocks)
                asset.save(destination/f"{name}-{blocks}b.png")
                rooms[name,blocks] = asset
    return rooms


def building(rooms, stair):
    margin = 24
    shaft = margin+6*BLOCK
    scene = Image.new("RGBA",(13*BLOCK+2*margin,5*HEIGHT+2*margin),"#f5e7ce")
    species = ("rabbit","bear","calico-cat","sika-deer","red-panda")
    for row,(left,right) in enumerate(PLAN):
        y = margin+row*HEIGHT
        for x,sequence in ((margin,left),(shaft+BLOCK,right)):
            start = x
            for name,blocks in sequence:
                scene.alpha_composite(rooms[name,blocks],(x,y))
                x += blocks*BLOCK
            assert x == start+6*BLOCK
        scene.alpha_composite(stair,(shaft,y))
        for animal,x in (("fox",shaft-123-row*67),(species[row],shaft+BLOCK+154+row*65)):
            feet = y+FLOOR
            ImageDraw.Draw(scene).ellipse((x-24,feet-3,x+24,feet+2),fill="#8a6443")
            scene.alpha_composite(BASE["character"](animal),(x-77,feet-144))
    scene.convert("RGB").save(ROOT/"preview-rooms-stairs.png")


def comparison(rooms):
    label_width, gap, header = 156, 16, 58
    columns = (2,4,6)
    width = label_width+sum(size*BLOCK for size in columns)+4*gap
    height = header+len(NAMES)*(HEIGHT+gap)
    panel = Image.new("RGBA",(width,height),"#f8ebd5")
    draw = ImageDraw.Draw(panel)
    font = ImageFont.truetype("C:/Windows/Fonts/LeelawUI.ttf",24)
    heading = ImageFont.truetype("C:/Windows/Fonts/leelawdb.ttf",26)
    x = label_width+gap
    for size in columns:
        draw.text((x+size*BLOCK/2,28),f"{size} บล็อก",font=heading,
                  fill="#523924",anchor="mm")
        x += size*BLOCK+gap
    for row,(name,th) in enumerate(NAMES):
        y = header+row*(HEIGHT+gap)
        draw.text((gap,y+HEIGHT/2),th,font=font,fill="#523924",anchor="lm")
        x = label_width+gap
        for size in columns:
            panel.alpha_composite(rooms[name,size],(x,y))
            x += size*BLOCK+gap
    panel.convert("RGB").save(ROOT/"preview-room-comparison.png")


def verify(rooms, stair):
    assert len(rooms) == 36
    assert set(rooms) == {(name,size) for name,_ in NAMES for size in (2,4,6)}
    for (name,size),asset in rooms.items():
        assert asset.size == (size*BLOCK,HEIGHT), (name,size)
    assert stair.size == (BLOCK,HEIGHT)
    assert (ROOT/"stairs/straight.png").read_bytes() == (V14/"stairs/straight.png").read_bytes()
    for filename,size in (("preview-rooms-stairs.png",(2544,1168)),
                          ("preview-room-comparison.png",(2524,2938))):
        with Image.open(ROOT/filename) as im:
            assert im.size == size,(filename,im.size)
            im.verify()


def inventory():
    files = {p.relative_to(ROOT).as_posix(): "" for p in ROOT.rglob("*") if p.is_file()}
    files["file-list.txt"] = ""
    for name in files:
        if name.endswith(".png"):
            with Image.open(ROOT/name) as image:
                files[name] = f" | {image.width} x {image.height} px"
    (ROOT/"file-list.txt").write_text(
        "\n".join(name+files[name] for name in sorted(files))+"\n",encoding="utf-8")


if __name__ == "__main__":
    rooms = save_rooms()
    with Image.open(ROOT/"stairs/straight.png") as image:
        stair = image.convert("RGBA")
    building(rooms,stair)
    comparison(rooms)
    verify(rooms,stair)
    inventory()

