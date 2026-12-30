'use strict';
// เกมเล่นแนวนอนอย่างเดียว: จอสัมผัสที่ตั้งอยู่แสดงหน้าให้หมุนและหยุดเกมไว้ คอมที่ย่อหน้าต่างแคบไม่โดนบัง
(function () {
  const UPRIGHT = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
  const TOUCH = window.matchMedia('(pointer: coarse)');
  const box = document.getElementById('rotate'), button = document.getElementById('rotate-lock');
  const so = window.screen.orientation;
  const canLock = !!(so && so.lock);

  const orient = Ryokan.orient = {
    turned: false,          // กำลังบังเกมอยู่
    get upright() { return UPRIGHT.matches; },
    canLock,
    onChange: null,
    // ล็อกแนวนอน ต้องเรียกจากการกดของผู้เล่น ไม่มีใครต้องรอผล ล็อกไม่ได้ก็ยังมีหน้าให้หมุน
    async lock() {
      if (!canLock || !TOUCH.matches) return false;
      try { await so.lock('landscape'); return true; } catch { /* เบราว์เซอร์ส่วนใหญ่ต้องเต็มจอก่อน */ }
      const root = document.documentElement;
      if (document.fullscreenElement || !root.requestFullscreen) return false;
      try { await root.requestFullscreen({ navigationUI: 'hide' }); } catch { return false; }
      try { await so.lock('landscape'); return true; } catch {
        document.exitFullscreen().catch(() => {}); // เต็มจอไปก็ล็อกไม่ได้ คืนจอเดิม
        return false;
      }
    },
  };

  let focus = null;
  function update() {
    const on = UPRIGHT.matches;
    if (on === orient.turned) return;
    orient.turned = on;
    if (on) focus = document.activeElement;
    box.hidden = !on;
    // ปุ่มและคีย์บอร์ดของเกมใช้ไม่ได้ระหว่างบัง หน้าเริ่มเกมปิดแถบของเกมไว้เองอยู่แล้ว
    const { ui } = Ryokan;
    for (const el of document.body.children) if (el !== box && el.tagName !== 'SCRIPT') el.inert = on || !!(ui && ui.titled && ui.SHADED.includes(el.id));
    if (on) box.focus(); else if (focus && focus.isConnected) focus.focus({ preventScroll: true });
    if (orient.onChange) orient.onChange(on);
  }
  button.hidden = !canLock;
  button.addEventListener('click', () => { orient.lock(); });
  UPRIGHT.addEventListener('change', update);
  window.addEventListener('resize', update);
  update();
})();
