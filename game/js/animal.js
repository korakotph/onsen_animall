'use strict';
(function () {
  const C = Ryokan.config;

  const EXIT_X = C.LEFT; // แขกเข้าและออกที่ปลายซ้ายของทางเดินหน้าตึก

  class Animal {
    // look: { species, outfit: 'staff'|'guest', speed } ตัวคูณความเร็วจากชนิดสัตว์
    constructor(building, look, c, r) {
      this.building = building;
      this.species = look.species;
      this.outfit = look.outfit || 'staff';
      this.speed = look.speed || 1;
      this.rng = look.rng || Math.random;
      this.roam = !!look.roam; // เดินเล่นเองเมื่อว่าง
      this.r = r;
      this.x = (c + 0.5) * C.BLOCK_W;
      this.y = Ryokan.floorY(r);
      this.facing = 1;
      this.points = [];     // จุดเดินที่เหลือ { x, y, r, flight }
      this.target = null;   // ช่องปลายทาง
      this.wait = 1;
      this.step = 0;        // ระยะเดินสะสม ใช้เลือกเฟรมท่าเดิน
      this.moving = false;
    }

    get cell() {
      const c = Math.max(0, Math.min(C.COLS - 1, Math.floor(this.x / C.BLOCK_W)));
      return [c, this.r];
    }

    // ลำดับเฟรมท่าเดิน หรือ -1 เมื่อยืน (render.js เลือกภาพ)
    get frame() { return this.moving ? Math.floor(this.step / C.STEP_LENGTH) : -1; }

    get arrived() { return !this.points.length; }

    // ลงชั้น 1 แล้วเดินผ่านประตูหน้าตึกออกไปทางซ้าย
    exit() {
      if (!this.goTo(0, 0)) return false;
      this.leaving = true;
      this.points.pop(); // ไม่ต้องแวะกลางห้องแรก
      this.points.push({ x: EXIT_X, y: Ryokan.floorY(0), r: 0, flight: null });
      return true;
    }

    // สั่งให้เดินไปช่องหนึ่ง คืน false ถ้าไปไม่ถึง
    goTo(c, r) {
      this.leaving = false;
      // ถ้าอยู่กลางบันได ให้เดินช่วงนั้นจนจบก่อน แล้วค่อยต่อเส้นทางใหม่
      const flight = this.points[0] && this.points[0].flight;
      const keep = flight ? this.points.filter((p) => p.flight === flight) : [];
      const start = keep.length ? [flight.c, keep[keep.length - 1].r] : this.cell;
      const path = this.building.path(start, [c, r]);
      if (!path) return false;

      const pts = keep;
      for (let i = 1; i < path.length; i++) {
        const [pc, pr] = path[i - 1];
        const [nc, nr] = path[i];
        if (nr === pr) continue; // แนวนอน: จุดถัดไปจะลากผ่านเอง
        const x = (pc + 0.5) * C.BLOCK_W; // บันไดหน้าตรง: เดินไปกลางบล็อกแล้วขึ้นหรือลงแนวตั้ง
        pts.push({ x, y: Ryokan.floorY(pr), r: pr, flight: null });
        pts.push({ x, y: Ryokan.floorY(nr), r: nr, flight: { c: nc, low: Math.min(pr, nr) } });
      }
      // หยุดช่วงกลางของห้อง (หรือของบล็อก ถ้าเป็นพื้นดินว่าง)
      const piece = this.building.pieceAt(c, r);
      const left = piece ? piece.c : c, span = piece ? Ryokan.spanOf(piece.type) : 1;
      pts.push({ x: (left + (0.25 + this.rng() * 0.5) * span) * C.BLOCK_W, y: Ryokan.floorY(r), r, flight: null });
      this.points = pts;
      this.target = [c, r];
      return true;
    }

    wander() {
      const here = this.cell;
      const home = this.building.pieceAt(here[0], here[1]);
      const options = [];
      for (const { cell } of this.building.reach(here[0], here[1]).values()) {
        const piece = this.building.pieceAt(cell[0], cell[1]);
        if (piece && piece.type !== 'stairs' && piece !== home) options.push(cell);
      }
      if (!options.length) { this.wait = 2; return; }
      const t = options[Math.floor(this.rng() * options.length)];
      this.goTo(t[0], t[1]);
    }

    // เรียกเมื่อผังอาคารเปลี่ยน: ถ้าพื้นหายไปให้ลงมาชั้นล่าง แล้วหาทางไปจุดหมายเดิมใหม่
    onBuildingChanged() {
      const { target, leaving } = this;
      const flight = this.points[0] && this.points[0].flight;
      let kept = flight;
      if (flight) {
        if (!this.building.isStairs(flight.c, flight.low) || !this.building.isStairs(flight.c, flight.low + 1)) {
          this.land(flight.low);
          kept = null;
        }
      } else if (!this.building.walkable(this.cell[0], this.r)) {
        this.land(this.r - 1); // รื้อได้เฉพาะห้องบนสุด ชั้นล่างจึงเดินได้เสมอ
      }
      if (!target) return;
      if (leaving ? !this.exit() : !this.goTo(target[0], target[1])) this.stop(kept);
    }

    land(r) {
      this.r = Math.max(0, r);
      this.y = Ryokan.floorY(this.r);
      this.stop(null);
    }

    stop(flight) {
      this.points = flight ? this.points.filter((p) => p.flight === flight) : [];
      this.target = null;
      this.moving = false;
      this.wait = 0.8;
    }

    update(dt) {
      if (!this.points.length) {
        this.moving = false;
        if (!this.roam) return;
        this.wait -= dt;
        if (this.wait <= 0) this.wander();
        return;
      }
      this.moving = true;
      const speed = C.WALK_SPEED * this.speed;
      let time = dt;
      while (time > 0 && this.points.length) {
        const p = this.points[0];
        const dx = p.x - this.x, dy = p.y - this.y;
        const dist = Math.hypot(dx, dy);
        const v = p.flight ? speed * C.CLIMB_FACTOR : speed;
        if (Math.abs(dx) > 0.5) this.facing = Math.sign(dx);
        const move = Math.min(dist, v * time);
        if (dist > 0) { this.x += dx / dist * move; this.y += dy / dist * move; }
        this.step += move;
        time -= move / v;
        if (move < dist) break;
        this.x = p.x; this.y = p.y; this.r = p.r;
        this.points.shift();
      }
      if (!this.points.length) {
        this.target = null;
        this.moving = false;
        this.wait = 1.5 + this.rng() * 2.5;
      }
    }
  }
  Animal.EXIT_X = EXIT_X;
  Ryokan.Animal = Animal;
})();
