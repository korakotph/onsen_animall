'use strict';
// หน้าจอทั้งหมดที่เป็น DOM: แถบบน เมนูล่าง แผงข้าง แถบเครื่องมือ กล่องยืนยัน และข้อความแจ้ง
(function () {
  const C = Ryokan.config;
  const { economy: E, rooms: RD, animals: AD, menus: MN } = Ryokan.data;
  const { ROOM, ANIMAL, SEG, DISH, GOOD, ING } = Ryokan.Sim;
  const SHORT = window.matchMedia('(max-height: 480px)'); // สองค่านี้ตรงกับ style.css
  const NARROW = window.matchMedia('(max-width: 700px)');
  const $ = (id) => document.getElementById(id);
  const num = (x) => Math.round(x).toLocaleString('en-US');
  const yen = Ryokan.yen = (x) => (x < 0 ? '−' : '') + '¥' + num(Math.abs(x));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clock = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  const hours = ([a, b]) => clock(a * 60) + '–' + clock(b * 60);

  const MEALS = { breakfast: 'เช้า', lunch: 'กลางวัน', dinner: 'เย็น', tea: 'ชา' };
  const MONEY = { room: 'ห้องพัก', onsen: 'ออนเซ็น', food: 'อาหาร', souvenir: 'ของฝาก', service: 'บริการ', refund: 'เงินคืนจากการรื้อ', support: E.money.openingSupport.labelTh,
    upkeep: 'ดูแลห้อง', repair: 'ซ่อม', disposal: 'กำจัดของเสีย', ingredients: 'วัตถุดิบ', wages: 'ค่าจ้าง', goods: 'ต้นทุนของฝาก', build: 'ก่อสร้างและย้าย', hire: 'ค่าแรกเข้า' };
  // ราคาตัวอย่างในหน้าราคา
  const BASE = { room: ['ห้องพัก 2 บล็อก ต่อตัวต่อคืน', ROOM['guest-room'].chargePerGuest[0]], onsen: ['ตั๋วออนเซ็นแขกไปกลับ', ROOM.onsen.chargePerGuest[0]],
    food: [E.menu[0].nameTh, E.menu[0].price], souvenir: [E.souvenirs[0].nameTh, E.souvenirs[0].price], service: ['นวดหนึ่งครั้ง', ROOM.massage.chargePerGuest[0]] };

  // ---------- ชิ้นส่วน HTML ----------
  const img = (name) => `<img alt="" src="${Ryokan.icon(name)}">`;
  const btn = (act, id, label, o = {}) => `<button data-act="${act}" data-id="${id}"${o.value !== undefined ? ` data-value="${o.value}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${o.pressed !== undefined ? ` aria-pressed="${!!o.pressed}"` : ''}${o.off ? ' disabled' : ''}${o.title ? ` title="${esc(o.title)}" aria-label="${esc(o.title)}"` : ''}>${o.icon ? img(o.icon) : ''}${label}</button>`;
  const band = (list, x) => list.find((b) => b.below === null || x < b.below) || list[list.length - 1];
  const meter = (label, x, tone, text = Math.round(x) + '%') => `<div class="meter"><small><span>${label}</span><span>${text}</span></small><span><i class="${tone}" style="width:${Math.round(x)}%"></i></span></div>`;
  const line = (a, b, cls = '') => `<div class="line"><span>${a}</span><span class="${cls}">${b}</span></div>`;
  const item = (icon, inner, cls = '') => `<div class="item ${cls}">${icon}<div>${inner}</div></div>`;
  const empty = (text) => `<div class="empty">${text}</div>`;
  const portrait = (x) => {
    const outfit = x.party === undefined ? 'staff' : 'guest', s = Ryokan.spriteOf(x.species, outfit);
    return s.own ? `<img alt="" src="${C.ASSETS.root + s.set.stand + C.ASSETS.ext}">` : img(outfit === 'staff' ? 'staff' : 'guests');
  };
  // ตัวเลือกเรียงและกรองของแต่ละแท็บ ลำดับและค่าเริ่มต้น (ตัวแรก) มาจาก menus.json
  // sorts: id -> [ป้าย, (แถว, sim) -> ค่าที่เทียบทีละตัวจากน้อยไปมาก]  filters: id -> [ป้าย, (แถว, sim) -> แสดงหรือไม่]
  // live = เรียงใหม่ตลอดเวลา ไม่อย่างนั้นแถวอยู่ที่เดิมจนกว่าจะเลือกใหม่ เพื่อไม่ให้ปุ่มหนีนิ้ว
  const ALL = ['ทั้งหมด', () => true];
  const pending = (p) => !!p.asked && p.answer === null;
  const margin = (d, s) => s.dishPrice(d) - s.dishCost(d);
  const soldYesterday = (d, s) => { const h = s.history[s.history.length - 1]; return h && h.sold && h.sold[d.id] || 0; };
  const mealFilter = (m) => ['มื้อ' + MEALS[m], (d) => d.meals.includes(m)];
  const LIST = {
    'staff.team': {
      sorts: {
        needsAttention: ['ต้องดูแลก่อน', (p) => [-pending(p), +!!p.room, -p.fatigue]],
        fatigue: ['เหนื่อยมากก่อน', (p) => [-p.fatigue]],
        role: ['ตามห้องที่ทำงาน', (p, s) => { const g = p.room && s.building.groupOf(p.room); return g ? [MN.staff.autoAssign.roomPriority.indexOf(g.type), g.r, g.c] : [99, 0, 0]; }],
        wage: ['ค่าจ้างสูงก่อน', (p, s) => [-s.wage(p)]],
      },
      filters: { all: ALL, unassigned: ['ยังไม่มีหน้าที่', (p) => !p.room], tired: ['เหนื่อย', (p) => p.fatigue >= E.staff.fatigue.breakAt], onLeave: ['ลาพัก', (p, s) => s.away(p)] },
    },
    'staff.applicants': {
      sorts: { shortageMatch: ['ตรงกับห้องที่ขาดคน', (p, s) => [s.match(p).rank, s.wage(p)]], wage: ['ค่าจ้างต่ำก่อน', (p, s) => [s.wage(p)]] },
      filters: { all: ALL },
    },
    'food.menu': {
      sorts: {
        meal: ['ตามมื้อ', (d) => [Object.keys(MEALS).indexOf(d.meals[0]), d.unlockReputation]],
        margin: ['กำไรมากก่อน', (d, s) => [-margin(d, s)]],
        soldYesterday: ['เมื่อวานขายดี', (d, s) => [-soldYesterday(d, s)]],
      },
      filters: { active: ['ที่เปิดขาย', (d, s) => s.menu.includes(d.id)], all: ALL, breakfast: mealFilter('breakfast'), lunch: mealFilter('lunch'), dinner: mealFilter('dinner'), tea: ['เวลาชา', (d) => d.meals.includes('tea')] },
    },
    'food.stock': {
      sorts: { daysCover: ['ใกล้หมดก่อน', (i) => [i.days]], expiresInDays: ['หมดอายุก่อน', (i) => [i.life]], name: ['ตามชื่อ', (i) => [i.nameTh]] },
      filters: { all: ALL, low: ['ไม่พอทั้งวัน', (i) => i.days < 1], expiring: ['ใกล้หมดอายุ', (i) => i.life <= MN.food.expiringWithinDays] },
    },
    'food.queue': {
      live: true,
      sorts: { queueOrder: ['ตามคิว', () => [0]] },
      filters: { all: ALL, kitchen: ['ครัว', (g) => !!g.order], 'tea-room': [ROOM['tea-room'].nameTh, (g) => !g.order] },
    },
    'guests.staying': {
      live: true,
      sorts: { patience: ['อดทนน้อยก่อน', (g) => [g.patience]], arrival: ['มาถึงก่อน', (g) => [g.id]], roomNumber: ['เลขห้อง', (g, s) => [g.bed ? s.roomNumber(g.bed) : Infinity]] },
      filters: { all: ALL, overnight: ['ค้างคืน', (g) => !!g.bed], 'day-visitor': ['ไปกลับ', (g) => !g.bed], irritated: ['หงุดหงิด', (g) => g.patience < MN.guests.bands.patience[1].below] },
    },
    'guests.reviews': {
      live: true,
      sorts: { newest: ['ใหม่ก่อน', () => [0]], lowest: ['ดาวน้อยก่อน', (r) => [r.stars]] },
      filters: { all: ALL, ...Object.fromEntries([5, 4, 3, 2, 1].map((n) => [n, [n + ' ดาว', (r) => r.stars === n]])) },
    },
  };
  const compare = (a, b) => { for (let i = 0; i < a.length; i++) { const d = typeof a[i] === 'string' ? a[i].localeCompare(b[i], 'th') : a[i] === b[i] ? 0 : a[i] - b[i]; if (d) return d; } return 0; };
  const tabSpec = (key) => { const [menu, tab] = key.split('.'); return MN.menus.find((m) => m.id === menu).tabs.find((t) => t.id === tab); };

  const seasonNames = (list) => list.map((id) => E.seasons.find((s) => s.id === id).nameTh).join('และ');

  class UI {
    constructor(game, actions) {
      this.game = game;
      this.actions = actions;
      this.open = null;                 // { kind, tab?, ref? }
      this.tabs = { staff: 'team', food: 'menu', guests: 'staying' };
      this.views = {};                  // 'staff.team' -> { sort, filter } ที่ผู้เล่นเลือก
      this.rows = null;                 // { key, ids } แถวที่แสดงอยู่ของแท็บที่ไม่ live
      this.edit = null;                 // { kind: 'price'|'order', id, x } ช่องแก้ค่าที่เปิดอยู่ในแถว ยังไม่มีผล
      this.asking = false;
      this.queue = [];
      this.html = '';
      document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-act]');
        if (!el || el.disabled || !this.game.sim) return;
        if (e.detail && this.repeated && el.dataset.act === 'edit-step') { this.repeated = false; return; } // กดค้างนับไปแล้ว
        if (e.detail) el.blur(); // คลิกด้วยเมาส์แล้วคืนคีย์ลัด Space, 1, 2 ให้เกม กดด้วยคีย์บอร์ดยังคงโฟกัส
        this.act(el.dataset.act, el.dataset.id, el.dataset.value);
      });
      document.addEventListener('change', (e) => {
        const { act, id } = e.target.dataset, { value } = e.target;
        if (!['assign', 'sort', 'filter'].includes(act)) return;
        e.target.blur();
        if (act !== 'assign') {
          this.views[id] = { ...this.view(id), [act]: value };
          this.rows = null;
          this.refresh();
          return;
        }
        const s = this.worker(id), piece = this.piece(value);
        this.report(s && this.sim.assign(s, piece));
      });
      const panel = $('panel');
      panel.addEventListener('pointerdown', (e) => {
        this.holding = true;
        this.repeated = false;
        const el = e.target.closest('[data-act="edit-step"]');
        if (el && !el.disabled) this.repeat(el.dataset.value);
      });
      for (const t of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(t, () => { this.holding = false; clearTimeout(this.timer); }, true);
    }
    // กดปุ่ม − + ค้างไว้ให้ค่าเปลี่ยนต่อเนื่อง
    repeat(value) {
      const H = MN.common.holdToRepeat;
      const tick = () => {
        this.repeated = true;
        this.holding = false; // ให้ตัวเลขบนแผงเปลี่ยนตามระหว่างที่ยังกดอยู่
        this.act('edit-step', '', value);
        this.holding = true;
        this.timer = setTimeout(tick, H.everyMs);
      };
      clearTimeout(this.timer);
      this.timer = setTimeout(tick, H.delayMs);
    }
    get sim() { return this.game.sim; }
    worker(id) { return this.sim.staff.find((s) => s.id === +id); }
    piece(id) { return this.game.building.pieces().find((p) => p.id === +id) || null; }

    // พื้นที่ที่แถบและแผงบัง [บน, ล่าง, ขวา]
    insets() {
      const top = $('topbar').getBoundingClientRect().bottom + 8, nav = innerHeight - $('nav').getBoundingClientRect().top + 8;
      const panel = $('panel').getBoundingClientRect();
      if (!panel.width) return [top, nav, 0];
      return panel.left < innerWidth * 0.2 ? [top, innerHeight - panel.top + 8, 0] : [top, nav, innerWidth - panel.left];
    }

    // ---------- ข้อความแจ้งและกล่องยืนยัน ----------
    toast(text, kind = '') {
      if (this.queue.some((t) => t.text === text)) return;
      this.queue = [...this.queue, { text, kind }].slice(-3);
      if (!this.toasting) this.nextToast();
    }
    nextToast() {
      const box = $('toast'), next = this.queue.shift();
      this.toasting = !!next;
      if (!next) { box.classList.remove('show'); return; }
      box.textContent = next.text;
      box.className = 'show ' + next.kind;
      setTimeout(() => this.nextToast(), MN.common.toastRealSeconds * 1000);
    }
    ask(text, label, onYes) {
      this.asking = true;
      this.onYes = onYes;
      this.focusBack = document.activeElement;
      $('dialog-text').textContent = text;
      $('dialog-yes').textContent = label;
      $('dialog').hidden = false;
      $('dialog').querySelector('[data-act="dialog-no"]').focus();
    }
    answer(yes) {
      if (!this.asking) return;
      this.asking = false;
      $('dialog').hidden = true;
      if (this.focusBack && this.focusBack.isConnected) this.focusBack.focus();
      if (yes) this.onYes();
      this.refresh();
    }
    // จ่ายเงินทันที แต่ถามก่อนถ้าเงินที่เหลือไม่พอค่าใช้จ่ายประจำหนึ่งวัน
    pay(cost, text, label, fn) {
      const left = this.sim.cash - cost, fixed = this.sim.dailyFixed() * MN.common.confirmWhenCashAfterBelowFixedCostDays;
      if (left >= fixed) fn();
      else this.ask(`${text} ${yen(cost)}\nจะเหลือเงิน ${yen(left)} น้อยกว่าค่าใช้จ่ายประจำหนึ่งวัน (${yen(fixed)})`, label, fn);
    }
    // แสดงเหตุผลเมื่อคำสั่งไม่สำเร็จ
    report(error, done) {
      if (error) this.toast(error, 'bad'); else if (done) this.toast(done, 'good');
      this.refresh();
      return !error;
    }

    // ---------- รายการที่เรียงและกรองได้ ----------
    view(key) { const t = tabSpec(key); return this.views[key] || { sort: t.sorts[0], filter: t.filters[0] }; }
    list(key, items, row, empty0) {
      const s = this.sim, L = LIST[key], spec = tabSpec(key), v = this.view(key);
      const order = L.sorts[v.sort][1], keep = L.filters[v.filter][1];
      const sorted = (list) => list.map((x) => [x, order(x, s)]).sort((a, b) => compare(a[1], b[1])).map((x) => x[0]);
      const hit = sorted(items.filter((x) => keep(x, s)));
      let shown = hit;
      if (!L.live) {
        const old = this.rows && this.rows.key === key ? this.rows.ids.map((id) => items.find((x) => x.id === id)).filter(Boolean) : [];
        shown = [...old, ...hit.filter((x) => !old.includes(x))];
        this.rows = { key, ids: shown.map((x) => x.id) };
      }
      const select = (act, label, ids, defs) => ids.length < 2 ? '' : `<select data-act="${act}" data-id="${key}" aria-label="${label}">${ids.map((id) => `<option value="${id}"${id === v[act] ? ' selected' : ''}>${label}: ${defs[id][0]}</option>`).join('')}</select>`;
      const tools = select('sort', 'เรียง', spec.sorts, L.sorts) + select('filter', 'แสดง', spec.filters, L.filters);
      return (tools ? `<div class="row views">${tools}</div>` : '') + (shown.map(row).join('') || empty(items.length && v.filter !== 'active' ? 'ไม่มีรายการที่ตรงกับตัวกรอง' : empty0));
    }
    // ช่องแก้ค่าในแถว: ลด ค่า เพิ่ม
    stepper(label, step, atMin, atMax) {
      return `<div class="row stepper">${btn('edit-step', '', '', { icon: 'down', value: -step, off: atMin, title: 'ลด' })}<b>${label}</b>${btn('edit-step', '', '', { icon: 'up', value: step, off: atMax, title: 'เพิ่ม' })}</div>`;
    }
    resetView() { this.rows = null; this.edit = null; }

    // ---------- แผง ----------
    openPanel(kind, ref) {
      this.resetView();
      this.open = { kind, ref };
      this.refresh();
      this.actions.layout();
    }
    closePanel() {
      if (!this.open) return;
      this.resetView();
      this.open = null;
      this.refresh();
      this.actions.layout();
    }
    inspect(found) {
      if (!found) this.closePanel();
      else if (found.animal) this.openPanel('animal', found.animal);
      else this.openPanel('room', found.piece);
    }

    showTool() {
      const { tool, moving, ghost, pending } = this.game;
      document.body.classList.toggle('tooling', !!tool);
      $('toolbar').hidden = !tool;
      if (!tool) return;
      const text = pending ? ghost.text
        : moving ? `ย้าย${moving.type === 'stairs' ? 'บันได' : ROOM[moving.type].nameTh} · แตะช่องที่ไฮไลต์`
        : tool === 'remove' ? 'รื้อ · แตะห้องหรือบันไดที่จะรื้อ'
        : tool === 'move' ? 'ย้าย · แตะห้องหรือบันไดที่จะยก'
        : `${tool === 'stairs' ? 'บันได' : ROOM[tool].nameTh} · แตะช่องที่ไฮไลต์`;
      $('tool-text').textContent = text;
      $('tool-text').className = pending && !ghost.ok ? 'bad' : '';
      $('tool-yes').hidden = !pending;
      $('tool-yes').disabled = !pending || !ghost.ok;
      $('tool-no').querySelector('span').textContent = pending || moving ? 'ยกเลิก' : 'เสร็จ';
    }

    refresh() {
      const s = this.sim;
      if (!s) return;
      const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
      set('cash', yen(s.cash));
      $('cash').classList.toggle('low', s.cash < s.dailyFixed());
      set('satisfaction', s.satisfactionNow === null ? '–' : s.satisfactionNow + '%');
      set('reputation', `${Math.round(s.rep)}/${E.reputation.max}`);
      $('reputation').title = s.tier.nameTh;
      set('date', `วันที่ ${s.day}`);
      set('season-name', ` · ฤดู${s.season.nameTh}`);
      set('time', clock(s.minutes));
      const season = Ryokan.icon(s.season.id);
      if ($('season').getAttribute('src') !== season) $('season').src = season;
      const beds = s.beds().length, used = new Set(s.guests.filter((g) => g.bed).map((g) => g.bed)).size;
      set('summary', `ห้องพัก ${used}/${beds} · แขก ${s.guests.filter((g) => g.st !== 'leave').length} ตัว`);
      for (const b of document.querySelectorAll('#speeds button')) b.setAttribute('aria-pressed', +b.dataset.id === this.game.speed);
      const alerts = s.alerts();
      for (const b of document.querySelectorAll('#nav button')) {
        b.setAttribute('aria-pressed', !!this.open && this.open.kind === b.dataset.id);
        const badge = b.querySelector('.badge');
        if (!badge) continue;
        const n = alerts.filter((a) => a.menu === b.dataset.id).length;
        badge.hidden = !n;
        badge.textContent = n > MN.common.badgeMax ? MN.common.badgeMax + '+' : n;
      }
      this.panel(alerts);
    }

    panel(alerts) {
      const box = $('panel'), o = this.open;
      if (o && o.kind === 'room' && this.piece(o.ref.id) !== o.ref) this.open = null;
      if (o && o.kind === 'animal' && !this.sim.staff.includes(o.ref) && !this.sim.guests.includes(o.ref)) this.open = null;
      if (!this.open) {
        this.html = '';
        if (!box.hidden) { box.hidden = true; box.innerHTML = ''; this.actions.layout(); }
        return;
      }
      const focus = document.activeElement;
      if (!box.hidden && (this.holding || (focus && focus.tagName === 'SELECT' && box.contains(focus)))) return; // อย่าเปลี่ยนใต้นิ้วผู้เล่น
      const { title, sub, tabs, body } = this[o.kind](o.ref);
      const alert = alerts.find((a) => a.menu === o.kind), tab = this.tabs[o.kind];
      const close = `<button data-act="close" data-id="" aria-label="ปิดแผง" title="ปิด">${img('close')}</button>`;
      const info = (sub ? `<small class="sub">${sub}</small>` : '') + (alert ? `<div class="alert">${esc(alert.text)}</div>` : '');
      const tabRow = tabs ? `<div class="tabs">${tabs.map(([id, label]) => btn('tab', id, label, { pressed: id === tab })).join('')}</div>` : '';
      // มือถือ: แถบเตือนเลื่อนไปกับรายการ จอเตี้ยให้แท็บอยู่แทนชื่อแผงด้วย (ปุ่มเมนูล่างบอกอยู่แล้วว่าเปิดเมนูไหน)
      const low = SHORT.matches && tabs, small = SHORT.matches || NARROW.matches;
      const html = `<header>${low ? tabRow : `<h2>${title}</h2>`}${close}</header>${small ? '' : info}${low ? '' : tabRow}<div class="body">${small ? info : ''}${body}</div>`;
      const page = o.kind + (tab || '') + (o.ref ? o.ref.id : '') + JSON.stringify(this.views[o.kind + '.' + tab] || '');
      if (html === this.html && page === this.page) return;
      const old = box.querySelector('.body'), scroll = old && page === this.page ? old.scrollTop : 0;
      const key = focus && box.contains(focus) && focus.dataset.act ? `[data-act="${focus.dataset.act}"][data-id="${focus.dataset.id}"]${focus.dataset.value ? `[data-value="${focus.dataset.value}"]` : ''}` : null;
      this.html = html;
      this.page = page;
      box.innerHTML = html;
      box.hidden = false;
      box.setAttribute('aria-label', title);
      box.querySelector('.body').scrollTop = scroll;
      const back = key && box.querySelector(key);
      if (back) back.focus({ preventScroll: true });
    }

    // ---------- ก่อสร้าง ----------
    build() {
      const { tool } = this.game, s = this.sim;
      const card = (id, name, cost, need) => {
        const locked = s.maxRep < need;
        return btn('tool', id, `<span>${name}</span><small>${locked ? 'ชื่อเสียง ' + need : yen(cost)}</small>`, { icon: id, pressed: tool === id, off: locked });
      };
      const def = ROOM[tool];
      const info = def ? `<div class="item"><div><b>${def.nameTh}</b><br><small>${def.functionTh}</small>${line('ช่องที่ 1 / 2 / 3 ที่ติดกัน', def.slotCost.map(yen).join(' / '))}${line('ค่าดูแลต่อวัน', yen(def.upkeepPerDay[0]))}${line('พนักงานขั้นต่ำ', def.staff.min[0] + ' ตัว')}</div></div>` : '';
      return {
        title: 'ก่อสร้าง', sub: 'ห้องชนิดเดียวกันที่ติดกันจะรวมเป็นห้องใหญ่ 4 หรือ 6 บล็อก',
        body: `<div class="cards">${RD.rooms.map((r) => card(r.id, r.nameTh, r.slotCost[0], r.unlockReputation)).join('')}${card('stairs', RD.stairs.nameTh, RD.stairs.slotCost, RD.stairs.unlockReputation)}</div>${info}
          <div class="row">${btn('tool', 'move', `ย้าย (ค่าย้าย ${RD.construction.moveFeeRate * 100}%)`, { icon: 'build', pressed: tool === 'move' })}${btn('tool', 'remove', `รื้อ (คืน ${RD.construction.refundRate * 100}%)`, { icon: 'cancel', pressed: tool === 'remove', cls: 'danger' })}</div>`,
      };
    }

    // ---------- พนักงาน ----------
    where(g) { return `${ROOM[g.type].nameTh} ชั้น ${g.r + 1}`; }
    roomSelect(p) {
      const { building: b } = this.game, s = this.sim, mine = p.room && b.groupOf(p.room);
      const options = b.groups().filter((g) => ROOM[g.type].staff.roles.length && (g === mine || s.vacancy(g) > 0))
        .map((g) => `<option value="${g === mine ? p.room.id : g.pieces[0].id}"${g === mine ? ' selected' : ''}>${this.where(g)} (${ROOM[g.type].staff.recommended[g.size - 1] - s.vacancy(g)}/${ROOM[g.type].staff.recommended[g.size - 1]})</option>`);
      return `<select data-act="assign" data-id="${p.id}" aria-label="มอบหมายห้องให้${esc(p.name)}"><option value="0"${mine ? '' : ' selected'}>ยังไม่มีหน้าที่</option>${options.join('')}</select>`;
    }
    leaveAsk(p) {
      const helper = p.room ? btn('leave-cover', p.id, `อนุญาต + คนช่วย ${yen(E.staff.tempHelper.wagePerDay)}`) : '';
      return `<div class="warn">ขอลาพักวันที่ ${p.asked}${this.sim.needed(p) ? ' · ห้องจะไม่มีคนพอเปิด' : ''}</div><div class="row">${btn('leave-yes', p.id, 'อนุญาต', { icon: 'confirm' })}${helper}${btn('leave-no', p.id, 'ไม่อนุญาต', { icon: 'cancel' })}</div>`;
    }
    meters(p) {
      const f = band(MN.staff.bands.fatigue, p.fatigue), m = band(MN.staff.bands.mood, p.mood);
      return `<div class="meters">${meter('เหนื่อย', p.fatigue, f.tone)}${meter('อารมณ์', p.mood, m.tone)}</div>`;
    }
    staffPanel() {
      const s = this.sim, low = s.understaffed(), idle = s.staff.some((p) => !p.temp && !p.room);
      const roster = this.list('staff.team', s.staff, (p) => item(portrait(p), `<div class="line"><b>${esc(p.name)} · ${p.temp ? 'รายวัน' : ANIMAL[p.species].nameTh}</b><small>${yen(s.wage(p))}/วัน</small></div><small>${s.status(p)}</small>
        ${p.temp ? '' : this.meters(p)}${pending(p) ? this.leaveAsk(p) : ''}<div class="row">${this.roomSelect(p)}${btn('animal', p.id, 'ดู')}</div>`, pending(p) ? 'ask' : ''), MN.menus[0].tabs[0].emptyTh);
      const plan = s.autoAssignPlan(), why = plan.length ? '' : idle ? MN.blockedReasonsTh.nothingToAssign : 'ทุกตัวมีหน้าที่แล้ว';
      const help = low.map((g) => item(img(g.type), `<div class="line"><b>${this.where(g)}</b><small class="bad">ขาดคน เปิดไม่ได้</small></div><div class="row">${btn('temp', g.pieces[0].id, `เรียกคนช่วยวันนี้ ${yen(E.staff.tempHelper.wagePerDay)}`)}</div>`, 'ask')).join('');
      return help + `<div class="row">${btn('auto-assign', '', 'จัดเข้าห้องอัตโนมัติ', { icon: 'staff', off: !plan.length })}<small>${why || `จัดได้ ${plan.length} ตัว`}</small></div>` + roster
        + `<div class="row">${btn('auto-temp', '', 'เรียกคนช่วยเองเมื่อห้องขาดคน: ' + (s.autoTemp ? 'เปิด' : 'ปิด'), { pressed: s.autoTemp })}</div>`;
    }
    staffMenu() {
      const s = this.sim, tab = this.tabs.staff;
      const best = (p) => { const a = ANIMAL[p.species].staff; return `${AD.skillLabelsTh[a.primarySkill]} ระดับ ${p.skills[a.primarySkill].lv}`; };
      const list = () => this.list('staff.applicants', s.candidates, (p) => { const error = s.hireError(p), fit = s.match(p).g; return item(portrait(p), `<div class="line"><b>${esc(p.name)} · ${ANIMAL[p.species].nameTh}</b><small>${yen(s.wage(p))}/วัน</small></div>
        <small>${best(p)} · รองลงมา ${ANIMAL[p.species].staff.secondarySkills.map((k) => AD.skillLabelsTh[k]).join(', ')}<br>นิสัย ${ANIMAL[p.species].staff.trait.nameTh}${fit ? `<br><span class="good">เหมาะกับ${this.where(fit)}ที่ยังขาดคน</span>` : ''}</small>
        <div class="row">${btn('hire', p.id, `จ้าง · ค่าแรกเข้า ${yen(s.hireFee(p))}`, { cls: 'go', off: !!error })}${error ? `<small class="bad">${error}</small>` : ''}</div>`); }, MN.menus[0].tabs[1].emptyTh.replace('{candidateRefreshHour}', clock(E.staff.candidateRefreshHour * 60)));
      return {
        title: 'บริหารพนักงาน', sub: `พนักงาน ${s.staff.length} ตัว · ค่าจ้างรวม ${yen(s.staff.reduce((x, p) => x + s.wage(p), 0))} ต่อวัน`,
        tabs: [['team', `ทีม ${s.staff.length} ตัว`], ['applicants', `ผู้สมัคร ${s.candidates.length} ตัว`]],
        body: tab === 'team' ? this.staffPanel() : list(),
      };
    }

    // ---------- อาหาร ----------
    foodMenu() {
      const s = this.sim, tab = this.tabs.food;
      const body = { menu: () => this.dishes(), stock: () => this.stock(), queue: () => this.orders(), souvenir: () => this.souvenirs() }[tab]();
      return {
        title: 'บริหารอาหาร', sub: `เปิดขาย ${s.menu.length}/${E.food.maxActiveMenu} เมนู · คลัง ${num(s.stockTotal())}/${s.storage()} หน่วย`,
        tabs: [['menu', 'เมนู'], ['stock', 'วัตถุดิบ'], ['queue', 'คิวครัว'], ['souvenir', 'ของฝาก']], body,
      };
    }
    dishes() {
      const s = this.sim;
      const row = (d) => {
        const on = s.menu.includes(d.id), n = s.portions(d);
        const why = !s.unlocked(d) ? `ต้องมีชื่อเสียง ${d.unlockReputation}` : !s.inSeason(d) ? `ขายได้เฉพาะฤดู${seasonNames(d.seasons)}` : !s.has(d.madeAt) ? `ต้องมี${ROOM[d.madeAt].nameTh}ก่อน` : '';
        return item(img(d.madeAt === 'tea-room' ? 'tea-room' : 'food'), `<div class="line"><b>${d.nameTh}</b><span>${yen(s.dishPrice(d))}</span></div>
          <small>มื้อ${d.meals.map((m) => MEALS[m]).join('/')} · ต้นทุน ${yen(s.dishCost(d))} · กำไร ${yen(margin(d, s))}${d.id in s.itemPrices ? ' · <span class="good">ตั้งราคาเอง</span>' : ''}<br><span class="${n ? '' : 'bad'}">ทำได้ ${n} จาน</span> · เมื่อวานขาย ${soldYesterday(d, s)} จาน</small>
          <div class="row">${btn('dish', d.id, on ? 'เปิดขาย' : 'หยุดขาย', { pressed: on, off: !on && !!why, icon: on ? 'confirm' : 'cancel' })}${s.unlocked(d) ? btn('edit', d.id, 'ตั้งราคา', { value: 'price', pressed: this.editing('price', d.id) }) : ''}${why ? `<small>${why}</small>` : ''}</div>${this.editing('price', d.id) ? this.priceEditor(d) : ''}`);
      };
      return this.list('food.menu', E.menu, row, MN.menus[1].tabs[0].emptyTh);
    }
    editing(kind, id) { return !!this.edit && this.edit.kind === kind && this.edit.id === id; }
    priceEditor(d) {
      const s = this.sim, { x } = this.edit, M = E.pricing.playerMultiplier, gain = s.dishPrice(d, x) - s.dishCost(d);
      return `<div class="edit">${this.stepper(`${yen(s.dishPrice(d, x))} · ${Math.round(x * 100)}%`, M.step, x <= M.min + 1e-9, x >= M.max - 1e-9)}
        ${line('กำไรต่อจาน', yen(gain), gain > 0 ? 'good' : 'bad')}${line('คะแนนความคุ้มค่า', Math.round(s.valueScore(x)) + '/100')}<small>มีผลกับแขกที่มาถึงหลังจากนี้</small>
        <div class="row">${btn('price-ok', d.id, 'ใช้ราคานี้', { icon: 'confirm', cls: 'go' })}${d.id in s.itemPrices ? btn('price-clear', d.id, `ใช้ราคาหมวด ${Math.round(s.prices.food * 100)}%`) : ''}${btn('edit-no', '', 'ยกเลิก')}</div></div>`;
    }
    stock() {
      const s = this.sim, need = s.needFor(s.forecast()), B = MN.food.bands, short = s.shortage(), cost = s.orderCost(short, E.food.emergencyPriceMultiplier);
      const items = E.ingredients.map((i) => {
        const q = s.amount(i.id), lots = s.stock[i.id].filter((l) => l.q >= 1);
        return { ...i, q, lots, days: need[i.id] ? q / need[i.id] : Infinity, life: Math.min(...lots.map((l) => s.lifeLeft(i.id, l))) };
      });
      const rows = this.list('food.stock', items, (i) => {
        const { q, lots, days } = i, b = days === Infinity ? null : band(B.daysCover, days), auto = !s.autoOrderOff.includes(i.id);
        const fresh = lots.length ? band(B.freshness, Math.min(...lots.map((l) => s.freshness(i.id, l)))) : null;
        return item(img('kitchen'), `<div class="line"><b>${i.nameTh}</b><span>${num(q)} หน่วย</span></div><div class="line"><small>${b ? `<span class="${b.tone}">${b.labelTh}</span> · พอ ${days.toFixed(1)} วัน` : 'ไม่ได้ใช้ในเมนูที่เปิด'}${fresh ? ` · <span class="${fresh.tone}">${fresh.labelTh}</span> เหลือ ${i.life} วัน` : ''}</small><small>${s.incoming[i.id] ? 'กำลังมา ' + s.incoming[i.id] : ''}</small></div>
          <div class="row">${btn('edit', i.id, 'สั่งเพิ่ม', { value: 'order', pressed: this.editing('order', i.id) })}${btn('auto-item', i.id, 'สั่งอัตโนมัติ: ' + (auto ? 'เปิด' : 'ปิด'), { pressed: auto && s.autoOrder, off: !s.autoOrder })}</div>${this.editing('order', i.id) ? this.orderEditor(i) : ''}`);
      }, MN.menus[1].tabs[1].emptyTh);
      return `<div class="row">${btn('auto-order', '', 'สั่งอัตโนมัติทุกคืน: ' + (s.autoOrder ? 'เปิด' : 'ปิด'), { pressed: s.autoOrder })}${btn('emergency', '', short.length ? `สั่งด่วน ${yen(cost)}` : 'วัตถุดิบพอแล้ว', { off: !short.length })}</div>
        <small>สั่งอัตโนมัติถึง ${clock(E.food.orderArrivesHour * 60)} · สั่งด่วนได้ทันที ราคา ${E.food.emergencyPriceMultiplier} เท่า</small>${rows}`;
    }
    orderEditor(i) {
      const s = this.sim, { x } = this.edit, F = MN.food, no = s.itemError(i.id, x, false), noRush = s.itemError(i.id, x, true), why = no || noRush;
      return `<div class="edit">${this.stepper(x + ' หน่วย', F.orderStepUnits, x <= F.orderStepUnits, x >= F.orderMaxUnitsPerPress)}
        <div class="row">${btn('order-ok', i.id, `สั่ง ${yen(s.itemCost(i.id, x))} ถึง ${clock(E.food.orderArrivesHour * 60)}`, { icon: 'confirm', cls: 'go', off: !!no })}${btn('order-rush', i.id, `สั่งด่วน ${yen(s.itemCost(i.id, x, true))}`, { off: !!noRush })}${btn('edit-no', '', 'ยกเลิก')}</div>${why ? `<small class="bad">${why}</small>` : ''}</div>`;
    }
    orders() {
      const s = this.sim, Q = MN.food.queueStatesTh, late = E.patience.waiting.food.graceMinutes, eta = s.kitchenEta(), queue = s.kitchenQueue();
      const cap = s.groupsOf('kitchen').reduce((x, g) => x + s.openCap(g), 0), cooking = queue.filter((g) => g.order.left !== null).length;
      const tea = s.groupsOf('tea-room').flatMap((g) => s.line(g));
      const who = (g) => `${ANIMAL[g.species].nameTh} · ${g.bed ? 'ห้อง ' + s.roomNumber(g.bed) : 'ไปกลับ'}`;
      const row = (g) => {
        if (!g.order) return item(img('tea-room'), `<div class="line"><b>แขก${ROOM['tea-room'].nameTh}</b><span>${g.using === null ? 'รอที่นั่ง' : Q.serving}</span></div><small>${who(g)}${g.using === null ? ` · รอ ${g.w} นาที` : ''}</small>`);
        const wait = g.order.left === null, why = wait ? s.rushError(g) : null;
        return item(img('hungry'), `<div class="line"><b>${DISH[g.order.dish].nameTh}</b><span>${wait ? Q.waiting : Q.cooking}</span></div>
          <div class="line"><small>${who(g)} · <span class="${g.w > late ? 'bad' : ''}">รอ ${g.w} นาที</span></small><small>${eta.has(g) ? `อีกราว ${Math.ceil(eta.get(g))} นาที` : 'ครัวปิด'}</small></div>
          ${wait ? `<div class="row">${btn('rush', g.id, 'ทำก่อน', { icon: 'up', off: !!why })}${why ? `<small>${why}</small>` : ''}</div>` : ''}`);
      };
      return `<small>${cap ? `กำลังปรุง ${cooking}/${cap} จาน · รอ ${queue.length - cooking} จาน` : '<span class="bad">ครัวปิด พนักงานในครัวไม่ถึงขั้นต่ำ</span>'}</small>` + this.list('food.queue', [...queue, ...tea], row, MN.menus[1].tabs[2].emptyTh);
    }
    souvenirs() {
      const s = this.sim, slots = s.groupsOf('souvenir-shop').map((g) => ROOM['souvenir-shop'].displayItems[g.size - 1]);
      return (slots.length ? `<small>ร้านวางได้ ${Math.max(...slots)} อย่าง เรียงตามลำดับที่เปิดขาย</small>` : `<div class="alert" style="margin:0">ต้องมีร้านขายของฝากก่อน (ชื่อเสียง ${ROOM['souvenir-shop'].unlockReputation})</div>`)
        + E.souvenirs.map((x) => {
          const on = s.shelf.includes(x.id), ok = s.unlocked(x);
          return item(img('souvenir-shop'), `<div class="line"><b>${x.nameTh}</b><span>${yen(s.price('souvenir', x.price))}</span></div><div class="row">${btn('good', x.id, on ? 'เปิดขาย' : 'หยุดขาย', { pressed: on, off: !ok, icon: on ? 'confirm' : 'cancel' })}<small>${ok ? 'ต้นทุน ' + yen(x.cost) : 'ต้องมีชื่อเสียง ' + x.unlockReputation}</small></div>`);
        }).join('');
    }

    // ---------- ลูกค้า ----------
    guestsMenu() {
      const s = this.sim, tab = this.tabs.guests, here = s.guests.filter((g) => g.st !== 'leave');
      return {
        title: 'บริหารลูกค้า', sub: `ค้างคืน ${here.filter((g) => g.bed).length} ตัว · ไปกลับ ${here.filter((g) => !g.bed).length} ตัว · ชื่อเสียง ${s.rep.toFixed(1)}/100 ${s.tier.nameTh}`,
        tabs: [['staying', 'ผู้เข้าพัก'], ['reviews', 'รีวิว'], ['prices', 'ราคา'], ['ledger', 'บัญชี']],
        body: { staying: () => this.staying(here), reviews: () => this.reviewList(), prices: () => this.priceList(), ledger: () => this.ledger() }[tab](),
      };
    }
    guestBill(g) { return Object.values(g.bill).reduce((a, b) => a + b, 0); }
    staying(here) {
      const s = this.sim;
      return this.list('guests.staying', here, (g) => {
        const b = band(MN.guests.bands.patience, g.patience);
        return item(img(b.icon), `<div class="line"><b>${ANIMAL[g.species].nameTh} · ${SEG[g.seg].nameTh}</b><small>${g.bed ? 'ห้อง ' + s.roomNumber(g.bed) : 'ไปกลับ'}</small></div>
          <small>${s.needText(g)}</small><div class="meters">${meter('ความอดทน', g.patience, b.tone)}<small>บิล ${yen(this.guestBill(g))}</small></div><div class="row">${btn('animal', g.id, 'ดูข้อมูล')}${btn('locate', g.id, 'ไปที่ตัว')}</div>`);
      }, MN.menus[2].tabs[0].emptyTh.replace('{dayArrivalStart}', clock(E.time.hours.dayArrival[0] * 60)));
    }
    reviewList() {
      const s = this.sim;
      return (s.stars === null ? '' : `<small>เฉลี่ย ${s.stars.toFixed(1)} ดาว จากรีวิวล่าสุด</small>`)
        + this.list('guests.reviews', s.reviews, (r) => item(portrait({ species: r.species, party: 0 }), `<div class="line"><b>${ANIMAL[r.species].nameTh} · ${SEG[r.seg].nameTh}</b><small>วันที่ ${r.day}</small></div><span class="stars" role="img" aria-label="${r.stars} ดาว">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span>${r.text ? '<br>' + esc(r.text) : ''}`), MN.menus[2].tabs[1].emptyTh);
    }
    priceList() {
      const s = this.sim, M = E.pricing.playerMultiplier;
      return `<small>ราคาใหม่มีผลกับแขกที่มาถึงหลังจากนี้ แขกที่อยู่แล้วใช้ราคาเดิม</small>` + E.pricing.categories.map((c) => {
        const x = s.prices[c], own = c === 'food' ? Object.keys(s.itemPrices).length : 0, stay = MN.guests.priceForecast.categoriesAffectingDemand[c], mult = c === 'room' ? s.season.roomPriceMultiplier : c === 'onsen' ? s.season.onsenTicketMultiplier : 1;
        return item(img({ room: 'guest-room', onsen: 'onsen', food: 'restaurant', souvenir: 'souvenir-shop', service: 'massage' }[c]), `<div class="line"><b>${MONEY[c]}</b><b>${Math.round(x * 100)}%</b></div>
          <small>${BASE[c][0]} ${yen(s.price(c, BASE[c][1], mult))}${stay ? `<br>คาดว่าแขก${stay === 'day' ? 'ไปกลับ' : 'ค้างคืน'}มาวันละ ${s.demand(stay).toFixed(1)} ตัว` : ''}${own ? `<br>ไม่รวม ${own} เมนูที่ตั้งราคาเอง` : ''}</small>
          <div class="row">${btn('price', c, 'ลด', { icon: 'down', value: -M.step, off: x <= M.min + 1e-9 })}${btn('price', c, 'เพิ่ม', { icon: 'up', value: M.step, off: x >= M.max - 1e-9 })}</div>`);
      }).join('');
    }
    ledger() {
      const s = this.sim, t = s.today;
      const rows = (o, sign) => Object.entries(o).filter((e) => e[1]).map(([k, v]) => line(MONEY[k] || k, yen(sign * v), sign < 0 ? 'bad' : 'good')).join('');
      const box = (title, inner) => `<div class="item"><div><b>${title}</b>${inner}</div></div>`;
      return box(`วันนี้ (วันที่ ${s.day})`, (rows(t.income, 1) + rows(t.expense, -1) || '<br><small>ยังไม่มีรายการ แขกจ่ายเงินตอนกลับ</small>') + line('ค่าใช้จ่ายประจำตอน 24:00', yen(-s.dailyFixed())))
        + (s.loan || s.arrears ? box('หนี้', line('เงินช่วยเหลือที่ต้องคืน', yen(s.loan)) + line('ค่าจ้างค้างจ่าย', yen(s.arrears))) : '')
        + [...s.history].reverse().map((h) => box(`วันที่ ${h.day} · กำไร <span class="${h.profit < 0 ? 'bad' : 'good'}">${yen(h.profit)}</span>`,
          `<br><small>แขก ${h.guests} ตัว${h.turned ? ` · ห้องเต็ม ${h.turned} ตัว` : ''}${h.sat === null ? '' : ` · พอใจ ${h.sat}%`} · ชื่อเสียง ${h.rep.toFixed(1)}</small>` + rows(h.income, 1) + rows(h.expense, -1) + line('เงินคงเหลือ', yen(h.cash)))).join('');
    }

    // ---------- รายละเอียด ----------
    room(p) {
      const s = this.sim, detach = s.detachError(p), rm = s.removeQuote(p);
      const tools = (own) => `<div class="row">${own}${btn('move-piece', p.id, `ย้าย ${yen(p.paid * RD.construction.moveFeeRate)}`, { icon: 'build', off: !!detach })}${btn('demolish', p.id, `รื้อ คืน ${yen(rm.refund)}`, { icon: 'cancel', cls: 'danger', off: !!rm.error })}</div>${rm.error ? `<small>${rm.error}</small>` : ''}`;
      if (p.type === 'stairs') return { title: 'บันได', sub: `ชั้น ${p.r + 1}`, body: `<small>วางบันไดซ้อนกันอย่างน้อยสองชั้นเพื่อเชื่อมชั้น</small>` + tools('') };
      const g = this.game.building.groupOf(p), def = ROOM[p.type], i = g.size - 1, people = s.staff.filter((x) => x.room && g.pieces.includes(x.room));
      const cap = s.openCap(g), guest = p.type === 'guest-room', full = !def.staff.roles.length || s.present(g) >= def.staff.recommended[i];
      const inside = guest ? s.guests.filter((x) => x.bed && g.pieces.includes(x.bed)).length : s.line(g).filter((x) => x.hold).length;
      const fix = s.repairCost(p);
      return {
        title: def.nameTh, sub: `ชั้น ${p.r + 1}${guest ? ' · ห้อง ' + s.roomNumber(p) : ''} · ${g.size * C.ROOM_SPAN} บล็อก`,
        body: item(img(p.type), `<small>${def.functionTh}</small>${line('ใช้งาน', `${inside}/${cap} ${def.capacityUnitTh}`, cap ? '' : 'bad')}${!cap && def.staff.min[i] ? '<small class="bad">ปิดอยู่ พนักงานในห้องไม่ถึงขั้นต่ำ</small>' : ''}${def.chargePerGuest[i] ? line('ราคาต่อตัว', yen(s.price(guest ? 'room' : p.type === 'onsen' ? 'onsen' : 'service', def.chargePerGuest[i]))) : ''}${line('ค่าดูแลต่อวัน', yen(def.upkeepPerDay[i]))}
          <div class="meters">${meter('ความสะอาด', s.clean(g), s.clean(g) < RD.cleanliness.dirtyBelow ? 'bad' : 'good')}${meter('สภาพห้อง', s.cond(g), s.cond(g) < RD.condition.repairBelow ? 'warn' : 'good')}</div>`)
          + (def.staff.roles.length ? `<h3>พนักงาน ${people.length}/${def.staff.recommended[i]}</h3>${people.map((x) => item(portrait(x), `<div class="line"><b>${esc(x.name)}</b><small>${s.status(x)}</small></div><div class="row">${btn('animal', x.id, 'ดู')}</div>`)).join('')}` : '')
          + tools((full ? '' : btn('temp', p.id, `คนช่วยวันนี้ ${yen(E.staff.tempHelper.wagePerDay)}`, { icon: 'staff' })) + (fix > 0 && p.cond < 95 ? btn('repair', p.id, `ซ่อมช่องนี้ ${yen(fix)}`, { icon: 'workshop' }) : '')),
      };
    }
    animal(x) {
      const s = this.sim, a = ANIMAL[x.species];
      if (x.party !== undefined) {
        const b = band(MN.guests.bands.patience, x.patience), plan = [...Object.keys(x.meals).filter((m) => x.meals[m]).map((m) => 'มื้อ' + MEALS[m]), ...(x.baths > 0 ? [`ออนเซ็น ${x.baths} รอบ`] : []), ...x.acts.map((t) => ROOM[t].nameTh)];
        return {
          title: a.nameTh, sub: SEG[x.seg].nameTh,
          body: item(portrait(x), `<b>${s.needText(x)}</b>${line('ห้อง', x.bed ? s.roomNumber(x.bed) : 'ไปกลับ')}${line('กลับ', x.bed ? 'วันที่ ' + x.out : 'วันนี้')}${line('บิลตอนนี้', yen(this.guestBill(x)))}${meter('ความอดทน', x.patience, b.tone)}`)
            + `<div class="item"><div>${line('ยังอยากทำ', '')}<small>${plan.join(' · ') || 'ไม่มีแล้ว'}</small>${line('ชอบ', '')}<small>${a.guest.primaryLike.labelTh} · ${a.guest.secondaryLike.labelTh}</small></div></div><div class="row">${btn('locate', x.id, 'ไปที่ตัว')}</div>`,
        };
      }
      const skills = [a.staff.primarySkill, ...a.staff.secondarySkills].map((k) => { const v = x.skills[k], next = AD.skillLevels.xpToNextLevel[v.lv - 1]; return meter(AD.skillLabelsTh[k], v.lv >= v.cap ? 100 : v.xp / next * 100, 'good', `ระดับ ${v.lv}/${v.cap}`); }).join('');
      return {
        title: esc(x.name), sub: x.temp ? 'คนช่วยรายวัน อยู่ถึงปิดบัญชี' : `${a.nameTh} · ${a.personalityTh}`,
        body: item(portrait(x), `<b>${s.status(x)}</b>${line('ค่าจ้างต่อวัน', yen(s.wage(x)))}${x.temp ? '' : line('ทำงานต่อเนื่อง', x.streak + ' วัน') + line('นิสัย', a.staff.trait.nameTh) + this.meters(x)}`)
          + `<div class="row">${this.roomSelect(x)}</div>`
          + (x.temp ? '' : (x.asked && x.answer === null ? item('', this.leaveAsk(x), 'ask') : '') + `<div class="item"><div>${skills}</div></div>
          <div class="row">${btn('rest', x.id, 'ให้พัก', { icon: 'tired', off: !!s.restError(x) })}${x.asked && x.answer === null ? '' : btn('give-leave', x.id, x.asked ? `ลาวันที่ ${x.asked}` : 'ให้ลาพรุ่งนี้', { off: !!x.asked })}${btn('fire', x.id, 'ให้ออก', { cls: 'danger' })}</div>`),
      };
    }

    settings() {
      const now = this.sim.season.id;
      return {
        title: 'ตั้งค่า', sub: 'เกมบันทึกเองทุก ' + E.save.autosaveRealSeconds + ' วินาทีและตอนปิดบัญชี',
        body: `<div class="row">${btn('save', '', 'บันทึกตอนนี้', { icon: 'confirm' })}${btn('restart', '', 'เริ่มเกมใหม่', { icon: 'cancel', cls: 'danger' })}</div>
          <h3>มุมมอง</h3><div class="row">${btn('zoom', '1.25', 'ซูมเข้า')}${btn('zoom', '0.8', 'ซูมออก')}${btn('fit', '', 'ดูทั้งอาคาร')}</div>
          <h3>ฤดูกาล (ฤดูละ ${E.time.daysPerSeason} วัน)</h3><div class="seasons">${E.seasons.map((x) => `<div${x.id === now ? ' class="now"' : ''}>${img(x.id)}${x.nameTh}</div>`).join('')}</div>
          <h3>เวลาเปิด</h3><div class="item"><div>${line('ออนเซ็น', hours(E.time.hours.onsen))}${line('มื้อเช้า', hours(E.time.hours.breakfast))}${line('มื้อกลางวัน', hours(E.time.hours.lunch))}${line('มื้อเย็น', hours(E.time.hours.dinner))}${line('แขกค้างคืนมาถึง', hours(E.time.hours.overnightArrival))}</div></div>
          <h3>ปุ่มลัด</h3><div class="item"><div>${line('หยุด / เล่น', 'Space')}${line('ความเร็ว', '1, 2')}${line('ยืนยันการรื้อ', 'Enter')}${line('ยกเลิก / ปิดแผง', 'Esc หรือคลิกขวา')}</div></div>`,
      };
    }

    // ---------- คำสั่งจากปุ่ม ----------
    act(name, id, value) {
      const s = this.sim, A = this.actions, wage = E.staff.tempHelper.wagePerDay;
      const p = this.worker(id);
      const run = {
        speed: () => A.setSpeed(+id),
        floor: () => A.floor(+id),
        zoom: () => A.zoom(+id),
        fit: () => A.fit(),
        save: () => A.save(true),
        restart: () => this.ask('เริ่มเกมใหม่?\nความคืบหน้าทั้งหมดจะถูกแทนที่', 'เริ่มใหม่', () => A.restart()),
        close: () => { if (this.game.tool) A.setTool(null); this.closePanel(); },
        panel: () => {
          if (this.game.tool) A.setTool(null);
          if (this.open && this.open.kind === id) this.closePanel(); else this.openPanel(id);
        },
        tab: () => { this.tabs[this.open.kind] = id; this.resetView(); this.refresh(); },
        edit: () => {
          this.edit = this.editing(value, id) ? null : { kind: value, id, x: value === 'price' ? s.dishMult(id) : MN.food.orderStepUnits };
          this.refresh();
          const box = $('panel').querySelector('.edit');
          if (box) box.scrollIntoView({ block: 'nearest' });
        },
        'edit-step': () => {
          const e = this.edit, M = E.pricing.playerMultiplier, F = MN.food, [min, max] = e && e.kind === 'price' ? [M.min, M.max] : [F.orderStepUnits, F.orderMaxUnitsPerPress];
          if (e) this.edit = { ...e, x: Math.round(Math.max(min, Math.min(max, e.x + +value)) * 100) / 100 };
          this.refresh();
        },
        'edit-no': () => { this.edit = null; this.refresh(); },
        'price-ok': () => { s.setDishPrice(id, this.edit.x); this.edit = null; this.report(null, `${DISH[id].nameTh} ${yen(s.dishPrice(DISH[id]))}`); },
        'price-clear': () => { s.setDishPrice(id, null); this.edit = null; this.report(null, `${DISH[id].nameTh}ใช้ราคาหมวดแล้ว`); },
        'order-ok': () => {
          const { x } = this.edit, text = `${ING[id].nameTh} ${x} หน่วย`;
          this.pay(s.itemCost(id, x), text, 'สั่ง', () => { if (this.report(s.orderItem(id, x), `สั่ง${text}แล้ว`)) { this.edit = null; this.refresh(); } });
        },
        'order-rush': () => {
          const { x } = this.edit, text = `${ING[id].nameTh} ${x} หน่วย`, cost = s.itemCost(id, x, true);
          this.ask(`สั่งด่วน ${text} ${yen(cost)}?\nของมาทันที แพงกว่าสั่งปกติ ${yen(cost - s.itemCost(id, x))}\nจะเหลือเงิน ${yen(s.cash - cost)}`, 'สั่งด่วน', () => { if (this.report(s.orderItem(id, x, true), `${text}มาถึงแล้ว`)) this.edit = null; });
        },
        'auto-item': () => { s.toggleAutoOrder(id); this.refresh(); },
        rush: () => { const g = s.guests.find((x) => x.id === +id); this.report(s.rush(g), 'เลื่อนไปต้นคิวแล้ว'); },
        'auto-assign': () => {
          const plan = s.autoAssignPlan();
          if (!plan.length) { this.report(MN.blockedReasonsTh.nothingToAssign); return; }
          this.ask(`จัดพนักงาน ${plan.length} ตัวเข้าห้อง?\n${plan.map((x) => `${x.s.name} (${ANIMAL[x.s.species].nameTh}) → ${this.where(x.g)}`).join('\n')}`, 'จัดเลย', () => this.report(s.autoAssign(), 'จัดพนักงานแล้ว'));
        },
        'tool-yes': () => A.confirm(),
        'tool-no': () => A.cancel(),
        'dialog-yes': () => this.answer(true),
        'dialog-no': () => this.answer(false),
        tool: () => A.selectTool(id),
        'move-piece': () => A.move(this.piece(id)),
        demolish: () => {
          const x = this.piece(id), q = s.removeQuote(x);
          if (q.error) { this.report(q.error); return; }
          this.ask(`รื้อ${x.type === 'stairs' ? 'บันได' : ROOM[x.type].nameTh} ชั้น ${x.r + 1}?\nได้เงินคืน ${yen(q.refund)}`, 'รื้อ', () => { if (this.report(s.demolish(x).error, 'รื้อแล้ว')) this.game.camera.setFloors(this.game.building.floors); });
        },
        repair: () => { const x = this.piece(id), cost = s.repairCost(x); if (s.cash < cost) this.report('เงินไม่พอค่าซ่อม'); else this.pay(cost, 'ค่าซ่อม', 'ซ่อม', () => { s.outsource(x); this.report(null, 'ซ่อมแล้ว'); }); },
        temp: () => { const x = this.piece(id); this.pay(wage, 'ค่าคนช่วยจ่ายตอนปิดบัญชี', 'เรียก', () => this.report(s.callTemp(x), 'คนช่วยมาแล้ว')); },
        'auto-temp': () => { s.autoTemp = !s.autoTemp; this.refresh(); },
        animal: () => { const x = p || s.guests.find((g) => g.id === +id); if (x) this.openPanel('animal', x); },
        locate: () => { const x = s.guests.find((g) => g.id === +id); if (x) A.locate(x); },
        hire: () => { const x = s.candidates.find((c) => c.id === +id); if (x) this.pay(s.hireFee(x), 'ค่าแรกเข้า', 'จ้าง', () => { if (this.report(s.hire(x.id), `${x.name}เข้าทีมแล้ว`)) this.openPanel('animal', x); }); },
        rest: () => { const go = () => this.report(s.restNow(p), `${p.name}ไปพักแล้ว`); if (s.needed(p)) this.ask(`ให้${p.name}พัก?\nห้องจะปิดชั่วคราวจนกว่าจะหายเหนื่อย`, 'ให้พัก', go); else go(); },
        'give-leave': () => { const go = () => { s.giveLeave(p, false); this.report(null, `${p.name}จะลาวันที่ ${p.asked}`); }; if (s.needed(p)) this.ask(`ให้${p.name}ลาพรุ่งนี้?\nห้องจะไม่มีคนพอเปิด เว้นแต่เรียกคนช่วย`, 'ให้ลา', go); else go(); },
        'leave-yes': () => { s.answerLeave(p, true); this.report(null, `อนุญาตให้${p.name}ลาแล้ว`); },
        'leave-cover': () => { s.answerLeave(p, true, true); this.report(null, `คนช่วยจะมาแทน${p.name}วันที่ ${p.asked}`); },
        'leave-no': () => { s.answerLeave(p, false); this.refresh(); },
        fire: () => this.ask(`ให้${p.name}ออก?\nจ่ายค่าจ้างวันนี้ ${yen(s.wage(p))} แล้วออกทันที`, 'ให้ออก', () => { s.fire(p); this.refresh(); }),
        dish: () => {
          const d = DISH[id], last = s.menu.includes(id) && d.meals.find((m) => !s.menu.some((o) => o !== id && DISH[o].meals.includes(m)));
          if (last) this.ask(`หยุดขาย${d.nameTh}?\nมื้อ${MEALS[last]}จะไม่มีเมนูเหลือ`, 'หยุดขาย', () => this.report(s.toggleDish(id))); else this.report(s.toggleDish(id));
        },
        good: () => { s.toggleGood(id); this.refresh(); },
        'auto-order': () => { s.autoOrder = !s.autoOrder; this.refresh(); },
        emergency: () => { const cost = s.orderCost(s.shortage(), E.food.emergencyPriceMultiplier); this.ask(`สั่งวัตถุดิบด่วน ${yen(cost)}?\nของมาทันที`, 'สั่งด่วน', () => this.report(s.emergencyOrder(), 'วัตถุดิบมาถึงแล้ว')); },
        price: () => { const M = E.pricing.playerMultiplier; s.prices[id] = Math.round(Math.max(M.min, Math.min(M.max, s.prices[id] + +value)) * 100) / 100; this.refresh(); },
      }[name];
      if (run && !(this.asking && !name.startsWith('dialog'))) run();
    }
  }
  // ชื่อแผงใน HTML -> ฟังก์ชันที่สร้างเนื้อหา
  Object.assign(UI.prototype, { staff: UI.prototype.staffMenu, food: UI.prototype.foodMenu, guests: UI.prototype.guestsMenu });
  Ryokan.UI = UI;
})();
