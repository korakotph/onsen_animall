'use strict';
// ลูปเกม เครื่องมือก่อสร้าง และตัวเชื่อมระหว่างจำลอง ภาพ และหน้าจอ
(function () {
  const C = Ryokan.config;
  const STEP = 1 / 60;
  const AUTOSAVE = Ryokan.data.economy.save.autosaveRealSeconds, REFRESH = Ryokan.data.menus.common.refreshRealSeconds;
  const canvas = document.getElementById('game'), orient = Ryokan.orient;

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
    get paused() { return !this.speed || this.pending || ui.busy || orient.turned || document.hidden; },
  };
  Ryokan.game = state; // ใช้ดูสถานะตอนทดสอบ

  const yen = Ryokan.yen, sound = Ryokan.sound, AUDIO = Ryokan.data.audio;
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
    if (q.error) { ui.notify(q.error, 'bad'); return; }
    state.camera.setFloors(state.building.floors);
    if (tool === 'move') { setTool('move'); ui.toast('ย้ายแล้ว', 'good'); }
    const b = state.building;
    ui.play(tool === 'remove' ? 'demolish' : moving ? 'move-room' : tool === 'stairs' ? 'build-stairs' : b.groupOf(b.pieceAt(c, r)).size > 1 ? 'extend-room' : 'build-room');
    if (tool === 'stairs' && !b.isStairs(c, r - 1) && !b.isStairs(c, r + 1)) ui.toast('วางบันไดอีกบล็อกในชั้นถัดไป ให้ตรงแนวเดียวกัน เพื่อเชื่อมสองชั้น');
    ui.refresh();
  }

  function onTap(sx, sy, pointerType) {
    const mouse = pointerType === 'mouse';
    if (!state.tool) { ui.inspect(hit(sx, sy)); return; }
    const ghost = aim(sx, sy);
    if (state.tool === 'move' && !state.moving) {
      if (ghost && ghost.ok) setTool('move', state.building.pieceAt(ghost.c, ghost.r));
      else if (ghost) ui.notify(ghost.text, 'bad');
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
      const p = Ryokan.poseOf(state.building, who), d = p.alpha ? Math.abs(p.x - x) : Infinity;
      if (d < Math.max(p.asleep ? 62 : 34, slop) && d < near && y < p.y + slop && y > p.y - p.height - slop) { best = who; near = d; }
    }
    if (best) return { animal: best };
    const piece = state.building.pieceAt(Math.floor(x / C.BLOCK_W), Math.floor(-y / C.CELL_H));
    return piece ? { piece } : null;
  }

  // ---------- มุมมอง ----------
  let fitted = null;
  function measure() { state.camera.pad = ui.insets(); }
  const isFitted = () => fitted && ['x', 'y', 'zoom'].every((k) => state.camera[k] === fitted[k]);
  function fit() {
    const box = { x0: C.FACADE_X, x1: -Infinity, y0: -C.CELL_H, y1: 20 };
    for (const { c, r, type } of state.building.pieces()) {
      box.x1 = Math.max(box.x1, (c + Ryokan.spanOf(type)) * C.BLOCK_W);
      box.y0 = Math.min(box.y0, -(r + 1) * C.CELL_H);
    }
    measure();
    state.camera.setFloors(state.building.floors);
    state.camera.fit(box);
    const { x, y, zoom } = state.camera;
    fitted = { x, y, zoom };
  }
  // แถบบนหรือล่างเปลี่ยนความสูง: ให้ส่วนที่ดูอยู่ยังอยู่กลางพื้นที่ว่าง
  function layout() {
    const [t, b] = state.camera.pad;
    measure();
    const next = state.camera.pad;
    state.camera.pan(0, (next[0] - t - next[1] + b) / 2);
  }

  // ---------- เสียงจากฉาก ----------
  // ส่วนของชิ้นหรือกลุ่มห้องที่อยู่ในพื้นที่ว่างของจอ
  function inView({ c, r, type, size = 1 }) {
    const k = state.camera, [t, b] = k.pad, [x0, y0] = k.toWorld(0, t), [x1, y1] = k.toWorld(k.w, k.h - b);
    return c * C.BLOCK_W < x1 && (c + Ryokan.spanOf(type) * size) * C.BLOCK_W > x0 && -(r + 1) * C.CELL_H < y1 && -r * C.CELL_H > y0;
  }
  const NOISY = new Set(AUDIO.ambience.flatMap((x) => x.rooms));
  // ประเภทห้องที่ควรได้ยิน: อยู่ในจอ เปิดอยู่ และมีคนอยู่ (สวนไม่ต้องมี) ใกล้กลางจอก่อน
  function roomsHeard() {
    const { sim, building: b, camera: k } = state, [t, low] = k.pad, used = new Set();
    for (const who of [...sim.staff.filter((s) => !s.hidden), ...sim.guests]) { const p = b.pieceAt(...who.actor.cell); if (p) used.add(b.groupOf(p)); }
    const [mx, my] = k.toWorld(k.w / 2, (t + k.h - low) / 2);
    const far = (g) => Math.hypot((g.c + g.size * C.ROOM_SPAN / 2) * C.BLOCK_W - mx, -(g.r + 0.5) * C.CELL_H - my);
    return b.groups().filter((g) => NOISY.has(g.type) && inView(g) && (used.has(g) || g.type === 'courtyard') && sim.openCap(g) > 0)
      .sort((x, y) => far(x) - far(y)).map((g) => g.type);
  }

  // ---------- คำสั่งจากหน้าจอ ----------
  function save(loud) {
    if (ui.titled) return; // ยังไม่ได้เลือกเกมที่จะเล่น
    const error = Ryokan.storage.write(state.sim);
    sinceSave = 0;
    if (error && (loud || !save.warned)) { ui[loud ? 'notify' : 'toast'](error, 'bad'); save.warned = true; }
    else if (loud) ui.notify('บันทึกแล้ว', 'good');
  }
  function use(sim) {
    state.sim = sim;
    sim.onEvent = (text, kind, id = AUDIO.fallbackByKind.sim[kind]) => {
      ui.toast(text, kind);
      if (id) sound.play(id);
      if (kind === 'close') wantSave = true;
    };
    sim.onSound = (id, piece) => sound.play(id, !piece || inView(piece));
  }
  // เปลี่ยนไปเล่นเกมอื่นทั้งเกม
  function load(sim) {
    ui.hideTitle();
    use(sim);
    setTool(null);
    ui.closePanel(true);
    fit();
    actions.setSpeed(1);
    save();
  }
  // เซฟเก่าที่ถูกแปลง บอกผู้เล่นครั้งเดียว บันทึกเป็นรุ่นใหม่แล้วจึงไม่ถูกแปลงซ้ำ
  function tellMigrated({ migrated }) {
    if (migrated.includes('autoTemp')) ui.tell(`เซฟนี้มาจากเกมรุ่นก่อน เราเปิด “เรียกคนช่วยเองเมื่อห้องขาดคน” ให้แล้ว ห้องจะได้ไม่ปิดเพราะขาดคน\n\nค่าคนช่วยตัวละ ${yen(Ryokan.data.economy.staff.tempHelper.wagePerDay)} ต่อวัน ปิดได้ที่ พนักงาน > ทีม`);
  }
  const welcome = () => ui.toast('เปิดร้านวันแรก แขกเริ่มมาตอน 09:00');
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
      if (error) ui.notify(error, 'bad'); else setTool('move', piece);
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
      const { w, h, pad: [t, b] } = state.camera;
      state.camera.zoomAt(w / 2, (t + h - b) / 2, f);
    },
    fit, save,
    floor(n) { state.camera.pan(0, n * C.CELL_H * state.camera.zoom); },
    locate(who) {
      // ให้เห็นในช่องว่างข้างแผง
      const k = state.camera, [x0, y0, x1, y1] = ui.free(), p = Ryokan.poseOf(state.building, who);
      k.zoom = Math.max(k.zoom, 0.6);
      k.x = p.x + (k.w - x0 - x1) / 2 / k.zoom;
      k.y = p.y - 60 + (k.h - y0 - y1) / 2 / k.zoom;
      k.clamp();
    },
    restart() {
      load(new Ryokan.Sim());
      ui.startGuide(welcome);
    },
    // เล่นเกมที่โหลดไว้ต่อจากหน้าเริ่มเกม
    resume() {
      const { sim } = state;
      ui.hideTitle();
      fit();
      actions.setSpeed(1);
      if (!sim.migrated.length) return;
      save();
      tellMigrated(sim);
      sim.migrated = [];
    },
    toTitle() {
      setTool(null);
      ui.closePanel(true);
      save();
      ui.showTitle(true);
    },
    guide() { setTool(null); ui.closePanel(true); ui.startGuide(); },
    exportSave() {
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(state.sim.save())], { type: 'application/json' }));
      a.href = url;
      a.download = `ryokan-save-day${state.sim.day}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      ui.notify(`ส่งไฟล์ ${a.download} ให้เบราว์เซอร์ดาวน์โหลดแล้ว`, 'good');
    },
    async importSave(file) {
      let sim;
      try {
        if (file.size > Ryokan.storage.MAX_FILE) throw new Error('ไฟล์ใหญ่เกินไป');
        sim = Ryokan.storage.open(await file.text());
        ui.tryAll(sim);
      } catch (err) {
        console.warn('เปิดไฟล์เซฟไม่ได้', err);
        ui.notify('เปิดไฟล์นี้ไม่ได้ ไม่ใช่ไฟล์เซฟของเกมหรือไฟล์เสีย เกมปัจจุบันยังอยู่ครบ', 'bad');
        return;
      }
      if (ui.asking || ui.guide !== null) return;
      const at = (s) => `วันที่ ${s.day} · เงิน ${yen(s.cash)}`;
      const text = ui.titled && !ui.saved ? `เล่นจากไฟล์นี้?\nในไฟล์: ${at(sim)}`
        : `เล่นจากไฟล์นี้แทนเกมปัจจุบัน?\nในไฟล์: ${at(sim)}\nตอนนี้: ${at(state.sim)}\n\nเกมปัจจุบันจะถูกแทนที่ ถ้ายังอยากเก็บไว้ ให้ส่งออกก่อน`;
      ui.ask(text, 'เล่นจากไฟล์', () => {
        load(sim);
        ui.notify('เปิดเซฟจากไฟล์แล้ว', 'good');
        tellMigrated(sim);
      });
    },
  };
  const ui = Ryokan.ui = new Ryokan.UI(state, actions);

  window.addEventListener('keydown', (e) => {
    if (!state.ready || orient.turned || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (ui.asking) ui.answer(false);
      else if (ui.guide !== null) ui.endGuide();
      else if (state.tool) actions.cancel();
      else ui.closePanel();
      return;
    }
    if (ui.busy || (e.target.closest && e.target.closest('button, select, input'))) return; // ให้ปุ่มที่โฟกัสทำงานตามปกติ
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
    // ระหว่างให้หมุนจอไม่แตะมุมมองและแผง หมุนกลับมาแล้วจึงอยู่ที่เดิม
    const resize = () => {
      if (orient.upright && fitted) return;
      const keep = isFitted() || !fitted;
      state.camera.resize(window.innerWidth, window.innerHeight);
      renderer.resize(window.innerWidth, window.innerHeight);
      if (keep) fit(); else layout();
      ui.place();
    };
    window.addEventListener('resize', resize);
    orient.onChange = resize;
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.addEventListener('pagehide', () => save());
    ui.refresh();
    resize();
    Ryokan.bindInput(canvas, state.camera, { onTap, onHover });
    document.getElementById('loading').remove();
    if (note) ui.toast(note, 'bad');
    ui.showTitle(!!sim);

    let last = performance.now(), bank = 0, sinceUi = 0, heard = roomsHeard();
    const frame = (now) => {
      // จำกัดเวลาที่ค้างไว้ กันเกมกระโดดหลังสลับแท็บ
      const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (!state.paused) bank += real * state.speed;
      while (bank >= STEP) { bank -= STEP; state.sim.update(STEP); }
      sinceUi += real;
      if (sinceUi >= REFRESH) { sinceUi = 0; ui.refresh(); heard = roomsHeard(); }
      sinceSave += real;
      if (wantSave || sinceSave >= AUTOSAVE) { wantSave = false; save(); }
      sound.update(real, { paused: !state.speed || ui.titled || orient.turned, season: state.sim.season.id, hour: state.sim.hour, rooms: heard });
      if (!ui.titled && !orient.turned) renderer.draw(state);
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
