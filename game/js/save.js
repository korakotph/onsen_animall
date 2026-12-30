'use strict';
// เซฟใน localStorage: ไฟล์หลักหนึ่งชุดและสำรองหนึ่งชุด ใช้ไม่ได้เกมต้องไม่ล้ม
(function () {
  const { storageKey: KEY, backupKey: BACKUP } = Ryokan.data.economy.save;
  let mainGood = false; // คัดลอกไปเป็นสำรองเฉพาะเซฟที่รู้ว่าเปิดได้

  // ตรวจไฟล์จากภายนอกให้เข้มกว่าเซฟในเครื่อง: ข้อความต้องไม่มีอักขระ HTML และเล่นต่อได้จริงหนึ่งวัน
  const MAX_FILE = 5e6;
  const plain = (x) => typeof x === 'string' ? !/[<>&"]/.test(x) : !x || typeof x !== 'object' || Object.entries(x).every(([k, v]) => k !== '__proto__' && plain(k) && plain(v));
  function open(text) {
    const need = (ok, why) => { if (!ok) throw new Error('ไฟล์เซฟใช้ไม่ได้: ' + why); };
    need(text.length <= MAX_FILE, 'ใหญ่เกินไป');
    const raw = JSON.parse(text);
    need(plain(raw), 'มีอักขระต้องห้าม');
    const sim = Ryokan.Sim.load(raw), { economy: E, animals } = Ryokan.data, has = (list, id) => list.some((x) => x.id === id);
    need(Number.isInteger(sim.minutes) && sim.minutes >= 0 && sim.loan >= 0, 'ตัวเลขผิด');
    need(sim.history.every((h) => [h.day, h.profit, h.cash, h.rep, h.guests].every(Number.isFinite) && h.income && h.expense), 'บัญชี');
    need(sim.reviews.every((r) => Number.isInteger(r.stars) && r.stars >= 1 && r.stars <= 5 && has(animals.animals, r.species) && has(E.segments, r.seg)), 'รีวิว');
    const trial = Ryokan.Sim.load(raw), end = trial.minutes + 1440;
    while (trial.minutes < end) trial.update(1 / 60);
    need(Number.isFinite(trial.cash) && Number.isFinite(trial.rep), 'เล่นต่อไม่ได้');
    Ryokan.Sim.load(trial.save());
    return sim;
  }

  Ryokan.storage = {
    open, MAX_FILE,
    // คืนข้อความเมื่อบันทึกไม่ได้ หรือ null
    write(sim) {
      try {
        const old = localStorage.getItem(KEY);
        if (old && mainGood) localStorage.setItem(BACKUP, old);
        localStorage.setItem(KEY, JSON.stringify(sim.save()));
        mainGood = true;
        return null;
      } catch (err) {
        console.warn('บันทึกไม่ได้', err);
        return 'บันทึกเกมไม่ได้ พื้นที่เก็บของเบราว์เซอร์เต็มหรือถูกปิดไว้';
      }
    },
    // คืน { sim, note } โดย sim เป็น null เมื่อไม่มีเซฟที่เปิดได้
    read() {
      let broken = false;
      for (const key of [KEY, BACKUP]) {
        let raw = null;
        try { raw = localStorage.getItem(key); } catch { return { sim: null, note: 'เบราว์เซอร์นี้ปิดการบันทึก ความคืบหน้าจะหายเมื่อปิดหน้า' }; }
        if (!raw) continue;
        try {
          const sim = Ryokan.Sim.load(JSON.parse(raw));
          mainGood = key === KEY;
          return { sim, note: broken ? 'เซฟล่าสุดเสีย เปิดจากเซฟสำรองแทน' : null };
        } catch (err) {
          console.warn(key, err);
          broken = true;
          if (key === KEY) try { localStorage.setItem(KEY + '.broken', raw); } catch { /* เก็บไว้กู้ไม่ได้ก็เล่นต่อได้ */ }
        }
      }
      return { sim: null, note: broken ? 'เปิดเซฟเดิมไม่ได้ ต้องเริ่มเกมใหม่' : null };
    },
  };
})();
