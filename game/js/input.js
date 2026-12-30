'use strict';
// เมาส์และสัมผัสผ่าน Pointer Events: ลาก = เลื่อน, ล้อ/จีบ = ซูม, แตะ = onTap
Ryokan.bindInput = function (canvas, camera, { onTap, onHover }) {
  const TAP_SLOP = { mouse: 5, touch: 12, pen: 8 };
  const pointers = new Map();
  let start = null;      // จุดกดแรก ใช้แยกแตะกับลาก
  let dragged = false;

  const pinch = () => {
    const [a, b] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button === 2) return;
    if (pointers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      start = { x: e.clientX, y: e.clientY };
      dragged = e.button !== 0; // ปุ่มกลางใช้ลากอย่างเดียว
    } else dragged = true;
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') onHover(e.clientX, e.clientY);
      return;
    }
    if (pointers.size === 2) {
      const before = pinch();
      p.x = e.clientX; p.y = e.clientY;
      const after = pinch();
      camera.pan(after.x - before.x, after.y - before.y);
      camera.zoomAt(after.x, after.y, after.d / before.d);
      return;
    }
    if (!dragged) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < (TAP_SLOP[e.pointerType] || 8)) return;
      dragged = true;
      canvas.classList.add('dragging');
    }
    camera.pan(e.clientX - p.x, e.clientY - p.y);
    p.x = e.clientX; p.y = e.clientY;
  });

  const end = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) return;
    canvas.classList.remove('dragging');
    if (e.type === 'pointerup' && !dragged) onTap(e.clientX, e.clientY, e.pointerType);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pointers.size) onHover(null); });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    const delta = Math.max(-240, Math.min(240, e.deltaY * unit));
    camera.zoomAt(e.clientX, e.clientY, Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });
};
