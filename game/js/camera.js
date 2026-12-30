'use strict';
(function () {
  const C = Ryokan.config;
  const MAX_ZOOM = 2.2;
  const WORLD_W = C.COLS * C.BLOCK_W;
  const HEADROOM = 3;   // ชั้นว่างเหนืออาคารที่เลื่อนขึ้นไปดูได้
  const MIN_FLOORS = 8; // อาคารเตี้ยกว่านี้ใช้ขอบเขตกล้องเท่ากัน

  class Camera {
    constructor() {
      this.x = 0; this.y = 0;     // จุดในโลกที่อยู่กลางจอ
      this.zoom = 1;
      this.w = 1; this.h = 1;     // ขนาดจอ (CSS px)
      this.pad = [0, 0, 0];       // พื้นที่ที่แถบและแผงบัง [บน, ล่าง, ขวา]
      this.worldH = MIN_FLOORS * C.CELL_H;
    }

    resize(w, h) { this.w = w; this.h = h; this.clamp(); }

    // ขยายขอบเขตตามความสูงอาคาร
    setFloors(n) { this.worldH = Math.max(MIN_FLOORS, n + HEADROOM) * C.CELL_H; this.clamp(); }

    toWorld(sx, sy) {
      return [(sx - this.w / 2) / this.zoom + this.x, (sy - this.h / 2) / this.zoom + this.y];
    }

    pan(dx, dy) { this.x -= dx / this.zoom; this.y -= dy / this.zoom; this.clamp(); }

    // ซูมโดยให้จุดใต้ (sx, sy) อยู่ที่เดิม
    zoomAt(sx, sy, factor) {
      const [wx, wy] = this.toWorld(sx, sy);
      this.zoom = this.limit(this.zoom * factor);
      this.x = wx - (sx - this.w / 2) / this.zoom;
      this.y = wy - (sy - this.h / 2) / this.zoom;
      this.clamp();
    }

    limit(z) {
      const min = Math.min(this.w / WORLD_W, Math.max(80, this.h - this.pad[0] - this.pad[1]) / this.worldH, 0.3) * 0.9;
      return Math.max(min, Math.min(MAX_ZOOM, z));
    }

    // ให้กรอบโลก box พอดีพื้นที่ว่าง
    fit(box) {
      const [top, bottom, right] = this.pad;
      const w = Math.max(80, this.w - right), h = Math.max(80, this.h - top - bottom);
      this.zoom = Math.min(1.2, this.limit(Math.min(w * 0.94 / (box.x1 - box.x0), h * 0.94 / (box.y1 - box.y0))));
      this.x = (box.x0 + box.x1) / 2 + right / 2 / this.zoom;
      this.y = (box.y0 + box.y1) / 2 + (bottom - top) / 2 / this.zoom;
      this.clamp();
    }

    clamp() {
      this.zoom = this.limit(this.zoom);
      const [top, bottom, right] = this.pad.map((v) => v / 2 / this.zoom);
      this.x = Math.max(0, Math.min(WORLD_W + right, this.x));
      this.y = Math.max(-this.worldH - top, Math.min(C.CELL_H + bottom, this.y));
    }
  }
  Ryokan.Camera = Camera;
})();
