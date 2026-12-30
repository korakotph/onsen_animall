'use strict';
(function () {
  const C = Ryokan.config;
  const W = C.CELL_W, S = C.BLOCK_W, H = C.CELL_H, F = C.FLOOR;

  const POST = 25, FLOWER = 34, EDGE = 64, STAIR_EDGE = 40, FLOOR_TOP = 211;
  const LEFT_POST = 12, RIGHT_POST = POST - LEFT_POST; // Dimensions of the common wooden frame in the source art.
  const A = C.ASSETS, SP = A.animals;
  const { ANIMAL } = Ryokan.Sim;
  const BUBBLES = ['angry', 'hungry', 'tired', 'happy', 'neutral', 'confirm', 'cancel'];

  // ภาพของสัตว์: own = มีภาพของชนิดนี้ (แขกที่ไม่มีชุดแขกใช้ชุดพนักงาน) ถ้าไม่มีใช้ตัวแทนพร้อมป้ายชื่อ
  Ryokan.spriteOf = function (species, outfit) {
    const mine = SP.species[species];
    const set = mine && (mine[outfit] || mine.staff);
    return { set: set || SP.species[SP.fallback].staff, own: !!set, scale: set ? 1 : ANIMAL[species].heightPercent / ANIMAL[SP.fallback].heightPercent };
  };

  // ท่าที่เห็นบนจอ: ยืน เดิน หรือนอนบนฟูกของตัวเอง ใช้ทั้งวาดและรับการแตะ
  // named = ภาพเป็นตัวแทน ต้องมีป้ายชื่อชนิด
  Ryokan.poseOf = function (building, x) {
    const a = x.actor, mine = SP.species[a.species] || {}, { set, own, scale } = Ryokan.spriteOf(a.species, a.outfit);
    if (x.st === 'sleep' && x.bed) {
      const room = building.groupOf(x.bed), [dx, lift] = SP.futons[room.size][(x.bed.c - room.c) / C.ROOM_SPAN];
      const art = mine.sleep ? mine : SP.species[SP.fallback];
      return { image: art.sleep, alpha: 1, x: room.c * S + dx, y: a.y - lift, height: art.sleepHeight * C.ANIMAL_SCALE, flip: 1, scale: 1, named: !mine.sleep, asleep: true };
    }
    return {
      alpha: Math.max(0, Math.min(1, (a.x - C.LEFT) / (C.WALK_SPEED / 2))), // ปรากฏและจางหายที่ปลายทางเดินในครึ่งวินาที
      image: a.frame < 0 ? set.stand : set.walk[a.frame % set.walk.length], x: a.x, y: a.y,
      height: (own && mine.height || SP.species[SP.fallback].height) * C.ANIMAL_SCALE * scale, flip: a.facing, scale, named: !own, asleep: false,
    };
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
    for (const [name, p] of Object.entries(A.entrance)) files['entrance-' + name] = path(p);
    for (const [name, p] of Object.entries(A.backdrop)) {
      if (!p.includes('{id}')) { files['backdrop-' + name] = path(p); continue; }
      const ids = name === 'sky' ? ['morning', 'day', 'evening', 'night'] : Ryokan.data.economy.seasons.map((s) => s.id);
      for (const id of ids) files[`backdrop-${name}-${id}`] = path(p.replace('{id}', id));
    }
    for (const { staff, guest, sleep } of Object.values(SP.species)) {
      for (const set of [staff, guest]) if (set) for (const p of [set.stand, ...set.walk]) files[p] = path(p);
      if (sleep) files[sleep] = path(sleep);
    }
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
            if (attempt === 3 && /^(entrance|backdrop)-/.test(name)) { console.warn('ไม่มีภาพ', path); break; }
            if (attempt === 3) throw err;
            await new Promise((r) => setTimeout(r, 300 * attempt));
          }
        }
      }
    };
    return Promise.all([worker(), worker(), worker(), worker()]).then(() => images);
  };

  // ภาพทางเดินเป็นสี่เหลี่ยมทึบ วาดให้ขอบบนและซ้ายจางเข้ากับท้องฟ้า และตัดแถบว่างใต้ทางหิน (ไฟล์ภาพไม่ถูกแก้)
  const PATH_H = 213;
  function softPath(img) {
    if (!img) return null;
    const w = C.FACADE_X - C.LEFT, cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = img.width; cv.height = Math.round(img.height * PATH_H / H);
    g.drawImage(img, 0, 0);
    g.scale(img.width / w, img.height / H);
    g.globalCompositeOperation = 'destination-out';
    for (const [x, y] of [[80, 0], [0, 48]]) {
      const fade = g.createLinearGradient(0, 0, x, y);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, x || w, y || H);
    }
    return cv;
  }

  class Renderer {
    constructor(canvas, images) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.images = images;
      this.path = softPath(images['entrance-approach']);
      this.dpr = 1;
      this.tints = new Ryokan.Tints();
      this.backdrop = new Ryokan.Backdrop(images, this.tints);
      this.light = Ryokan.lightAt(12);
      this.lit = []; // พื้นที่ของอาคารที่วาดในเฟรมนี้ ใช้ลงแสงกลางคืน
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
      const { sim } = state;
      this.light = Ryokan.lightAt((sim.hour + sim.bank / 60) % 24);
      this.backdrop.sky(ctx, cam.w, cam.h, this.light);

      const z = cam.zoom * dpr;
      ctx.setTransform(z, 0, 0, z, (cam.w / 2 - cam.x * cam.zoom) * dpr, (cam.h / 2 - cam.y * cam.zoom) * dpr);
      const [x0, y0] = cam.toWorld(0, 0), [x1, y1] = cam.toWorld(cam.w, cam.h);
      this.view = { x0, y0, x1, y1 };
      this.lit = [];
      this.backdrop.world(ctx, this.view, cam.x, this.light, Ryokan.seasonsAt(sim));
      this.entrance();
      if (state.placing) this.grid(state, cam.zoom);
      this.building(state.building, z * H < 8);
      this.dim();
      if (state.ghost) this.ghost(state.ghost, cam.zoom);
      this.animals(state.sim, cam.zoom);
    }

    // แสงในอาคาร: คูณสีทับทุกห้องครั้งเดียวเป็นรูปเดียว จึงไม่มีรอยระหว่างห้อง
    dim() {
      const { ctx } = this, { room } = this.light;
      if (room.every((v) => v > 0.995)) return;
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgb(${room.map((v) => Math.round(v * 255)).join()})`;
      ctx.beginPath();
      for (const [x, y, w, h, radius] of this.lit) if (radius) ctx.roundRect(x, y, w, h, radius); else ctx.rect(x, y, w, h);
      ctx.fill();
      ctx.restore();
    }

    // ภาพสัตว์ที่ x ย้อมตามแสง: นอกอาคารตามท้องฟ้า ในอาคารตามห้อง เปลี่ยน 4 ขั้นตรงขอบหน้าตึก
    litSprite(image, x) {
      const step = Math.round(Math.max(0, Math.min(1, (x - C.FACADE_X + 40) / 80)) * 4);
      return this.tints.get(this.images[image], Ryokan.mixLight(this.light.out, this.light.room, step / 4), step);
    }

    // ทางเดินและหน้าตึก อยู่นอกเขตก่อสร้างทางซ้าย
    entrance() {
      const { ctx } = this, path = this.tints.get(this.path, this.light.out), front = this.images['entrance-facade'];
      if (path) {
        const w = C.FACADE_X - C.LEFT, k = path.width / w;
        ctx.drawImage(path, C.LEFT, -H, w, PATH_H);
        if (front) ctx.drawImage(path, path.width - 10 * k, 0, 10 * k, path.height, C.FACADE_X, -H, 10, PATH_H); // ใต้ขอบโปร่งของหน้าตึก
      }
      if (!front) return;
      ctx.drawImage(front, C.FACADE_X, -H, -C.FACADE_X, H);
      this.lit.push([C.FACADE_X, -H, -C.FACADE_X, H]); // โคมหน้าตึกสว่างเท่าในห้อง ต่อกับห้องแรกโดยไม่มีรอย
    }

    // สิ่งที่อยู่ซ้ายของบล็อก c: ห้องแรกของชั้น 1 ติดหน้าตึก จึงใช้เสาร่วมกัน
    leftOf(b, c, r) { return b.get(c - 1, r) || (!c && !r && this.images['entrance-facade'] ? 'entrance' : undefined); }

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
          if (inset) this.lit.push([start * S, y - inset, span * S, inset]);
          const beamBottom = y - inset + beamHeight;
          // Run the same bevel under the beam over both the rooms and the stairs.
          const bevelHeight = 8;
          this.woodBand(img, sx, sy, start * S, beamBottom, span * S, bevelHeight, 30, 10);
          this.ctx.fillStyle = '#4A2818';
          this.ctx.fillRect(start * S, beamBottom + bevelHeight - 1, span * S, 1);
          const beamCenter = y - inset + beamHeight / 2;
          const joined = this.leftOf(building, start, r);
          if (joined) this.entranceBeam(img, sx, sy, y, inset, beamCenter);
          if (!r) {
            this.woodBand(img, sx, sy, start * S, y + FLOOR_TOP, span * S, H - FLOOR_TOP, 6, 16);
          }

          for (const { c, r: level } of joints) {
            if (level !== r || c <= start || c >= end) continue;
            this.flower(c * S - LEFT_POST + POST / 2, beamCenter);
          }
          this.flower(joined ? start * S - LEFT_POST + POST / 2 : start * S + LEFT_POST / 2, beamCenter);
          this.flower(end * S - RIGHT_POST / 2, beamCenter);
        }
      }
    }

    // คานของห้องแรกยาวต่อไปบนหน้าตึก ทับเฉพาะคานในภาพ (25 px บน) ไม่บังป้ายชื่อ
    entranceBeam(img, sx, sy, y, inset, center) {
      const x = C.FACADE_X, width = -x, own = 25, height = inset ? 26 : own, bottom = y - inset + height;
      this.woodBand(img, sx, sy, x, y - inset, width, height, 5, 24);
      if (inset) {
        this.woodBand(img, sx, sy, x, bottom, width, y + own - bottom, 30, 10);
        this.lit.push([x, y - inset, width, inset]);
      }
      this.ctx.fillStyle = '#4A2818';
      this.ctx.fillRect(x, y + own - 1, width, 1);
      this.woodBand(img, sx, sy, x, y + FLOOR_TOP, width, H - FLOOR_TOP, 6, 16);
      this.flower(x + LEFT_POST / 2, center);
    }

    flower(centerX, centerY) {
      const { ctx } = this;
      const x = centerX - FLOWER / 2, y = centerY - FLOWER / 2;
      this.lit.push([x, y, FLOWER, FLOWER, 7]);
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
      const left = building && this.leftOf(building, c, r), right = building?.get(c + width / S, r);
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
      this.lit.push([x, y, width, H]);
      if (!building) ctx.drawImage(img, x, y, width, H);
      else paint(0, H, 0, H);
      // Give the raised beam space by continuing the ceiling trim upward.
      // The floor, furniture and lowest stair treads use their original pixels.
      if (building) {
        const beamBottom = this.hasUpperFloor(building, c, r) ? 13 : 29;
        paint(39, 25, beamBottom, 64 - beamBottom);
        // Give exposed posts the same inward-facing shadow and bevel.
        const top = y + beamBottom;
        const height = FLOOR_TOP - beamBottom;
        ctx.fillStyle = '#9A5832';
        if (!left) ctx.fillRect(x + leftInset - 3, top, 1, height);
        if (!right) ctx.fillRect(x + width - rightInset + 2, top, 1, height);
        ctx.fillStyle = '#4A2818';
        if (!left) ctx.fillRect(x + leftInset - 2, top, 2, height);
        if (!right) ctx.fillRect(x + width - rightInset, top, 2, height);
      }
    }

    hasUpperFloor(building, c, r) {
      while (building.get(c - 1, r)) c--;
      for (; building.get(c, r); c++) if (building.get(c, r + 1)) return true;
      return false;
    }

    sharedPost(building, c, r) {
      const y = -(r + 1) * H;
      if (!this.leftOf(building, c, r) || !this.visible(y, y + H)) return;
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
      const list = [...sim.guests, ...sim.staff.filter((s) => !s.hidden)].filter((x) => seen(x.actor)).map((x) => [x, Ryokan.poseOf(sim.building, x)]);
      for (const [, pose] of list) this.sprite(pose);
      for (const [x, pose] of list) this.overhead(sim, x, pose, zoom); // ป้ายอยู่เหนือตัวสัตว์ทุกตัว
    }

    sprite({ image, x, y, flip, scale, asleep, alpha }) {
      const { ctx } = this;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (!asleep) {
        ctx.fillStyle = 'rgba(73,52,40,.22)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.scale(flip * C.ANIMAL_SCALE * scale, C.ANIMAL_SCALE * scale); // ภาพต้นฉบับหันขวา
      ctx.drawImage(this.litSprite(image, x), -SP.footX, -SP.footY, SP.frameW, SP.frameH);
      ctx.restore();
    }

    overhead(sim, x, pose, zoom) {
      const a = x.actor, top = pose.y - pose.height - 12 * C.ANIMAL_SCALE;
      const named = pose.named && zoom >= 0.3;
      if (named) {
        const size = Math.max(16, 11 / zoom);
        this.tag(ANIMAL[a.species].nameTh, pose.x, top - size * 0.4, size, a.outfit === 'guest' ? '#A8583C' : '#57516C');
      }
      const icon = !pose.asleep && sim.moodIcon(x);
      if (!icon || pose.alpha < 1) return;
      const s = Math.min(90, Math.max(36, 18 / zoom)), y = top - s - (named ? Math.max(16, 11 / zoom) * 1.3 : 0);
      this.ctx.drawImage(this.images['icon-' + icon], pose.x - s / 2, y, s, s);
    }
  }
  Ryokan.Renderer = Renderer;
})();
