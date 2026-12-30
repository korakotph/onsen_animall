'use strict';
(function () {
  const C = Ryokan.config;
  const W = C.CELL_W, S = C.BLOCK_W, H = C.CELL_H, F = C.FLOOR;

  const POST = 25, FLOWER = 34, EDGE = 64, STAIR_EDGE = 40, FLOOR_TOP = 211;
  const LEFT_POST = 12, RIGHT_POST = POST - LEFT_POST; // Dimensions of the common wooden frame in the source art.
  const A = C.ASSETS, SP = A.animals;
  const { ANIMAL } = Ryokan.Sim;
  const BUBBLES = ['angry', 'hungry', 'tired', 'happy', 'neutral', 'confirm', 'cancel'];

  // ภาพของสัตว์: own = มีภาพของชนิดและชุดนี้จริง ถ้าไม่มีใช้ตัวแทนพร้อมป้ายชื่อ
  Ryokan.spriteOf = function (species, outfit) {
    const mine = SP.species[species];
    const set = mine && (mine[outfit] || mine.staff);
    return { set: set || SP.species[SP.fallback].staff, own: !!(mine && mine[outfit]), scale: set ? 1 : ANIMAL[species].heightPercent / ANIMAL[SP.fallback].heightPercent };
  };

  // ภาพห้องและบันไดจาก imageSet ในสเปก: ชื่อในโค้ด -> ที่อยู่ไฟล์ ชุด placeholder คือยังไม่มีภาพ
  Ryokan.setFiles = function (rooms = Ryokan.data.rooms) {
    const files = {}, at = (x) => '../' + x.imagePath.replace('{set}', x.imageSet);
    if (rooms.imageSet !== 'placeholder') {
      for (const { id } of rooms.rooms) for (let n = 1; n <= C.MAX_GROUP; n++) files[id + '-' + n] = at(rooms).replace('{id}', id).replace('{blocks}', n * C.ROOM_SPAN);
    }
    if (rooms.stairs.imageSet !== 'placeholder') files.stairs = at(rooms.stairs);
    return files;
  };

  // รายการไฟล์ทั้งหมดมาจาก ASSETS ใน config.js: ชื่อในโค้ด -> ที่อยู่ไฟล์
  Ryokan.imageFiles = function () {
    const files = {}, path = (p) => A.root + p + A.ext;
    for (const type of Object.keys(C.ROOMS)) {
      for (let n = 1; n <= C.MAX_GROUP; n++) files[type + '-' + n] = path(A.rooms.replace('{type}', type).replace('{size}', n));
    }
    files.stairs = path(A.stairs);
    for (const outfits of Object.values(SP.species)) for (const set of Object.values(outfits)) for (const p of [set.stand, ...set.walk]) files[p] = path(p);
    for (const name of BUBBLES) files['icon-' + name] = Ryokan.icon(name);
    return files;
  };

  // set = ไฟล์ของชุดภาพที่ใช้ทับ ถ้าไฟล์ไหนโหลดไม่ได้กลับไปใช้ไฟล์ใน assets/
  Ryokan.loadImages = function (set = A.useSpecImageSet ? Ryokan.setFiles() : {}) {
    const files = Ryokan.imageFiles();
    const loadOne = (src) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(src));
      img.src = src;
    });
    // โหลดพร้อมกันไม่เกิน 4 ไฟล์และลองซ้ำ เพราะเซิร์ฟเวอร์ static ขนาดเล็กตัดการเชื่อมต่อเมื่อถูกขอพร้อมกันมาก
    const queue = Object.entries(files);
    const images = {};
    const worker = async () => {
      while (queue.length) {
        const [name, own] = queue.shift();
        let path = set[name] || own;
        for (let attempt = 1; !images[name]; attempt++) {
          try { images[name] = await loadOne(path); } catch (err) {
            if (attempt === 3 && path !== own) { console.warn('ไม่มีภาพ', path, 'ใช้', own); path = own; attempt = 0; continue; }
            if (attempt === 3) throw err;
            await new Promise((r) => setTimeout(r, 300 * attempt));
          }
        }
      }
    };
    return Promise.all([worker(), worker(), worker(), worker()]).then(() => images);
  };

  class Renderer {
    constructor(canvas, images) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.images = images;
      this.dpr = 1;
    }

    resize(w, h) {
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
    }

    draw(state) {
      const { ctx, dpr } = this;
      const cam = state.camera;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      const sky = ctx.createLinearGradient(0, 0, 0, cam.h);
      sky.addColorStop(0, '#DCE6D8');
      sky.addColorStop(1, '#FFF3DD');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, cam.w, cam.h);

      const z = cam.zoom * dpr;
      ctx.setTransform(z, 0, 0, z, (cam.w / 2 - cam.x * cam.zoom) * dpr, (cam.h / 2 - cam.y * cam.zoom) * dpr);
      const [x0, y0] = cam.toWorld(0, 0), [x1, y1] = cam.toWorld(cam.w, cam.h);
      this.view = { x0, y0, x1, y1 };
      this.ground(cam);
      if (state.placing) this.grid(state, cam.zoom);
      this.building(state.building, z * H < 8);
      if (state.ghost) this.ghost(state.ghost, cam.zoom);
      this.animals(state.sim, cam.zoom);
    }

    ground(cam) {
      const { ctx } = this;
      const [x0] = cam.toWorld(0, 0);
      const [x1, y1] = cam.toWorld(cam.w, cam.h);
      ctx.fillStyle = '#A5A16A';
      ctx.fillRect(x0, -F - 6, x1 - x0, Math.max(0, y1 + F + 6));
      ctx.fillStyle = '#D9BE93';                       // ทางเดินหน้าอาคาร
      ctx.fillRect(x0, -F, x1 - x0, F + 14);
      ctx.fillStyle = '#493428';
      ctx.fillRect(x0, 14, x1 - x0, 3);
    }

    // อยู่ในจอตามแนวตั้งหรือไม่ อาคารสูงไม่จำกัดจึงวาดเฉพาะที่เห็น
    visible(y0, y1) { return y1 > this.view.y0 && y0 < this.view.y1; }

    // far = ชั้นสูงไม่ถึง 8 px บนจอ คานและเสาเล็กกว่าหนึ่งพิกเซล จึงวาดแค่ภาพห้อง
    building(b, far) {
      if (far) {
        for (const g of b.groups()) if (this.visible(-(g.r + 1) * H, -g.r * H)) this.room(g);
        for (const s of b.stairStacks()) this.stairs(s);
        return;
      }
      for (const g of b.groups()) if (this.visible(-(g.r + 1) * H, -g.r * H)) this.room(g, b);
      for (const s of b.stairStacks()) this.stairs(s, b);
      const joints = b.groups().concat(b.pieces().filter(({ type }) => type === 'stairs'));
      for (const { c, r } of joints) this.sharedPost(b, c, r);
      this.levelBeams(b, joints);
    }

    levelBeams(building, joints) {
      const img = this.images['guest-room-1'];
      const sx = img.width / W, sy = img.height / H;
      const rows = new Map();
      for (const { c, r, type } of building.pieces()) {
        const y = -(r + 1) * H;
        if (!this.visible(y - 13, y + H)) continue;
        if (!rows.has(r)) rows.set(r, []);
        const runs = rows.get(r);
        const end = c + Ryokan.spanOf(type);
        const previous = runs[runs.length - 1];
        if (previous?.end === c) previous.end = end;
        else runs.push({ start: c, end });
      }
      for (const [r, runs] of rows) {
        const y = -(r + 1) * H;
        for (const { start, end } of runs) {
          const span = end - start;
          const stacked = Array.from({ length: span }, (_, i) => start + i)
            .some((col) => building.get(col, r + 1));
          const inset = stacked ? H - FLOOR_TOP : 0;
          // The floor edge above and the roof rail below share one uninterrupted beam.
          const beamHeight = stacked ? 26 : 29;
          this.woodBand(img, sx, sy, start * S, y - inset, span * S, beamHeight, 5, 24);
          const beamCenter = y - inset + beamHeight / 2;
          if (!r) {
            this.woodBand(img, sx, sy, start * S, y + FLOOR_TOP, span * S, H - FLOOR_TOP, 6, 16);
          }

          for (const { c, r: level } of joints) {
            if (level !== r || c <= start || c >= end) continue;
            this.flower(c * S - LEFT_POST + POST / 2, beamCenter);
          }
          this.flower(start * S + LEFT_POST / 2, beamCenter);
          this.flower(end * S - RIGHT_POST / 2, beamCenter);
        }
      }
    }

    flower(centerX, centerY) {
      const { ctx } = this;
      const x = centerX - FLOWER / 2, y = centerY - FLOWER / 2;
      const img = this.images['guest-room-1'];
      const sx = img.width / W, sy = img.height / H;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, FLOWER - 2, FLOWER - 2, 6);
      ctx.clip();
      ctx.drawImage(img, 2 * sx, 2 * sy, 21 * sx, 21 * sy, x, y, FLOWER, FLOWER);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = '#21130D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, FLOWER - 2, FLOWER - 2, 6);
      ctx.stroke();
      ctx.restore();
    }

    woodBand(img, sx, sy, x, y, width, height, sourceY, sourceHeight) {
      const { ctx } = this;
      const grain = 190;
      for (let offset = 0; offset < width; offset += grain) {
        const length = Math.min(grain, width - offset);
        const reverse = offset % (2 * grain) !== 0;
        ctx.save();
        ctx.translate(x + offset + (reverse ? length : 0), y);
        if (reverse) ctx.scale(-1, 1);
        ctx.drawImage(img, (reverse ? 285 - length : 95) * sx, sourceY * sy, length * sx, sourceHeight * sy,
          0, 0, length, height);
        ctx.restore();
      }
    }

    room(g, building) {
      this.facade(this.images[g.type + '-' + g.size], g.c, g.r, g.size * W, building);
    }

    stairs({ c, r, size }, building) {
      for (let i = r; i < r + size; i++) {
        if (this.visible(-(i + 1) * H, -i * H)) this.facade(this.images.stairs, c, i, S, building);
      }
    }

    facade(img, c, r, width, building) {
      const { ctx } = this;
      const x = c * S, y = -(r + 1) * H;
      const left = building?.get(c - 1, r), right = building?.get(c + width / S, r);
      const scale = img.width / width, sy = img.height / H;
      const edge = width === S ? STAIR_EDGE : EDGE;
      const start = POST + edge;
      const end = width - POST - edge;
      const leftInset = left ? 0 : LEFT_POST;
      const rightInset = right ? 0 : RIGHT_POST;
      const paint = (sourceY, sourceHeight, targetY, height) => {
        const strip = (from, length, to, drawnWidth) =>
          ctx.drawImage(img, from * scale, sourceY * sy, length * scale, sourceHeight * sy,
            x + to, y + targetY, drawnWidth, height);
        if (!left) strip(5, 12, 0, leftInset);
        strip(POST, edge, leftInset, start - leftInset);
        strip(start, end - start, start, end - start);
        strip(end, edge, end, width - rightInset - end);
        if (!right) strip(width - 17, 13, width - rightInset, rightInset);
      };
      if (!building) ctx.drawImage(img, x, y, width, H);
      else paint(0, H, 0, H);
      // Give the raised beam space by continuing the ceiling trim upward.
      // The floor, furniture and lowest stair treads use their original pixels.
      if (building) {
        const beamBottom = this.hasUpperFloor(building, c, r) ? 13 : 29;
        paint(39, 25, beamBottom, 64 - beamBottom);
      }
    }

    hasUpperFloor(building, c, r) {
      while (building.get(c - 1, r)) c--;
      for (; building.get(c, r); c++) if (building.get(c, r + 1)) return true;
      return false;
    }

    sharedPost(building, c, r) {
      const y = -(r + 1) * H;
      if (!building.get(c - 1, r) || !this.visible(y, y + H)) return;
      const img = this.images['guest-room-1'];
      const sw = POST * img.width / W, sy = img.height / H;
      const x = c * S - LEFT_POST;
      const crown = 29;
      const shaftTop = this.hasUpperFloor(building, c, r) ? 13 : crown;
      // Stretch the wood shaft as one piece. Keep the flower at its original size.
      const body = FLOOR_TOP - crown - 2;
      const below = [building.get(c - 1, r - 1), building.get(c, r - 1)];
      if (Boolean(below[0]) === Boolean(below[1])) {
        const bottom = below[0] ? H : FLOOR_TOP;
        this.ctx.drawImage(img, 0, crown * sy, sw, body * sy, x, y + shaftTop, POST, bottom - shaftTop);
      } else {
        for (const [i, offset, width] of [[0, 0, LEFT_POST], [1, LEFT_POST, RIGHT_POST]]) {
          const bottom = below[i] ? H : FLOOR_TOP;
          this.ctx.drawImage(img, offset * img.width / W, crown * sy, width * img.width / W, body * sy,
            x + offset, y + shaftTop, width, bottom - shaftTop);
        }
      }
    }

    // เส้นกริดเฉพาะชั้นที่เห็นในจอ ไม่มีเพดานจำนวนชั้น
    // placing = { type, base } base คืออาคารที่ใช้ตรวจกฎ (ตอนย้ายจะไม่มีห้องที่ยกออก)
    grid({ placing: { type, base } }, zoom) {
      const { ctx } = this;
      const span = Ryokan.spanOf(type);
      ctx.lineWidth = 1.5 / zoom;
      const r0 = Math.max(0, Math.floor(-this.view.y1 / H));
      const r1 = Math.floor(-this.view.y0 / H);
      for (let r = r0; r <= r1; r++) {
        const open = new Set(); // บล็อกที่ชิ้นนี้วางครอบได้
        for (let c = 0; r <= base.floors && c + span <= C.COLS; c++) {
          if (!base.placeError(c, r, type) && !base.linkError(c, r, type)) for (let i = 0; i < span; i++) open.add(c + i);
        }
        for (let c = 0; c < C.COLS; c++) {
          if (base.get(c, r)) continue;
          if (open.has(c)) {
            ctx.fillStyle = 'rgba(255,243,221,.75)';
            ctx.fillRect(c * S, -(r + 1) * H, S, H);
          }
          ctx.strokeStyle = open.has(c) ? 'rgba(73,52,40,.7)' : 'rgba(73,52,40,.18)';
          ctx.strokeRect(c * S, -(r + 1) * H, S, H);
        }
      }
    }

    // ghost = { c, r, type, ok, danger, label, preview } คำนวณไว้แล้วใน main.js
    ghost({ c, r, type, ok, danger, label, preview }, zoom) {
      const { ctx } = this;
      const x = c * S, y = -(r + 1) * H, w = Ryokan.spanOf(type) * S;
      if (preview) { // ภาพหลังรวมห้องจริง
        ctx.globalAlpha = 0.8;
        if (type === 'stairs') this.stairs(preview); else this.room(preview);
        ctx.globalAlpha = 1;
      }
      const bad = !ok || danger;
      if (bad) { ctx.fillStyle = 'rgba(168,58,44,.35)'; ctx.fillRect(x, y, w, H); }
      ctx.lineWidth = 4 / zoom;
      ctx.strokeStyle = bad ? '#A83A2C' : '#416556';
      ctx.strokeRect(x, y, w, H);
      const u = 1 / zoom, icon = this.images[ok ? 'icon-confirm' : 'icon-cancel'];
      ctx.drawImage(icon, x + w / 2 - 14 * u, y + H / 2 - 14 * u, 28 * u, 28 * u);
      if (label) this.tag(label, x + w / 2, y + H / 2 + 34 * u, 15 * u, bad ? '#A83A2C' : '#416556');
    }

    tag(text, x, y, size, color) {
      const { ctx } = this;
      ctx.font = `600 ${size}px "Leelawadee UI", "Noto Sans Thai", Thonburi, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(text).width + size * 0.8, h = size * 1.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 3);
      ctx.fill();
      ctx.fillStyle = '#FFF3DD';
      ctx.fillText(text, x, y);
    }

    animals(sim, zoom) {
      const seen = (a) => a.x > this.view.x0 - 80 && a.x < this.view.x1 + 80 && this.visible(a.y - 180, a.y + 10);
      const list = [...sim.guests, ...sim.staff.filter((s) => !s.hidden)].filter((x) => seen(x.actor));
      for (const x of list) this.sprite(x);
      for (const x of list) this.overhead(sim, x, zoom); // ป้ายอยู่เหนือตัวสัตว์ทุกตัว
    }

    sprite({ actor: a }) {
      const { ctx } = this;
      const { set, scale } = Ryokan.spriteOf(a.species, a.outfit);
      const img = this.images[a.frame < 0 ? set.stand : set.walk[a.frame % set.walk.length]];
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.fillStyle = 'rgba(73,52,40,.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale(a.facing * C.ANIMAL_SCALE * scale, C.ANIMAL_SCALE * scale); // ภาพต้นฉบับหันขวา
      ctx.drawImage(img, -SP.footX, -SP.footY, SP.frameW, SP.frameH);
      ctx.restore();
    }

    overhead(sim, x, zoom) {
      const a = x.actor, top = a.y - 212 * C.ANIMAL_SCALE;
      const asleep = x.st === 'sleep', named = !Ryokan.spriteOf(a.species, a.outfit).own && zoom >= 0.3;
      if (named || asleep) {
        const size = Math.max(16, 11 / zoom);
        this.tag((named ? ANIMAL[a.species].nameTh : '') + (asleep ? ' หลับ' : ''), a.x, top - size * 0.4, size, a.outfit === 'guest' ? '#A8583C' : '#57516C');
      }
      const icon = !asleep && sim.moodIcon(x);
      if (!icon) return;
      const s = Math.min(90, Math.max(36, 18 / zoom)), y = top - s - (named ? Math.max(16, 11 / zoom) * 1.3 : 0);
      this.ctx.drawImage(this.images['icon-' + icon], a.x - s / 2, y, s, s);
    }
  }
  Ryokan.Renderer = Renderer;
})();
