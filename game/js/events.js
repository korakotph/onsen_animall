'use strict';
// เหตุการณ์สุ่ม เทศกาล และเป้าหมายชื่อเสียง (ไม่ยุ่งกับ DOM) กติกาอยู่ใน spec/events-th.md ตัวเลขอยู่ใน spec/data/events.json
// sim.js เรียก: tick ทุกนาที, close และ roll ตอนขึ้นวันใหม่, plan หลังวางแผนแขก, mult/boost ในสูตร, arrived/noRoom/left ตามวงจรแขก, goals เมื่อชื่อเสียงเปลี่ยน
// หน้าจอใช้: view, answer, nextGoal, history, isGuest ข้อความแจ้งเตือนออกทาง sim.onEvent ตามเดิม
(function () {
  const { events: V, economy: E, rooms: RD, menus: MN } = Ryokan.data;
  const S = V.schedule, Q = V.reputationRules, HOURS = E.time.hours, DAY = 1440;
  const EVENT = Object.fromEntries(V.events.map((e) => [e.id, e])), ROOM = Object.fromEntries(RD.rooms.map((r) => [r.id, r]));
  const RESULTS = ['good', 'bad', 'ok', 'full']; // full = ห้องเต็ม แขกไม่ได้มา

  const clock = (t) => { const [h, m] = t.split(':'); return h * 60 + +m; };
  const yen = (x) => `${x < 0 ? '−' : '+'}¥${Math.abs(x).toLocaleString('en-US')}`;
  const seasonOf = (day) => E.seasons[Math.floor((day - 1) / E.time.daysPerSeason) % E.seasons.length].id;
  const tierAt = (v) => E.reputation.tiers.find((t) => t.min === v);
  const upsetting = (e) => e.kind === 'trouble' || e.modifiers.ingredientCost > 1;

  class Events {
    constructor(sim) {
      this.sim = sim;
      this.on = true;                // ปิดแล้วเกมคิดเหมือนไม่มีระบบนี้
      this.seed = sim.seed ^ 0x5EED; // แยกจากตัวสุ่มหลัก
      this.cur = null;               // เหตุการณ์ที่รออยู่หรือกำลังเกิด ดู roll()
      this.last = {};                // id -> วันที่จบล่าสุด
      this.recent = [];
      this.quietFrom = 1;            // วันแรกของช่วงว่าง
      this.claimed = [];             // เป้าหมายชื่อเสียงที่รับรางวัลแล้ว
      this.log = [];                 // จบแล้ว ล่าสุดก่อน
    }
    rng() { // mulberry32 เหมือน sim.js
      let t = this.seed = (this.seed + 0x6D2B79F5) | 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    any(list) { return list[Math.floor(this.rng() * list.length)]; }
    between([a, b]) { return Math.floor((a + this.rng() * (b - a)) * 60); }

    // ---------- จังหวะการเกิด ----------
    get event() { return this.cur && EVENT[this.cur.id]; }
    // มีผลอยู่ตอนนี้: ประกาศแล้วและอยู่ในช่วงวัน
    get active() { const c = this.cur, d = this.sim.day; return this.on && c && c.told && d >= c.start && d <= c.end ? EVENT[c.id] : null; }
    fits(e, day) {
      const { sim } = this, a = day + e.leadDays, last = this.last[e.id];
      return a >= e.minDay && sim.rep >= e.minReputation && e.requires.every((r) => sim.has(r)) && !this.recent.includes(e.id)
        && (last === undefined || a - last > e.cooldownDays)
        && (!e.seasons.length || Array.from({ length: e.durationDays }, (_, i) => seasonOf(a + i)).every((s) => e.seasons.includes(s)));
    }
    roll() { // ขึ้นวันใหม่
      const { day } = this.sim, quiet = day - this.quietFrom;
      if (!this.on || this.cur || day < S.firstDay || quiet < S.minQuietDays) return;
      if (quiet < S.guaranteeAfterQuietDays && this.rng() >= S.chancePerDay) return;
      const pool = V.events.filter((e) => this.fits(e, day));
      if (!pool.length) return;
      let x = this.rng() * pool.reduce((n, e) => n + e.weight, 0);
      this.begin(pool.find((e) => (x -= e.weight) < 0) || pool[pool.length - 1], day);
    }
    begin(e, day) {
      const start = day + e.leadDays;
      // guests = id แขกของเหตุการณ์ที่ยังไม่จ่ายเงินออก, sum/n = คะแนนสะสม, off = ยกเลิกผลแล้ว
      this.cur = { id: e.id, day, start, end: start + e.durationDays - 1, told: false, off: false, staff: 0, answer: null, result: null, guests: [], sum: 0, n: 0 };
      this.recent = [...this.recent, e.id].slice(-S.noRepeatLast);
    }
    finish() {
      const { id, start, end, staff, answer, result } = this.cur;
      this.last[id] = end;
      this.quietFrom = end + 1;
      this.log = [{ id, start, staff, answer, result: result || 'ok' }, ...this.log].slice(0, S.keepLog);
      this.cur = null;
    }
    tick() { // ทุกนาที
      const { sim, cur: c, event: e } = this;
      if (!this.on || !c) return;
      const m = sim.minutes % DAY, today = sim.day === c.start;
      if (m === S.announceHour * 60) {
        if (!c.told) this.announce(c, e);
        else if (today) sim.say(`วันนี้: ${e.nameTh}`, upsetting(e) ? 'bad' : 'good');
      }
      if (!today || !c.told) return;
      if (e.judge && e.judge.at.includes(':') && m === clock(e.judge.at)) this.judge(e.judge.metric === 'lowestCleanliness' ? Math.min(...sim.building.pieces().filter((p) => p.type !== 'stairs').map((p) => p.clean)) : this.score());
      if (e.choices && !c.answer && m >= clock(e.choices.answerBy)) this.answer(e.choices.default);
    }
    announce(c, e) {
      const { sim } = this;
      if (e.kind === 'staff' && e.announceTh.includes('{name}')) { // เกี่ยวกับพนักงานหนึ่งตัวที่มาทำงานวันนี้
        const team = sim.staff.filter((s) => !s.temp && !sim.away(s));
        if (!team.length) { this.cur = null; return; }
        c.staff = this.any(team).id;
      }
      c.told = true;
      sim.say(this.text(c), e.choices ? 'ask' : upsetting(e) ? 'bad' : 'good');
    }
    close(ended) { // ปิดบัญชีของวันที่ ended ก่อนรวมยอด
      const c = this.cur, e = this.event;
      if (!this.on) { this.cur = null; this.quietFrom = this.sim.day; return; }
      if (!c || ended < c.end) return;
      if (e.judge && e.judge.at === 'end') this.judge(this.score());
      if (!c.guests.length) this.finish(); // แขกที่ค้างคืนยังไม่ได้จ่ายเงิน รอผลก่อน
    }

    // ---------- ผลระหว่างเกิด ----------
    mult(key) { const e = this.active; return e && !this.cur.off && e.modifiers[key] || 1; }
    boost(room) { const e = this.active; return e && !this.cur.off && e.boostActivity && e.boostActivity.rooms.includes(room) ? e.boostActivity.multiplier : 1; }
    // แขกที่มาเพิ่มวันนี้ รูปแบบเดียวกับ sim.plan
    plan() {
      const e = this.active;
      if (!e) return [];
      const out = [], extra = e.modifiers.extraDayGuests, g = this.sim.day === this.cur.start && e.guest;
      if (extra) out.push({ t: this.between(e.arrivalHours || HOURS.dayArrival), seg: E.segments.find((s) => s.stay === 'day').id, size: extra, nights: 0 });
      if (g) out.push({ t: this.between(g.nights ? HOURS.overnightArrival : HOURS.dayArrival), seg: g.segment, size: g.size[0] + Math.floor(this.rng() * (g.size[1] - g.size[0] + 1)), nights: g.nights, event: e.id });
      return out;
    }

    // ---------- แขก ----------
    arrived(guests) { this.cur.guests = guests.map((g) => g.id); }
    noRoom() {
      this.cur.result = 'full';
      this.sim.say(`${this.event.nameTh}: ห้องพักเต็ม แขกไม่ได้เข้าพัก`, 'bad');
    }
    left(g, { score }, early) { // แขกทุกตัวที่จ่ายเงินออก
      const c = this.cur, e = this.event;
      if (!this.on || !c || !e.judge) return;
      const own = c.guests.includes(g.id);
      if (e.judge.at === 'checkout' ? !own : !this.active || e.judge.metric !== 'dayAverageSatisfaction') return;
      const x = early ? 0 : e.judge.metric === 'guestFoodScore' ? this.tasted(g) : score;
      if (x !== undefined) { c.sum += x; c.n++; }
      if (!own) return;
      c.guests = c.guests.filter((id) => id !== g.id);
      if (c.guests.length) return;
      this.judge(this.score());
      if (this.sim.day > c.end) this.finish();
    }
    // คะแนนมื้อที่ได้กินจริง ไม่ได้กินเลย = คะแนนของมื้อที่พลาด
    tasted(g) {
      const miss = E.satisfaction.missingNeedScore, ate = g.score.food.filter((x) => x !== miss);
      return ate.length ? ate.reduce((a, b) => a + b) / ate.length : miss;
    }
    // หน้าจอทำเครื่องหมายแขกตัวนี้ได้หรือไม่ นักวิจารณ์เปิดเผยตัวหลังจ่ายเงินแล้ว
    isGuest(g) { return !!g.event && (!EVENT[g.event].guest.hidden || g.st === 'leave'); }

    // ---------- ผลตัดสิน เงิน และชื่อเสียง ----------
    score() { const { sum, n } = this.cur; return n ? sum / n : null; }
    judge(x) { // null = ไม่มีข้อมูล ถือว่าผ่านธรรมดา
      const { good, bad } = this.event.outcomes;
      const r = this.cur.result = x === null ? 'ok' : x >= good.min ? 'good' : x < bad.below ? 'bad' : 'ok';
      if (r === 'ok') { this.sim.say(`${this.event.nameTh}ผ่านไปเรียบร้อย`); return; }
      const o = r === 'good' ? good : bad;
      this.sim.say([o.textTh, ...this.apply(o)].join(' · '), r);
    }
    apply({ cash = 0, reputation: d = 0 }) { // คืนข้อความผลที่เกิดจริง
      const { sim } = this, out = [];
      if (cash > 0) sim.earn('event', cash); else sim.spend('event', -cash);
      if (cash) out.push(`เงิน ${yen(cash)}`);
      if (d > 0 && Q.gainDiminishes) d *= 1 - sim.rep / 100;
      if (d < 0 && Q.lossSharesReviewDailyCap) { d = -Math.min(-d, E.reviews.maxDailyLoss - sim.repLost); sim.repLost -= d; }
      if (d) { sim.setRep(sim.rep + d); out.push(`ชื่อเสียง ${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`); }
      return out;
    }

    // ---------- ทางเลือก ----------
    get asking() { const c = this.cur, e = this.active; return !!e && !!e.choices && !c.answer && this.sim.day === c.start; }
    helpers() { // คนที่ไปช่วยได้ เลือกคนที่ไปแล้วห้องยังเปิดก่อน
      const { sim } = this, free = sim.staff.filter((s) => !s.temp && s.room && sim.onDuty(s)), spare = free.filter((s) => !sim.needed(s));
      return spare.length ? spare : free;
    }
    choiceError(o) {
      const { sim } = this, B = MN.blockedReasonsTh;
      if (o.cash < 0 && sim.cash < 0) return B.negativeCash;
      if (o.cash < 0 && sim.cash + o.cash < 0) return B.notEnoughCash.replace('{missing}', Math.ceil(-o.cash - sim.cash).toLocaleString('en-US'));
      return o.staffAwayMinutes && !this.helpers().length ? 'ตอนนี้ไม่มีพนักงานว่าง' : null;
    }
    answer(id) { // คืนเหตุผลถ้าเลือกไม่ได้ หรือ null
      const { sim, cur: c, event: e } = this, o = this.asking && e.choices.options.find((x) => x.id === id);
      if (!o) return 'หมดเวลาเลือกแล้ว';
      const error = this.choiceError(o);
      if (error) return error;
      c.answer = o.id;
      if (o.removesModifiers) c.off = true;
      if (o.staffAwayMinutes) {
        const s = this.any(this.helpers());
        c.staff = s.id;
        s.errand = sim.minutes + o.staffAwayMinutes;
        s.task = null;
      }
      const star = o.staffMood && sim.staff.find((s) => s.id === c.staff);
      if (star) star.mood = Math.min(100, star.mood + o.staffMood);
      const lost = o.reputation < 0;
      sim.crews = null;
      sim.say([`${e.nameTh}: ${o.labelTh}`, ...this.apply(o)].join(' · '), lost ? 'bad' : 'good');
      return null;
    }

    // ---------- เป้าหมายชื่อเสียง ----------
    goals() {
      if (!this.on) return;
      for (const g of V.goals) {
        if (this.sim.maxRep < g.reputation || this.claimed.includes(g.reputation)) continue;
        this.claimed.push(g.reputation);
        this.sim.earn('event', g.rewardCash);
        this.sim.say(`ชื่อเสียงถึง ${g.reputation} รับรางวัล ¥${g.rewardCash.toLocaleString('en-US')}`, 'good', tierAt(g.reputation) ? null : undefined); // ขึ้นขั้นมีเสียงแล้ว
      }
    }

    // ---------- ข้อมูลสำหรับหน้าจอ ----------
    nameOf(id) { const s = this.sim.staff.find((x) => x.id === id); return s ? s.name : 'พนักงาน'; }
    text(c) { return EVENT[c.id].announceTh.replace('{name}', this.nameOf(c.staff)); }
    // เหตุการณ์บนจอ หรือ null: phase = soon (รอเริ่ม) | now | waiting (รอแขกจ่ายเงินออก)
    view() {
      const { sim, cur: c, event: e } = this;
      if (!this.on || !c || !c.told) return null;
      const { day } = sim, phase = day < c.start ? 'soon' : day > c.end ? 'waiting' : 'now';
      const pct = (m) => `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`;
      const effects = c.off ? [] : [
        ...Object.entries(e.modifiers).map(([k, v]) => `${V.modifiersTh[k]} ${k === 'extraDayGuests' ? '+' + v : pct(v)}`),
        ...(e.boostActivity ? [`โอกาสใช้${e.boostActivity.rooms.map((r) => ROOM[r].nameTh).join('และ')} ${pct(e.boostActivity.multiplier)}`] : []),
      ];
      const picked = c.answer && e.choices.options.find((o) => o.id === c.answer);
      return {
        id: e.id, kind: e.kind, nameTh: e.nameTh, text: this.text(c), phase, effects,
        startsIn: Math.max(0, c.start - day), daysLeft: Math.max(0, c.end - day + 1),
        when: phase === 'soon' ? (c.start - day === 1 ? 'เริ่มพรุ่งนี้' : `เริ่มในอีก ${c.start - day} วัน`) : phase === 'waiting' ? 'รอแขกจ่ายเงินออก' : c.end === day ? 'วันนี้วันสุดท้าย' : `เหลือ ${c.end - day + 1} วัน`,
        answerBy: this.asking ? e.choices.answerBy : null,
        options: this.asking ? e.choices.options.map((o) => ({ id: o.id, labelTh: o.labelTh, note: this.noteOf(o), error: this.choiceError(o), default: o.id === e.choices.default })) : [],
        answerTh: picked ? picked.labelTh : null, result: c.result,
      };
    }
    noteOf(o) {
      return [o.cash && `เงิน ${yen(o.cash)}`, o.reputation && `ชื่อเสียง ${o.reputation > 0 ? '+' : '−'}${Math.abs(o.reputation)}`, o.removesModifiers && 'กลับมาปกติทันที',
        o.staffAwayMinutes && `พนักงานหนึ่งตัวไม่อยู่ ${o.staffAwayMinutes / 60} ชั่วโมง`, o.staffMood && `อารมณ์พนักงาน +${o.staffMood}`].filter(Boolean).join(' · ') || 'ไม่มีผลเพิ่ม';
    }
    // เป้าหมายถัดไป หรือ null เมื่อครบแล้ว
    nextGoal() {
      const g = this.on && V.goals.find((x) => !this.claimed.includes(x.reputation));
      if (!g) return null;
      const left = Math.max(1, Math.ceil(g.reputation - this.sim.rep)), tier = tierAt(g.reputation);
      return { reputation: g.reputation, rewardCash: g.rewardCash, left, text: `อีก ${left} คะแนนถึง${tier ? 'ระดับ' + tier.nameTh : `ชื่อเสียง ${g.reputation}`}` };
    }
    history() {
      return this.log.map((x) => {
        const e = EVENT[x.id], o = e.choices && e.choices.options.find((y) => y.id === x.answer);
        return { day: x.start, nameTh: e.nameTh, tone: x.result === 'good' ? 'good' : x.result === 'ok' ? '' : 'bad',
          text: x.result === 'full' ? 'ห้องเต็ม แขกไม่ได้เข้าพัก' : x.result !== 'ok' ? e.outcomes[x.result].textTh : o ? o.labelTh : 'ผ่านไปเรียบร้อย' };
      });
    }

    // ---------- เซฟ ----------
    save() { const { sim, ...rest } = this; return rest; }
    // เซฟรุ่นก่อนมีระบบนี้: นับวันว่างจากวันที่โหลด เป้าหมายที่เคยถึงแล้วไม่จ่ายย้อนหลัง
    static upgrade(d) {
      return { on: true, seed: d.seed ^ 0x5EED, cur: null, last: {}, recent: [], quietFrom: Math.floor(d.minutes / DAY) + 1, claimed: V.goals.map((g) => g.reputation).filter((r) => d.maxRep >= r), log: [] };
    }
    // เรียกหลังโหลดแขกและพนักงานแล้ว เหตุการณ์ที่ไม่มีในข้อมูลแล้วถูกตัดทิ้ง
    restore(d, fail) {
      const need = (ok) => { if (!ok) fail('events'); }, int = Number.isInteger, { sim } = this;
      need(d && typeof d === 'object' && typeof d.on === 'boolean' && int(d.seed) && int(d.quietFrom) && d.last && typeof d.last === 'object' && [d.recent, d.claimed, d.log].every(Array.isArray));
      Object.assign(this, { on: d.on, seed: d.seed, quietFrom: d.quietFrom });
      this.last = Object.fromEntries(Object.entries(d.last).filter(([id]) => EVENT[id]));
      need(Object.values(this.last).every(int));
      this.recent = d.recent.filter((id) => EVENT[id]);
      this.claimed = V.goals.map((g) => g.reputation).filter((r) => d.claimed.includes(r));
      const answered = (x) => x.answer === null || !!EVENT[x.id].choices && EVENT[x.id].choices.options.some((o) => o.id === x.answer);
      this.log = d.log.filter((x) => x && EVENT[x.id]).slice(0, S.keepLog);
      need(this.log.every((x) => int(x.start) && int(x.staff) && answered(x) && RESULTS.includes(x.result) && (EVENT[x.id].outcomes || !['good', 'bad'].includes(x.result))));
      const c = d.cur, e = c && EVENT[c.id];
      for (const x of sim.guests) if (x.event && !(EVENT[x.event] && EVENT[x.event].guest)) delete x.event;
      for (const x of sim.plan) if (x.event && !(e && e.guest && x.event === e.id)) delete x.event;
      if (e) {
        need([c.day, c.start, c.end, c.staff, c.n].every(int) && c.start === c.day + e.leadDays && c.end === c.start + e.durationDays - 1 && Number.isFinite(c.sum) && c.n >= 0
          && typeof c.told === 'boolean' && typeof c.off === 'boolean' && answered(c) && (c.result === null || RESULTS.includes(c.result)) && Array.isArray(c.guests));
        this.cur = { ...c, guests: c.guests.filter((id) => sim.guests.some((g) => g.id === id && g.event === c.id)) };
      }
    }
  }
  Ryokan.Events = Events;
})();
