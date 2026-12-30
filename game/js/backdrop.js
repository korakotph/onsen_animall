'use strict';
// ฉากนอกอาคาร: ท้องฟ้า ภูเขา ป่า พื้น ขอบขวา และแสงตามเวลา
// ไฟล์ทุกไฟล์ขาดได้ ชั้นที่ไม่มีภาพใช้สีพื้นหรือไม่วาด ค่าตำแหน่งและแสงมาจาก design/backdrop/file-list.txt
(function () {
  const C = Ryokan.config, E = Ryokan.data.economy;
  const RIGHT = C.COLS * C.BLOCK_W;
  const GROUND_Y = -43, GROUND_H = 64; // ผิวพื้น แถบหินอยู่ -33 ถึง -5 ผ่านแนวเท้า -22
  const FAR = [                        // ชั้นไกล: ฐานอยู่ที่ y โลก, ขนาดวาดเทียบไฟล์, เลื่อนตามกล้องแค่ไหน
    { name: () => 'ridge', base: 52, scale: 3.7, parallax: 0.16 },
    { name: (season) => 'woods-' + season, base: 12, scale: 2.4, parallax: 0.42 },
  ];

  // เวลาที่ช่วงนั้นเริ่มเต็มที่ ก่อนหน้านั้น FADE ชั่วโมงค่อย ๆ ผสมจากช่วงก่อน
  const FADE = 1.5, WHITE = [1, 1, 1];
  const TIMES = [
    { id: 'morning', at: 6, out: [0.95, 0.89, 0.90], room: WHITE },
    { id: 'day', at: 11, out: WHITE, room: WHITE },
    { id: 'evening', at: 18, out: [0.81, 0.65, 0.62], room: WHITE },
    { id: 'night', at: 22, out: [0.37, 0.46, 0.65], room: [0.76, 0.66, 0.56] },
  ];
  const mix = Ryokan.mixLight = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // แสงของเวลา hour: ท้องฟ้า from ถูกทับด้วย to ที่ความทึบ t, out = ตัวคูณสีนอกอาคาร, room = ในอาคาร
  Ryokan.lightAt = function (hour) {
    const i = TIMES.findIndex((x, k) => hour < x.at || k === TIMES.length - 1 && hour >= x.at);
    const late = hour >= TIMES[3].at, to = late ? TIMES[0] : TIMES[i], from = late ? TIMES[3] : TIMES[(i + 3) % 4];
    const left = to.at - hour + (late ? 24 : 0), p = Math.max(0, 1 - left / FADE), t = p * p * (3 - 2 * p);
    return { from: from.id, to: to.id, t, out: mix(from.out, to.out, t), room: mix(from.room, to.room, t) };
  };

  // ฤดูที่ต้องวาด [ชื่อ, ความทึบ] ชั่วโมงแรกของฤดูใหม่ผสมกับฤดูก่อน
  Ryokan.seasonsAt = function (sim) {
    const n = E.time.daysPerSeason, now = sim.season.id;
    if (sim.day === 1 || (sim.day - 1) % n || sim.hour >= 1) return [[now, 1]];
    const all = E.seasons, last = all[(all.indexOf(sim.season) + all.length - 1) % all.length].id;
    return [[last, Math.min(1, 2 - 2 * sim.hour)], [now, Math.min(1, 2 * sim.hour)]];
  };

  const STEPS = 128; // ปัดสีเป็นขั้นที่ตามองไม่เห็น จะได้ไม่ต้องย้อมภาพใหม่ทุกเฟรม
  const css = (rgb) => `rgb(${rgb.map((v) => Math.round(Math.round(v * STEPS) / STEPS * 255)).join()})`;
  const PLAIN = css(WHITE);

  // ภาพที่คูณสีแล้ว เก็บไว้ใช้ซ้ำจนกว่าสีจะเปลี่ยน ไฟล์ภาพไม่ถูกแก้
  class Tints {
    constructor() { this.made = new Map(); }

    // slot แยกที่เก็บเมื่อภาพเดียวถูกใช้หลายสีในเฟรมเดียว
    get(img, rgb, slot = '') {
      const color = css(rgb);
      if (!img || color === PLAIN) return img;
      let slots = this.made.get(img);
      if (!slots) this.made.set(img, slots = {});
      const x = slots[slot] || (slots[slot] = { canvas: document.createElement('canvas') });
      if (x.color === color) return x.canvas;
      const { canvas } = x, g = canvas.getContext('2d');
      canvas.width = img.width; canvas.height = img.height; // ล้างของเดิม
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = color;
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(img, 0, 0);
      x.color = color;
      return canvas;
    }
  }

  class Backdrop {
    constructor(images, tints) {
      this.images = images;
      this.tints = tints;
      this.patterns = new Map();
    }

    image(name) { return this.images['backdrop-' + name]; }

    // ท้องฟ้าอยู่กับจอ ไม่เลื่อนตามกล้อง ctx ต้องอยู่ในพิกัดจอ
    sky(ctx, w, h, light) {
      const paint = (id, alpha) => {
        const img = this.image('sky-' + id);
        ctx.globalAlpha = alpha;
        if (img) {
          const k = Math.max(w / img.width, h / img.height);
          ctx.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
          return;
        }
        const tone = TIMES.find((x) => x.id === id).out, sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, this.shade([220, 230, 216], tone));
        sky.addColorStop(1, this.shade([255, 243, 221], tone));
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
      };
      paint(light.from, 1);
      if (light.t) paint(light.to, light.t);
      ctx.globalAlpha = 1;
    }

    shade(rgb, tone) { return `rgb(${rgb.map((v, i) => Math.round(v * tone[i])).join()})`; }

    // ปูภาพซ้ำในพิกัดโลก (x, y) คือมุมซ้ายบนของแผ่นแรก
    tile(ctx, name, light, x, y, scale, box) {
      const img = this.image(name);
      if (!img) return false;
      const src = this.tints.get(img, light.out), color = css(light.out);
      let p = this.patterns.get(name);
      if (!p || p.color !== color) this.patterns.set(name, p = { color, fill: ctx.createPattern(src, 'repeat') });
      p.fill.setTransform(new DOMMatrix([scale, 0, 0, scale, x, y]));
      ctx.fillStyle = p.fill;
      ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
      return true;
    }

    // ทุกอย่างหลังอาคาร ctx อยู่ในพิกัดโลก view = ขอบจอในพิกัดโลก
    world(ctx, view, camX, light, seasons) {
      const { x0, x1 } = view, bottom = Math.max(view.y1, GROUND_Y + GROUND_H);
      const each = (draw) => { for (const [id, alpha] of seasons) { ctx.globalAlpha = alpha; draw(id); } ctx.globalAlpha = 1; };
      for (const { name, base, scale, parallax } of FAR) {
        const far = (id) => {
          const img = this.image(name(id));
          if (!img) return;
          const top = base - img.height * scale;
          this.tile(ctx, name(id), light, camX * (1 - parallax), top, scale, { x0, x1, y0: top + scale, y1: base }); // ตัดแถวบนสุดที่ปูซ้ำจากฐาน
        };
        if (view.y1 < base - 700) continue;
        if (name.length) each(far); else far();
      }
      if (view.y1 < GROUND_Y - C.CELL_H) return;
      each((id) => {
        const img = this.tints.get(this.image('edge-' + id), light.out);
        if (img && x1 > RIGHT) ctx.drawImage(img, RIGHT, GROUND_Y - C.CELL_H, 576, C.CELL_H);
      });
      // ชั้นดินเริ่มใต้ผิวพื้นเล็กน้อย กันเห็นรอยต่อ
      const under = GROUND_Y + GROUND_H;
      ctx.fillStyle = this.shade([165, 161, 106], light.out);
      ctx.fillRect(x0, -28, x1 - x0, bottom + 28);
      this.tile(ctx, 'foundation', light, 0, under, 1, { x0, x1, y0: 0, y1: bottom });
      each((id) => {
        if (this.tile(ctx, 'ground-' + id, light, 0, GROUND_Y, 1, { x0, x1, y0: GROUND_Y, y1: under })) return;
        ctx.fillStyle = this.shade([217, 190, 147], light.out);
        ctx.fillRect(x0, -C.FLOOR, x1 - x0, C.FLOOR + 14);
        ctx.fillStyle = this.shade([73, 52, 40], light.out);
        ctx.fillRect(x0, 14, x1 - x0, 3);
      });
    }
  }
  Ryokan.Tints = Tints;
  Ryokan.Backdrop = Backdrop;
})();
