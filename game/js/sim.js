'use strict';
// จำลองการบริหาร: เวลา เงิน แขก พนักงาน อาหาร ชื่อเสียง (ไม่ยุ่งกับ DOM และการวาด)
// ตัวเลขทั้งหมดอ่านจาก Ryokan.data ซึ่งสร้างจาก spec/data/*.json หมายเลขหัวข้ออ้างถึง spec/game-systems-th.md
(function () {
  const C = Ryokan.config;
  const { economy: E, rooms: RD, animals: AD, menus: MN } = Ryokan.data;
  const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
  const ROOM = byId(RD.rooms), ANIMAL = byId(AD.animals), SEG = byId(E.segments);
  const DISH = byId(E.menu), GOOD = byId(E.souvenirs), ING = byId(E.ingredients);
  const T = E.time, HOURS = T.hours, SAT = E.satisfaction, PAT = E.patience, STAFF = E.staff;
  const DAY = 1440;

  // ค่าที่สเปกไม่ได้กำหนด
  const REPAIR_POINTS_PER_HOUR = 20;   // ช่างในห้องซ่อม ก่อนคูณความเร็วงาน
  const LINEN_SPARE = 2;               // ผ้าสะอาดเก็บได้กี่เท่าของจำนวนฟูก
  const KEEP_REVIEWS = MN.guests.reviews.keepLatest, KEEP_DAYS = 28, RECENT = 20;

  const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const avg = (a) => a.length ? sum(a) / a.length : 0;
  const NAMES = ['ฮานะ', 'โมมิจิ', 'ยูซุ', 'ซากุระ', 'โคตะ', 'มิโซะ', 'ฮิโนกิ', 'สึบากิ', 'อาซึกิ', 'คิริ', 'นัตสึ', 'ฟูยุ', 'ฮารุ', 'อากิ', 'มัตจะ', 'คุริ', 'โซระ', 'ยูกิ', 'โฮตารุ', 'นามิ', 'วาราบิ', 'โมจิ', 'คินาโกะ', 'สุซุ'];

  // ฟิลด์ที่บันทึกตรง ๆ
  const PLAIN = ['seed', 'bank', 'nextId', 'minutes', 'cash', 'loan', 'arrears', 'rep', 'maxRep', 'repLost', 'prices', 'autoOrder', 'autoTemp', 'stock', 'incoming', 'linen',
    'plan', 'candidates', 'reviews', 'recentSat', 'meals', 'history', 'today', 'menu', 'shelf', 'known', 'itemPrices', 'autoOrderOff', 'rushes'];
  const ADDED = ['itemPrices', 'autoOrderOff', 'rushes']; // เพิ่มภายหลัง เซฟเก่าไม่มีให้ใช้ค่าเริ่มต้น
  // รุ่นของเซฟ: เพิ่มเลขเมื่อต้องแปลงเซฟเก่า แล้วใส่ตัวแปลง "จากรุ่น" ไว้ใน MIGRATE แต่ละเซฟผ่านแต่ละตัวครั้งเดียว
  const SAVE_VERSION = 4;
  // เลื่อนทั้งอาคารและทุกตัวไปทางซ้ายจนห้องแรกชิดหน้าตึก ข้อมูลที่เสียปล่อยให้ load ปฏิเสธเอง
  function moveToEntrance(d) {
    const shift = Array.isArray(d.pieces) ? Math.min(...d.pieces.map((p) => p.column)) : 0;
    if (!(shift > 0 && shift < C.COLS)) return;
    const dx = shift * C.BLOCK_W;
    for (const p of d.pieces) p.column -= shift;
    for (const { actor: a } of [].concat(d.staff, d.guests).filter((x) => x && x.actor)) {
      a.x = Math.max(Ryokan.Animal.EXIT_X, a.x - dx);
      if (a.target) a.target[0] = Math.max(0, a.target[0] - shift);
      if (!Array.isArray(a.points)) continue;
      for (const p of a.points) {
        p.x = Math.max(Ryokan.Animal.EXIT_X, p.x - dx);
        if (p.flight) p.flight.c -= shift;
      }
      if (a.leaving && a.points.length) a.points[a.points.length - 1].x = Ryokan.Animal.EXIT_X;
    }
  }
  // notes เก็บสิ่งที่เปลี่ยนจริงไว้บอกผู้เล่น
  const MIGRATE = {
    1: (d, notes) => { if (d.autoTemp === false) notes.push('autoTemp'); d.autoTemp = true; }, // เปิดเรียกคนช่วยเองให้เซฟเก่า ผู้เล่นปิดทีหลังได้
    2: (d) => { d.events = Ryokan.Events.upgrade(d); }, // เหตุการณ์สุ่มและเป้าหมายชื่อเสียง
    3: moveToEntrance,
  };

  class Sim {
    constructor(seed) {
      this.seed = seed === undefined ? Math.floor(Math.random() * 2 ** 31) : seed;
      this.rng = () => { // mulberry32 เก็บสถานะในเซฟได้
        let t = this.seed = (this.seed + 0x6D2B79F5) | 0;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      this.onEvent = () => {};       // (ข้อความ, ชนิด, id เสียง)
      this.onSound = () => {};       // (id เสียง, ชิ้นอาคารที่เกิดเหตุ)
      this.migrated = [];            // สิ่งที่แปลงจากเซฟเก่าตอนโหลด ไม่บันทึก
      this.building = new Ryokan.Building();
      this.bank = 0;
      this.newGame();
    }

    newGame() {
      this.events = new Ryokan.Events(this); // เหตุการณ์สุ่ม ดู events.js
      this.nextId = 1;
      this.minutes = (T.startDay - 1) * DAY + T.startHour * 60;
      this.cash = E.money.startingCash;
      this.loan = 0;
      this.arrears = 0;              // ค่าจ้างค้างจ่าย
      this.rep = this.maxRep = E.reputation.start;
      this.repLost = 0;
      const P = MN.playerDefaults;   // ค่าที่ผู้เล่นปรับได้
      this.prices = { ...P.priceMultipliers };
      this.autoOrder = P.autoOrderAll;
      this.autoTemp = P.autoTempHelper;
      this.itemPrices = { ...P.itemPriceOverrides }; // id เมนู -> ตัวคูณที่ใช้แทนราคาหมวด
      this.autoOrderOff = [...P.autoOrderOff];       // id วัตถุดิบที่ไม่ให้สั่งเอง
      this.rushes = [];                              // นาทีที่กด "ทำก่อน" ในคิวครัว
      this.stock = Object.fromEntries(E.ingredients.map((i) => [i.id, []])); // ล็อต { q, day }
      this.incoming = {};
      this.linen = 0;
      this.staff = [];
      this.guests = [];
      this.plan = [];                // กลุ่มแขกที่จะมาวันนี้
      this.candidates = [];
      this.reviews = [];
      this.recentSat = [];
      this.meals = [];               // จำนวนแขกที่อยากกินต่อมื้อ ย้อนหลัง 3 วัน
      this.history = [];
      this.today = this.blankDay();
      for (const [c, r, type] of C.START) this.building.place(c, r, type, this.fresh(0));
      this.linen = this.beds().length;
      this.menu = [];
      this.shelf = [];
      this.refreshLists(true);
      this.menu = [...P.activeMenu];
      for (const id of STAFF.starter) {
        const s = this.makeStaff(id, false);
        const room = RD.rooms.find((x) => x.staff.roles.includes(ANIMAL[id].staff.primarySkill));
        s.room = this.building.pieces().find((p) => p.type === room.id) || null;
        this.addActor(s, s.room);
        this.staff.push(s);
      }
      const wanted = this.fullHouseMeals(); // วันแรกมีของพอสำหรับแขกเต็มโรงแรมหนึ่งวัน
      for (const [id, q] of Object.entries(this.needFor(wanted))) this.stock[id].push({ q: Math.ceil(q), day: this.day });
      this.refreshCandidates();
      this.planDay();
    }

    fresh(paid) {
      return { id: this.nextId++, paid, cond: RD.condition.start, clean: RD.cleanliness.start, dirty: false, hk: AD.skillLevels.qualityByLevel[AD.skillLevels.start.primary - 1] };
    }

    blankDay() { return { income: {}, expense: {}, guests: 0, turned: 0, sat: [], meals: {}, sold: {}, waste: 0 }; }

    // ---------- เวลา ----------
    get day() { return Math.floor(this.minutes / DAY) + 1; }
    get hour() { return (this.minutes % DAY) / 60; }
    get season() { return E.seasons[Math.floor((this.day - 1) / T.daysPerSeason) % E.seasons.length]; }
    get tier() { return E.reputation.tiers.filter((t) => this.rep >= t.min).pop(); }
    within([a, b], h = this.hour) { return a < b ? h >= a && h < b : h >= a || h < b; }

    // เรียกด้วยก้าวเวลาคงที่เสมอ ผลที่ 1× และ 2× จึงเท่ากัน
    update(dt) {
      for (const x of this.staff) if (!x.hidden) x.actor.update(dt);
      for (const x of this.guests) x.actor.update(dt);
      this.bank += dt * C.GAME_MIN_PER_SEC;
      while (this.bank >= 1) { this.bank -= 1; this.minute(); }
    }

    minute() {
      this.minutes++;
      if (this.minutes % DAY === 0) this.closeDay();
      if (this.minutes % DAY === HOURS.staffDay[0] * 60) this.onSound('bell-morning');
      if (this.minutes % DAY === HOURS.guestSleep[0] * 60) this.onSound('bell-night');
      if (this.minutes % DAY === STAFF.candidateRefreshHour * 60) this.refreshCandidates();
      if (this.minutes % DAY === E.food.orderArrivesHour * 60) this.receive();
      if (this.minutes % DAY === MN.staff.leave.answerDeadlineHour * 60) for (const s of this.staff) this.answerLeave(s, MN.staff.leave.defaultAtDeadline === 'approve');
      this.events.tick();
      this.tickStaff();
      if (this.minutes % 30 === 0) this.autoCover();
      this.crews = null;             // จัดเวรใหม่หลังพนักงานเปลี่ยนสถานะ
      this.arrivals();
      this.tickRooms();
      this.tickHousekeeping();
      this.tickRepair();
      this.tickReception();
      this.tickKitchen();
      for (const g of [...this.guests]) this.tickGuest(g);
      this.guests = this.guests.filter((g) => !g.gone);
    }

    // ---------- ตัวช่วย ----------
    piecesOf(type) { return this.building.pieces().filter((p) => p.type === type); }
    groupsOf(type) { return this.building.groups().filter((g) => g.type === type); }
    has(type) { return this.piecesOf(type).length > 0; }
    beds() { return this.piecesOf('guest-room'); }
    pick(list, weight) {
      let x = this.rng() * sum(list.map(weight));
      for (const it of list) if ((x -= weight(it)) < 0) return it;
      return list[list.length - 1];
    }
    pickKey(table) { return this.pick(Object.entries(table), (e) => e[1])[0]; }
    // sound: ไม่ระบุ = เสียงสำรองตามชนิด, null = เงียบ
    say(text, kind = '', sound) { this.onEvent(text, kind, sound); }
    heard(id, g) { const [c, r] = g.actor.cell; this.onSound(id, this.building.pieceAt(c, r) || { c, r }); }
    earn(cat, x) { if (!x) return; this.cash += x; this.today.income[cat] = (this.today.income[cat] || 0) + x; this.payArrears(); }
    spend(cat, x) { if (!x) return; this.cash -= x; this.today.expense[cat] = (this.today.expense[cat] || 0) + x; }
    payArrears() { // ค่าจ้างค้างจ่ายก่อนรายการอื่นเมื่อมีเงิน
      const x = Math.min(this.arrears, Math.max(0, Math.floor(this.cash)));
      if (x > 0) { this.arrears -= x; this.cash -= x; }
    }
    addActor(x, piece) {
      const guest = x.party !== undefined;
      const speed = guest || x.temp ? 1 : ANIMAL[x.species].staff.walkSpeedMultiplier;
      x.actor = new Ryokan.Animal(this.building, { species: x.species, outfit: guest ? 'guest' : 'staff', speed, rng: this.rng }, piece ? piece.c : 0, piece ? piece.r : 0);
      if (piece) x.actor.x = (piece.c + (0.3 + this.rng() * 0.4) * Ryokan.spanOf(piece.type)) * C.BLOCK_W;
    }
    actorIn(actor, group) {
      const p = this.building.pieceAt(...actor.cell);
      return actor.arrived && !!p && this.building.groupOf(p) === group;
    }

    // ---------- §2 ก่อสร้าง ----------
    unlocked(x) { return this.maxRep >= x.unlockReputation; }
    costOf(type, c, r) {
      if (type === 'stairs') return RD.stairs.slotCost;
      return ROOM[type].slotCost[(this.building.runLength(c, r, type) - 1) % C.MAX_GROUP];
    }
    quote(type, c, r) {
      const cost = this.costOf(type, c, r);
      let error = this.building.placeError(c, r, type) || this.building.linkError(c, r, type);
      if (!error && type !== 'stairs' && !this.unlocked(ROOM[type])) error = `ต้องมีชื่อเสียง ${ROOM[type].unlockReputation} ก่อน`;
      if (!error && this.cash < 0) error = 'เงินติดลบ ยังสร้างไม่ได้';
      if (!error && this.cash < cost) error = `เงินไม่พอ ต้องใช้ ¥${cost.toLocaleString('en-US')}`;
      return { error, cost };
    }
    build(type, c, r) {
      const q = this.quote(type, c, r);
      if (q.error) return q;
      if (type === 'tea-room' && !this.has(type)) { // ห้องชาห้องแรกเปิดขายชาให้เลย
        for (const d of E.menu) if (d.madeAt === type && this.unlocked(d) && this.inSeason(d) && !this.menu.includes(d.id) && this.menu.length < E.food.maxActiveMenu) this.menu.push(d.id);
      }
      this.building.place(c, r, type, this.fresh(q.cost));
      this.spend('build', q.cost);
      this.changed();
      return q;
    }
    inUse(piece) {
      if (piece.type === 'stairs') return false;
      const g = this.building.groupOf(piece);
      if (piece.type === 'kitchen' && this.guests.some((x) => x.order && x.order.left !== null)) return true;
      return this.guests.some((x) => (x.bed && g.pieces.includes(x.bed)) || (x.spot && g.pieces.includes(x.spot)));
    }
    // ข้อห้ามที่ใช้ทั้งรื้อและย้าย
    detachError(piece) {
      if (!piece) return 'ตรงนี้ไม่มีห้อง';
      const above = this.building.removeError(piece.c, piece.r);
      if (above) return above;
      if (this.inUse(piece)) return 'มีแขกใช้หรือจองห้องนี้อยู่';
      return null;
    }
    removeQuote(piece) {
      let error = this.detachError(piece);
      if (!error && piece.type === 'reception' && this.piecesOf('reception').length === 1) error = 'ต้องเหลือโถงต้อนรับอย่างน้อยหนึ่งห้อง';
      if (!error && !this.building.without(piece).allLinked()) error = 'รื้อไม่ได้ ห้องอื่นจะไม่มีทางเดิน';
      return { error, refund: piece ? Math.round(piece.paid * RD.construction.refundRate) : 0 };
    }
    demolish(piece) {
      const q = this.removeQuote(piece);
      if (q.error) return q;
      this.building.remove(piece.c, piece.r);
      this.cash += q.refund;
      if (q.refund) this.today.income.refund = (this.today.income.refund || 0) + q.refund;
      for (const s of this.staff) {
        if (s.room === piece) s.room = this.sameGroupLeft(piece);
        if (s.task && s.task.piece === piece) s.task = null;
      }
      this.changed();
      return q;
    }
    // ห้องเดียวกันที่เหลืออยู่ข้าง ๆ พนักงานย้ายไปประจำต่อถ้ายังมีที่ว่าง
    sameGroupLeft(piece) {
      const near = [piece.c - C.ROOM_SPAN, piece.c + C.ROOM_SPAN].map((c) => this.building.pieceAt(c, piece.r)).find((p) => p && p.type === piece.type);
      return near && this.vacancy(this.building.groupOf(near)) > 0 ? near : null;
    }
    // rest: อาคารที่ยกชิ้นนี้ออกแล้ว ส่งมาเพื่อไม่ต้องคำนวณซ้ำ
    moveQuote(piece, c, r, rest = this.building.without(piece)) {
      const fee = Math.round(piece.paid * RD.construction.moveFeeRate);
      let error = this.detachError(piece);
      if (!error && c === piece.c && r === piece.r) error = 'เลือกตำแหน่งใหม่';
      if (!error) error = rest.placeError(c, r, piece.type) || rest.linkError(c, r, piece.type);
      if (!error) {
        const next = new Ryokan.Building(rest.cells);
        next.place(c, r, piece.type);
        if (!next.allLinked()) error = 'ย้ายไม่ได้ ห้องอื่นจะไม่มีทางเดิน';
      }
      if (!error && fee && this.cash < fee) error = `เงินไม่พอค่าย้าย ¥${fee.toLocaleString('en-US')}`;
      return { error, fee };
    }
    move(piece, c, r) {
      const q = this.moveQuote(piece, c, r);
      if (q.error) return q;
      this.building.relocate(piece, c, r);
      this.spend('build', q.fee);
      for (const s of this.staff) if (s.task && s.task.piece === piece) s.task = null;
      this.changed();
      for (const s of this.staff) if (s.room === piece && !s.hidden) s.actor.goTo(c, r);
      return q;
    }
    changed() {
      this.crews = null;
      for (const x of [...this.staff, ...this.guests]) x.actor.onBuildingChanged();
    }

    // ---------- §5 ห้อง ----------
    size(g) { return g.size - 1; }     // ดัชนีของอาร์เรย์สามค่า
    clean(g) { return avg(g.pieces.map((p) => p.clean)); }
    cond(g) { return avg(g.pieces.map((p) => p.cond)); }
    regulars(g) { return this.staff.filter((s) => !s.temp && s.room && this.building.groupOf(s.room) === g); } // ไม่นับคนช่วยรายวัน
    vacancy(g) { return ROOM[g.type].staff.recommended[this.size(g)] - this.regulars(g).length; }

    // พนักงานที่กำลังทำงานจริงในห้อง พร้อมหน้าที่ [{ s, role }]
    crew(g) {
      if (!this.crews) this.crews = new Map();
      if (this.crews.has(g)) return this.crews.get(g);
      const mobile = g.type === 'laundry' || g.type === 'workshop'; // ออกไปทำงานห้องอื่น
      const on = this.staff.filter((s) => s.room && this.building.groupOf(s.room) === g && this.onDuty(s) && (mobile || this.actorIn(s.actor, g)));
      const out = this.casting(g.type, on);
      this.crews.set(g, out);
      return out;
    }
    // แจกหน้าที่: ตัวแรกทำหน้าที่หลัก ตัวถัดไปได้หน้าที่เสริมที่ถนัดที่สุด
    casting(type, people) {
      const [main, ...open] = ROOM[type].staff.roles;
      return people.map((s, i) => {
        let role = main;
        if (i > 0 && open.length) {
          role = open.reduce((a, b) => this.level(s, b) > this.level(s, a) ? b : a);
          open.splice(open.indexOf(role), 1);
        }
        return { s, role };
      });
    }
    mains(g) { return this.crew(g).filter((x) => x.role === ROOM[g.type].staff.roles[0]); }
    support(g, role) { return this.crew(g).some((x) => x.role === role) ? RD.supportRoleEffects[role] : {}; }
    trait(g, key) { return sum(this.crew(g).map(({ s }) => this.effect(s, key))); }
    speed(g) { const m = this.mains(g); return m.length ? avg(m.map((x) => this.workSpeed(x.s, x.role))) : 1; }

    openCap(g) {
      const def = ROOM[g.type], i = this.size(g);
      if (this.cond(g) < RD.condition.closeBelow) return 0;
      if (!def.staff.min[i]) return def.capacity[i];
      const n = this.crew(g).length, event = g.type === 'onsen' ? this.events.mult('onsenCapacity') : 1;
      return n < def.staff.min[i] ? 0 : Math.ceil(def.capacity[i] * Math.min(1, n / def.staff.recommended[i]) * event);
    }
    staffQuality(g) {
      const crew = this.crew(g);
      return crew.length ? avg(crew.map((x) => this.workQuality(x.s, x.role))) : null;
    }
    score(g, staffQ = this.staffQuality(g), crowded = false) {
      const q = ROOM[g.type].quality[this.size(g)], z = RD.condition.effectivenessAtZero;
      const base = q * SAT.facilityBlend.roomQuality + (staffQ === null ? q : staffQ) * SAT.facilityBlend.staffQuality;
      return clamp(base * (z + (1 - z) * this.cond(g) / 100) - (crowded ? SAT.crowdedPenalty : 0));
    }
    ambience() {
      let total = SAT.facilitiesBase;
      for (const def of RD.rooms) {
        const v = this.groupsOf(def.id).map((g) => def.ambience[this.size(g)]).sort((a, b) => b - a);
        if (v.length) total += v[0] + SAT.extraSameTypeAmbienceRate * sum(v.slice(1));
      }
      return clamp(total);
    }
    wear(piece) { // ใช้หนึ่งครั้ง
      piece.clean = clamp(piece.clean - RD.cleanliness.dropPerUse);
      piece.cond = clamp(piece.cond - RD.condition.decayPerUse);
    }
    // คนที่จองหรือใช้ห้องอยู่ เรียงตามคิว
    line(g) { return this.guests.filter((x) => x.spot && this.building.groupOf(x.spot) === g).sort((a, b) => a.seq - b.seq); }
    holders(g) { return this.line(g).filter((x) => x.hold).length; }

    tickRooms() {
      const per = 1 / 60, cl = RD.cleanliness;
      for (const g of this.building.groups()) {
        if (g.type === 'guest-room') continue; // แม่บ้านดูแล
        const n = this.crew(g).length;
        const rate = n ? cl.staffRestorePerHour * this.speed(g) * (1 + (this.support(g, 'towelCare').onsenCleaningRate || 0)) : cl.selfRestorePerHour;
        for (const p of g.pieces) p.clean = clamp(p.clean + rate * per);
        if (g.type === 'laundry') this.linen = Math.min(Math.max(6, this.beds().length * LINEN_SPARE), this.linen + this.openCap(g) * per);
      }
    }

    tickHousekeeping() {
      for (const g of this.groupsOf('laundry')) {
        for (const { s, role } of this.mains(g)) {
          if (!s.task) {
            const taken = new Set(this.staff.map((x) => x.task && x.task.piece));
            const waiting = (p) => this.guests.some((x) => x.bed === p && x.st === 'waitRoom');
            const booked = (p) => this.guests.some((x) => x.bed === p);
            const busy = (p) => this.guests.some((x) => x.bed === p && x.st === 'sleep');
            const jobs = this.beds().filter((p) => p.dirty && !taken.has(p) && !busy(p));
            if (!jobs.length || this.linen < 1) { this.goHome(s); continue; }
            const rank = (p) => waiting(p) ? 0 : booked(p) ? 2 : 1;
            jobs.sort((a, b) => rank(a) - rank(b));
            s.task = { piece: jobs[0], left: null };
            this.linen--;
            s.actor.goTo(jobs[0].c, jobs[0].r);
          } else if (s.actor.arrived) {
            const t = s.task;
            if (t.left === null) t.left = ROOM['guest-room'].cleaningMinutesPerFuton * (1 + (this.support(g, 'laundryFolding').housekeepingMinutes || 0)) / this.workSpeed(s, role);
            if ((t.left -= 1) <= 0) {
              t.piece.dirty = false;
              t.piece.clean = RD.cleanliness.guestRoomAfterCleaning;
              t.piece.hk = this.workQuality(s, role);
              s.task = null;
            }
          }
        }
      }
    }
    goHome(s) {
      if (s.actor.arrived && s.room && !this.actorIn(s.actor, this.building.groupOf(s.room))) s.actor.goTo(s.room.c, s.room.r);
    }

    // ห้องซ่อมดูแลช่องแรก ๆ ตามความจุ ที่เกินใช้ช่างนอกตอนปิดบัญชี
    covered() {
      const n = sum(this.groupsOf('workshop').map((g) => ROOM.workshop.capacity[this.size(g)] * (this.staff.some((s) => s.room && this.building.groupOf(s.room) === g) ? 1 : 0)));
      return new Set(this.building.pieces().slice(0, n));
    }
    tickRepair() {
      for (const g of this.groupsOf('workshop')) {
        for (const { s, role } of this.mains(g)) {
          if (!s.task) {
            const taken = new Set(this.staff.map((x) => x.task && x.task.piece));
            const jobs = [...this.covered()].filter((p) => p.cond < RD.condition.repairBelow && !taken.has(p)).sort((a, b) => a.cond - b.cond);
            if (!jobs.length) { this.goHome(s); continue; }
            s.task = { piece: jobs[0], cost: 0 };
            s.actor.goTo(jobs[0].c, jobs[0].r);
          } else if (s.actor.arrived) {
            const p = s.task.piece, d = Math.min(100 - p.cond, REPAIR_POINTS_PER_HOUR / 60 * this.workSpeed(s, role));
            p.cond += d;
            s.task.cost += d * RD.condition.workshopCostPerPointPerSlot * (1 + this.effect(s, 'wasteRate'));
            if (p.cond >= 99.99) { this.spend('repair', Math.round(s.task.cost)); s.task = null; }
          }
        }
      }
    }
    repairCost(piece) { return Math.round((100 - piece.cond) * RD.condition.outsourceCostPerPointPerSlot); }
    outsource(piece) { this.spend('repair', this.repairCost(piece)); piece.cond = 100; }

    // ---------- §7 พนักงาน ----------
    makeStaff(species, temp) {
      const a = ANIMAL[species].staff, L = AD.skillLevels;
      const skills = {};
      for (const k of Object.keys(AD.skillLabelsTh)) {
        const kind = k === a.primarySkill ? 'primary' : a.secondarySkills.includes(k) ? 'secondary' : 'other';
        skills[k] = { lv: temp ? STAFF.tempHelper.skillLevel : L.start[kind], xp: 0, cap: L.cap[kind] };
      }
      return { id: this.nextId++, species, name: NAMES[Math.floor(this.rng() * NAMES.length)], temp, skills, fatigue: 0, peak: 0, mood: STAFF.mood.start,
        room: null, rest: false, streak: 0, leaveDay: 0, asked: 0, answer: null, cover: false, breakUntil: 0, task: null, hidden: false };
    }
    wage(s) { return s.temp ? STAFF.tempHelper.wagePerDay : ANIMAL[s.species].staff.wagePerDay; }
    hireFee(s) { return this.wage(s) * STAFF.hireFeeDays; }
    level(s, skill) { return s.skills[skill].lv; }
    effect(s, key) { return s.temp ? 0 : ANIMAL[s.species].staff.trait.effects[key] || 0; }
    band(s) { return STAFF.fatigue.efficiencyBands.find((b) => s.fatigue < b.below) || STAFF.fatigue.efficiencyBands[2]; }
    workSpeed(s, skill) { return Math.max(0.1, AD.skillLevels.speedMultiplierByLevel[this.level(s, skill) - 1] * (1 + this.effect(s, 'speed')) * this.band(s).speed); }
    workQuality(s, skill) {
      const m = STAFF.mood, mood = s.mood < m.lowBelow ? m.qualityOffsetLow : s.mood >= m.highFrom ? m.qualityOffsetHigh : 0;
      return clamp(AD.skillLevels.qualityByLevel[this.level(s, skill) - 1] + this.effect(s, 'quality') + this.band(s).qualityOffset + (s.temp ? 0 : mood));
    }
    errand(s) { return s.errand > this.minutes; } // ออกไปช่วยเหตุการณ์
    away(s) { return s.leaveDay === this.day || s.breakUntil >= this.day || this.errand(s); }
    onDuty(s) { return !s.rest && !this.away(s) && this.within(HOURS.staffDay); }
    status(s) {
      if (s.breakUntil >= this.day) return 'หยุดเอง';
      if (s.leaveDay === this.day) return 'ลาพัก';
      if (!this.within(HOURS.staffDay)) return 'นอน';
      if (this.errand(s)) return 'ออกไปช่วยแขก';
      if (s.rest) return 'พักเหนื่อย';
      if (!s.room) return 'ยังไม่มีห้อง';
      return s.actor.arrived ? 'ทำงาน' : 'กำลังเดิน';
    }

    tickStaff() {
      const F = STAFF.fatigue, duty = this.within(HOURS.staffDay);
      for (const s of this.staff) {
        const hide = !duty || this.away(s);
        if (hide !== s.hidden) {
          s.hidden = hide;
          s.task = null;
          s.rest = false;
          this.addActor(s, s.room); // เช้ามาเริ่มที่ห้องประจำ
        }
        if (s.temp) continue;
        if (this.errand(s)) continue;
        if (hide || !s.room) {
          const rate = this.away(s) && duty ? STAFF.leave.recoveryPerHour : duty ? F.breakRecoveryPerHour : ANIMAL[s.species].staff.recoveryPerSleepHour;
          s.fatigue = clamp(s.fatigue - rate / 60);
        } else if (s.rest) {
          s.fatigue = clamp(s.fatigue - F.breakRecoveryPerHour / 60);
          if (s.fatigue <= F.resumeAt) s.rest = false;
        } else {
          s.worked = true;
          s.fatigue = clamp(s.fatigue + ANIMAL[s.species].staff.fatiguePerWorkHour / 60);
          s.peak = Math.max(s.peak, s.fatigue);
          const g = this.building.groupOf(s.room);
          const mine = this.crew(g).find((x) => x.s === s);
          if (mine) this.train(s, mine.role);
          const spare = this.crew(g).length - 1 >= ROOM[g.type].staff.min[this.size(g)];
          if (!s.task && s.fatigue >= F.breakAt && spare) { s.rest = true; this.crews = null; }
          else if (s.fatigue >= F.forcedRestAt) {
            s.rest = true; this.crews = null;
            if (s.task) { s.task = null; }
            if (!spare) this.say(`${s.name}เหนื่อยมาก ${ROOM[g.type].nameTh}ปิดชั่วคราว`, 'bad');
          }
        }
      }
    }
    train(s, role) {
      const k = s.skills[role], L = AD.skillLevels;
      if (k.lv >= k.cap) return;
      k.xp += L.xpPerWorkHour * (1 + this.effect(s, 'xpRate')) / 60;
      if (k.xp >= L.xpToNextLevel[k.lv - 1]) {
        k.xp = 0; k.lv++;
        this.say(`${s.name}เก่งขึ้น: ${AD.skillLabelsTh[role]} ระดับ ${k.lv}`, 'good', 'skill-up');
      }
    }

    refreshCandidates() {
      const pool = AD.animals.filter((a) => this.rep >= a.minReputation);
      const out = [];
      // อย่างน้อยหนึ่งตัวต้องถนัดหน้าที่ของห้องที่คนยังไม่ถึงขั้นต่ำ
      const short = this.building.groups().find((g) => ROOM[g.type].staff.min[this.size(g)] > this.staff.filter((s) => !s.temp && s.room && this.building.groupOf(s.room) === g).length);
      if (short) {
        const role = ROOM[short.type].staff.roles[0];
        const fit = pool.filter((a) => a.staff.primarySkill === role);
        const any = fit.length ? fit : pool.filter((a) => a.staff.secondarySkills.includes(role));
        if (any.length) out.push(any[Math.floor(this.rng() * any.length)]);
      }
      while (out.length < STAFF.candidatePoolSize) out.push(pool[Math.floor(this.rng() * pool.length)]);
      this.candidates = out.map((a) => {
        const s = this.makeStaff(a.id, false), x = this.rng();
        const k = s.skills[a.staff.primarySkill]; // แต่ละตัวเก่งไม่เท่ากัน
        k.lv = clamp(k.lv + (x < 0.2 ? -1 : x > 0.85 ? 1 : 0), 1, k.cap);
        return s;
      });
    }
    hireError(s) {
      if (this.cash < 0) return 'เงินติดลบ ยังจ้างไม่ได้';
      if (this.staff.filter((x) => !x.temp).length >= STAFF.maxStaff) return 'พนักงานเต็มแล้ว';
      if (this.cash < this.hireFee(s)) return 'เงินไม่พอค่าจ้างแรกเข้า';
      return null;
    }
    hire(id) {
      const s = this.candidates.find((x) => x.id === id);
      const error = s ? this.hireError(s) : 'ผู้สมัครไปแล้ว';
      if (error) return error;
      this.spend('hire', this.hireFee(s));
      this.candidates = this.candidates.filter((x) => x !== s);
      s.hidden = !this.within(HOURS.staffDay);
      this.addActor(s, null);
      this.staff.push(s);
      // ลงห้องที่ขาดคนและตรงทักษะให้ก่อน ผู้เล่นย้ายเองได้
      const a = ANIMAL[s.species].staff;
      for (const skill of [a.primarySkill, ...a.secondarySkills]) {
        const g = this.building.groups().filter((x) => ROOM[x.type].staff.roles.includes(skill) && this.vacancy(x) > 0)
          .sort((x, y) => this.vacancy(y) - this.vacancy(x))[0];
        if (g) { this.assign(s, g.pieces[0]); break; }
      }
      return null;
    }
    assign(s, piece) {
      if (piece) {
        const g = this.building.groupOf(piece);
        if (s.room && this.building.groupOf(s.room) === g) return null;
        if (this.vacancy(g) <= 0) return 'ห้องนี้มีพนักงานครบแล้ว';
      }
      s.room = piece || null;
      s.task = null;
      this.crews = null;
      if (piece && !s.hidden) s.actor.goTo(piece.c, piece.r);
      return null;
    }
    // จัดคนที่ยังไม่มีหน้าที่ลงห้อง: ขั้นต่ำของทุกห้องก่อน แล้วจึงจำนวนแนะนำ คืน [{ s, g, role }] โดยยังไม่ย้ายใคร
    autoAssignPlan() {
      const A = MN.staff.autoAssign;
      let idle = this.staff.filter((s) => !s.temp && !s.room);
      if (!idle.length) return [];
      const added = new Set(idle), rank = (g) => A.roomPriority.indexOf(g.type);
      const teams = this.building.groups().filter((g) => rank(g) >= 0).sort((a, b) => rank(a) - rank(b)).map((g) => ({ g, people: this.regulars(g) }));
      const roles = ({ g, people }) => this.casting(g.type, this.staff.filter((s) => people.includes(s))); // ลำดับเดียวกับตอนทำงานจริง
      for (const goal of ['min', 'recommended']) {
        for (const team of teams) {
          const { staff } = ROOM[team.g.type];
          while (team.people.length < staff[goal][this.size(team.g)]) {
            const taken = roles(team).map((x) => x.role), role = staff.roles.find((r) => !taken.includes(r)) || staff.roles[0];
            const [best] = idle.filter((s) => this.level(s, role) >= A.minSkillLevel).sort((a, b) => this.level(b, role) - this.level(a, role) || a.fatigue - b.fatigue);
            if (!best) break;
            team.people.push(best);
            idle = idle.filter((s) => s !== best);
          }
        }
      }
      return teams.flatMap((team) => roles(team).filter((x) => added.has(x.s)).map((x) => ({ ...x, g: team.g })));
    }
    autoAssign() {
      const plan = this.autoAssignPlan();
      if (!plan.length) return MN.blockedReasonsTh.nothingToAssign;
      for (const { s, g } of plan) this.assign(s, g.pieces[0]);
      return null;
    }
    // ผู้สมัครตรงกับห้องไหนที่ยังขาดคน { rank, g } rank น้อย = ควรจ้างก่อน (ขั้นต่ำก่อนแนะนำ ทักษะหลักก่อนรอง)
    match(s) {
      const a = ANIMAL[s.species].staff;
      let best = { rank: 4, g: null };
      for (const g of this.building.groups()) {
        const { roles, min } = ROOM[g.type].staff;
        if (!roles.length || this.vacancy(g) <= 0) continue;
        const skill = roles[0] === a.primarySkill ? 0 : a.secondarySkills.includes(roles[0]) ? 1 : 4;
        const rank = Math.min(4, skill + (this.regulars(g).length < min[this.size(g)] ? 0 : 2));
        if (rank < best.rank) best = { rank, g };
      }
      return best;
    }
    fire(s) { // จ่ายค่าจ้างของวันนั้น ไม่มีเงินชดเชย
      this.spend('wages', this.wage(s));
      this.staff = this.staff.filter((x) => x !== s);
      this.crews = null;
    }
    // คนที่มาทำงานได้วันนี้ ไม่นับคนลาและคนที่กำลังพัก
    present(g) { return this.staff.filter((s) => s.room && this.building.groupOf(s.room) === g && !this.away(s) && !s.rest).length; }
    callTemp(piece) {
      const g = this.building.groupOf(piece);
      if (!ROOM[g.type].staff.roles.length) return 'ห้องนี้ไม่ต้องมีพนักงาน';
      if (this.present(g) >= ROOM[g.type].staff.recommended[this.size(g)]) return 'ห้องนี้มีพนักงานครบแล้ว';
      if (this.cash < STAFF.tempHelper.wagePerDay) return 'เงินไม่พอจ้างคนช่วย';
      const s = this.makeStaff(STAFF.starter[Math.floor(this.rng() * STAFF.starter.length)], true);
      s.name = 'คนช่วย';
      s.room = piece;
      s.hidden = !this.within(HOURS.staffDay);
      this.addActor(s, piece);
      this.staff.push(s);
      this.crews = null;
      return null;
    }
    // ขอลา: asked = วันที่จะหยุด ไม่ตอบถึง 22:00 = อนุญาต
    // cover: เรียกคนช่วยรายวันมาแทนในวันลา
    answerLeave(s, ok, cover = false) {
      if (!s.asked || s.answer !== null) return;
      s.answer = ok;
      s.cover = ok && cover && !!s.room;
      s.mood = clamp(s.mood + (ok ? STAFF.mood.leaveApproved : STAFF.mood.leaveRefused));
    }
    giveLeave(s, cover) { // ผู้เล่นให้หยุดเองได้ด้วยเงื่อนไขเดียวกัน
      if (s.temp || s.asked) return;
      s.asked = this.day + 1;
      this.answerLeave(s, true, cover);
    }
    // ถ้าคนนี้ไม่อยู่ ห้องจะต่ำกว่าขั้นต่ำหรือไม่
    needed(s) {
      if (!s.room) return false;
      const g = this.building.groupOf(s.room);
      return this.present(g) - 1 < ROOM[g.type].staff.min[this.size(g)];
    }
    restError(s) {
      const B = MN.blockedReasonsTh;
      return s.temp || s.rest ? B.alreadyResting : this.away(s) ? B.onLeave : s.fatigue <= STAFF.fatigue.resumeAt ? B.fatigueBelowResume : null;
    }
    restNow(s) {
      const error = this.restError(s);
      if (error) return error;
      s.rest = true; s.task = null; this.crews = null;
      return null;
    }
    autoCover() { // เรียกคนช่วยเองเมื่อห้องต่ำกว่าขั้นต่ำและเงินพอ
      if (!this.autoTemp || !this.within(HOURS.staffDay)) return;
      for (const g of this.building.groups()) if (this.present(g) < ROOM[g.type].staff.min[this.size(g)]) this.callTemp(g.pieces[0]);
    }

    // ---------- §3 จำนวนลูกค้า ----------
    price(cat, base, seasonMult = 1, prices = this.prices) { return Math.round(base * prices[cat] * seasonMult); }
    priceEffect(mult, sensitivity) { return Math.max(0, 1 - (mult - 1) * E.pricing.demandElasticity * sensitivity); }
    // ตัวคูณของเมนู: ราคาเฉพาะรายการใช้แทนราคาหมวด ส่งแขกมาเพื่อใช้ราคาตอนที่เขามาถึง
    dishMult(id, { prices, itemPrices = {} } = this) { return itemPrices[id] ?? prices.food; }
    dishPrice(dish, mult = this.dishMult(dish.id)) { return Math.round(dish.price * mult); }
    setDishPrice(id, mult) { // null = กลับไปใช้ราคาหมวด
      const { [id]: _, ...rest } = this.itemPrices, M = E.pricing.playerMultiplier;
      this.itemPrices = mult === null ? rest : { ...rest, [id]: Math.round(clamp(mult, M.min, M.max) * 100) / 100 };
    }
    // คะแนนความคุ้มค่าเฉลี่ยของกลุ่มลูกค้าที่มาได้ตอนนี้ ถ้าทุกอย่างใช้ตัวคูณนี้
    valueScore(mult) {
      const segs = E.segments.filter((s) => this.rep >= s.minReputation);
      const sens = sum(segs.map((s) => s.weight * s.priceSensitivity)) / sum(segs.map((s) => s.weight));
      return clamp(SAT.valueBase - (mult - 1) * SAT.valuePerPriceStep * sens);
    }
    demand(stay) {
      const D = E.demand, over = stay === 'overnight';
      const base = over ? D.overnightBase + D.overnightPerReputation * this.rep : D.dayVisitorBase + D.dayVisitorPerReputation * this.rep;
      const variety = 1 + D.varietyBonusPerOptionalRoomType * D.optionalRoomTypes.filter((t) => this.has(t)).length;
      const segs = this.segments(stay);
      const sens = sum(segs.map((s) => s.weight * s.priceSensitivity)) / sum(segs.map((s) => s.weight));
      const price = this.priceEffect(this.prices[over ? 'room' : 'onsen'], sens);
      const R = D.openingRamp; // ช่วงเปิดร้านใหม่คนยังไม่รู้จัก
      const ramp = Math.min(1, R.startMultiplier + (1 - R.startMultiplier) * (this.day - 1) / (R.fullDay - 1));
      return base * this.season.demandMultiplier * variety * price * ramp * this.events.mult(over ? 'overnightDemand' : 'dayDemand');
    }
    segments(stay) { return E.segments.filter((s) => s.stay === stay && this.rep >= s.minReputation); }
    planDay() {
      this.plan = [];
      for (const stay of ['overnight', 'day']) {
        const [lo, hi] = E.demand.dailyRandomRange;
        const want = this.demand(stay) * (lo + this.rng() * (hi - lo));
        let left = Math.floor(want) + (this.rng() < want % 1 ? 1 : 0);
        while (left > 0) {
          const seg = this.pick(this.segments(stay), (s) => s.weight);
          const size = Math.min(left, +this.pickKey(seg.partySizeChance));
          left -= size;
          const [a, b] = HOURS[stay === 'day' ? 'dayArrival' : 'overnightArrival'];
          this.plan.push({ t: Math.floor((a + this.rng() * (b - a)) * 60), seg: seg.id, size, nights: stay === 'day' ? 0 : +this.pickKey(seg.nightsChance) });
        }
      }
      this.plan.push(...this.events.plan());
      this.plan.sort((x, y) => x.t - y.t);
    }
    arrivals() {
      const t = this.minutes % DAY;
      while (this.plan.length && this.plan[0].t <= t) this.arrive(this.plan.shift());
    }
    // ห้องที่ฟูกเหลือน้อยที่สุดหลังจัดกลุ่มก่อน
    findBeds(n) {
      const used = new Set(this.guests.map((g) => g.bed));
      const fits = this.groupsOf('guest-room').filter((g) => this.cond(g) >= RD.condition.closeBelow)
        .map((g) => g.pieces.filter((p) => !used.has(p))).filter((f) => f.length >= n).sort((a, b) => a.length - b.length);
      return fits.length ? fits[0].sort((a, b) => a.dirty - b.dirty).slice(0, n) : null;
    }
    arrive(p) {
      const beds = p.nights ? this.findBeds(p.size) : [];
      if (!beds) { this.today.turned += p.size; if (p.event) this.events.noRoom(); return; }
      const party = this.nextId++, season = this.season;
      const pool = AD.animals.filter((a) => this.rep >= a.minReputation);
      for (let i = 0; i < p.size; i++) {
        const a = this.pick(pool, (x) => x.guest.spawnWeight * (x.guest.favoriteSeasons.includes(season.id) ? E.favoriteSeasonSpawnMultiplier : 1));
        const seg = SEG[p.seg];
        const g = {
          id: this.nextId++, party, species: a.id, seg: p.seg, st: 'checkin', seq: 0, bed: beds[i] || null,
          prices: { ...this.prices }, itemPrices: { ...this.itemPrices }, day0: this.day, out: this.day + p.nights, slept: 0, patience: PAT.start, w: 0, idle: 0,
          baths: seg.onsenVisits + (a.id === 'macaque' ? 1 : 0), meals: {}, acts: [], block: {}, // §3 ลิงแช่เพิ่มหนึ่งรอบ
          spot: null, hold: false, need: null, using: null, order: null, serve: null,
          bill: {}, night: 0, mult: [], score: { room: [], onsen: [], food: [], acts: [] }, cleans: [], staffQ: [], extra: [], waits: [],
          log: [], tags: [], quiet: false, seasons: [season.id], emote: null, why: '',
        };
        this.replan(g);
        this.addActor(g, null);
        g.actor.x = Ryokan.Animal.EXIT_X - i * 45;
        this.guests.push(g);
        this.queueReception(g, 'checkin');
        if (p.event) g.event = p.event;
      }
      if (p.event) this.events.arrived(this.guests.slice(-p.size));
      this.onSound('guest-arrive', this.guests[this.guests.length - 1].spot);
    }
    // แผนของวันนี้: มื้ออาหารและกิจกรรม
    replan(g) {
      const seg = SEG[g.seg], h = this.hour;
      g.block = {};
      for (const [m, p] of Object.entries(seg.meals)) {
        const last = g.bed && this.day >= g.out;
        if (last && m === 'dinner') continue;
        if (h < HOURS[m][1] - 1.5) g.meals[m] = this.rng() < p;
      }
      g.acts = E.demand.optionalRoomTypes.filter((t) => this.has(t) && this.rng() < Math.min(1, seg.activityChance[t] * (this.season.activityMultiplier[t] || 1) * this.events.boost(t)));
    }

    // ---------- §6 วงจรแขก ----------
    lossRate(g) { return ANIMAL[g.species].guest.patienceMultiplier * SEG[g.seg].patienceMultiplier; }
    patience(g, d) { g.patience = clamp(g.patience + (d < 0 ? d * this.lossRate(g) : d)); }
    upset(g, event) { this.patience(g, PAT.events[event]); g.why = event; }
    waiting(g, kind) {
      const w = PAT.waiting[kind];
      if (++g.w > w.graceMinutes) { this.patience(g, -w.lossPerMinute); g.why = kind; }
    }
    waited(g, kind) { g.waits.push(Math.max(0, g.w - PAT.waiting[kind].graceMinutes)); g.w = 0; }
    charge(g, cat, base, seasonMult = 1) { // ใช้ราคาตอนแขกมาถึง
      const x = this.price(cat, base, seasonMult, g.prices);
      g.bill[cat] = (g.bill[cat] || 0) + x;
      g.mult.push(g.prices[cat]);
      return x;
    }
    chargeDish(g, dish) {
      const mult = this.dishMult(dish.id, g);
      g.bill.food = (g.bill.food || 0) + this.dishPrice(dish, mult);
      g.mult.push(mult);
      this.today.sold[dish.id] = (this.today.sold[dish.id] || 0) + 1;
    }
    distance(actor, piece) { return Math.abs(actor.cell[0] - piece.c) + 3 * Math.abs(actor.r - piece.r); }

    queueReception(g, st) {
      const options = this.groupsOf('reception');
      const best = options.sort((a, b) => (this.openCap(b) > 0) - (this.openCap(a) > 0) || this.line(a).length - this.line(b).length || this.distance(g.actor, a.pieces[0]) - this.distance(g.actor, b.pieces[0]))[0];
      this.join(g, best);
      g.st = st;
      g.serve = null;
    }
    join(g, group) {
      const n = this.line(group).length;
      g.spot = group.pieces[n % group.pieces.length];
      g.seq = this.nextId++;
      g.hold = false;
      g.w = 0;
      g.actor.goTo(g.spot.c, g.spot.r);
    }
    leaveSpot(g) { g.spot = null; g.hold = false; g.using = null; g.order = null; g.serve = null; g.need = null; g.w = 0; }

    // เคาน์เตอร์หนึ่งจุดรับหนึ่งกลุ่มต่อครั้ง
    tickReception() {
      for (const rg of this.groupsOf('reception')) {
        const line = this.line(rg), cap = this.openCap(rg);
        const keyOf = (g) => g.party + g.st;
        const busy = new Set(line.filter((g) => g.serve !== null).map(keyOf));
        for (const g of line) {
          if (busy.size >= cap) break;
          if (g.serve !== null || !g.actor.arrived || busy.has(keyOf(g))) continue;
          const time = ROOM.reception.useMinutes * (1 + (this.support(rg, 'luggage').checkInMinutes || 0)) / this.speed(rg);
          for (const x of line) if (keyOf(x) === keyOf(g) && x.actor.arrived && x.serve === null) { this.waited(x, x.st === 'checkin' ? 'checkIn' : 'checkout'); x.serve = time; }
          busy.add(keyOf(g));
        }
      }
    }
    meet(g, group) { // แขกได้พบพนักงานของห้องนี้
      const q = this.staffQuality(group);
      if (q !== null) g.staffQ.push(q);
      const extra = this.trait(group, 'serviceScore') + (group.type === 'reception' ? this.support(group, 'roomDelivery').serviceScore || 0 : 0);
      if (extra) g.extra.push(extra);
    }

    tickGuest(g) {
      if (g.gone) return;
      const night = this.within([HOURS.guestSleep[0], HOURS.checkOut[0]]);
      if (g.patience <= PAT.leaveAt && g.st !== 'leave' && !(g.bed && night)) { this.leaveEarly(g); return; }
      if (g.st === 'leave') { if (g.actor.arrived) g.gone = true; return; }
      if (g.st === 'checkin' || g.st === 'checkout') {
        if (g.serve === null) { if (g.actor.arrived) this.waiting(g, g.st === 'checkin' ? 'checkIn' : 'checkout'); return; }
        if (--g.serve > 0) return;
        const desk = this.building.groupOf(g.spot);
        this.meet(g, desk);
        const st = g.st;
        this.leaveSpot(g);
        if (st === 'checkout') { this.settle(g, false); return; }
        this.patience(g, Math.max(0, this.trait(desk, 'patienceGain')));
        g.st = g.bed ? 'waitRoom' : 'idle';
        this.heard('check-in', g);
      }
      if (g.st === 'waitRoom') {
        if (g.bed.dirty) { this.waiting(g, 'roomNotReady'); return; }
        this.waited(g, 'roomNotReady');
        g.st = 'toRoom';
        g.actor.goTo(g.bed.c, g.bed.r);
      }
      if (g.st === 'toRoom') { if (g.actor.arrived) { this.enterRoom(g); g.st = 'idle'; } return; }
      if (g.st === 'sleep') { if (!this.within(HOURS.guestSleep)) this.wake(g); return; }
      if (g.st === 'go') { this.tickVisit(g); return; }
      if (g.st === 'idle') this.choose(g);
    }

    enterRoom(g) {
      const room = this.building.groupOf(g.bed);
      this.note(g, room, g.bed.clean, this.guests.filter((x) => x.bed && room.pieces.includes(x.bed)).length);
      g.score.room.push(this.score(room, g.bed.hk));
      this.chargeNight(g);
    }
    chargeNight(g) {
      const room = this.building.groupOf(g.bed);
      g.night = this.charge(g, 'room', ROOM['guest-room'].chargePerGuest[this.size(room)], this.season.roomPriceMultiplier);
    }
    note(g, group, clean, occ) {
      g.log.push({ room: group.type, size: group.size, clean, occ });
      g.cleans.push(clean);
      if (clean < RD.cleanliness.dirtyBelow) this.upset(g, 'dirtyFacility');
    }

    choose(g) {
      const h = this.hour, day = !g.bed;
      if (!day && this.within(HOURS.guestSleep)) {
        if (g.actor.arrived && this.building.pieceAt(...g.actor.cell) === g.bed) this.sleep(g);
        else if (g.actor.arrived) g.actor.goTo(g.bed.c, g.bed.r);
        return;
      }
      const lastDay = day || this.day >= g.out;
      const must = day ? HOURS.dayVisitorLeaveBy - 1 : HOURS.checkOut[1] - 0.5;
      if (lastDay && h >= must) { this.queueReception(g, 'checkout'); return; }

      let later = false; // ยังมีสิ่งที่รอเวลาเปิด
      const blocked = [];
      for (const m of Object.keys(g.meals)) {
        if (!g.meals[m]) continue;
        const [a, b] = HOURS[m];
        if (h >= b) { g.meals[m] = false; continue; }
        if (h < a) { later = true; continue; }
        if (this.visit(g, { kind: 'food', room: 'restaurant', meal: m })) return;
        blocked.push({ kind: 'food', room: 'restaurant', meal: m });
      }
      const wants = [];
      if (g.baths > 0) {
        if (this.bathNow(g) && this.within([HOURS.onsen[0], HOURS.onsen[1] - ROOM.onsen.useMinutes / 60])) wants.push({ kind: 'onsen', room: 'onsen' });
        else if (!lastDay || h < HOURS.onsen[0]) later = true;
      }
      for (const t of g.acts) {
        if (this.within([HOURS.leisure[0], HOURS.leisure[1] - ROOM[t].useMinutes / 60])) wants.push({ kind: 'activity', room: t });
        else if (h < HOURS.leisure[0]) later = later || !lastDay;
      }
      // คิวสั้นที่สุดก่อน แล้วค่อยใกล้ที่สุด
      const ranked = wants.map((n) => ({ n, best: this.bestGroup(g, n.room) }));
      const open = ranked.filter((x) => x.best).sort((a, b) => a.best.queue - b.best.queue || a.best.dist - b.best.dist);
      if (open.length) { this.start(g, open[0].n, open[0].best.group); return; }
      for (const x of ranked) blocked.push(x.n);
      for (const n of blocked) { // ห้องไม่มีหรือปิดอยู่ รอครู่หนึ่งแล้วถอดใจ
        const k = n.meal || n.room;
        g.block[k] = (g.block[k] || 0) + 1;
        if (!this.has(n.room) || g.block[k] > PAT.maxQueueMinutes[n.kind]) this.giveUp(g, n);
      }
      if (blocked.length) return;
      if (lastDay && !later && (day || h >= HOURS.checkOut[0])) { this.queueReception(g, 'checkout'); return; }
      // ว่าง: แขกค้างคืนกลับห้อง แขกไปกลับรอที่โถง
      const p = g.bed || this.piecesOf('reception')[0];
      if (g.actor.arrived && this.building.pieceAt(...g.actor.cell) !== p) g.actor.goTo(p.c, p.r);
    }
    // กระจายรอบแช่: ก่อนเย็น หลังเย็น และเช้า
    bathNow(g) {
      if (!g.bed) return true;
      const h = this.hour, phase = h < 12 ? 2 : h < HOURS.dinner[0] + 1.5 ? 0 : 1;
      const key = this.day + ':' + phase;
      if (g.bathKey !== key) { g.bathKey = key; g.bathed = 0; }
      const nights = Math.max(0, g.out - this.day);
      const left = nights * 3 - (nights ? phase === 2 ? 0 : phase : -1) || 1; // จำนวนช่วงที่เหลือ รวมช่วงนี้
      return g.bathed < Math.ceil(g.baths / Math.max(1, left));
    }
    bestGroup(g, type) {
      let best = null;
      for (const group of this.groupsOf(type)) {
        const cap = this.openCap(group);
        if (!cap) continue;
        const x = { group, queue: Math.max(0, this.line(group).length + 1 - cap) / cap, dist: this.distance(g.actor, group.pieces[0]) };
        if (!best || x.queue < best.queue || (x.queue === best.queue && x.dist < best.dist)) best = x;
      }
      return best;
    }
    visit(g, need) {
      const best = this.bestGroup(g, need.room);
      if (best) this.start(g, need, best.group);
      return !!best;
    }
    start(g, need, group) {
      g.need = need;
      g.st = 'go';
      this.join(g, group);
      if (need.kind === 'food') this.today.meals[need.meal] = (this.today.meals[need.meal] || 0) + 1;
    }

    tickVisit(g) {
      const group = this.building.groupOf(g.spot), def = ROOM[group.type], n = g.need;
      if (g.using !== null) {
        if (--g.using <= 0) this.finish(g, group);
        return;
      }
      if (!g.hold) { // จองที่ตามลำดับคิว
        const line = this.line(group), free = this.openCap(group) - line.filter((x) => x.hold).length;
        if (free > 0 && line.find((x) => !x.hold) === g) g.hold = true;
      }
      if (!g.actor.arrived) return;
      if (!g.hold || g.order) {
        this.waiting(g, n.kind);
        if (g.w > PAT.maxQueueMinutes[n.kind] && !(g.order && g.order.left !== null)) this.giveUp(g, n);
        return;
      }
      // ถึงที่และมีที่ว่าง
      if (n.kind === 'food') {
        const dish = this.chooseDish(g, n.meal);
        if (!dish) { this.upset(g, 'menuSoldOut'); this.missed(g, n); this.leaveSpot(g); g.st = 'idle'; return; }
        this.begin(g, group);
        g.order = { dish: dish.id, left: null, fresh: this.consume(dish), q: 0 };
        return;
      }
      this.waited(g, n.kind);
      this.begin(g, group);
      g.using = def.useMinutes;
      if (n.kind === 'onsen' && !g.bed && !g.ticket) {
        g.ticket = true;
        this.charge(g, 'onsen', def.chargePerGuest[this.size(group)], this.season.onsenTicketMultiplier);
      }
      if (group.type === 'tea-room') {
        const dish = this.chooseDish(g, 'tea');
        if (!dish) this.upset(g, 'menuSoldOut');
        else {
          const q = this.dishQuality(dish, this.staffQuality(group) || 0, this.consume(dish));
          this.chargeDish(g, dish);
          g.tags.push(...dish.tags);
          g.score.acts.push((this.score(group) + q) / 2);
          g.teaScored = true;
        }
      }
    }
    begin(g, group) { // เริ่มใช้: จดความสะอาด ความแน่น คุณภาพ
      const cap = ROOM[group.type].capacity[this.size(group)], occ = this.line(group).filter((x) => x.hold && x.actor.arrived).length;
      const crowded = cap > 3 && occ > cap * SAT.crowdedAbove;
      this.note(g, group, this.clean(group), occ);
      if (crowded) this.upset(g, 'overcrowded');
      this.meet(g, group);
      this.wear(g.spot);
      g.now = this.score(group, undefined, crowded);
      if (group.type === 'onsen') this.onSound('onsen-enter', g.spot);
    }
    finish(g, group) {
      const n = g.need, def = ROOM[group.type];
      if (n.kind === 'onsen') { g.baths--; g.bathed = (g.bathed || 0) + 1; g.score.onsen.push(g.now); }
      else if (n.kind === 'food') { g.meals[n.meal] = false; }
      else {
        g.acts = g.acts.filter((t) => t !== group.type);
        if (!g.teaScored) g.score.acts.push(g.now);
        g.teaScored = false;
        if (group.type === 'souvenir-shop') this.sell(g, group);
        else if (def.chargePerGuest[0]) this.charge(g, 'service', def.chargePerGuest[this.size(group)]);
      }
      this.patience(g, group.type === 'massage' ? PAT.recoverFromMassage : PAT.recoverPerActivity);
      const gain = this.trait(group, 'patienceGain');
      if (gain) this.patience(g, gain);
      g.emote = { icon: 'happy', until: this.minutes + 12 };
      this.leaveSpot(g);
      g.st = 'idle';
    }
    missed(g, n) {
      if (n.kind === 'onsen') { g.baths = 0; g.score.onsen.push(SAT.missingNeedScore); }
      else if (n.kind === 'food') { g.meals[n.meal] = false; g.score.food.push(SAT.missingNeedScore); }
      else { g.acts = g.acts.filter((t) => t !== n.room); g.score.acts.push(SAT.missingNeedScore); }
    }
    giveUp(g, n) {
      if (g.w) this.waited(g, n.kind);
      this.upset(g, 'needUnavailable');
      this.missed(g, n);
      this.leaveSpot(g);
      g.st = 'idle';
    }

    sleep(g) {
      g.st = 'sleep';
      const room = this.building.groupOf(g.bed);
      const beside = [room.c - 1, room.c + room.size * C.ROOM_SPAN].map((c) => this.building.pieceAt(c, room.r)).filter((p) => p && p.type !== 'stairs' && ROOM[p.type].noisy);
      if (!beside.length && !this.guests.some((x) => x.party !== g.party && x.bed && room.pieces.includes(x.bed))) g.quiet = true;
      if (beside.some((p) => this.crew(this.building.groupOf(p)).length)) this.upset(g, 'noisyNight');
    }
    wake(g) {
      g.slept++;
      g.night = 0;
      g.bed.clean = clamp(g.bed.clean - RD.cleanliness.guestRoomDropPerNight);
      g.bed.cond = clamp(g.bed.cond - RD.condition.decayPerUse);
      g.bed.dirty = true;
      if (!g.seasons.includes(this.season.id)) g.seasons.push(this.season.id);
      g.st = 'idle';
      if (this.day < g.out) this.chargeNight(g);
      this.replan(g);
    }

    leaveEarly(g) {
      if (g.night) { // คืนค่าห้องของคืนที่ยังไม่ได้นอน
        g.bill.room -= Math.round(g.night * E.pricing.earlyLeaveRoomRefundRate);
      }
      this.leaveSpot(g);
      this.heard('guest-leave-early', g); // เสียงเดียวแทนเสียงจ่ายเงินและรีวิว
      this.settle(g, true);
    }
    settle(g, early) {
      for (const [cat, x] of Object.entries(g.bill)) this.earn(cat, x);
      if (!early) this.heard('payment', g);
      const { score, factors } = this.satisfaction(g);
      this.today.guests++;
      this.today.sat.push(score);
      this.recentSat = [...this.recentSat, score].slice(-RECENT);
      if (early || this.rng() < E.reviews.chance) this.review(g, early ? 0 : score, factors, early);
      this.events.left(g, { score, factors }, early);
      if (g.bed && (g.slept || g.log.some((x) => x.room === 'guest-room'))) g.bed.dirty = true;
      g.bed = null;
      g.st = 'leave';
      g.emote = { icon: early ? 'angry' : score >= 70 ? 'happy' : 'neutral', until: 1e12 };
      if (!g.actor.exit()) g.gone = true;
    }

    // §3 สูตรความพึงพอใจ
    satisfaction(g) {
      const seg = SEG[g.seg], W = SAT.weights[seg.stay === 'day' ? 'day' : 'overnight'], f = {};
      if (g.score.room.length) f.room = avg(g.score.room);
      f.onsen = g.score.onsen.length ? avg(g.score.onsen) : SAT.missingNeedScore;
      if (g.score.food.length) f.food = avg(g.score.food);
      if (g.cleans.length) f.cleanliness = avg(g.cleans);
      const prompt = clamp(100 - avg(g.waits) * SAT.promptnessLossPerWaitMinute);
      f.service = clamp((g.staffQ.length ? avg(g.staffQ) : SAT.missingNeedScore) * SAT.serviceBlend.staffQuality + prompt * SAT.serviceBlend.promptness + avg(g.extra));
      f.facilities = this.ambience() * SAT.facilitiesBlend.ambience + (g.score.acts.length ? avg(g.score.acts) : SAT.facilitiesBase) * SAT.facilitiesBlend.activities;
      f.value = clamp(SAT.valueBase - ((g.mult.length ? avg(g.mult) : 1) - 1) * SAT.valuePerPriceStep * seg.priceSensitivity);
      const keys = Object.keys(f).filter((k) => W[k]);
      const base = sum(keys.map((k) => W[k] * f[k])) / sum(keys.map((k) => W[k]));
      const like = ANIMAL[g.species].guest;
      const score = base + (this.liked(g, like.primaryLike.check) ? SAT.primaryLikeBonus : 0) + (this.liked(g, like.secondaryLike.check) ? SAT.secondaryLikeBonus : 0)
        - (100 - g.patience) * SAT.patiencePenaltyRate + seg.expectationOffset + this.tier.expectationOffset;
      return { score: clamp(score), factors: Object.fromEntries(keys.map((k) => [k, f[k]])) };
    }
    liked(g, k) {
      const log = (fn) => g.log.some((x) => x.room === k.room && fn(x));
      switch (k.type) {
        case 'quietRoom': return g.quiet;
        case 'facilityUsed': return g.log.filter((x) => x.room === k.room).length >= (k.minVisits || 1);
        case 'consumedTag': return g.tags.includes(k.tag);
        case 'cleanlinessAtLeast': return log((x) => x.clean >= k.value);
        case 'housekeepingQualityAtLeast': return !!g.bed && g.bed.hk >= k.value;
        case 'facilitySizeAtLeast': return log((x) => x.size >= k.size);
        case 'occupancyAtMost': return log((x) => x.occ <= k.value);
        case 'guestRoomFloorAtLeast': return !!g.bed && g.bed.r + 1 >= k.floor;
        case 'season': return g.seasons.includes(k.season);
        case 'all': return k.checks.every((x) => this.liked(g, x));
        case 'any': return k.checks.some((x) => this.liked(g, x));
        default: return false;
      }
    }
    review(g, score, factors, early) {
      const R = E.reviews;
      const stars = early ? 1 : +Object.keys(R.starMinSatisfaction).filter((k) => score >= R.starMinSatisfaction[k]).pop();
      let d = R.reputationDelta[stars];
      if (d > 0 && E.reputation.gainDiminishes) d *= 1 - this.rep / 100;
      if (d < 0) { d = -Math.min(-d, R.maxDailyLoss - this.repLost); this.repLost -= d; }
      if (!early && stars !== 3) this.heard(stars > 3 ? 'review-good' : 'review-bad', g);
      this.setRep(this.rep + d);
      const [good, bad] = this.reviewText(g, factors);
      const Q = MN.guests.reviews;
      const text = early ? [Q.earlyLeaveTh, bad] : stars >= 4 ? [good, bad] : [bad || Q.templatesTh[this.worst(factors)].bad, good];
      this.reviews = [{ day: this.day, species: g.species, seg: g.seg, stars, score: Math.round(score), text: text.filter(Boolean).slice(0, Q.maxSentences).join(' · ') }, ...this.reviews].slice(0, KEEP_REVIEWS);
    }
    worst(factors) { return Object.keys(factors).reduce((a, b) => factors[b] < factors[a] ? b : a); }
    reviewText(g, factors) { // [คำชม, คำติ] ว่างเมื่อไม่ถึงเกณฑ์
      const Q = MN.guests.reviews, low = this.worst(factors), like = ANIMAL[g.species].guest.primaryLike;
      const high = Object.keys(factors).reduce((a, b) => factors[b] > factors[a] ? b : a);
      return [this.liked(g, like.check) ? Q.primaryLikeTh.replace('{like}', like.labelTh.replace(/ *\(.*?\)/g, '')) : factors[high] >= 70 ? Q.templatesTh[high].good : '',
        factors[low] < 55 ? Q.templatesTh[low].bad : ''];
    }
    setRep(x) {
      const before = this.maxRep;
      this.rep = clamp(x, E.reputation.min, E.reputation.max);
      this.maxRep = Math.max(this.maxRep, this.rep);
      const news = RD.rooms.filter((r) => r.unlockReputation > before && r.unlockReputation <= this.maxRep);
      const tierOf = (v) => E.reputation.tiers.filter((t) => v >= t.min).pop(), tier = tierOf(this.maxRep), up = tier !== tierOf(before);
      if (up) this.say(`ชื่อเสียงขึ้นขั้น: ${tier.nameTh}`, 'good', 'tier-up');
      news.forEach((r, i) => this.say(`ปลดล็อก${r.nameTh}แล้ว`, 'good', up || i ? null : 'room-unlocked'));
      if (this.maxRep !== before) this.refreshLists(false);
      this.events.goals();
    }

    // ---------- §8 อาหารและของฝาก ----------
    inSeason(x) { return !x.seasons.length || x.seasons.includes(this.season.id); }
    // เพิ่มเมนูและของฝากที่เพิ่งปลดล็อกหรือเข้าฤดู เอาของนอกฤดูออก
    refreshLists(all) {
      this.known = all ? [] : this.known;
      this.menu = this.menu.filter((id) => this.inSeason(DISH[id]));
      for (const d of E.menu) {
        const ok = this.unlocked(d) && this.inSeason(d);
        if (!ok) { this.known = this.known.filter((id) => id !== d.id); continue; }
        if (!this.known.includes(d.id)) { this.known.push(d.id); if (this.menu.length < E.food.maxActiveMenu) this.menu.push(d.id); }
      }
      for (const s of E.souvenirs) if (this.unlocked(s) && !this.known.includes(s.id)) { this.known.push(s.id); this.shelf.push(s.id); }
    }
    toggleDish(id) {
      if (this.menu.includes(id)) { this.menu = this.menu.filter((x) => x !== id); return null; }
      if (this.menu.length >= E.food.maxActiveMenu) return `เปิดขายได้ไม่เกิน ${E.food.maxActiveMenu} เมนู`;
      this.menu.push(id);
      return null;
    }
    toggleGood(id) { this.shelf = this.shelf.includes(id) ? this.shelf.filter((x) => x !== id) : [...this.shelf, id]; }

    amount(id) { return sum(this.stock[id].map((l) => l.q)); }
    lifeLeft(id, lot) { return lot.day + ING[id].shelfLifeDays - this.day; }
    freshness(id, lot) {
      const life = ING[id].shelfLifeDays, x = clamp((this.day - lot.day) / Math.max(1, life - 1), 0, 1), F = E.food;
      return x <= 0.5 ? 100 - (100 - F.freshnessAtHalfLife) * x * 2 : F.freshnessAtHalfLife - (F.freshnessAtHalfLife - F.freshnessAtLastDay) * (x - 0.5) * 2;
    }
    cookWaste(dish) {
      const g = this.groupsOf(dish.madeAt).find((x) => this.openCap(x));
      return E.food.cookingWasteRate * (1 + (g ? this.trait(g, 'wasteRate') : 0));
    }
    inStock(dish) { return Object.entries(dish.ingredients).every(([id, q]) => this.amount(id) >= q); }
    chooseDish(g, meal) {
      const likes = JSON.stringify(ANIMAL[g.species].guest), sens = SEG[g.seg].priceSensitivity;
      const list = this.menu.map((id) => DISH[id]).filter((d) => d.meals.includes(meal) && this.inStock(d));
      return list.length ? this.pick(list, (d) => (d.tags.some((t) => likes.includes(`"${t}"`)) ? E.food.favoriteTagChoiceMultiplier : 1) * this.priceEffect(this.dishMult(d.id, g), sens)) : null;
    }
    consume(dish) { // ใช้ล็อตเก่าก่อน คืนความสดเฉลี่ย
      const waste = this.cookWaste(dish);
      let w = 0, total = 0;
      for (const [id, base] of Object.entries(dish.ingredients)) {
        let q = base * (1 + waste);
        for (const lot of this.stock[id]) {
          const x = Math.min(q, lot.q);
          w += x * this.freshness(id, lot); total += x;
          lot.q -= x; q -= x;
          if (q <= 1e-9) break;
        }
        this.stock[id] = this.stock[id].filter((l) => l.q > 1e-6);
        this.today.waste += base * E.food.leftoverWasteRate;
      }
      return total ? w / total : 0;
    }
    dishQuality(dish, cook, fresh) {
      const b = E.food.qualityBlend;
      return clamp(dish.baseQuality * b.base + cook * b.cook + fresh * b.freshness + (dish.tags.includes('seasonalMeal') ? E.food.seasonalDishBonus : 0));
    }
    tickKitchen() {
      const kitchens = this.groupsOf('kitchen').map((g) => ({ g, cap: this.openCap(g) })).filter((x) => x.cap);
      const orders = this.kitchenQueue();
      let free = sum(kitchens.map((k) => k.cap)) - orders.filter((g) => g.order.left !== null).length;
      for (const g of orders) {
        const o = g.order, dish = DISH[o.dish];
        if (o.left === null) {
          if (free <= 0) continue;
          free--;
          const k = this.pick(kitchens, (x) => x.cap).g;
          o.left = dish.cookMinutes * (1 + (this.support(k, 'ingredientPrep').cookMinutes || 0)) / this.speed(k);
          o.q = this.dishQuality(dish, avg(this.mains(k).map((x) => this.workQuality(x.s, x.role))), o.fresh);
        } else if (kitchens.length && --o.left <= 0) {
          const room = this.building.groupOf(g.spot), b = E.food.restaurantBlend;
          this.waited(g, 'food');
          g.score.food.push(o.q * b.dish + g.now * b.restaurant);
          g.tags.push(...dish.tags);
          this.chargeDish(g, dish);
          this.onSound('dish-served', g.spot);
          g.order = null;
          g.using = ROOM[room.type].useMinutes;
        }
      }
    }
    // จานที่กำลังปรุงก่อน แล้วตามด้วยจานที่รอตามคิว order.rank ติดลบคือจานที่ถูกเลื่อนขึ้น
    kitchenQueue() {
      const wait = (g) => g.order.left === null;
      return this.guests.filter((g) => g.order).sort((a, b) => wait(a) - wait(b) || (a.order.rank || 0) - (b.order.rank || 0) || a.seq - b.seq);
    }
    // นาทีที่คาดว่าจานจะเสร็จ Map(แขก -> นาที) ว่างเมื่อครัวปิด
    kitchenEta() {
      const out = new Map(), kitchens = this.groupsOf('kitchen').filter((g) => this.openCap(g));
      if (!kitchens.length) return out;
      const queue = this.kitchenQueue();
      const pace = avg(kitchens.map((k) => (1 + (this.support(k, 'ingredientPrep').cookMinutes || 0)) / this.speed(k)));
      const slots = Array(sum(kitchens.map((k) => this.openCap(k)))).fill(0);
      for (const g of queue) {
        const cooking = g.order.left !== null, i = slots.indexOf(Math.min(...slots));
        slots[i] += cooking ? g.order.left : DISH[g.order.dish].cookMinutes * pace;
        out.set(g, slots[i]);
      }
      return out;
    }
    // ครัวแต่ละกลุ่มเลื่อนคิวได้หนึ่งครั้งทุก prioritizeCooldownGameMinutes
    rushError(g) {
      const B = MN.blockedReasonsTh, wait = MN.food.prioritizeCooldownGameMinutes;
      if (!g || !g.order) return 'จานนี้ออกจากคิวแล้ว';
      if (g.order.left !== null) return B.alreadyCooking;
      if (this.kitchenQueue().find((x) => x.order.left === null) === g) return B.firstInQueue;
      const used = this.rushes.filter((t) => this.minutes - t < wait);
      return used.length < this.groupsOf('kitchen').length ? null : B.cooldown.replace('{minutes}', used[0] + wait - this.minutes);
    }
    rush(g) {
      const error = this.rushError(g);
      if (error) return error;
      g.order.rank = Math.min(0, ...this.guests.filter((x) => x.order).map((x) => x.order.rank || 0)) - 1;
      this.rushes = [...this.rushes.filter((t) => this.minutes - t < MN.food.prioritizeCooldownGameMinutes), this.minutes];
      return null;
    }
    sell(g, group) {
      const list = this.shelf.map((id) => GOOD[id]).slice(0, ROOM[group.type].displayItems[this.size(group)]);
      if (!list.length) return;
      const likes = JSON.stringify(ANIMAL[g.species].guest);
      const n = SEG[g.seg].souvenirItems * (1 + this.trait(group, 'sales')) * (1 + (this.support(group, 'stockWrapping').sales || 0));
      const count = Math.floor(n) + (this.rng() < n % 1 ? 1 : 0);
      if (count) this.onSound('souvenir-sold', g.spot);
      for (let i = count; i > 0; i--) {
        const it = this.pick(list, (x) => x.appeal * (x.tags.some((t) => likes.includes(`"${t}"`)) ? E.food.favoriteTagChoiceMultiplier : 1));
        this.charge(g, 'souvenir', it.price);
        this.spend('goods', Math.round(it.cost * (1 + this.trait(group, 'wasteRate') * E.food.souvenirWasteShare)));
        g.tags.push(...it.tags);
      }
    }

    // จำนวนมื้อถ้าแขกเต็มหนึ่งวัน
    fullHouseMeals() {
      const n = this.beds().length;
      return { breakfast: n, dinner: n, lunch: Math.max(2, this.demand('day') * SEG['day-visitor'].meals.lunch), tea: this.has('tea-room') ? n + 2 : 0 };
    }
    // วัตถุดิบที่ต้องใช้สำหรับจำนวนมื้อ { breakfast: n, ... } อย่างน้อยเมนูละหนึ่งจาน
    needFor(meals) {
      const need = {};
      for (const [meal, n] of Object.entries(meals)) {
        const dishes = this.menu.map((id) => DISH[id]).filter((d) => d.meals.includes(meal) && (d.madeAt !== 'tea-room' || this.has('tea-room')));
        const each = n ? Math.max(1, n / dishes.length) : 0;
        for (const d of dishes) for (const [id, q] of Object.entries(d.ingredients)) need[id] = (need[id] || 0) + q * each * (1 + E.food.cookingWasteRate + E.food.autoOrderBuffer);
      }
      return need;
    }
    forecast() {
      const out = {};
      for (const m of ['breakfast', 'lunch', 'dinner', 'tea']) {
        const seen = this.meals.map((d) => d[m] || 0);
        out[m] = seen.length ? Math.max(1, avg(seen)) : this.fullHouseMeals()[m];
      }
      // แขกที่ค้างอยู่ต้องกินเช้าพรุ่งนี้แน่นอน
      out.breakfast = Math.max(out.breakfast, this.guests.filter((g) => g.bed && g.st !== 'leave').length);
      if (!this.has('tea-room')) out.tea = 0; else out.tea = Math.max(out.tea, 2);
      return out;
    }
    storage() { return sum(this.groupsOf('kitchen').map((g) => ROOM.kitchen.storageUnits[this.size(g)])); }
    // พื้นที่คลังที่ยังว่าง ของที่กำลังมาจองที่ไว้แล้ว
    storageFree() { return Math.max(0, Math.floor(this.storage() - this.stockTotal() - sum(Object.values(this.incoming)))); }
    // รายการที่ขาดจากที่คาด [{ id, q }] ไม่เกินพื้นที่เก็บ skip = id ที่ไม่ต้องสั่ง
    shortage(skip = []) {
      const day = this.day;
      const need = this.needFor(this.forecast());
      const list = Object.entries(need).map(([id, q]) => ({ id, q: Math.ceil(q - sum(this.stock[id].filter((l) => l.day + ING[id].shelfLifeDays > day).map((l) => l.q)) - (this.incoming[id] || 0)) })).filter((x) => x.q > 0 && !skip.includes(x.id));
      const room = this.storage() - this.stockTotal() - sum(Object.values(this.incoming));
      const scale = Math.min(1, Math.max(0, room) / (sum(list.map((x) => x.q)) || 1));
      return list.map((x) => ({ id: x.id, q: Math.floor(x.q * scale) })).filter((x) => x.q > 0);
    }
    orderCost(list, mult = 1) { return Math.round(sum(list.map((x) => ING[x.id].unitCost * x.q)) * mult * this.events.mult('ingredientCost')); }
    order() { // ส่งถึง 06:00
      const list = this.shortage(this.autoOrderOff);
      this.spend('ingredients', this.orderCost(list));
      for (const x of list) this.incoming[x.id] = (this.incoming[x.id] || 0) + x.q;
    }
    // สั่งทีละรายการ ปกติของมา 06:00 rush = ได้ทันทีในราคาด่วน
    itemCost(id, q, rush) { return this.orderCost([{ id, q }], rush ? E.food.emergencyPriceMultiplier : 1); }
    itemError(id, q, rush) {
      const B = MN.blockedReasonsTh, cost = this.itemCost(id, q, rush), free = this.storageFree();
      if (rush && this.cash < 0) return B.negativeCash;
      if (q > free) return B.storageFull.replace('{free}', free);
      if (this.cash < cost) return B.notEnoughCash.replace('{missing}', Math.ceil(cost - this.cash).toLocaleString('en-US'));
      return null;
    }
    orderItem(id, q, rush = false) {
      const error = this.itemError(id, q, rush);
      if (error) return error;
      this.spend('ingredients', this.itemCost(id, q, rush));
      if (rush) this.stock[id].push({ q, day: this.day }); else this.incoming[id] = (this.incoming[id] || 0) + q;
      return null;
    }
    toggleAutoOrder(id) { this.autoOrderOff = this.autoOrderOff.includes(id) ? this.autoOrderOff.filter((x) => x !== id) : [...this.autoOrderOff, id]; }
    emergencyOrder() {
      const list = this.shortage(), cost = this.orderCost(list, E.food.emergencyPriceMultiplier);
      if (!list.length) return 'วัตถุดิบพอแล้ว';
      if (this.cash < 0) return 'เงินติดลบ ยังสั่งด่วนไม่ได้';
      if (this.cash < cost) return 'เงินไม่พอสั่งด่วน';
      this.spend('ingredients', cost);
      for (const x of list) this.stock[x.id].push({ q: x.q, day: this.day });
      return null;
    }
    receive() {
      for (const [id, q] of Object.entries(this.incoming)) this.stock[id].push({ q, day: this.day });
      this.incoming = {};
    }
    expire() {
      let n = 0;
      for (const i of E.ingredients) {
        const keep = [];
        for (const l of this.stock[i.id]) if (l.day + i.shelfLifeDays > this.day) keep.push(l); else n += l.q;
        this.stock[i.id] = keep;
      }
      return n;
    }

    // ---------- ปิดบัญชี 24:00 ----------
    closeDay() { // ขณะเรียก this.day เป็นวันใหม่แล้ว
      const ended = this.day - 1, L = E.money.safetyLoan, M = STAFF.mood;
      const prev = E.seasons[Math.floor((ended - 1) / T.daysPerSeason) % E.seasons.length];
      this.events.close(ended);

      this.spend('upkeep', Math.round(this.upkeep() * prev.upkeepMultiplier));
      const covered = this.covered();
      for (const p of this.building.pieces()) {
        p.cond = clamp(p.cond - RD.condition.decayPerDay);
        if (p.cond < RD.condition.repairBelow && !covered.has(p)) this.outsource(p);
      }
      const wasted = this.expire() + this.today.waste;
      this.spend('disposal', Math.round(wasted * E.food.disposalCostPerUnit));

      this.meals = [...this.meals, this.today.meals].slice(-3);
      const seasonChanged = prev !== this.season;
      if (seasonChanged) { this.refreshLists(false); this.say(`เข้าฤดู${this.season.nameTh}แล้ว`, 'good', 'season-change'); }
      if (this.autoOrder) this.order();

      // ค่าจ้าง: จ่ายเท่าที่มี ที่เหลือค้างไว้
      const paid = (s) => s.breakUntil >= ended ? 0 : s.leaveDay === ended ? STAFF.leave.paidShareOfWage : 1;
      const wages = Math.round(sum(this.staff.map((s) => this.wage(s) * paid(s))));
      const support = ended <= E.money.openingSupport.days ? Math.round((wages + (this.today.expense.upkeep || 0)) * E.money.openingSupport.shareOfWagesAndUpkeep) : 0;
      if (support) { this.earn('support', support); this.say(`สมาคมออนเซ็นสนับสนุนวันเปิดร้าน ¥${support.toLocaleString('en-US')}`, 'good'); }
      while (this.cash - wages < L.triggerCashBelow && this.loan < L.maxOutstanding) {
        this.cash += L.amount; this.loan += L.amount;
        this.say(`สมาคมออนเซ็นให้เงินช่วยเหลือ ¥${L.amount.toLocaleString('en-US')}`, 'bad');
      }
      const now = Math.min(wages, Math.max(0, this.cash));
      this.today.expense.wages = (this.today.expense.wages || 0) + wages;
      this.cash -= now;
      this.arrears += wages - now;
      if (wages > now) this.say('จ่ายค่าจ้างไม่ครบ พนักงานไม่สบายใจ', 'bad');

      const operating = (o) => sum(Object.entries(o).filter(([k]) => !['build', 'hire', 'refund'].includes(k)).map((x) => x[1]));
      const profit = operating(this.today.income) - operating(this.today.expense);
      const repay = Math.min(this.loan, Math.max(0, Math.round(profit * L.repayShareOfDailyProfit)), Math.max(0, this.cash));
      if (repay) { this.loan -= repay; this.cash -= repay; }

      this.staff = this.staff.filter((s) => !s.temp);
      for (const s of [...this.staff].sort((a, b) => b.streak - a.streak)) this.closeStaff(s, ended, wages > now, M);

      const t = this.today;
      const row = { day: ended, income: t.income, expense: t.expense, repay, profit, guests: t.guests, turned: t.turned, sold: t.sold, sat: t.sat.length ? Math.round(avg(t.sat)) : null, rep: this.rep, cash: this.cash };
      this.history = [...this.history, row].slice(-KEEP_DAYS);
      this.today = this.blankDay();
      this.repLost = 0;
      this.crews = null;
      this.events.roll();
      this.planDay();
      this.say(`ปิดบัญชีวันที่ ${ended}: ${profit < 0 ? 'ขาดทุน' : 'กำไร'} ¥${Math.abs(profit).toLocaleString('en-US')}${row.turned ? ` · ห้องเต็ม แขกไม่ได้เข้าพัก ${row.turned} ตัว` : ''}`, 'close', seasonChanged ? null : profit < 0 ? 'day-loss' : 'day-profit');
    }
    closeStaff(s, ended, unpaid, M) {
      const off = s.leaveDay === ended || s.breakUntil >= ended;
      if (!off) s.mood = clamp(s.mood + (s.peak > M.overworkedFatigue ? M.dailyOverworked : M.dailyWellRested));
      if (unpaid) s.mood = clamp(s.mood + M.unpaidWage);
      s.streak = off || !s.worked ? 0 : s.streak + 1;
      s.worked = false;
      s.peak = s.fatigue;
      if (s.breakUntil === ended) s.mood = Math.max(s.mood, M.lowBelow); // กลับมาหลังพัก
      if (s.asked === this.day) {
        if (s.answer !== false) s.leaveDay = this.day;
        if (s.cover && s.room) this.callTemp(s.room);
        s.asked = 0; s.answer = null; s.cover = false;
      }
      if (s.breakUntil < this.day && s.mood < STAFF.leave.moodBreakBelow) {
        s.breakUntil = this.day + STAFF.leave.moodBreakDays - 1;
        this.say(`${s.name}ไม่สบายใจ ขอหยุดเอง ${STAFF.leave.moodBreakDays} วัน`, 'bad');
      } else if (!s.asked && s.leaveDay !== this.day && s.streak >= STAFF.leave.requestAfterWorkDays
        && this.staff.filter((x) => x.asked === this.day + 1).length < Math.max(1, Math.floor(this.staff.length * STAFF.leave.maxShareOffPerDay))) { // คนทำงานติดกันนานสุดได้ลาก่อน
        s.asked = this.day + 1; // แจ้งก่อนหนึ่งวัน
        this.say(`${s.name}ขอลาพักวันที่ ${s.asked}`, 'ask');
      }
    }

    // ---------- §10 เซฟ: เก็บเฉพาะสถานะ ไม่เก็บกลุ่มห้องหรือตัวเลขจากสเปก ----------
    save() {
      const id = (p) => p ? p.id : 0;
      const actor = ({ actor: a }) => ({ x: a.x, y: a.y, r: a.r, facing: a.facing, points: a.points, target: a.target, leaving: !!a.leaving });
      const out = { schemaVersion: SAVE_VERSION, events: this.events.save() };
      for (const k of PLAIN) out[k] = this[k];
      out.pieces = this.building.pieces().map(({ type, c, r, cond, clean, ...rest }) => ({ type, floor: r + 1, column: c, condition: cond, cleanliness: clean, ...rest }));
      out.staff = this.staff.map((s) => ({ ...s, room: id(s.room), task: s.task && { ...s.task, piece: id(s.task.piece) }, actor: actor(s) }));
      out.guests = this.guests.map((g) => ({ ...g, bed: id(g.bed), spot: id(g.spot), actor: actor(g) }));
      return JSON.parse(JSON.stringify(out)); // สำเนาแยกจากเกมที่เดินต่อ
    }
    // คืน Sim ใหม่ หรือโยนข้อผิดพลาดถ้าเซฟใช้ไม่ได้ เกมที่เล่นอยู่ไม่ถูกแตะ
    static load(raw) {
      const fail = (why) => { throw new Error('เซฟใช้ไม่ได้: ' + why); };
      const from = raw && raw.schemaVersion === undefined ? 1 : raw && raw.schemaVersion; // เซฟรุ่นแรกไม่ได้เขียนเลขรุ่นไว้
      if (!Number.isInteger(from) || from < 1 || from > SAVE_VERSION) fail('schemaVersion');
      const d = JSON.parse(JSON.stringify(raw)), sim = new Sim(1);
      for (let v = from; v < SAVE_VERSION; v++) MIGRATE[v](d, sim.migrated);
      for (const k of PLAIN) {
        if (d[k] === undefined && ADDED.includes(k)) continue;
        if (d[k] === undefined || d[k] === null || typeof d[k] !== typeof sim[k] || (typeof d[k] === 'number' && !Number.isFinite(d[k]))) fail(k);
        sim[k] = d[k];
      }
      const b = sim.building = new Ryokan.Building(), pieces = new Map();
      for (const { type, floor, column, condition, cleanliness, ...rest } of d.pieces) {
        if ((type !== 'stairs' && !ROOM[type]) || ![floor, column, condition, cleanliness, rest.id, rest.paid].every(Number.isFinite)) fail('pieces');
        if (b.place(column, floor - 1, type, { ...rest, cond: condition, clean: cleanliness })) fail('pieces');
        pieces.set(rest.id, b.pieceAt(column, floor - 1));
      }
      if (!sim.has('reception') || !b.allLinked()) fail('pieces');
      const piece = (id) => id ? pieces.get(id) || fail('piece id') : null;
      const revive = (x) => {
        if (!ANIMAL[x.species]) fail('species');
        const a = x.actor;
        if (!a || ![a.x, a.y, a.r].every(Number.isFinite) || !Array.isArray(a.points)) fail('actor');
        sim.addActor(x, null);
        return Object.assign(x.actor, a);
      };
      sim.staff = d.staff.map((s) => { s.room = piece(s.room); if (s.task) s.task.piece = piece(s.task.piece); revive(s); return s; });
      sim.guests = d.guests.map((g) => { g.bed = piece(g.bed); g.spot = piece(g.spot); revive(g); return g; });
      sim.events.restore(d.events, fail);
      const known = (list, all) => list.filter((id) => all[id]);
      sim.today.sold = sim.today.sold || {};
      for (const [id, x] of Object.entries(sim.itemPrices)) sim.setDishPrice(id, DISH[id] && Number.isFinite(x) ? x : null);
      if (!Array.isArray(sim.autoOrderOff) || !Array.isArray(sim.rushes)) fail('autoOrderOff');
      sim.menu = known(sim.menu, DISH);
      sim.shelf = known(sim.shelf, GOOD);
      for (const i of E.ingredients) if (!Array.isArray(sim.stock[i.id])) sim.stock[i.id] = [];
      sim.crews = null;
      return sim;
    }

    // ---------- ข้อมูลสำหรับหน้าจอ ----------
    // ไอคอนเหนือหัว หรือ null เมื่อไม่มีเรื่องต้องบอก
    moodIcon(x) {
      const B = MN.guests.bands.patience;
      if (x.party === undefined) {
        const f = MN.staff.bands.fatigue.find((b) => x.fatigue < b.below);
        return x.rest || (f && f.icon) ? 'tired' : x.mood < STAFF.mood.lowBelow ? 'angry' : null;
      }
      if (x.emote && x.emote.until > this.minutes) return x.emote.icon;
      if (x.patience < B[1].below) return 'angry';
      if (x.st === 'go' && x.need.kind === 'food' && x.using === null) return 'hungry';
      return x.w > 5 ? 'neutral' : null;
    }
    // ความต้องการตอนนี้ เป็นข้อความ
    needText(g) {
      const N = MN.guests.needsTh;
      if (g.st === 'checkin' || g.st === 'waitRoom') return g.st === 'checkin' ? N.checkIn : 'รอแม่บ้านจัดห้อง';
      if (g.st === 'checkout') return N.checkout;
      if (g.st === 'sleep') return 'กำลังนอน';
      if (g.st === 'leave') return 'กำลังกลับ';
      if (g.st === 'go') return g.using !== null ? 'กำลังใช้' + ROOM[g.need.room].nameTh : g.need.kind === 'food' ? N.food : N[g.need.room];
      return 'พักผ่อน';
    }
    // เลขห้องพัก: ชั้น × 100 + ลำดับกลุ่มจากซ้าย
    roomNumber(piece) {
      const g = this.building.groupOf(piece), R = MN.guests.roomNumber;
      return (g.r + 1) * R.floorMultiplier + R.startAt + this.groupsOf('guest-room').filter((x) => x.r === g.r).indexOf(g);
    }
    portions(dish) { return Math.floor(Math.min(...Object.entries(dish.ingredients).map(([id, q]) => this.amount(id) / (q * (1 + E.food.cookingWasteRate))))); }
    dishCost(dish) { return Math.round(sum(Object.entries(dish.ingredients).map(([id, q]) => ING[id].unitCost * q)) * (1 + E.food.cookingWasteRate)); }
    stockTotal() { return sum(E.ingredients.map((i) => this.amount(i.id))); }
    upkeep() { return sum(this.building.groups().map((g) => ROOM[g.type].upkeepPerDay[this.size(g)])) + this.piecesOf('stairs').length * RD.stairs.upkeepPerDay; }
    dailyFixed() { return Math.round(sum(this.staff.map((s) => this.wage(s))) + this.upkeep() * this.season.upkeepMultiplier); }
    understaffed() { return this.building.groups().filter((g) => this.present(g) < ROOM[g.type].staff.min[this.size(g)]); }

    // แจ้งเตือนที่ยังเป็นจริง เรียงตามความสำคัญ [{ menu, tab, text }] เกณฑ์อยู่ใน menus.json
    alerts() {
      const Fd = MN.food, cost = this.needFor(this.forecast());
      const used = [...new Set(this.menu.flatMap((id) => Object.keys(DISH[id].ingredients)))].filter((id) => cost[id]);
      const meals = { breakfast: 'เช้า', lunch: 'กลางวัน', dinner: 'เย็น', ...(this.has('tea-room') ? { tea: 'ชา' } : {}) };
      const M = {
        roomsBelowMinStaff: () => ({ n: this.understaffed().length }),
        pendingLeaveRequests: () => { const l = this.staff.filter((s) => s.asked && s.answer === null); return { n: l.length, name: l.map((s) => s.name).join(', ') }; },
        tiredWorkers: () => ({ n: this.staff.filter((s) => !s.temp && s.room && !s.hidden && !s.rest && s.fatigue >= STAFF.fatigue.breakAt).length }),
        unassignedStaff: () => ({ n: this.staff.filter((s) => !s.room).length }),
        mealsWithoutDish: () => { const l = Object.keys(meals).filter((m) => !this.menu.some((id) => DISH[id].meals.includes(m) && this.inStock(DISH[id]))); return { n: l.length, meal: l.map((m) => meals[m]).join('และ') }; },
        ingredientsCritical: () => { const l = used.filter((id) => this.amount(id) < cost[id] * Fd.bands.daysCover[0].below); return { n: l.length, ingredient: l.length && ING[l[0]].nameTh, units: l.length && Math.floor(this.amount(l[0])) }; },
        ordersPastGrace: () => ({ n: this.guests.filter((g) => g.order && g.w > PAT.waiting.food.graceMinutes).length, graceMinutes: PAT.waiting.food.graceMinutes }),
        ingredientsExpiring: () => { const l = E.ingredients.filter((i) => this.stock[i.id].some((x) => x.q >= 1 && this.lifeLeft(i.id, x) <= Fd.expiringWithinDays)); return { n: l.length, ingredient: l.map((i) => i.nameTh).slice(0, 2).join('และ') }; },
        guestsNearLeaving: () => ({ n: this.guests.filter((g) => g.st !== 'leave' && g.patience < MN.guests.bands.patience[0].below).length }),
        partiesTurnedAwayYesterday: () => ({ n: this.history.length ? this.history[this.history.length - 1].turned : 0 }),
        lowStarReviewsToday: () => ({ n: this.reviews.filter((r) => r.day === this.day && r.stars <= 2).length }),
      };
      return MN.alerts.map((a) => ({ a, m: M[a.when.metric]() })).filter(({ a, m }) => a.when.op === '>' ? m.n > a.when.value : m.n >= a.when.value)
        .sort((x, y) => x.a.priority - y.a.priority)
        .map(({ a, m }) => ({ menu: a.menu, tab: a.tab, text: a.textTh.replace(/\{(\w+)\}/g, (_, k) => k === 'count' ? m.n : m[k]) }));
    }

    get satisfactionNow() { return this.recentSat.length ? Math.round(avg(this.recentSat)) : null; }
    get stars() { return this.reviews.length ? avg(this.reviews.slice(0, RECENT).map((r) => r.stars)) : null; }
  }
  Object.assign(Sim, { ROOM, ANIMAL, SEG, DISH, GOOD, ING, DAY });
  Ryokan.Sim = Sim;
})();
