// เปิดเกมใน Chrome แบบ headless ผ่าน CDP (ไม่ต้องติดตั้งแพ็กเกจ, Node 22+)
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export async function launch(url, shots) {
  if (shots) mkdirSync(shots, { recursive: true });
  const exe = [process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && existsSync(p));
  if (!exe) throw new Error('ไม่พบ Chrome หรือ Edge ให้ตั้งตัวแปร CHROME เป็นที่อยู่ไฟล์');
  const profile = mkdtempSync(join(tmpdir(), 'ryokan-'));
  const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', `--user-data-dir=${profile}`, 'about:blank']);
  const close = async () => {
    const gone = new Promise((r) => chrome.once('exit', r));
    chrome.kill();
    await Promise.race([gone, sleep(3000)]);
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* โฟลเดอร์ชั่วคราว ลบไม่ได้ก็ไม่เป็นไร */ }
  };
  try {
    const port = await new Promise((res, rej) => {
      let log = '';
      chrome.stderr.on('data', (d) => { const m = (log += d).match(/127\.0\.0\.1:(\d+)/); if (m) res(m[1]); });
      chrome.on('exit', () => rej(new Error('Chrome ปิดตัว: ' + log)));
    });
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r));
    let id = 0;
    const wait = new Map(), errors = [];
    ws.addEventListener('message', (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { wait.get(d.id)(d); wait.delete(d.id); }
      if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || JSON.stringify(d.params.exceptionDetails));
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.description || a.value).join(' '));
      // ภาพหน้าเริ่มเกมยังไม่มีได้ เบราว์เซอร์บันทึกคำขอที่ล้มเหลวเอง
      if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/assets\/ui\/title\//.test(d.params.entry.url)) errors.push(d.params.entry.text);
    });
    const cdp = (method, params = {}) => new Promise((res, rej) => {
      wait.set(++id, (d) => d.error ? rej(new Error(method + ': ' + d.error.message)) : res(d.result));
      ws.send(JSON.stringify({ id, method, params }));
    });
    const ev = async (expression) => {
      const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description + '\n  ใน ' + expression.slice(0, 200));
      return r.result.value;
    };
    for (const d of ['Page', 'Runtime', 'Log']) await cdp(d + '.enable');
    // ทุกครั้งที่เปิดหน้าเริ่มจากไม่มีเซฟ เว้นแต่ตั้ง window.name = 'keep' ไว้ก่อน (เกมบันทึกเองตอนออกจากหน้า)
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "if (window.name !== 'keep' && location.href !== 'about:blank') localStorage.clear();" });

    const mouse = (type, x, y, o = {}) => cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...o });
    const move = (x, y) => mouse('mouseMoved', x, y, { button: 'none' });
    const click = async (x, y) => { await move(x, y); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
    const touch = (type, pts) => cdp('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
    const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await touch('touchEnd', []); await sleep(60); };
    const key = async (k, code = k) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: k, code, ...(k === 'Enter' ? { text: '\r', windowsVirtualKeyCode: 13 } : {}) }); };
    const ready = async () => {
      for (let i = 0; i < 100; i++) { await sleep(100); if (await ev('!!(window.Ryokan && Ryokan.game && Ryokan.game.ready)')) return; }
      throw new Error('เกมไม่พร้อมใน 10 วินาที: ' + await ev('document.body.innerText'));
    };
    // ผ่านหน้าเริ่มเกม: เล่นต่อถ้ามีเซฟ ไม่อย่างนั้นเริ่มเกมใหม่
    const start = () => ev("Ryokan.ui.act(Ryokan.ui.saved ? 'title-continue' : 'title-new')");
    // guide: true = ปล่อยหน้าสอนเล่นของเกมใหม่เปิดค้างไว้  'title' = ค้างที่หน้าเริ่มเกม
    const open = async (w, h, mobile, guide = false) => {
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
      await cdp('Page.navigate', { url });
      await ready();
      if (guide === 'title') return;
      await start();
      if (!guide) await ev('Ryokan.ui.endGuide()');
    };
    // เปิดหน้าเดิมใหม่โดยเก็บเซฟไว้ (before: คำสั่งที่รันหลังเกมบันทึกตอนออก ก่อนเกมโหลด)
    const reload = async (before = '', title = false) => {
      await ev("window.name='keep';Ryokan.game.ready=false");
      const hook = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: before });
      await cdp('Page.reload');
      await ready();
      await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: hook.identifier });
      await ev("window.name=''");
      if (!title) await start();
    };
    const shot = async (name) => { if (shots) writeFileSync(join(shots, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64')); };
    return { cdp, ev, errors, mouse, move, click, touch, tap, key, open, reload, shot, close, sleep };
  } catch (err) { await close(); throw err; }
}
