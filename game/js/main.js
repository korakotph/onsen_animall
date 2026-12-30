'use strict';
// ลูปเกม เครื่องมือก่อสร้าง และตัวเชื่อมระหว่างจำลอง ภาพ และหน้าจอ
(function () {
  const C = Ryokan.config;
  const STEP = 1 / 60;
  const AUTOSAVE = Ryokan.data.economy.save.autosaveRealSeconds, REFRESH = Ryokan.data.menus.common.refreshRealSeconds;
  const canvas = document.getElementById('game');

  const state = {
    sim: null,
    get building() { return this.sim.building; },
    camera: new Ryokan.Camera(),
    speed: 1,
    lastSpeed: 1,
    tool: null,     // null | 'remove' | 'move' | 'stairs' | ประเภทห้อง
    moving: null,   // ชิ้นที่ยกขึ้นมาย้าย
    placing: null,  // { type, base } ชิ้นที่กำลังหาที่วาง
    ghost: null,    // เงาที่ตำแหน่งเล็ง
    pending: false, // เล็งแล้ว รอกดยืนยัน
    // เวลาหยุดเมื่อผู้เล่นกำลังตัดสินใจ
    get paused() { return !this.speed || this.pending || ui.asking || document.hidden; },
  };
  Ryokan.game = state; // ใช้ดูสถานะตอนทดสอบ

  const yen = Ryokan.yen;
  const nameOf = (type) => type === 'stairs' ? 'บันได' : C.ROOMS[type];

  // ---------- เล็งและยืนยัน ----------
  function aim(sx, sy) {
    const [x, y] = state.camera.toWorld(sx, sy);
    const c = Math.floor(x / C.BLOCK_W), r = Math.floor(-y / C.CELL_H);
    const { sim, building: b, placing } = state;
    if (placing) {
      const { type, base } = placing, at = base.snap(x / C.BLOCK_W, r, type);
      if (at < 0 || at + Ryokan.spanOf(type) > C.COLS || r < 0) return null;
      const q = state.moving ? sim.moveQuote(state.moving, at, r, base) : sim.quote(type, at, r);
      const cost = state.moving ? q.fee : q.cost;
      const ghost = { c: at, r, type, ok: !q.error, label: yen(cost), text: q.error || `${state.moving ? 'ย้าย' : 'วาง'}${nameOf(type)} ชั้น ${r + 1} · ${yen(cost)}` };
      if (ghost.ok) { // ภาพหลังรวมห้องจริง ก่อนยืนยัน
        const next = new Ryokan.Building(base.cells);
        next.place(at, r, type);
        ghost.preview = type === 'stairs' ? next.stairStacks().find((s) => s.c === at && r >= s.r && r < s.r + s.size) : next.groupOf(next.pieceAt(at, r));
      }
      return ghost;
    }
    const p = b.pieceAt(c, r);
    if (!p) return null;
    const removing = state.tool === 'remove';
    const q = removing ? sim.removeQuote(p) : { error: sim.detachError(p) };
    return { c: p.c, r, type: p.type, ok: !q.error, danger: removing, label: q.error ? '' : removing ? 'คืน ' + yen(q.refund) : 'ย้าย',
      text: q.error || (removing ? `รื้อ${nameOf(p.type)} ชั้น ${r + 1} · คืน ${yen(q.refund)}` : 'แตะเพื่อยกห้องนี้') };
  }

  function setGhost(ghost, pending) {
    state.ghost = ghost;
    state.pending = !!(pending && ghost);
    ui.showTool();
  }

  function setTool(tool, piece = null) {
    state.tool = tool;
    state.moving = piece;
    state.placing = piece ? { type: piece.type, base: state.building.without(piece) } : tool && C.ROOMS[tool] || tool === 'stairs' ? { type: tool, base: state.building } : null;
    canvas.classList.toggle('building', !!tool);
    setGhost(null);
    ui.refresh();
    layout(); // จอเล็กซ่อนแผงระหว่างก่อสร้าง
  }

  function apply({ c, r }) {
    const { sim, tool, moving } = state;
    const q = tool === 'remove' ? sim.demolish(state.building.pieceAt(c, r)) : moving ? sim.move(moving, c, r) : sim.build(tool, c, r);
    if (q.error) { ui.toast(q.error, 'bad'); return; }
    state.camera.setFloors(state.building.floors);
    if (tool === 'move') { setTool('move'); ui.toast('ย้ายแล้ว', 'good'); }
    const b = state.building;
    if (tool === 'stairs' && !b.isStairs(c, r - 1) && !b.isStairs(c, r + 1)) ui.toast('วางบันไดอีกบล็อกในชั้นถัดไป ให้ตรงแนวเดียวกัน เพื่อเชื่อมสองชั้น');
    ui.refresh();
  }

  function onTap(sx, sy, pointerType) {
    const mouse = pointerType === 'mouse';
    if (!state.tool) { ui.inspect(hit(sx, sy)); return; }
    const ghost = aim(sx, sy);
    if (state.tool === 'move' && !state.moving) {
      if (ghost && ghost.ok) setTool('move', state.building.pieceAt(ghost.c, ghost.r));
      else if (ghost) ui.toast(ghost.text, 'bad');
      return;
    }
    // เมาส์เห็นเงาก่อนคลิกแล้วจึงวางทันที และเงาหายจนกว่าจะขยับเมาส์ ส่วนนิ้วและการรื้อต้องกดยืนยันแยก
    if (mouse && state.tool !== 'remove') {
      setGhost(null);
      if (ghost) apply(ghost);
    } else setGhost(ghost, true);
  }

  function onHover(sx, sy) {
    if (!state.tool || state.pending) return;
    setGhost(sx === null ? null : aim(sx, sy));
  }

  // สิ่งที่อยู่ใต้จุดแตะ: สัตว์ก่อน แล้วค่อยห้อง
  function hit(sx, sy) {
    const [x, y] = state.camera.toWorld(sx, sy), slop = 8 / state.camera.zoom, { sim } = state;
    let best = null, near = Infinity;
    for (const who of [...sim.staff.filter((s) => !s.hidden), ...sim.guests]) {
      const a = who.actor, d = Math.abs(a.x - x);
      if (d < Math.max(34, slop) && d < near && y < a.y + slop && y > a.y - 200 * C.ANIMAL_SCALE - slop) { best = who; near = d; }
    }
    if (best) return { animal: best };
    const piece = state.building.pieceAt(Math.floor(x / C.BLOCK_W), Math.floor(-y / C.CELL_H));
    return piece ? { piece } : null;
  }

  // ---------- มุมมอง ----------
  let fitted = null;
  // วัดพื้นที่ที่แถบและแผงบัง แล้วให้กล้องกับข้อความแจ้งใช้ค่าเดียวกัน
  function measure() {
    state.camera.pad = ui.insets();
    document.body.style.setProperty('--side', state.camera.pad[2] + 'px');
  }
  const isFitted = () => fitted && ['x', 'y', 'zoom'].every((k) => state.camera[k] === fitted[k]);
  function fit() {
    const box = { x0: Infinity, x1: -Infinity, y0: -C.CELL_H, y1: 20 };
    for (const { c, r, type } of state.building.pieces()) {
      box.x0 = Math.min(box.x0, c * C.BLOCK_W);
      box.x1 = Math.max(box.x1, (c + Ryokan.spanOf(type)) * C.BLOCK_W);
      box.y0 = Math.min(box.y0, -(r + 1) * C.CELL_H);
    }
    measure();
    state.camera.setFloors(state.building.floors);
    state.camera.fit(box);
    const { x, y, zoom } = state.camera;
    fitted = { x, y, zoom };
  }
  // แผงเปิดหรือปิด: ให้ส่วนที่ดูอยู่ยังอยู่กลางพื้นที่ว่าง
  function layout() {
    if (isFitted()) { fit(); return; }
    const [t, b, r] = state.camera.pad;
    measure();
    const next = state.camera.pad;
    state.camera.pan((r - next[2]) / 2, (next[0] - t - next[1] + b) / 2);
  }

  // ---------- คำสั่งจากหน้าจอ ----------
  function save(loud) {
    const error = Ryokan.storage.write(state.sim);
    sinceSave = 0;
    if (error && (loud || !save.warned)) { ui.toast(error, 'bad'); save.warned = true; }
    else if (loud) ui.toast('บันทึกแล้ว', 'good');
  }
  function use(sim) {
    state.sim = sim;
    sim.onEvent = (text, kind) => {
      ui.toast(text, kind);
      if (kind === 'close') wantSave = true;
    };
  }
  const actions = {
    setSpeed(speed) {
      state.speed = speed;
      if (speed) state.lastSpeed = speed;
      ui.refresh();
    },
    setTool,
    selectTool(tool) { setTool(tool === state.tool ? null : tool); },
    move(piece) {
      const error = state.sim.detachError(piece);
      if (error) ui.toast(error, 'bad'); else setTool('move', piece);
    },
    confirm() {
      const { pending, ghost } = state;
      if (!pending || !ghost.ok) return;
      setGhost(null);
      apply(ghost);
    },
    // ยกเลิกทีละขั้น: ตำแหน่งที่เล็ง ชิ้นที่ยก แล้วจึงออกจากเครื่องมือ
    cancel() {
      if (state.pending) setGhost(null);
      else setTool(state.moving ? 'move' : null);
    },
    zoom(f) {
      const { w, h, pad: [t, b, r] } = state.camera;
      state.camera.zoomAt((w - r) / 2, (t + h - b) / 2, f);
    },
    fit, layout, save,
    floor(n) { state.camera.pan(0, n * C.CELL_H * state.camera.zoom); },
    locate(who) {
      const k = state.camera, [t, b, r] = k.pad;
      k.zoom = Math.max(k.zoom, 0.6);
      k.x = who.actor.x + r / 2 / k.zoom;
      k.y = who.actor.y - 60 + (b - t) / 2 / k.zoom;
      k.clamp();
    },
    restart() {
      use(new Ryokan.Sim());
      setTool(null);
      ui.closePanel();
      fit();
      actions.setSpeed(1);
      save();
    },
  };
  const ui = new Ryokan.UI(state, actions);

  window.addEventListener('keydown', (e) => {
    if (!state.ready || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (ui.asking) ui.answer(false);
      else if (state.tool) actions.cancel();
      else ui.closePanel();
      return;
    }
    if (ui.asking || (e.target.closest && e.target.closest('button, select'))) return; // ให้ปุ่มที่โฟกัสทำงานตามปกติ
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) actions.setSpeed(state.speed ? 0 : state.lastSpeed);
    } else if (C.SPEEDS.includes(+e.key) && +e.key > 0) actions.setSpeed(+e.key);
    else if (e.key === 'Enter') actions.confirm();
  });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (state.tool && e.pointerType !== 'touch') actions.cancel();
  });

  let sinceSave = 0, wantSave = false;
  Ryokan.loadImages().then((images) => {
    const { sim, note } = Ryokan.storage.read();
    use(sim || new Ryokan.Sim());
    const renderer = new Ryokan.Renderer(canvas, images);
    const resize = () => {
      const keep = isFitted() || !fitted;
      state.camera.resize(window.innerWidth, window.innerHeight);
      renderer.resize(window.innerWidth, window.innerHeight);
      if (keep) fit(); else layout();
    };
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.addEventListener('pagehide', () => save());
    ui.refresh();
    resize();
    Ryokan.bindInput(canvas, state.camera, { onTap, onHover });
    document.getElementById('loading').remove();
    if (note) ui.toast(note, 'bad');
    if (!sim) ui.toast('เปิดร้านวันแรก แขกเริ่มมาตอน 09:00');

    let last = performance.now(), bank = 0, sinceUi = 0;
    const frame = (now) => {
      // จำกัดเวลาที่ค้างไว้ กันเกมกระโดดหลังสลับแท็บ
      const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (!state.paused) bank += real * state.speed;
      while (bank >= STEP) { bank -= STEP; state.sim.update(STEP); }
      sinceUi += real;
      if (sinceUi >= REFRESH) { sinceUi = 0; ui.refresh(); }
      sinceSave += real;
      if (wantSave || sinceSave >= AUTOSAVE) { wantSave = false; save(); }
      renderer.draw(state);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    state.ready = true;
  }).catch((err) => {
    console.error(err);
    const box = document.getElementById('loading');
    if (box) box.textContent = 'เปิดเกมไม่ได้: ' + err.message;
  });
})();
