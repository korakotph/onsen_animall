'use strict';
// เซฟใน localStorage: ไฟล์หลักหนึ่งชุดและสำรองหนึ่งชุด ใช้ไม่ได้เกมต้องไม่ล้ม
(function () {
  const { storageKey: KEY, backupKey: BACKUP } = Ryokan.data.economy.save;
  let mainGood = false; // คัดลอกไปเป็นสำรองเฉพาะเซฟที่รู้ว่าเปิดได้

  Ryokan.storage = {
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
      return { sim: null, note: broken ? 'เปิดเซฟเดิมไม่ได้ เริ่มเกมใหม่ให้แล้ว' : null };
    },
  };
})();
