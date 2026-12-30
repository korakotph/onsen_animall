'use strict';
// ข้อมูลอาคาร กฎการวาง การรวมห้อง และการหาเส้นทาง (ไม่ยุ่งกับการวาดภาพ)
(function () {
  const C = Ryokan.config;
  const key = (c, r) => c + ',' + r;

  const spanOf = (type) => type === 'stairs' ? C.STAIR_SPAN : C.ROOM_SPAN;

  class Building {
    // cells: ทุกบล็อก -> ชิ้น { type, c (ขอบซ้าย), r } ที่ครอบอยู่
    constructor(cells) {
      this.cells = new Map(cells);
      this.changed();
    }

    changed() { this.cache = {}; }

    pieceAt(c, r) { return this.cells.get(key(c, r)); }
    get(c, r) { const b = this.pieceAt(c, r); return b && b.type; }
    isStairs(c, r) { return this.get(c, r) === 'stairs'; }
    inBounds(c, r) { return c >= 0 && c < C.COLS && r >= 0; }

    // ชิ้นทั้งหมด เรียงจากชั้นล่างขึ้นบน ซ้ายไปขวา
    pieces() {
      return this.cache.pieces || (this.cache.pieces = [...new Set(this.cells.values())].sort((a, b) => a.r - b.r || a.c - b.c));
    }

    // จำนวนชั้นที่สร้างแล้ว
    get floors() {
      const all = this.pieces();
      return all.length ? all[all.length - 1].r + 1 : 0;
    }

    // บล็อกที่เดินถึงจากทางเข้าชั้น 1
    linked() { return this.cache.linked || (this.cache.linked = this.reach(0, 0)); }

    // เหตุผลที่ชิ้นใหม่จะไม่มีทางเดินถึง หรือ null (ใช้คู่กับ placeError)
    linkError(c, r, type) {
      if (r === 0) return null;
      const ok = (x, y) => this.get(x, y) && this.linked().has(key(x, y));
      if (ok(c - 1, r) || ok(c + spanOf(type), r)) return null;
      if (type === 'stairs' && this.isStairs(c, r - 1) && ok(c, r - 1)) return null;
      return 'ยังไม่มีทางเดินถึง ต้องติดกับบันไดหรือห้องที่เชื่อมถึงโถงต้อนรับ';
    }

    // มีชิ้นไหนที่เดินไปไม่ถึงหรือไม่
    allLinked() { return this.pieces().every((p) => this.linked().has(key(p.c, p.r))); }

    // จำนวนห้องประเภทเดียวกันที่จะติดกันเป็นแถวหลังวาง รวมชิ้นใหม่ (ใช้คิดราคา)
    runLength(c, r, type) {
      const same = (x) => { const p = this.pieceAt(x, r); return p && p.type === type && p.c === x; };
      let n = 1;
      for (let x = c - C.ROOM_SPAN; same(x); x -= C.ROOM_SPAN) n++;
      for (let x = c + C.ROOM_SPAN; same(x); x += C.ROOM_SPAN) n++;
      return n;
    }

    // คืนข้อความเหตุผลถ้าวางไม่ได้ หรือ null ถ้าวางได้ (c = ขอบซ้าย)
    placeError(c, r, type) {
      const cols = Array.from({ length: spanOf(type) }, (_, i) => c + i);
      if (!cols.every((x) => this.inBounds(x, r))) return 'อยู่นอกเขตก่อสร้าง';
      if (cols.some((x) => this.get(x, r))) return 'ตรงนี้มีห้องหรือบันไดอยู่แล้ว';
      if (r > 0 && !cols.every((x) => this.get(x, r - 1))) return 'ต้องมีห้องด้านล่างรองรับเต็มความกว้าง';
      return null;
    }

    removeError(c, r) {
      const b = this.pieceAt(c, r);
      if (!b) return 'ไม่มีห้องให้รื้อ';
      for (let i = 0; i < spanOf(b.type); i++) if (this.get(b.c + i, r + 1)) return 'ต้องรื้อห้องด้านบนก่อน';
      return null;
    }

    // extra: ข้อมูลที่ติดไปกับชิ้น เช่น ราคาที่จ่ายและสภาพ
    place(c, r, type, extra) {
      const error = this.placeError(c, r, type);
      if (error) return error;
      const piece = { type, c, r, ...extra };
      for (let i = 0; i < spanOf(type); i++) this.cells.set(key(c + i, r), piece);
      this.changed();
      return null;
    }

    remove(c, r) {
      const error = this.removeError(c, r);
      if (error) return error;
      const b = this.pieceAt(c, r);
      for (let i = 0; i < spanOf(b.type); i++) this.cells.delete(key(b.c + i, r));
      this.changed();
      return null;
    }

    // ย้ายชิ้นเดิมไปที่ใหม่ (ผู้เรียกตรวจกฎก่อนด้วย without)
    relocate(piece, c, r) {
      for (let i = 0; i < spanOf(piece.type); i++) this.cells.delete(key(piece.c + i, piece.r));
      piece.c = c; piece.r = r;
      for (let i = 0; i < spanOf(piece.type); i++) this.cells.set(key(c + i, r), piece);
      this.changed();
    }

    // สำเนาอาคารที่ไม่มีชิ้นนี้ ไม่แตะอาคารจริง
    without(piece) {
      const next = new Building(this.cells);
      for (let i = 0; i < spanOf(piece.type); i++) next.cells.delete(key(piece.c + i, piece.r));
      return next;
    }

    // ขอบซ้ายของชิ้นที่จะวางเมื่อชี้ที่ u (หน่วยบล็อก มีทศนิยม)
    // ห้องครอบจุดชี้ได้สองแบบ เลือกแบบที่วางได้และชิดห้องข้าง ๆ ก่อน กันช่องโหว่ 1 บล็อก
    snap(u, r, type) {
      if (spanOf(type) === 1) return Math.floor(u);
      const near = Math.round(u - 1);
      const other = u - 1 > near ? near + 1 : near - 1;
      const score = (c) => this.placeError(c, r, type) || this.linkError(c, r, type) ? 0 : this.get(c - 1, r) || this.get(c + C.ROOM_SPAN, r) ? 2 : 1;
      return score(other) > score(near) ? other : near;
    }

    // รวมห้องประเภทเดียวกันที่ติดกัน จากซ้ายไปขวา สูงสุดกลุ่มละ 3 ห้อง = 6 บล็อก (10 บล็อก = 6 + 4)
    groups() {
      if (this.cache.groups) return this.cache.groups;
      const out = [];
      let g = null;
      for (const b of this.pieces()) {
        if (b.type === 'stairs') { g = null; continue; }
        if (g && g.type === b.type && g.r === b.r && g.size < C.MAX_GROUP && g.c + g.size * C.ROOM_SPAN === b.c) { g.size++; g.pieces.push(b); }
        else out.push(g = { type: b.type, c: b.c, r: b.r, size: 1, pieces: [b] });
      }
      return this.cache.groups = out;
    }

    groupOf(piece) {
      if (!this.cache.groupOf) {
        this.cache.groupOf = new Map();
        for (const g of this.groups()) for (const p of g.pieces) this.cache.groupOf.set(p, g);
      }
      return this.cache.groupOf.get(piece);
    }

    // บันไดซ้อนในคอลัมน์เดียวกัน -> { c, r (ล่างสุด), size }
    stairStacks() {
      if (this.cache.stacks) return this.cache.stacks;
      const out = [];
      for (const b of this.pieces()) {
        if (b.type !== 'stairs' || this.isStairs(b.c, b.r - 1)) continue;
        const s = { c: b.c, r: b.r, size: 1 };
        while (this.isStairs(s.c, s.r + s.size)) s.size++;
        out.push(s);
      }
      return this.cache.stacks = out;
    }

    // ชั้นพื้นดินเดินด้านหน้าได้ทุกคอลัมน์ ชั้นบนต้องมีห้อง
    walkable(c, r) { return this.inBounds(c, r) && (r === 0 || !!this.get(c, r)); }

    neighbors(c, r) {
      const out = [];
      if (this.walkable(c - 1, r)) out.push([c - 1, r]);
      if (this.walkable(c + 1, r)) out.push([c + 1, r]);
      if (this.isStairs(c, r)) {
        if (this.isStairs(c, r + 1)) out.push([c, r + 1]);
        if (this.isStairs(c, r - 1)) out.push([c, r - 1]);
      }
      return out;
    }

    // BFS จากจุดเริ่ม คืน Map: ช่อง -> { cell, from }
    reach(c, r) {
      const seen = new Map([[key(c, r), { cell: [c, r], from: null }]]);
      const queue = [[c, r]];
      for (let i = 0; i < queue.length; i++) {
        const cur = queue[i];
        for (const n of this.neighbors(cur[0], cur[1])) {
          const k = key(n[0], n[1]);
          if (seen.has(k)) continue;
          seen.set(k, { cell: n, from: key(cur[0], cur[1]) });
          queue.push(n);
        }
      }
      return seen;
    }

    // เส้นทางเป็นรายการช่อง รวมต้นทางและปลายทาง หรือ null ถ้าไปไม่ถึง
    path(from, to) {
      const seen = this.reach(from[0], from[1]);
      let node = seen.get(key(to[0], to[1]));
      if (!node) return null;
      const out = [];
      while (node) { out.push(node.cell); node = node.from && seen.get(node.from); }
      return out.reverse();
    }
  }

  Ryokan.floorY = (r) => -r * C.CELL_H - C.FLOOR;
  Ryokan.spanOf = spanOf;
  Ryokan.Building = Building;
})();
