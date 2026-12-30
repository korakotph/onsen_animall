// ทดสอบเกมจริงในเบราว์เซอร์
// node tests/smoke.mjs [url] [โฟลเดอร์เก็บภาพหน้าจอ] [--only=desktop|systems|walk|tall|mobile|audio|files|sheet|title|float|events|eventcard|art|rotate|entrance|backdrop]
// ไม่ใส่ url = เปิด index.html ตรง ๆ   แต่ละส่วนไม่ขึ้นต่อกัน รันพร้อมกันคนละโปรเซสได้
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './chrome.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
if (only && !['desktop', 'systems', 'walk', 'tall', 'mobile', 'audio', 'files', 'sheet', 'title', 'float', 'events', 'eventcard', 'art', 'rotate', 'entrance', 'backdrop'].includes(only)) throw new Error('ไม่รู้จักส่วน ' + only);
const part = (name) => !only || only === name;

let failed = 0;
const check = (name, ok, info = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info !== '' ? '  ' + JSON.stringify(info) : ''}`); };

const t = await launch(args[0] || new URL('../index.html', import.meta.url).href, args[1]);
const { ev, click, tap, touch, mouse, move, key, open, reload, shot, sleep, errors } = t;

const G = 'Ryokan.game', S = 'Ryokan.game.sim';
const cam = () => ev(`({x:${G}.camera.x,y:${G}.camera.y,z:${G}.camera.zoom})`);
// กลางชิ้นที่ขอบซ้ายอยู่บล็อก c กว้าง span บล็อก (ห้อง 2, บันได 1) เป็นพิกัดจอ
const cell = (c, r, span = 2) => ev(`(()=>{const k=${G}.camera,C=Ryokan.config;return [((${c}+${span}/2)*C.BLOCK_W-k.x)*k.zoom+k.w/2,(-(${r}+.5)*C.CELL_H-k.y)*k.zoom+k.h/2]})()`);
const sel = (act, id, value) => `[data-act="${act}"]${id === undefined ? '' : `[data-id="${id}"]`}${value === undefined ? '' : `[data-value="${value}"]`}`;
const at = (s) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)throw new Error('ไม่พบ '+${JSON.stringify(s)});e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
const press = async (...a) => { await click(...await at(sel(...a))); };
const touchBtn = async (...a) => { await tap(...await at(sel(...a))); };
// มือถือเล่นแนวนอนอย่างเดียว ขนาดแนวตั้งจึงเปิดเป็นหน้าต่างแคบบนคอม
const openFit = (w, h, phone, guide) => open(w, h, phone && w > h, guide);
const get = (c, r) => ev(`${G}.building.get(${c},${r})||null`);
const row = (r) => ev(`${G}.building.groups().filter(g=>g.r===${r}).map(g=>g.type+':'+g.size)`);
const toast = () => ev("document.getElementById('toast').textContent");
const body = () => ev("document.querySelector('#panel .body').innerText");
const rich = `${S}.cash=1e6;0`;
// วางตรง ๆ โดยไม่คิดเงิน ใช้เตรียมฉาก
const put = (list) => `(()=>{const s=${S};let e=0;for(const [c,r,t] of ${JSON.stringify(list)})if(s.building.place(c,r,t,s.fresh(0)))e++;s.changed();return e})()`;

try {
  if (part('desktop')) {
    console.log('\n== คอม 1280×720: ภาพ เวลา ก่อสร้าง ==');
    try { execFileSync(process.execPath, [fileURLToPath(new URL('../tools/build-data.mjs', import.meta.url)), '--check']); check('js/data.js ตรงกับสเปก', true); } catch (e) { check('js/data.js ตรงกับสเปก', false, String(e.stderr)); }
    await open(1280, 720, false);
    await shot('desktop-start');
    check('เริ่มเกม เงิน ¥20,000 ชื่อเสียง 10/100', await ev(`${S}.cash===20000&&document.getElementById('cash').textContent==='¥20,000'&&document.getElementById('reputation').textContent==='10/100'`));
    check('ผังเริ่มต้นตรง rooms.json', await ev(`(()=>{const L=Ryokan.data.rooms.starterLayout,b=${G}.building;return b.pieces().length===L.length&&L.every(s=>{const p=b.pieceAt(s.column,s.floor-1);return p&&p.type===s.room&&p.c===s.column})})()`));
    check('ภาพห้องสัดส่วนตรงช่อง บันได 192×224', await ev(`(async()=>{const im=await Ryokan.loadImages(),C=Ryokan.config;return Object.keys(C.ROOMS).every(k=>[1,2,3].every(n=>im[k+'-'+n].width/im[k+'-'+n].height===C.CELL_W*n/C.CELL_H))&&im.stairs.width===192&&im.stairs.height===224})()`));
    check('บันไดใช้ภาพเดียวทุกชั้น เต็มช่องพอดี', await ev(`(()=>{const R=Ryokan,calls=[],ctx=new Proxy({},{get:(_,k)=>(...a)=>{if(k==='drawImage')calls.push(a)},set:()=>true});const r=new R.Renderer({getContext:()=>ctx},new Proxy({},{get:(_,k)=>k==='entrance-approach'?null:k}));r.view={x0:-1e6,x1:1e6,y0:-1e6,y1:1e6};r.stairs({c:14,r:0,size:3});return JSON.stringify(calls)===JSON.stringify([0,1,2].map(i=>['stairs',14*192,-224*(i+1),192,224]))})()`));

    // ชุดภาพจากสเปก: ปิดไว้ แต่พร้อมเปิด
    check('ยังใช้ภาพใน assets', await ev(`Ryokan.config.ASSETS.useSpecImageSet===false`));
    const spec = await ev(`(async()=>{const R=Ryokan.data.rooms,on=Ryokan.setFiles({...R,imageSet:'expansion-v15'}),off=Ryokan.setFiles({...R,imageSet:'placeholder',stairs:{...R.stairs,imageSet:'placeholder'}});const im=await Ryokan.loadImages(on);return {n:Object.keys(on).length,off:Object.keys(off).length,path:on['onsen-2'],own:Object.keys(on).every(k=>im[k].src.includes('/design/'+(k==='stairs'?R.stairs.imageSet:'expansion-v15')+'/'))}})()`);
    check('โหลดห้องจาก imageSet ได้ครบ 36 ภาพและบันได', spec.n === 37 && spec.off === 0 && spec.path === '../design/expansion-v15/rooms/onsen-4b.png' && spec.own, spec);
    const seen = errors.length;
    const lost = await ev(`(async()=>{const im=await Ryokan.loadImages({'onsen-1':'../design/no-such-set/onsen-2b.png'});return im['onsen-1'].width>0})()`);
    await sleep(100);
    const noise = errors.splice(seen);
    check('ไฟล์ในชุดหายกลับไปใช้ภาพใน assets', lost && noise.every((x) => /ERR_FILE_NOT_FOUND|404/.test(x)), noise.length);

    let a = await cam();
    await move(600, 150); await mouse('mousePressed', 600, 150);
    for (let i = 1; i <= 5; i++) await mouse('mouseMoved', 600 + 20 * i, 150 + 4 * i, { buttons: 1 });
    await mouse('mouseReleased', 700, 170);
    let b = await cam();
    check('ลากเมาส์เลื่อนแผนที่ ไม่เปิดแผง', Math.abs((a.x - b.x) * a.z - 100) < 2 && b.z === a.z && await ev("document.getElementById('panel').hidden"));
    const under = () => ev(`${G}.camera.toWorld(400,300)`);
    const u0 = await under();
    await t.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 400, y: 300, deltaX: 0, deltaY: -200 });
    await sleep(100);
    const u1 = await under(); b = await cam();
    check('ล้อเมาส์ซูมที่ตำแหน่งเคอร์เซอร์', b.z > a.z && Math.hypot(u0[0] - u1[0], u0[1] - u1[1]) < 1, { from: a.z, to: b.z });

    check('มีความเร็วแค่ 0, 1, 2', await ev("[...document.querySelectorAll('#speeds button')].map(b=>b.dataset.id).join()") === '0,1,2');
    check('1 วัน = 6 นาทีจริงที่ 1×', await ev('1440/Ryokan.config.GAME_MIN_PER_SEC') === 360);
    // จับเวลาจากตอนนาทีเกมเปลี่ยนถึงตอนเปลี่ยนอีกครั้ง เพราะ minutes เป็นจำนวนเต็ม
    const pace = (n) => ev(`(async()=>{const s=${S},frame=()=>new Promise(requestAnimationFrame),turn=async(to)=>{while(s.minutes<to)await frame();return [performance.now(),s.minutes]};
      const a=await turn(s.minutes+1),b=await turn(a[1]+${n});return (b[1]-a[1])/((b[0]-a[0])/1000)})()`);
    for (const s of [0, 1, 2]) {
      await press('speed', s);
      const m0 = await ev(`${S}.minutes`);
      let v = 0;
      if (s) v = await pace(16 * s); else { await sleep(1500); v = await ev(`${S}.minutes`) - m0; }
      check(`ความเร็ว ${s}× = ${s * 4} นาทีเกมต่อวินาที`, Math.abs(v - s * 4) <= s * 0.4, +v.toFixed(2));
    }
    await key('3'); check('ปุ่ม 3 ไม่มีผล', await ev(`${G}.speed`) === 2);
    await key(' ', 'Space'); check('Space หยุดเวลา', await ev(`${G}.speed`) === 0);

    await ev(rich);
    await press('panel', 'settings'); await press('fit'); await press('panel', 'build');
    // แผงลอยทับด้านขวา เลื่อนอาคารมาอยู่ในส่วนที่ไม่ถูกบังทั้งหมด
    await ev(`(()=>{const k=${G}.camera;k.zoom=.25;k.x=0*192+610/.25;k.clamp()})()`);
    await press('tool', 'guest-room');
    await click(...await cell(7, 1));
    check('วางห้องชั้น 2 ติดบันได หักเงินตามราคา', await get(7, 1) === 'guest-room' && await ev(`${S}.cash`) === 1e6 - 7500, await toast());
    check('เงาหายหลังคลิกวาง', await ev(`${G}.ghost===null&&!${G}.pending`));
    const h0 = await cell(9, 1);
    await move(...h0); await move(h0[0] + 3, h0[1]);
    check('ขยับเมาส์แล้วเงากลับมา มีราคา', await ev(`${G}.ghost&&${G}.ghost.ok&&/^¥/.test(${G}.ghost.label)`));
    await shot('desktop-build');
    await click(...await cell(9, 1));
    check('ห้องชนิดเดียวกันรวมเป็น 4 บล็อก', (await row(1)).includes('guest-room:2'), await row(1));
    await click(...await cell(1, 2));
    check('วางชั้น 3 ที่ยังเดินไม่ถึงไม่ได้', await get(1, 2) === null, await toast());
    await click(...await cell(14, 1));
    check('วางลอยไม่ได้', await get(14, 1) === null);
    await click(...await cell(0, 0));
    check('วางทับไม่ได้', await get(0, 0) === 'reception');
    await press('tool', 'stairs');
    await click(...await cell(6, 2, 1));
    check('ต่อบันไดเป็น 3 ชั้น กว้าง 1 บล็อก', await get(6, 2) === 'stairs' && await get(5, 2) === null && await get(7, 2) === null);
    await press('tool', 'onsen');
    await click(...await cell(7, 2));
    check('วางห้องชั้น 3 ที่เชื่อมด้วยบันได', await get(7, 2) === 'onsen');

    await press('tool', 'remove');
    const tryRemove = async (c, r, span) => { await click(...await cell(c, r, span)); const s = await ev(`({ok:${G}.ghost?.ok,text:${G}.ghost?.text})`); return s; };
    let q = await tryRemove(0, 0);
    check('คลิกรื้อโถงต้อนรับแล้วยังอยู่', q.ok === false && await get(0, 0) === 'reception', q.text);
    const last = await ev(`(()=>{const s=new Ryokan.Sim(),b=s.building;s.cash=1e6;b.remove(0,1);const one=s.removeQuote(b.pieceAt(0,0)).error;b.place(11,0,'reception',s.fresh(0));const two=s.removeQuote(b.pieceAt(11,0)).error;return {one,two:two||null}})()`);
    check('โถงต้อนรับช่องสุดท้ายรื้อไม่ได้ มีสองช่องรื้อได้หนึ่ง', /โถงต้อนรับ/.test(last.one) && !last.two, last);
    q = await tryRemove(6, 2, 1);
    check('รื้อบันไดที่ห้องอื่นยังใช้ไม่ได้', q.ok === false && await get(6, 2) === 'stairs', q.text);
    q = await tryRemove(7, 2);
    check('รื้อต้องยืนยันก่อน', q.ok && await get(7, 2) === 'onsen', q.text);
    await press('tool-yes');
    check('ยืนยันแล้วรื้อ', await get(7, 2) === null);
    await key('Escape');
    check('Esc ออกจากเครื่องมือ', await ev(`${G}.tool===null`));

    await press('tool', 'move');
    const money = await ev(`${S}.cash`), paid = await ev(`${G}.building.pieceAt(9,1).paid`);
    await click(...await cell(9, 1));
    check('ยกห้องขึ้นมาย้าย', await ev(`!!${G}.moving`));
    await click(...await cell(7, 2));
    check('ย้ายห้อง คิดค่าย้าย 10%', await get(9, 1) === null && await get(7, 2) === 'guest-room' && await ev(`${S}.cash`) === money - Math.round(paid * 0.1), await toast());
    await click(...await cell(6, 1, 1));
    check('ยกบันไดที่ใช้อยู่ไม่ได้', await ev(`!${G}.moving`));
    await key('Escape');

    const deny = await ev(`(()=>{const s=new Ryokan.Sim();s.cash=100;const poor=s.quote('guest-room',15,1).error;s.cash=1e6;const def=Ryokan.data.rooms.rooms.find(r=>r.unlockReputation>s.maxRep);const locked=s.quote(def.id,15,1).error;const n=s.building.pieces().length;s.cash=100;s.build('guest-room',15,1);return {poor,locked,same:s.building.pieces().length===n&&s.cash===100}})()`);
    check('เงินไม่พอหรือห้องยังไม่ปลดล็อก สร้างไม่ได้และไม่เสียเงิน', !!deny.poor && !!deny.locked && deny.same, deny);
    const busy = await ev(`(()=>{const s=new Ryokan.Sim();s.cash=1e6;for(let i=0;i<20*15*60&&!s.guests.some(g=>g.bed);i++)s.update(1/60);const g=s.guests.find(g=>g.bed);if(!g)return null;const p=s.building.groups().find(x=>x.pieces.some(q=>q.id===(g.bed.id??g.bed)))?.pieces[0];return p?{remove:s.removeQuote(p).error,move:s.detachError(p)}:null})()`);
    check('ห้องที่มีแขกพัก รื้อหรือย้ายไม่ได้', !!busy?.remove && !!busy?.move, busy);
    check('8 บล็อก = 6+2, 10 บล็อก = 6+4', await ev(`(()=>{const b=new Ryokan.Building(),n=[];for(let c=0;c<5;c++){b.place(c*2,0,'onsen');n.push(b.groups().map(g=>g.size).join('+'))}return n.join()})()`) === '1,2,3,3+1,3+2');
    check('รื้อช่องกลางแยกกลุ่ม ถมกลับรวม 6 บล็อก บันไดคั่นไม่รวม', await ev(`(()=>{const b=new Ryokan.Building(),z=()=>b.groups().map(g=>g.size).join('+');for(const c of [0,2,4])b.place(c,0,'onsen');b.remove(2,0);const x=z();b.place(2,0,'onsen');const y=z();b.place(6,0,'stairs');b.place(7,0,'onsen');return x==='1+1'&&y==='3'&&z()==='3+1'})()`));
    check('ฐานรองรับและรื้อแบบเหลื่อม 1 บล็อก', await ev(`(()=>{const b=new Ryokan.Building();b.place(0,0,'onsen');const half=b.placeError(1,1,'onsen');b.place(2,0,'onsen');const ok=b.place(1,1,'onsen');return !!half&&ok===null&&!!b.removeError(0,0)&&!!b.removeError(2,0)&&!b.removeError(2,1)})()`));
    check('กว้าง 28 บล็อก วางเกินขอบไม่ได้', await ev(`(()=>{const b=new Ryokan.Building();return Ryokan.config.COLS===28&&!b.placeError(26,0,'onsen')&&!!b.placeError(27,0,'onsen')&&!b.placeError(27,0,'stairs')&&!!b.placeError(28,0,'stairs')})()`));
  }

  if (part('systems')) {
    console.log('\n== เมนู เงิน แขก เซฟ ==');
    await open(1280, 720, false);
    await press('speed', 0);
    const run = (hours) => ev(`(()=>{const s=${S};for(let i=0;i<${hours}*15*60;i++)s.update(1/60)})()`); // 1 ชั่วโมงเกม = 15 วินาที
    // เปิดทุกแผงทุกแท็บทั้งก่อนและหลังมีข้อมูล เก็บไอคอนที่ใช้
    const icons = new Set();
    const tour = async (name) => {
      let bad = [];
      for (const [kind, tabs] of [['build', [0]], ['staff', ['team', 'applicants']], ['food', ['menu', 'stock', 'queue', 'souvenir']], ['guests', ['staying', 'reviews', 'prices', 'ledger']], ['settings', [0]], ['system', [0]]]) {
        await press('panel', kind);
        for (const tab of tabs) {
          if (tab) await press('tab', tab);
          await sleep(80);
          const r = await ev(`(()=>{const p=document.getElementById('panel');return {text:p.innerText,hidden:p.hidden,icons:[...document.querySelectorAll('img')].map(i=>i.getAttribute('src'))}})()`);
          if (r.hidden || /undefined|NaN|\[object|null|Infinity|\{\w+\}/.test(r.text)) bad.push(kind + '/' + tab);
          r.icons.forEach((i) => icons.add(i));
          if (name) await shot(`${name}-${kind}-${tab || 0}`);
        }
        await press('close');
      }
      return bad;
    };
    let bad = await tour();
    check('เปิดครบทุกแผงและแท็บ (เริ่มเกม)', !bad.length, bad);
    await run(36);
    bad = await tour('panel');
    check('เปิดครบทุกแผงและแท็บ (วันที่ 2)', !bad.length, bad);
    const inUi = [...icons].filter((i) => i.includes('/icons/')), inWorld = await ev("Object.values(Ryokan.imageFiles()).filter(p=>p.includes('/icons/'))");
    check('ใช้ไอคอนครบ 38 ไฟล์ และโหลดได้ทุกไฟล์', new Set([...inUi, ...inWorld, ...['spring', 'summer', 'autumn', 'winter'].map((n) => `assets/ui/icons/${n}.png`)]).size === 38
      && await ev(`Promise.all(${JSON.stringify([...icons])}.map(src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth>0);i.onerror=()=>r(false);i.src=src}))).then(a=>a.every(Boolean))`), new Set([...inUi, ...inWorld]).size);

    const h = await ev(`${S}.history[0]`);
    check('ปิดบัญชีวันแรก: รายได้ − ค่าใช้จ่าย = เงินที่เปลี่ยน', !!h && h.cash - 20000 === Object.values(h.income).reduce((x, y) => x + y, 0) - Object.values(h.expense).reduce((x, y) => x + y, 0), h && { profit: h.profit, cash: h.cash });
    await run(48);
    check('แขกมาพัก จ่ายเงิน และรีวิว', await ev(`(()=>{const s=${S};return s.reviews.length>2&&s.history.some(h=>h.income.room>0)&&s.history.some(h=>h.income.food>0)&&s.history.some(h=>h.income.onsen>0)})()`), await ev(`${S}.history.map(h=>h.profit)`));
    check('ความพึงพอใจและชื่อเสียงขยับจากรีวิว', await ev(`(()=>{const s=${S};return s.satisfactionNow>0&&s.satisfactionNow<=100&&s.rep!==10&&s.rep>=0&&s.rep<=100})()`), await ev(`({sat:${S}.satisfactionNow,rep:+${S}.rep.toFixed(1)})`));

    const leave = await ev(`(()=>{const out=[];for(const seed of [1,2,3]){const s=new Ryokan.Sim(seed),off=new Set();let most=0;const end=s.minutes+14*1440;while(s.minutes<end){for(let i=0;i<900;i++)s.update(1/60);const n=s.staff.filter(x=>x.leaveDay===s.day);most=Math.max(most,n.length);n.forEach(x=>off.add(x.id))}out.push({most,off:off.size,staff:s.staff.filter(x=>!x.temp).length,day8:s.history.find(h=>h.day===8).sat})}return out})()`);
    check('ลาไม่เกินวันละ 1 จาก 5 ตัว ทุกตัวได้ลา วันที่ 8 ร้านไม่ปิด', leave.every((x) => x.most === 1 && x.off === x.staff && x.day8 > 50), leave);

    // ปุ่มในเมนูมีผลจริง
    await press('panel', 'guests'); await press('tab', 'prices'); await press('price', 'room', '0.05').catch(async () => { await click(...await at('[data-act="price"][data-id="room"]:last-child')); });
    check('ปรับราคาห้อง', await ev(`${S}.prices.room`) > 1 && await ev(`${S}.guests.every(g=>g.prices.room===1)`), await ev(`${S}.prices.room`));
    await press('panel', 'food'); await press('tab', 'menu');
    const dish = await ev(`${S}.menu[0]`);
    await press('dish', dish); if (await ev("!document.getElementById('dialog').hidden")) await press('dialog-yes');
    check('หยุดขายเมนู', !(await ev(`${S}.menu`)).includes(dish));
    await press('dish', dish);
    check('เปิดขายเมนูกลับ', (await ev(`${S}.menu`)).includes(dish), await toast());
    await ev(rich);
    check('เพิ่มออนเซ็นอีกช่อง', await ev(put([[11, 0, 'onsen']])) === 0);
    await press('panel', 'staff'); await press('tab', 'applicants');
    const who = await ev(`${S}.candidates.find(c=>!${S}.hireError(c))?.id`), team = await ev(`${S}.staff.length`);
    if (who) await press('hire', who);
    check('จ้างพนักงาน', !!who && await ev(`${S}.staff.length`) === team + 1);
    const pick = await ev(`(()=>{const s=document.querySelector('select[data-act="assign"][data-id="${who}"]');if(s.options.length<2)return false;s.value=s.options[1].value;s.dispatchEvent(new Event('change',{bubbles:true}));return !!${S}.staff.find(x=>x.id===${who}).room})()`);
    check('มอบหมายห้องให้พนักงานใหม่', pick === true, pick);
    await press('fire', who); check('ให้ออกต้องยืนยัน', await ev(`${S}.staff.length`) === team + 1); 
    await press('dialog-no');

    // ราคารายเมนู
    const texts = (s) => ev(`[...document.querySelectorAll('#panel .body ${s}')].map(e=>e.innerText)`);
    const choose = async (act, id, value) => { await ev(`(()=>{const e=document.querySelector('select[data-act="${act}"][data-id="${id}"]');e.value='${value}';e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(50); };
    const fresh = `new Ryokan.Sim(7)`;
    await press('panel', 'food'); await press('tab', 'menu');
    await press('edit', 'udon');
    await press('edit-step', '', '0.05'); await press('edit-step', '', '0.05');
    check('ตั้งราคาเมนู: ยังไม่มีผลจนกว่าจะยืนยัน', await ev(`!('udon' in ${S}.itemPrices)`) && /110%/.test(await body()));
    await shot('dish-price');
    check('เปิดช่องตั้งราคาแล้วเห็นปุ่มยืนยัน', await ev(`(()=>{const a=document.querySelector('[data-act="price-ok"]').getBoundingClientRect(),b=document.querySelector('#panel .body').getBoundingClientRect();return a.top>=b.top&&a.bottom<=b.bottom+1})()`));
    const [hx, hy] = await at(sel('edit-step', '', '0.05'));
    await mouse('mousePressed', hx, hy); await sleep(1100); await mouse('mouseReleased', hx, hy); await sleep(60);
    const held = await ev(`Ryokan.game.ui?.edit?.x ?? parseFloat(document.querySelector('.stepper b').innerText.split('·')[1])/100`);
    check('กดค้างเพิ่มราคาต่อเนื่อง หยุดที่เพดาน 130%', held >= 1.25 && held <= 1.3, held);
    await press('price-ok', 'udon');
    check('ยืนยันราคาเมนู แขกที่อยู่แล้วใช้ราคาเดิม', await ev(`${S}.itemPrices.udon`) === held && await ev(`${S}.guests.every(g=>!(g.itemPrices||{}).udon)`), await toast());
    const dishTest = await ev(`(()=>{const s=${fresh},D=Ryokan.data.economy.menu,d=D.find(x=>x.id==='udon'),n={cheap:0,dear:0};s.setDishPrice('udon',9);const cap=s.itemPrices.udon;
      const g={prices:{food:1},itemPrices:{udon:1.2},bill:{},mult:[]};s.chargeDish(g,d);
      const same=s.dishPrice(d,s.dishMult('tofu-hotpot'))===d.price;s.setDishPrice('udon',null);
      return {cap,bill:g.bill.food===Math.round(d.price*1.2),mult:g.mult[0],sold:s.today.sold.udon,same,back:!('udon' in s.itemPrices),effect:s.priceEffect(1.3,1)<s.priceEffect(1,1)&&s.priceEffect(1,1)===1}})()`);
    check('ราคาเมนูคิดเงินตามรายการ จำกัด 80–130% แพงแล้วถูกเลือกน้อยลง', dishTest.cap === 1.3 && dishTest.bill && dishTest.mult === 1.2 && dishTest.sold === 1 && dishTest.same && dishTest.back && dishTest.effect, dishTest);
    await press('edit', 'udon'); await press('price-clear', 'udon');
    check('กลับไปใช้ราคาหมวด', await ev(`!('udon' in ${S}.itemPrices)`));

    // เรียงและกรอง
    const names = () => texts('.item .line:first-child b');
    await choose('filter', 'food.menu', 'all'); await choose('sort', 'food.menu', 'margin');
    const byMargin = await ev(`(()=>{const s=${S};return Ryokan.data.economy.menu.map(d=>[d.nameTh,s.dishPrice(d)-s.dishCost(d)]).sort((a,b)=>b[1]-a[1]).map(x=>x[1])})()`);
    const shownMargin = await ev(`(()=>{const s=${S},M=Ryokan.data.economy.menu;return [...document.querySelectorAll('#panel .item .line:first-child b')].map(e=>M.find(d=>d.nameTh===e.innerText)).map(d=>s.dishPrice(d)-s.dishCost(d))})()`);
    check('เรียงเมนูตามกำไร แสดงครบทุกเมนู', JSON.stringify(byMargin) === JSON.stringify(shownMargin), shownMargin.length);
    await choose('filter', 'food.menu', 'active');
    const act0 = await names(), first = await ev(`${S}.menu.find(id=>id!=='udon')`), n0 = act0.length;
    await press('dish', first); if (await ev("!document.getElementById('dialog').hidden")) await press('dialog-yes');
    check('กรองที่เปิดขาย: ปิดเมนูแล้วแถวยังอยู่ที่เดิมให้เปิดกลับได้', n0 === (await ev(`${S}.menu.length`)) + 1 && JSON.stringify(await names()) === JSON.stringify(act0));
    await press('tab', 'menu');
    check('กดแท็บซ้ำแล้วกรองใหม่', (await names()).length === n0 - 1);
    await ev(`${S}.toggleDish('${first}');0`);
    await press('panel', 'staff'); await press('tab', 'team');
    await choose('sort', 'staff.team', 'wage');
    check('เรียงพนักงานตามค่าจ้าง', await ev(`(()=>{const s=${S},w=[...document.querySelectorAll('#panel [data-act="animal"]')].map(e=>s.wage(s.staff.find(x=>x.id===+e.dataset.id)));return w.length===s.staff.length&&w.every((x,i)=>!i||w[i-1]>=x)})()`));

    // จัดพนักงานอัตโนมัติ
    await ev(`(()=>{const s=${S};for(const x of s.staff)if(!x.temp)s.assign(x,null)})()`); await sleep(600);
    await press('auto-assign');
    const ask = await ev("document.getElementById('dialog-text').textContent");
    await shot('auto-assign');
    check('จัดอัตโนมัติ: แสดงรายการก่อน ยังไม่ย้าย', ask.includes('→') && await ev(`${S}.staff.every(x=>x.temp||!x.room)`), ask.split('\n').length - 1);
    await press('dialog-yes');
    check('จัดอัตโนมัติ: ทุกห้องที่ต้องมีคนถึงขั้นต่ำ', await ev(`(()=>{const s=${S};return s.building.groups().filter(g=>Ryokan.Sim.ROOM[g.type].staff.roles.length&&!s.regulars(g).length).length===0&&!s.autoAssignPlan().length||s.staff.every(x=>x.temp||x.room)})()`));
    const fit = await ev(`(()=>{const s=${fresh};for(const x of s.staff)s.assign(x,null);const plan=s.autoAssignPlan();s.autoAssign();return {moved:plan.length,all:s.staff.every(x=>x.room),short:s.building.groups().filter(g=>s.regulars(g).length<Ryokan.Sim.ROOM[g.type].staff.min[g.size-1]).length,main:plan.filter(x=>x.role===Ryokan.Sim.ANIMAL[x.s.species].staff.primarySkill).length,again:s.autoAssign()}})()`);
    check('จัดทีมเริ่มต้น 5 ตัวได้ครบทุกห้อง ตรงทักษะหลัก', fit.moved === 5 && fit.all && !fit.short && fit.main === 5 && !!fit.again, fit);

    // สั่งวัตถุดิบทีละรายการ
    await press('panel', 'food'); await press('tab', 'stock');
    await ev(`(()=>{const s=${S};s.incoming={};for(const k in s.stock)s.stock[k]=s.stock[k].slice(0,1).map(l=>({...l,q:2}))})()`); await sleep(600);
    await press('edit', 'rice'); await press('edit-step', '', '5');
    await shot('order-one');
    const cash0 = await ev(`${S}.cash`);
    await press('order-ok', 'rice');
    check('สั่งข้าว 10 หน่วย หักเงินทันที ของกำลังมา', await ev(`${S}.incoming.rice`) === 10 && await ev(`${S}.cash`) === cash0 - 200, await toast());
    const orders = await ev(`(()=>{const s=${fresh},B={};s.cash=1e5;for(const k in s.stock)s.stock[k]=[];s.incoming={};const go=(h)=>{for(let i=0;i<h*15*60;i++)s.update(1/60)};
      s.orderItem('rice',10);const wait=s.amount('rice');const need=s.shortage().find(x=>x.id==='rice');
      while(s.hour<5.9||s.hour>6)go(.05);const before=s.amount('rice');go(.2);const after=s.amount('rice');
      const t=${fresh};t.cash=100;const poor=t.orderItem('rice',50),kept=t.cash===100;t.cash=-5;const neg=t.orderItem('rice',5,true);
      t.cash=1e6;let full;for(let i=0;i<200&&!full;i++)full=t.orderItem('rice',5);const over=t.incoming.rice>0&&t.stockTotal()+t.incoming.rice<=t.storage();
      const r=${fresh};r.cash=1e5;const a0=r.amount('rice'),c0=r.cash;r.orderItem('rice',5,true);const rush=r.amount('rice')-a0===5&&c0-r.cash===150;
      const u=${fresh};u.cash=1e6;for(const k in u.stock)u.stock[k]=[];u.incoming={};u.toggleAutoOrder('rice');u.order();const skip=!u.incoming.rice&&Object.keys(u.incoming).length>0,all=u.shortage().some(x=>x.id==='rice');
      return {wait,before,after,poor,kept,neg,full,over,rush,skip,all}})()`);
    check('ของที่สั่งถึง 06:00', orders.wait === 0 && orders.after - orders.before >= 10 - 5 && orders.after > orders.before, orders);
    check('เงินไม่พอ เงินติดลบ คลังเต็ม สั่งไม่ได้', !!orders.poor && orders.kept && !!orders.neg && !!orders.full && orders.over);
    check('สั่งด่วนได้ทันที ราคา 1.5 เท่า', orders.rush);
    check('ปิดสั่งอัตโนมัติรายการเดียว รายการอื่นยังสั่ง', orders.skip && orders.all);
    await press('auto-item', 'rice'); check('ปุ่มสั่งอัตโนมัติรายวัตถุดิบ', await ev(`${S}.autoOrderOff.includes('rice')`));

    // คิวครัว: จำนวนแขกตอนนี้ขึ้นกับการสุ่ม จึงเติมแขกไปกลับให้ครบสามตัวก่อน
    await press('speed', 0);
    await ev(`(()=>{const s=${S},seg=Ryokan.data.economy.segments.find(x=>x.stay==='day').id;while(s.guests.filter(g=>g.st!=='leave').length<3)s.arrive({t:0,seg,size:1,nights:0})})()`);
    await ev(`(()=>{const s=${S},ids=s.guests.filter(g=>g.st!=='leave').slice(0,3);window.__orders=s.guests.map(g=>[g,g.order]);s.rushes=[];s.guests.forEach(g=>g.order=null);ids.forEach(g=>g.order={dish:'udon',left:null,fresh:80})})()`);
    await press('tab', 'queue'); await sleep(600);
    const queued = await ev(`${S}.kitchenQueue().map(g=>g.id)`);
    await shot('kitchen-queue');
    check('มีแขกพอทดสอบคิวครัว', queued.length === 3, queued);
    if (queued.length > 1) {
      const lastId = queued[queued.length - 1];
      await press('rush', lastId);
      check('ทำก่อน: จานสุดท้ายไปอยู่ต้นคิว', await ev(`${S}.kitchenQueue()[0].id`) === lastId, await toast());
      check('ทำก่อนซ้ำต้องรอ 30 นาทีเกม', /30/.test(await ev(`${S}.rushError(${S}.guests.find(g=>g.id===${queued[0]}))`)) && await ev(`(()=>{const s=${S};s.rushes=[s.minutes-30];const e=s.rushError(s.guests.find(g=>g.id===${queued[0]}));return e===null})()`));
    }
    const kq = await ev(`(()=>{const s=${fresh};for(let i=0;i<40*15*60;i++)s.update(1/60);const G=s.guests.filter(g=>g.st!=='leave').slice(0,2);if(G.length<2)return null;s.guests.forEach(g=>g.order=null);G[0].order={dish:'udon',left:5,fresh:80};G[1].order={dish:'udon',left:null,fresh:80};return {cooking:s.rushError(G[0]),first:s.rushError(G[1])}})()`);
    check('จานที่ปรุงอยู่หรืออยู่ต้นคิวแล้วเลื่อนไม่ได้', !!kq?.cooking && !!kq?.first, kq);
    await ev(`(()=>{for(const [g,o] of window.__orders)g.order=o;delete window.__orders})()`);

    check('เซฟเก่าที่ไม่มีข้อมูลใหม่เปิดได้', await ev(`(()=>{const d=JSON.parse(JSON.stringify(${S}.save()));for(const k of ['itemPrices','autoOrderOff','rushes'])delete d[k];delete d.today.sold;d.guests.forEach(g=>delete g.itemPrices);d.history.forEach(h=>delete h.sold);const s=Ryokan.Sim.load(d);for(let i=0;i<30*15*60;i++)s.update(1/60);return s.history.length>0&&Number.isFinite(s.cash)&&Array.isArray(s.autoOrderOff)})()`));
    check('ราคาเมนูและรายการที่ไม่สั่งเองอยู่ในเซฟ', await ev(`(()=>{const s=${fresh};s.setDishPrice('udon',1.1);s.toggleAutoOrder('rice');const x=Ryokan.Sim.load(JSON.parse(JSON.stringify(s.save())));return x.itemPrices.udon===1.1&&x.autoOrderOff.join()==='rice'})()`));

    // เซฟรุ่น 1 (ไม่มีเลขรุ่น) ที่ปิดคนช่วยไว้: เปิดให้ครั้งเดียว ผ่านการโหลดหน้าจริง
    const KEY = 'ryokan-animals.save.v1', raw = (k) => ev(`JSON.parse(localStorage.getItem('${KEY}')).${k}`);
    const original = await ev(`JSON.stringify(${S}.save())`);
    const now = JSON.parse(original).schemaVersion; // เลขรุ่นเซฟปัจจุบัน
    const putOld = (version) => `(()=>{const d=JSON.parse(${JSON.stringify(original)});d.autoTemp=false;${version};localStorage.setItem('${KEY}',JSON.stringify(d))})()`;
    await reload(putOld('delete d.schemaVersion'));
    check('เซฟเก่าที่ปิดคนช่วยไว้: โหลดแล้วเปิดให้เอง', await ev(`${S}.autoTemp`) === true && await ev(`${S}.day`) >= 4, await toast());
    const notice = await ev("document.getElementById('dialog').hidden?'':document.getElementById('dialog-text').textContent");
    await shot('old-save');
    check('เซฟเก่า: บอกผู้เล่นว่าเปิดคนช่วยให้แล้ว มีปุ่มเดียว', /คนช่วย/.test(notice) && /พนักงาน > ทีม/.test(notice) && await ev("document.querySelector('[data-act=dialog-no]').hidden") && await raw('schemaVersion') === now, notice);
    await press('dialog-yes');
    await press('panel', 'staff');
    await press('tab', 'team');
    await press('auto-temp');
    await press('panel', 'system'); await press('save');
    check('ปิดคนช่วยเองแล้วบันทึกเป็นเซฟรุ่นปัจจุบัน', await raw('autoTemp') === false && await raw('schemaVersion') === now);
    await reload();
    check('โหลดอีกครั้งยังปิดตามที่ผู้เล่นเลือก', await ev(`${S}.autoTemp`) === false);
    check('ข้อความเซฟเก่าแสดงครั้งเดียว', await ev("document.getElementById('dialog').hidden&&document.getElementById('guide').hidden"));
    const loads = await ev(`(()=>{const d=JSON.parse(${JSON.stringify(original)});d.autoTemp=false;return [undefined,1,2,${now},${now + 1},0,'2',null].map(v=>{const x={...d,schemaVersion:v};if(v===undefined)delete x.schemaVersion;try{return Ryokan.Sim.load(x).autoTemp}catch{return 'fail'}})})()`);
    check('แปลงเฉพาะเซฟรุ่น 1 และไม่เปิดเซฟเลขรุ่นแปลก', JSON.stringify(loads) === '[true,true,false,false,"fail","fail","fail","fail"]', loads);

    await press('speed', 0); // โหลดหน้าใหม่แล้วเกมเดินเอง ต้องหยุดก่อนเทียบค่า
    await press('panel', 'system'); await press('save');
    const snap = `(()=>{const d=${S}.save();return JSON.stringify([d.cash,d.rep,d.minutes,d.pieces,d.staff,d.guests,d.menu,d.prices,d.stock,d.reviews.length])})()`;
    const before = await ev(snap);
    await reload();
    // เกมเดินต่อทันทีหลังโหลด จึงเทียบกับค่าที่อ่านจากเซฟดิบ
    const saved = `(()=>{const d=JSON.parse(localStorage.getItem('ryokan-animals.save.v1'));return JSON.stringify([d.cash,d.rep,d.minutes,d.pieces,d.staff,d.guests,d.menu,d.prices,d.stock,d.reviews.length])})()`;
    check('ปิดแล้วเปิดใหม่ เซฟตรงกับก่อนปิด', await ev(saved) === before);
    check('โหลดเซฟแล้วเล่นต่อจากเดิม', await ev(`(()=>{const d=JSON.parse(localStorage.getItem('ryokan-animals.save.v1')),s=${S};return s.staff.length===d.staff.length&&s.building.pieces().length===d.pieces.length&&s.minutes>=d.minutes&&s.minutes<d.minutes+60&&s.prices.room===d.prices.room})()`));
    await ev(`Ryokan.storage.write(${S})`); await ev(`Ryokan.storage.write(${S})`);
    await reload("localStorage.setItem('ryokan-animals.save.v1','{พัง')");
    check('เซฟหลักเสีย: เปิดจากเซฟสำรอง', await ev(`${S}.day`) >= 4, await toast());
    await reload("localStorage.setItem('ryokan-animals.save.v1','{พัง');localStorage.setItem('ryokan-animals.save.v1.bak','[]')");
    check('เซฟเสียทั้งสองชุด: เริ่มใหม่ ไม่ล้ม', await ev(`${S}.day===1&&${S}.staff.length===5`), await toast());
  }

  if (part('walk')) {
    console.log('\n== เดินและบันได ==');
    await open(1280, 720, false);
    await press('speed', 0);
    // จิ้งจอกทดสอบเดินชั้น 1 -> ชั้น 3 -> ชั้น 1 เก็บตำแหน่งทุก 1/60 วินาที
    const walk = (from, to) => ev(`(()=>{const s=${S},b=s.building,F=Ryokan.floorY,H=Ryokan.config.CELL_H;const a=new Ryokan.Animal(b,{species:'fox'},${from});
      if(!a.goTo(${to}))return {there:false};const trace=[];let climb=0,off=0;
      for(let i=0;i<60*300&&!a.arrived;i++){const x=a.x,y=a.y;a.update(1/60);trace.push(Math.hypot(a.x-x,a.y-y));
        const f=(a.y-F(0))%H;if(Math.abs(f)>1e-6&&Math.abs(f+H)>1e-6){climb++;if(Math.abs(a.x-6.5*192)>1e-6)off++}}
      const p=b.pieceAt(...a.cell);return {there:a.arrived&&a.r===${to}[1]&&p.c===${to}[0],jump:+Math.max(...trace).toFixed(2),climbSec:+(climb/60).toFixed(2),off,frames:a.frame}})()`.replace(/Animal\(b,\{species:'fox'\},\[(\d+),(\d+)\]\)/, "Animal(b,{species:'fox'},$1,$2)").replace(/goTo\(\[(\d+),(\d+)\]\)/, 'goTo($1,$2)'));
    check('เตรียมบันได 3 ชั้น', await ev(put([[7, 1, 'tea-room'], [6, 2, 'stairs'], [7, 2, 'onsen']])) === 0);
    let w = await walk('[0,0]', '[7,2]');
    check('ขึ้นชั้น 3 ผ่านกลางบันไดแนวตั้ง 2.5 วินาทีต่อชั้น', w.there && w.jump < 6 && w.off === 0 && Math.abs(w.climbSec - 5) < 0.1, w);
    w = await walk('[7,2]', '[0,0]');
    check('ลงกลับชั้น 1', w.there && w.jump < 6 && w.off === 0 && Math.abs(w.climbSec - 5) < 0.1, w);
    check('ท่าเดินสลับ 2 เฟรมแล้วกลับท่ายืน', await ev(`(()=>{const a=new Ryokan.Animal(${G}.building,{species:'fox'},0,0),n=Ryokan.spriteOf('fox','staff').set.walk.length,f=new Set();a.goTo(4,0);while(!a.arrived){a.update(1/60);if(a.frame>=0)f.add(a.frame%n)}return f.size===2&&a.frame===-1})()`));
    // สุ่มแก้อาคารระหว่างเดินเอง: ตำแหน่งต้องอยู่บนพื้นที่เดินได้เสมอ
    const fuzz = await ev(`(()=>{const b=new Ryokan.Building(${G}.building.cells),a=new Ryokan.Animal(b,{species:'fox',roam:true},0,0),types=['stairs','stairs','onsen','tea-room'];let bad=0,climbs=0;
      for(let i=0;i<200000;i++){if(i%40===0){const c=Math.floor(Math.random()*10),r=Math.floor(Math.random()*5);const e=Math.random()<.5?b.remove(c,r):b.place(c,r,types[Math.floor(Math.random()*4)]);if(!e)a.onBuildingChanged();}
        a.update(1/60);const f=a.points[0]&&a.points[0].flight;if(f)climbs++;
        if(!Number.isFinite(a.x)||(f?!(b.isStairs(f.c,f.low)&&b.isStairs(f.c,f.low+1)):!b.walkable(...a.cell)||Math.abs(a.y-Ryokan.floorY(a.r))>.01))bad++;}
      return {bad,climbs}})()`);
    check('แก้อาคารระหว่างเดิน 5,000 ครั้ง ไม่หลุดพื้น', fuzz.bad === 0 && fuzz.climbs > 0, fuzz);
    // ภาพสัตว์กลางบันได
    await ev(`(()=>{const s=${S},x=s.staff[0].actor;x.goTo(7,2);while(!(x.y<Ryokan.floorY(0)-110))x.update(1/60);const k=${G}.camera;k.zoom=1;k.x=x.x;k.y=x.y-60})()`);
    await sleep(100); await shot('stairs-climb');
  }

  if (part('tall')) {
    console.log('\n== อาคารสูง ==');
    const block = (from, to) => put(Array.from({ length: to - from }, (_, i) => [[0, from + i, 'onsen'], [2, from + i, 'kitchen'], [4, from + i, 'restaurant'], [6, from + i, 'stairs'], [7, from + i, 'guest-room'], [9, from + i, 'guest-room']]).flat());
    for (const [w, h, mobile] of [[1280, 720, false], [390, 844, true], [844, 390, true]]) {
      await openFit(w, h, mobile);
      const n = 60, size = `${w}×${h}`;
      await ev(`${G}.speed=0;${rich}`);
      await ev(put([[7, 1, 'guest-room'], [9, 1, 'guest-room']]));
      check(`${size} สร้าง ${n} ชั้น`, await ev(block(2, n)) === 0 && await ev(`${G}.building.floors`) === n);
      const hit = mobile ? touchBtn : press;
      await hit('panel', 'settings'); await hit('fit'); await hit('close');
      await sleep(100);
      const fit = await ev(`(()=>{const k=${G}.camera,y=(v)=>(v-k.y)*k.zoom+k.h/2;return {top:y(-${n}*224),bottom:y(0),min:document.getElementById('topbar').getBoundingClientRect().bottom,max:document.getElementById('nav').getBoundingClientRect().top}})()`);
      check(`${size} ดูทั้งอาคาร ${n} ชั้น`, fit.top >= fit.min && fit.bottom <= fit.max, fit);
      await shot(`tall-${w}`);
      await ev(`${S}.rep=${S}.maxRep=50`);
      await hit('panel', 'build'); await hit('tool', 'onsen');
      await ev(`(()=>{const k=${G}.camera;k.zoom=.3;k.x=7*192;k.y=-${n}.5*224;k.clamp()})()`);
      check(`${size} ชั้น ${n + 1} ยังเดินไม่ถึง วางไม่ได้`, await ev(`!!${S}.quote('onsen',7,${n}).error`));
      await ev(put([[6, n, 'stairs']]));
      const p = await cell(7, n);
      if (mobile) { await tap(...p); await touchBtn('tool-yes'); } else await click(...p);
      check(`${size} ต่อบันไดแล้ววางชั้น ${n + 1}`, await get(7, n) === 'onsen', await toast());
      await shot(`tall-top-${w}`);
    }
    check('เดินจากชั้น 1 ถึงชั้น 61', await ev(`(()=>{const a=new Ryokan.Animal(${G}.building,{species:'fox'},0,0);if(!a.goTo(7,60))return false;for(let i=0;i<60*600&&!a.arrived;i++)a.update(1/60);return a.r===60&&a.y===Ryokan.floorY(60)})()`));
    await ev(put(Array.from({ length: 239 }, (_, i) => [[6, 61 + i, 'stairs'], [7, 61 + i, 'guest-room']]).flat()));
    // รอบที่เร็วสุดใน 3 รอบ ตัดผลจากเครื่องที่กำลังทำงานอื่น
    const frames = 'let best=1e9;for(let n=0;n<3;n++){const t0=performance.now();for(let i=0;i<30;i++)await new Promise(requestAnimationFrame);best=Math.min(best,(performance.now()-t0)/30)}return best';
    const ms = await ev(`(async()=>{${G}.camera.setFloors(300);const k=${G}.camera;k.zoom=0;k.clamp();${frames}})()`);
    const near = await ev(`(async()=>{const k=${G}.camera;k.zoom=.3;k.clamp();${frames}})()`);
    check('300 ชั้น ซูมเข้าแล้ววาดลื่น', near < 34, +near.toFixed(1));
    check('300 ชั้น ดูทั้งอาคารไม่ค้าง', ms < 60, +ms.toFixed(1));
  }

  if (part('mobile')) {
    console.log('\n== มือถือ สัมผัส ==');
    await open(844, 390, true);
    await ev(rich);
    await shot('mobile-start');
    let a = await cam();
    await touch('touchStart', [[400, 200]]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [[400 - 16 * i, 200]]);
    await touch('touchEnd', []);
    let b = await cam();
    check('ลากหนึ่งนิ้วเลื่อนแผนที่', (b.x - a.x) * a.z > 60 && b.z === a.z, Math.round((b.x - a.x) * a.z));
    await touch('touchStart', [[350, 200], [450, 200]]);
    for (let i = 1; i <= 8; i++) await touch('touchMove', [[350 - 10 * i, 200], [450 + 10 * i, 200]]);
    await touch('touchEnd', []);
    a = await cam();
    check('จีบสองนิ้วซูมเข้า ไม่เกิดการแตะหลอก', Math.abs(a.z / b.z - 2.6) < 0.1 && await ev("document.getElementById('panel').hidden"), +(a.z / b.z).toFixed(2));
    await touchBtn('panel', 'settings'); await touchBtn('fit');
    await touchBtn('panel', 'build'); await touchBtn('tool', 'onsen');
    await tap(...await cell(7, 1));
    check('แตะครั้งแรกแค่เล็ง เวลาหยุด', await get(7, 1) === null && await ev(`${G}.pending&&${G}.paused&&!document.getElementById('tool-yes').hidden`));
    await shot('mobile-confirm');
    await touchBtn('tool-no');
    check('ยกเลิกแล้วเงาหาย ยังอยู่ในเครื่องมือ', await ev(`!${G}.ghost&&${G}.tool==='onsen'`));
    await tap(...await cell(7, 1)); await touchBtn('tool-yes');
    check('กดยืนยันแล้ววาง', await get(7, 1) === 'onsen');
    await touchBtn('tool-no');
    await touchBtn('speed', 0);
    check('แตะปุ่มหยุด', await ev(`${G}.speed===0`));
    if (await ev("!document.getElementById('panel').hidden")) await touchBtn('close');
    await tap(...await cell(7, 0));
    check('แตะห้องหรือสัตว์เปิดรายละเอียด', await ev("!document.getElementById('panel').hidden&&document.querySelector('#panel h2').textContent.length>0"), await ev("document.querySelector('#panel h2')?.textContent"));

    // ทุกแผง: ปุ่มกดได้อย่างน้อย 44 px ไม่ชิดกัน และไม่ล้นจอ
    for (const [w, h] of [[390, 844], [500, 740], [844, 390], [740, 360]]) {
      await openFit(w, h, true);
      await ev(`${G}.speed=0;(()=>{const s=${S};for(let i=0;i<28*15*60;i++)s.update(1/60)})()`);
      await shot(`mobile-${w}`);
      const problems = [];
      for (const [kind, tabs] of [['build', [0]], ['staff', ['team', 'applicants']], ['food', ['menu', 'stock', 'queue', 'souvenir']], ['guests', ['staying', 'reviews', 'prices', 'ledger']], ['settings', [0]], ['system', [0]]]) {
        await touchBtn('panel', kind);
        for (const tab of tabs) {
          if (tab) await touchBtn('tab', tab);
          if (tab === 'menu') await touchBtn('edit', 'udon');
          if (tab === 'stock') await touchBtn('edit', 'rice');
          if (tab === 'queue') await ev(`(()=>{const s=${S};s.guests.filter(g=>g.st!=='leave').slice(0,3).forEach(g=>g.order={dish:'udon',left:null,fresh:80})})()`);
          await sleep(tab === 'queue' ? 600 : 60);
          if (['menu', 'stock', 'queue', 'team'].includes(tab)) await shot(`mobile-${w}-${tab}`);
          problems.push(...(await ev(`(()=>{const out=[],p=document.getElementById('panel'),els=[...document.querySelectorAll('button,select,#panel input')].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').filter(e=>e.getBoundingClientRect().width);
            const R=els.map(e=>[e,e.getBoundingClientRect()]);
            for(const [e,r] of R){const n=e.innerText.trim().slice(0,20)||e.dataset.act;if(r.width<43.9||r.height<43.9)out.push('เล็ก '+n);if(r.left<-.5||r.right>innerWidth+.5)out.push('ล้นจอ '+n);if(e.tagName==='BUTTON'&&!e.querySelector('.badge')&&e.scrollWidth>e.clientWidth+1)out.push('ข้อความล้น '+n)}
            for(const root of [document.getElementById('topbar'),document.getElementById('nav'),p]){const L=R.filter(x=>root.contains(x[0]));for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i][1],b=L[j][1];const gx=Math.max(a.left,b.left)-Math.min(a.right,b.right),gy=Math.max(a.top,b.top)-Math.min(a.bottom,b.bottom);if(root===p&&(L[i][0].closest('.body')!==L[j][0].closest('.body')))continue;if(gx<5.5&&gy<5.5)out.push('ชิด '+L[i][0].innerText.trim()+' / '+L[j][0].innerText.trim())}}
            const body=p.querySelector('.body');if(body.scrollWidth>body.clientWidth+1)out.push('แผงล้นแนวนอน');if(document.documentElement.scrollWidth>innerWidth)out.push('หน้าล้น');return out})()`)).map((x) => `${kind}/${tab}: ${x}`));
        }
        await touchBtn('close');
      }
      // ทุกจอ: มีแถบเตือน รายการยังสูงพอ และเปิดตัวแก้แล้วเห็นปุ่มยืนยันทั้งปุ่มโดยไม่ต้องเลื่อนเอง
      await ev(`(()=>{const s=${S};s.incoming={};for(const k in s.stock)s.stock[k]=[]})()`);
      await touchBtn('panel', 'food');
      const seen = (act) => ev(`(()=>{const e=document.querySelector('#panel [data-act="${act}"]').getBoundingClientRect(),b=document.querySelector('#panel .body').getBoundingClientRect();return {ok:e.top>=b.top-.5&&e.bottom<=b.bottom+.5,room:Math.round(b.bottom-e.bottom)}})()`);
      const edits = {};
      for (const [tab, id, ok] of [['menu', 'udon', 'price-ok'], ['menu', 'udon', 'price-clear'], ['stock', 'rice', 'order-ok'], ['stock', 'rice', 'order-rush']]) {
        await touchBtn('tab', tab);
        if (ok === 'price-clear') await ev(`${S}.setDishPrice('udon',1.1)`);
        await touchBtn('edit', id);
        edits[ok] = await seen(ok);
        await shot(`mobile-${w}-${ok}`);
      }
      check(`${w}×${h} เปิดตัวแก้แล้วเห็นปุ่มยืนยันทันที`, Object.values(edits).every((x) => x.ok), edits);
      await touchBtn('tab', 'menu'); await sleep(600);
      const area = await ev(`({h:document.querySelector('#panel .body').clientHeight,alert:!!document.querySelector('#panel .alert')})`);
      await shot(`mobile-${w}-alert`);
      check(`${w}×${h} มีแถบเตือนแล้วรายการยังสูงอย่างน้อย 180 px`, area.alert && area.h >= 180, area);
      check(`${w}×${h} ปุ่ม ≥ 44 px ห่างกัน ≥ 6 px ไม่ล้นจอ`, !problems.length, problems.slice(0, 8));
    }
  }
  if (part('audio')) {
    console.log('\n== เสียง ==');
    const A = 'Ryokan.sound', AU = 'Ryokan.data.audio';
    await open(1280, 720, false);
    await press('panel', 'food');
    check('ชุด placeholder: กดแล้วไม่มีตัวเล่นและไม่ขอไฟล์เสียง', await ev(`${A}.unlocked&&!${A}.ready&&${A}.players.size===0&&${A}.loops.size===0&&!performance.getEntriesByType('resource').some(e=>/mp3|audio\\//.test(e.name.split('/js/')[1]?'':e.name))`));
    check('ทุก id ที่โค้ดใช้มีในสเปก', await ev(`(()=>{const f=${AU}.fallbackByKind,ids=new Set(${AU}.sfx.map(x=>x.id));return Object.values(f).flatMap(Object.values).filter(x=>x&&!ids.has(x))})()`).then((x) => !x.length));

    // ตัวเล่นจำลองที่เดินตามนาฬิกา __t จึงทดสอบทั้งวันได้ทันที
    const fake = `window.__t=100;window.__made=[];window.Audio=class{constructor(){this.src='';this.volume=1;this.on=false;this.base=0;this.from=0;this.plays=0;__made.push(this)}
      get duration(){const x=[...${AU}.music,...${AU}.ambience,...${AU}.sfx].find(x=>this.src.endsWith(x.file));return x?x.lengthSec:NaN}
      get raw(){return this.base+(this.on?__t-this.from:0)} get currentTime(){return Math.min(this.raw,this.duration||0)} set currentTime(v){this.base=v;this.from=__t}
      get ended(){return this.raw>=this.duration} get live(){return this.on&&!this.ended}
      load(){} pause(){this.base=this.currentTime;this.on=false}
      play(){this.plays++;if(window.__deny)return Promise.reject(new DOMException('','NotAllowedError'));if(window.__gone&&this.src.includes(__gone)){return Promise.reject(new DOMException('','NotSupportedError'))}if(this.ended)this.base=0;if(!this.on){this.from=__t;this.on=true}return Promise.resolve()}}`;
    const start = async () => { await reload(fake); await ev(`${AU}.audioSet='test';${A}.now=()=>__t;${G}.speed=0;window.__step=${A}.update;${A}.update=()=>{}`); };
    const run = (sec, scene) => ev(`(()=>{const s={paused:false,season:'spring',hour:12,rooms:[],...${JSON.stringify(scene || {})}};for(let i=0;i<${sec}*20;i++){__t+=.05;__step.call(${A},.05,s)}return [...${A}.loops.keys()]})()`);
    const live = () => ev("__made.filter(x=>x.live).map(x=>x.src.split('/').slice(-2).join('/'))");
    await start();
    await run(1);
    check('ก่อนกดครั้งแรกไม่มีเสียง', await ev("__made.length") === 0 && await ev(`${A}.play('ui-click')`) === false);
    await ev('window.__deny=true'); await press('panel', 'food'); await run(1); await sleep(100);
    check('เบราว์เซอร์ไม่ยอมเล่น: รอการกดครั้งถัดไป', await ev(`!${A}.unlocked&&!${A}.broken.size`));
    await ev('window.__deny=false'); await press('panel', 'food'); await run(5);
    let on = await live();
    check('กดแล้วเพลงกับเสียงสวนเริ่ม', on.length === 2 && on.includes('music/day-spring.mp3') && on.includes('ambience/garden-spring.mp3'), on);
    check('ความดังตามค่าที่ตั้ง', Math.abs(await ev("__made.find(x=>x.live&&x.src.includes('music/')).volume") - 0.4) < 0.01);

    const cross = [];
    for (const hour of [6, 17, 22]) {
      await run(5, { hour: hour - 0.1 });
      const mid = (await run(1, { hour })).length;
      await run(6, { hour });
      const music = (await live()).filter((x) => x.startsWith('music/'));
      cross.push([hour, music.length, music[0], mid]);
    }
    check('ข้าม 06:00 17:00 22:00 แล้วเหลือเพลงเดียว', cross.every((x) => x[1] === 1), cross);
    await run(100, { hour: 12 });
    check('เพลงวนต่อเมื่อจบไฟล์', (await live()).filter((x) => x.startsWith('music/')).length === 1);
    const rooms = await run(5, { rooms: ['onsen', 'kitchen', 'restaurant', 'laundry'] });
    check('เสียงห้องพร้อมกันไม่เกินที่กำหนด', rooms.length === 4, rooms);
    await run(3, { rooms: ['onsen'], paused: true });
    on = await live();
    check('หยุดเวลา: เพลงเล่นต่อ เสียงบรรยากาศหยุด', on.length === 1 && on[0].startsWith('music/'), on);

    // เล่นเกมจริงหนึ่งวันที่ 2× พร้อมนับเสียงที่ซ้อนกัน
    const day = await ev(`(()=>{const s=${S},a=${A},ids={};let top=0;s.cash=1e6;const play=a.play;a.play=function(...x){const ok=play.apply(this,x);if(ok)ids[x[0]]=(ids[x[0]]||0)+1;top=Math.max(top,a.voices.size,__made.filter(e=>e.src.includes('/sfx/')&&e.live).length);return ok};
      for(let i=0;i<24*15*30;i++){__t+=1/30;s.update(1/60);s.update(1/60);__step.call(a,1/30,{paused:false,season:s.season.id,hour:s.hour,rooms:['kitchen','onsen']})}delete a.play;return {top,ids}})()`);
    check('วันเต็มที่ 2× เสียงเอฟเฟกต์ซ้อนกันไม่เกิน 6', day.top >= 1 && day.top <= 6, day.top);
    check('เหตุการณ์ในเกมมีเสียง: ระฆัง แขก เช็กอิน จาน จ่ายเงิน ปิดบัญชี', ['bell-morning', 'bell-night', 'guest-arrive', 'check-in', 'dish-served', 'payment'].every((k) => day.ids[k]) && !!(day.ids['day-profit'] || day.ids['day-loss']), day.ids);
    const cap = await ev(`(()=>{const a=${A};__t+=60;a.sweep(__t);a.paused=false;for(const x of ${AU}.sfx)a.play(x.id);const v=[...a.voices.values()].map(x=>x.item.priority);return {n:v.length,min:Math.min(...v)}})()`);
    check('เรียกทุกเสียงพร้อมกัน เหลือ 6 เสียงที่สำคัญกว่า', cap.n === 6 && cap.min >= 2, cap);
    check('ห้องนอกจอไม่มีเสียงในฉาก', await ev(`(()=>{const a=${A};__t+=60;const w=${AU}.sfx.find(x=>x.scope==='world').id;return !a.play(w,false)&&a.play(w,true)})()`));

    // การกดหนึ่งครั้งมีเสียงเดียว
    const heard = async (...a) => { await ev(`__t+=60;window.__ids=[];(()=>{const a=${A};a.play=function(...x){const ok=Object.getPrototypeOf(a).play.apply(a,x);if(ok)__ids.push(x[0]);return ok}})()`); await press(...a); return (await ev('__ids')).join(); };
    if (await ev("!document.getElementById('panel').hidden")) await press('close');
    const presses = { open: await heard('panel', 'staff'), tab: await heard('tab', 'applicants'), hire: await heard('hire', await ev("document.querySelector('[data-act=hire]').dataset.id")), confirm: await ev("document.getElementById('dialog').hidden") ? '' : await heard('dialog-yes'), close: await heard('close'), settings: await heard('panel', 'system'), save: await heard('save'), restart: await heard('restart'), no: await heard('dialog-no') };
    check('กดหนึ่งครั้งได้เสียงเดียวตามเหตุการณ์', presses.open === 'panel-open' && presses.tab === 'ui-click' && [presses.hire, presses.confirm].includes('hire') && presses.close === 'panel-close' && presses.save !== '' && presses.restart === 'dialog-ask' && Object.values(presses).every((x) => !x.includes(',')), presses);

    // ไฟล์หาย: ข้ามเงียบ ๆ เสียงอื่นยังเล่น
    await ev("window.__gone='music/'"); await run(5, { season: 'autumn' }); await sleep(100); await run(1, { season: 'autumn' });
    on = await live();
    check('ไฟล์เพลงหาย เสียงอื่นยังเล่น', await ev(`${A}.broken.size`) > 0 && on.length === 1 && on[0].startsWith('ambience/'), on);
    await ev(`window.__gone='';${A}.broken.clear()`); await run(5);

    // ซ่อนหน้า ปิดเสียง และจำค่าข้ามการโหลด
    await ev("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))");
    check('ซ่อนแท็บแล้วเงียบทันที', (await live()).length === 0);
    await ev("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))"); await run(2);
    check('กลับมาแล้วเล่นต่อ', (await live()).length >= 1);
    await press('mute', '');
    check('ปุ่มเสียงบนแถบปิดเสียงทันที', (await live()).length === 0 && await ev("document.getElementById('mute').getAttribute('aria-pressed')==='false'&&document.getElementById('mute').textContent==='เสียง'"));
    await run(5);
    check('ปิดเสียงแล้วไม่มีเสียงใหม่', (await live()).length === 0 && !await ev(`${A}.play('ui-click')`));
    const drag = async (id, share) => { const [x, y, w] = await ev(`(()=>{const e=document.querySelector('[data-act=volume][data-id=${id}]');e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x,b.y+b.height/2,b.width]})()`); await click(x + w * share, y); };
    await press('panel', 'settings');
    await drag('music', 0.5); await drag('sfx', 0.999); await drag('ambience', 0.001);
    const set = await ev(`({...${A}.settings})`);
    await shot('settings-audio');
    check('แถบความดังเปลี่ยนค่า', Math.abs(set.music - 0.5) <= 0.05 && set.sfx === 1 && set.ambience === 0 && set.muted, set);
    check('ตัวเลขข้างแถบตรงกับค่า', await ev(`[...document.querySelectorAll('.slide')].every(e=>e.querySelector('b').textContent===Math.round(${A}.settings[e.querySelector('input').dataset.id]*100)+'%')`));
    await reload();
    check('โหลดใหม่แล้วยังปิดเสียงและจำความดัง', JSON.stringify(await ev(`({...${A}.settings})`)) === JSON.stringify(set) && await ev("document.getElementById('mute').getAttribute('aria-pressed')") === 'false');
    await ev("document.getElementById('mute').focus()"); await key('Enter', 'Enter');
    await ev(`localStorage.setItem(${AU}.volume.storageKey,'{"muted":"x","master":9,"music":null}')`);
    check('ค่าเสียงที่เสียกลับเป็นค่าเริ่มต้น', await ev(`JSON.stringify(${A}.load())===JSON.stringify(${AU}.volume.defaults)`));

    // ตัวเล่นจริงของเบราว์เซอร์กับไฟล์ที่ไม่มี เบราว์เซอร์บันทึกคำขอที่ล้มเหลวเอง แต่เกมต้องไม่มี exception
    const known = errors.length;
    await ev(`localStorage.clear()`); await open(1280, 720, false);
    await ev(`${AU}.audioSet='ไม่มีชุดนี้';${G}.speed=1`);
    const t0 = await ev(`${S}.minutes`);
    await press('panel', 'food'); await sleep(1500);
    const extra = errors.splice(known);
    check('ไฟล์เสียงจริงไม่มี: เกมเดินต่อ ไม่มี exception', await ev(`${S}.minutes`) > t0 && await ev(`${A}.broken.size`) >= 30 && extra.every((x) => /ERR_FILE_NOT_FOUND|404/.test(x)), { broken: await ev(`${A}.broken.size`), extra: [...new Set(extra)].slice(0, 3) });
    await ev(`${AU}.audioSet='placeholder';${G}.speed=0`); await sleep(1000); // เครื่องช้า: ไฟล์ที่ขอไว้แล้วอาจแจ้งหายทีหลัง
    errors.push(...errors.splice(known).filter((x) => !/ERR_FILE_NOT_FOUND|404/.test(x)));
  }

  if (part('files')) {
    console.log('\n== สอนเล่นและไฟล์เซฟ ==');
    const text = (id) => ev(`document.getElementById('${id}').textContent`), hidden = (id) => ev(`document.getElementById('${id}').hidden`);
    await open(1280, 720, false, true);
    const t0 = await ev(`${S}.minutes`);
    await sleep(400);
    check('เกมใหม่: เปิดสอนเล่นและเวลาหยุด', !await hidden('guide') && await ev(`${S}.minutes`) === t0 && await ev(`${G}.paused`));
    await press('panel', 'build');
    check('ระหว่างสอนเล่นปุ่มอื่นไม่ทำงาน', await hidden('panel'));
    const steps = [];
    for (let i = 0; i < 5; i++) {
      steps.push(await text('guide-title'));
      await shot(`guide-${i + 1}`);
      const spot = await ev("[...document.querySelectorAll('.spot')].map(e=>e.id||e.dataset.id).join()");
      const clear = await ev("(()=>{const g=document.querySelector('#guide .panel').getBoundingClientRect();return [...document.querySelectorAll('#status,#controls,#nav')].every(e=>{const b=e.getBoundingClientRect();return b.bottom<=g.top||b.top>=g.bottom})&&g.left>=0&&g.right<=innerWidth})()");
      if ((i > 0) !== !!spot || !clear) steps.push('ผิด');
      if (i < 4) await key('Enter', 'Enter'); else await press('guide-next');
    }
    check('สอนเล่น 5 หน้า ชี้ส่วนที่พูดถึง ไม่บังแถบ', new Set(steps).size === 5 && !steps.includes('ผิด'), steps);
    check('จบแล้วเริ่มเล่น', await hidden('guide') && !await ev(`${G}.paused`) && /09:00/.test(await text('toast')));
    await press('panel', 'system'); await press('guide-open');
    check('เปิดดูอีกครั้งจากเมนู', !await hidden('guide'));
    await key('Escape', 'Escape');
    check('Esc ข้ามสอนเล่น', await hidden('guide'));
    await reload();
    check('มีเซฟแล้วไม่สอนซ้ำ', await hidden('guide'));
    await press('panel', 'system'); await press('restart'); await press('dialog-yes');
    check('เริ่มเกมใหม่แล้วสอนเล่น', !await hidden('guide'));
    await press('guide-skip');
    check('ปุ่มข้าม', await hidden('guide'));

    // ส่งออกแล้วเปิดไฟล์เดิมผ่านช่องเลือกไฟล์จริง
    const dir = mkdtempSync(join(tmpdir(), 'ryokan-save-'));
    await t.cdp('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
    await ev(`${G}.speed=0;(()=>{const s=${S};s.cash=5e5;for(let i=0;i<50*15*60;i++)s.update(1/60);s.ledger})()`);
    await press('panel', 'system'); await press('export');
    let file;
    // Chrome อาจเปลี่ยนชื่อจาก .crdownload ช้ากว่าสิบวินาทีเมื่อเครื่องทำงานหนัก
    for (let i = 0; i < 600 && !file; i++) { await sleep(100); file = readdirSync(dir).find((f) => f.endsWith('.json')); }
    const saved = file ? JSON.parse(readFileSync(join(dir, file), 'utf8')) : null;
    const was = await ev(`({day:${S}.day,cash:${S}.cash,staff:${S}.staff.length})`);
    check('ส่งออกได้ไฟล์ .json ตามวัน', file === `ryokan-save-day${was.day}.json` && saved.cash === was.cash, file);
    const choose = async (name, content) => {
      const path = join(dir, name);
      if (content !== undefined) writeFileSync(path, content);
      const { root } = await t.cdp('DOM.getDocument');
      const { nodeId } = await t.cdp('DOM.querySelector', { nodeId: root.nodeId, selector: '#import-file' });
      await ev(`Ryokan.ui.queue=[];Ryokan.ui.toasting=false;document.getElementById('toast').textContent=''`);
      await t.cdp('DOM.setFileInputFiles', { files: [path], nodeId });
      for (let i = 0; i < 60; i++) { await sleep(100); if (!await hidden('dialog') || await ev("document.getElementById('toast').textContent!==''")) break; }
    };
    await ev(`${S}.cash=123`);
    await choose(file);
    await shot('import-ask');
    check('เปิดไฟล์: ถามก่อน บอกวันและเงินทั้งสองเกม', !await hidden('dialog') && (await text('dialog-text')).includes('¥123') && await ev(`${S}.cash`) === 123, await text('dialog-text'));
    await press('dialog-no');
    check('ยกเลิกแล้วเกมเดิมอยู่', await ev(`${S}.cash`) === 123);
    await choose(file); await press('dialog-yes');
    await ev(`${G}.speed=0`);
    const back = await ev(`({day:${S}.day,cash:${S}.cash,staff:${S}.staff.length})`);
    check('ยืนยันแล้วเล่นต่อจากไฟล์', back.day === was.day && back.staff === was.staff && Math.abs(back.cash - was.cash) < 5000, back);
    const old = { ...saved, autoTemp: false }; delete old.schemaVersion;
    await choose('old.json', JSON.stringify(old)); await press('dialog-yes');
    check('ไฟล์จากเกมรุ่นก่อน: เปิดได้และบอกเรื่องคนช่วย', !await hidden('dialog') && /คนช่วย/.test(await text('dialog-text')) && await ev(`${S}.autoTemp`));
    await press('dialog-yes');
    const mark = await ev(`${G}.speed=0;${S}.cash`), edit = (fn) => { const d = structuredClone(saved); fn(d); return JSON.stringify(d); };
    const evil = '<img src=x onerror=window.__hit=1>', bad = {
      'ไม่ใช่ JSON': 'hello', 'ว่าง': '', 'null': 'null', 'รายการ': '[]', 'วัตถุเปล่า': '{}', 'ตัดครึ่ง': JSON.stringify(saved).slice(0, 5000),
      'รุ่นใหม่กว่า': edit((d) => { d.schemaVersion = 99; }), 'เงินผิด': edit((d) => { d.cash = 'มาก'; }), 'เวลาผิด': edit((d) => { d.minutes = -5; }),
      'ชื่อพนักงานมี HTML': edit((d) => { d.staff[0].name = evil; }), 'ไม่มีห้อง': edit((d) => { d.pieces = []; }), 'พนักงานหาย': edit((d) => { delete d.staff; }), 'บัญชีผิด': edit((d) => { d.history = [{ day: evil }]; }), 'รีวิวผิด': edit((d) => { d.reviews = [{ stars: 5, species: 'ghost', seg: 'x' }]; }),
    };
    const passed = [];
    for (const [name, content] of Object.entries(bad)) {
      await choose('bad.json', content);
      if (!await hidden('dialog')) { passed.push(name); await press('dialog-no'); } else if (!/เปิดไฟล์นี้ไม่ได้/.test(await text('toast'))) passed.push(name + ' (ไม่บอก)');
    }
    check(`ไฟล์เสียหรือแปลกปลอม ${Object.keys(bad).length} แบบถูกปฏิเสธ เกมเดิมอยู่ครบ`, !passed.length && await ev(`${S}.cash`) === mark && await ev('window.__hit') === undefined, passed);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }

  if (part('sheet')) {
    console.log('\n== แผงบนมือถือ ==');
    await open(844, 390, true, true);
    await shot('guide-mobile');
    check('สอนเล่นบนมือถือใช้คำว่าแตะ', /แตะ/.test(await ev("document.getElementById('guide-text').textContent")));
    for (let i = 0; i < 5; i++) await touchBtn('guide-next');
    check('แตะจนจบ', await ev("document.getElementById('guide').hidden"));
    await openFit(390, 844, true);
    await ev(`${G}.speed=0;(()=>{const s=${S};s.cash=1e6;for(let i=0;i<30*15*60;i++)s.update(1/60)})()`);
    await touchBtn('panel', 'staff'); await sleep(100);
    const box = () => ev("(()=>{const p=document.getElementById('panel'),b=p.getBoundingClientRect(),t=document.getElementById('topbar').getBoundingClientRect(),n=document.getElementById('nav').getBoundingClientRect();return {h:p.hidden?0:Math.round(b.height),ok:b.top>=t.bottom&&b.bottom<=n.top}})()");
    const small = await box(), view = await cam();
    await touchBtn('grow'); const big = await box();
    await shot('sheet-tall');
    check('ปุ่มขยายแผง ไม่บังแถบบนและเมนูล่าง ภาพเกมไม่ขยับ', big.h > small.h * 1.3 && big.ok && JSON.stringify(await cam()) === JSON.stringify(view), [small.h, big.h]);
    await touchBtn('grow');
    check('กดอีกครั้งย่อกลับ', (await box()).h === small.h);
    const swipe = async (dy) => { const [x, y] = await ev("(()=>{const b=document.querySelector('#panel h2').getBoundingClientRect();return [b.x+40,b.y+b.height/2]})()"); await touch('touchStart', [[x, y]]); for (let i = 1; i <= 5; i++) { await touch('touchMove', [[x, y + dy * i / 5]]); await sleep(30); } await sleep(150); await touch('touchEnd', []); await sleep(300); }; // หยุดนิ้วก่อนยก เบราว์เซอร์ไม่นับการแตะที่ตามการปัดเร็ว
    const sizes = [];
    for (const dy of [-120, 120, 120]) { await swipe(dy); sizes.push((await box()).h); }
    check('ปัดหัวแผงขึ้นขยาย ปัดลงย่อ ปัดลงอีกปิด', sizes[0] === big.h && sizes[1] === small.h && sizes[2] === 0, sizes);
    await touchBtn('panel', 'staff');
    const top = () => ev("Math.round(document.querySelector('#panel .body').scrollTop)");
    await ev("document.querySelector('#panel .body').scrollTop=150;0"); const kept = await top();
    await ev("document.querySelector('#panel [data-act=animal]').click()"); await sleep(80);
    check('รายละเอียดที่เปิดจากเมนูมีปุ่มกลับ', await ev("!!document.querySelector('#panel .back')"));
    await shot('sheet-back');
    await touchBtn('panel', 'staff', undefined).catch(() => {});
    if (await ev("document.getElementById('panel').hidden")) await touchBtn('panel', 'staff');
    check('กลับมาที่รายการเดิม ตำแหน่งเลื่อนเดิม', kept > 100 && Math.abs(await top() - kept) < 3, [kept, await top()]);
    await touchBtn('tab', 'applicants'); const other = await top(); await touchBtn('tab', 'team');
    check('แต่ละแท็บจำตำแหน่งเลื่อนของตัวเอง', other < 3 && Math.abs(await top() - kept) < 3, [other, await top()]);
    await touchBtn('close');
    await touchBtn('panel', 'settings');
    const [x, y, w] = await ev("(()=>{const e=document.querySelector('[data-act=volume][data-id=master]');e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x,b.y+b.height/2,b.width]})()");
    await tap(x + w * 0.25, y);
    check('แตะแถบความดังได้', Math.abs(await ev('Ryokan.sound.settings.master') - 0.25) <= 0.05, await ev('Ryokan.sound.settings.master'));
    await shot('sheet-audio');
    const bars = [];
    for (const [bw, bh] of [[360, 740], [390, 844], [640, 360], [740, 360], [844, 390], [768, 1024], [1024, 768], [1100, 700], [1280, 720]]) {
      await t.cdp('Emulation.setDeviceMetricsOverride', { width: bw, height: bh, deviceScaleFactor: 1, mobile: bw > bh });
      await sleep(150);
      const over = await ev(`(()=>{const b=document.getElementById('topbar'),r=b.getBoundingClientRect(),els=[...b.querySelectorAll('button,.stat')].map(e=>e.getBoundingClientRect()).filter(e=>e.width);${S}.cash=1234567;Ryokan.ui.refresh();const hit=els.some((p,i)=>els.some((q,j)=>j>i&&Math.min(p.right,q.right)-Math.max(p.left,q.left)>1&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>1));return b.scrollWidth>b.clientWidth+1||r.right>innerWidth||els.some(e=>e.right>r.right||e.left<r.left||e.bottom>r.bottom+1||e.top<r.top-1)||hit})()`);
      if (over) bars.push(`${bw}×${bh}`);
      if (await ev("[...document.querySelectorAll('#nav button')].some(e=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1&&!e.querySelector('.badge:not([hidden])'))")) bars.push(`เมนูล่าง ${bw}×${bh}`);
      await shot(`bar-${bw}`);
    }
    check('แถบบนไม่ล้นไม่ทับกันทั้ง 9 ขนาดจอ', !bars.length, bars);
  }

  if (part('title')) {
    console.log('\n== หน้าเริ่มเกม ==');
    const KEY = 'ryokan-animals.save.v1';
    const visible = () => ev("[...document.querySelectorAll('#title [data-act]')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())");
    await open(1280, 720, false, 'title');
    await sleep(500);
    await shot('title-1280');
    const t0 = await ev(`${S}.minutes`);
    check('ไม่มีเซฟ: เกมใหม่ ตั้งค่า วิธีเล่น ไม่มีเล่นต่อ', (await visible()).join() === 'เกมใหม่,ตั้งค่า,วิธีเล่น', await visible());
    const looks = () => ev("(()=>{const n=document.getElementById('title-name'),i=n.querySelector('img');return [(document.getElementById('title').style.backgroundImage.match(/[^/]+(?=\"\\))/)||[''])[0],i?i.naturalWidth+'x'+i.naturalHeight:'',+(n.clientWidth/n.clientHeight).toFixed(1),n.classList.contains('has-logo')].join()})()");
    check('ภาพพื้นหลังแนวนอนและโลโก้ 3:1 ขึ้นเอง', await looks() === 'background.png,1200x400,3,true', await looks());
    await press('title-panel', 'howto'); await shot('title-howto');
    check('วิธีเล่นเปิดทับหน้าเริ่มเกม', /ก่อสร้าง/.test(await body()));
    await press('close');
    await press('title-panel', 'settings');
    check('ตั้งค่าจากหน้าเริ่มเกม มีเสียงและเปิดไฟล์เซฟ ไม่มีปุ่มของในเกม', await ev("!!document.querySelector('#panel [data-act=volume]')&&!!document.querySelector('#panel [data-act=import]')&&!document.querySelector('#panel [data-act=zoom],#panel [data-act=save]')"));
    await shot('title-settings');
    await key('Escape', 'Escape');
    check('Esc ปิดแผง ยังอยู่หน้าเริ่มเกม', await ev("document.getElementById('panel').hidden&&!document.getElementById('title').hidden"));
    await key('1'); await key(' ', 'Space'); await ev("Ryokan.ui.act('panel','build')");
    await sleep(300);
    check('เวลาไม่เดินและคำสั่งในเกมไม่ทำงาน', await ev(`${S}.minutes`) === t0 && await ev("document.getElementById('panel').hidden"));
    await reload('', true);
    check('เปิดหน้าแล้วปิดโดยไม่เล่น ไม่สร้างเซฟ', await ev(`localStorage.getItem('${KEY}')`) === null && !(await visible()).some((x) => /เล่นต่อ/.test(x)));
    await press('title-new');
    check('เกมใหม่: เข้าเกมและสอนเล่น', await ev("document.getElementById('title').hidden&&!document.getElementById('guide').hidden&&!document.getElementById('nav').inert"));
    await press('guide-skip');
    await ev(`${S}.cash=43210;0`);
    await press('panel', 'system'); await shot('panel-system');
    await press('to-title');
    check('กลับหน้าแรก: บันทึกแล้วมีปุ่มเล่นต่อ', (await visible())[0].includes('¥43,210') && await ev(`JSON.parse(localStorage.getItem('${KEY}')).cash`) === 43210, await visible());
    await reload('', true);
    await shot('title-saved');
    check('เปิดใหม่มีเล่นต่อ', (await visible())[0].includes('¥43,210'));
    await press('title-new');
    check('เกมใหม่ทับเซฟต้องถามก่อน', !await ev("document.getElementById('dialog').hidden"));
    await press('dialog-no');
    await press('title-continue');
    check('เล่นต่อจากเซฟ เวลาเดิน ไม่สอนซ้ำ', await ev(`${S}.cash`) >= 40000 && await ev(`!${G}.paused`) && await ev("document.getElementById('guide').hidden&&document.getElementById('title').hidden"));
    // จำลองว่าไม่มีไฟล์ภาพ
    const known = errors.length;
    await ev("(()=>{const T=Ryokan.config.ASSETS.title,n=document.getElementById('title-name');for(const k in T)T[k]='assets/ui/title/none-'+k+'.png';n.querySelector('img').remove();n.classList.remove('has-logo')})()");
    await press('panel', 'system'); await press('to-title'); await sleep(500);
    await shot('title-missing');
    check('ไม่มีไฟล์ภาพ: ใช้ชื่อเกมเป็นตัวหนังสือ', await ev("!document.querySelector('#title-name img')&&document.getElementById('title').style.backgroundImage===''&&document.getElementById('title-name').innerText.trim()==='เรียวกังสัตว์'"));
    const extra = errors.splice(known).filter((e) => !/none-|404|ERR_FILE_NOT_FOUND/.test(typeof e === 'string' ? e : JSON.stringify(e)));
    check('ไม่มีไฟล์ภาพแล้วไม่มีข้อผิดพลาดอื่น', !extra.length, extra);
    const bad = [];
    for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [640, 360], [844, 390]]) {
      await openFit(w, h, true, 'title'); await sleep(200);
      await ev('Ryokan.ui.showTitle(true)');
      const want = 'background.png,1200x400,3,true';
      for (let i = 0; i < 50 && await looks() !== want; i++) await sleep(100); // รอภาพโหลด
      await shot(`title-${w}`);
      if (await looks() !== want) bad.push(`${w}×${h} ${await looks()}`);
      if (await ev("(()=>{const R=[document.getElementById('title-name'),...document.querySelectorAll('#title-menu button')].map(e=>e.getBoundingClientRect());return R.some((a,i)=>a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight||a.height<40||R.some((b,j)=>j>i&&Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1))})()")) bad.push(`${w}×${h}`);
    }
    check('อยู่ในจอครบทั้ง 5 ขนาด ใช้ภาพแนวนอนเท่านั้น', !bad.length, bad);
    await touchBtn('title-panel', 'settings');
    check('แตะตั้งค่าบนมือถือได้', !await ev("document.getElementById('panel').hidden"));
  }

  if (part('art')) {
    console.log('\n== ภาพสัตว์และท่านอน ==');
    await open(1280, 720, false);
    const all = await ev(`(async()=>{const A=Ryokan.config.ASSETS.animals,ids=Ryokan.data.animals.animals.map(x=>x.id),bad=[],seen=new Set();
      for(const id of ids)for(const outfit of ['staff','guest']){const s=Ryokan.spriteOf(id,outfit);if(!s.own||s.scale!==1)bad.push(id+' '+outfit);
        for(const p of [s.set.stand,...s.set.walk]){if(!p.startsWith('animals/'+id+(outfit==='guest'&&id!=='fox'?'-guest-':'-staff')))bad.push(p);
          if(!seen.has(p)){seen.add(p);const i=new Image();i.src=A_(p);await i.decode();const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(i,0,0);let top=256,low=0;
            const d=location.protocol==='file:'?null:g.getImageData(0,0,256,256).data;if(d){for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(d[(y*256+x)*4+3]>40){top=Math.min(top,y);low=y+1}
              if(i.width!==256||i.height!==256||Math.abs(low-240)>2||Math.abs(low-top-A.species[id].height)>3)bad.push([p,i.width,top,low].join())}}}}
      return {n:ids.length,files:seen.size,bad};function A_(p){return 'assets/'+p+'.png'}})()`);
    check('สัตว์ 16 ชนิดพนักงานใช้ชุดพนักงาน แขก 15 ชนิดใช้ชุดแขก ครบ 93 ภาพ สเกลเดียวกัน ความสูงและจุดเท้าตรง', all.n === 16 && all.files === 93 && !all.bad.length, all);
    const poses = await ev(`(()=>{const A=Ryokan.config.ASSETS.animals,a=(species)=>({species,outfit:'guest',frame:-1,x:5,y:-22,facing:1}),b=${G}.building,bed=b.groups().find(g=>g.type==='guest-room').pieces[0];
      const p=(s,st)=>Ryokan.poseOf(b,{actor:a(s),bed,st}),out={fox:p('fox','sleep'),all:Object.keys(A.species).map(s=>{const q=p(s,'sleep');return q.image==='animals/'+s+'-sleep'&&!q.named}),up:p('bear','idle')};const keep=A.species.bear;delete A.species.bear;out.none=p('bear','idle');out.nosleep=p('bear','sleep');A.species.bear=keep;return out})()`);
    check('ท่านอนตามสายพันธุ์ครบ 16 ชนิด ไม่มีป้ายชื่อ', poses.fox.image === 'animals/fox-sleep' && !poses.fox.named && poses.all.length === 16 && poses.all.every(Boolean) && poses.up.image === 'animals/bear-guest-stand' && !poses.up.named, poses);
    check('ชนิดที่ไม่มีภาพยังใช้จิ้งจอกพร้อมป้ายชื่อ', poses.none.image === 'animals/fox-staff' && poses.none.named && poses.nosleep.image === 'animals/fox-sleep' && poses.nosleep.named, poses.none);
    // แขกนอนในห้องพักที่รวมกัน 3, 2 และ 1 ห้อง และสัตว์ทุกชนิดยืนเรียงกันที่ชั้น 1
    check('ต่อห้องพักชั้น 3 และ 4', await ev(put([[0, 2, 'guest-room'], [2, 2, 'guest-room'], [0, 3, 'guest-room']])) === 0);
    const stage = `(()=>{const g=${G},s=g.sim,ids=Ryokan.data.animals.animals.map(x=>x.id),beds=s.building.groups().filter(x=>x.type==='guest-room').flatMap(x=>x.pieces);
      g.speed=0;s.minutes=23*60;s.guests=[];const add=(species,outfitX,r,bed,st)=>{s.arrive({size:1,nights:0,seg:Ryokan.data.economy.segments[0].id});const q=s.guests[s.guests.length-1];
        q.species=q.actor.species=species;q.bed=bed;q.st=st;q.actor.points=[];q.actor.moving=false;q.actor.x=outfitX;q.actor.r=r;q.actor.y=Ryokan.floorY(r)};
      beds.forEach((p,i)=>add(['fox','bear','otter','crane','rabbit','panda'][i%6],(p.c+1)*192,p.r,p,'sleep'));ids.forEach((id,i)=>add(id,0.3*192+i*78,0,null,'idle'));
      const F=Ryokan.config.ASSETS.animals.futons;
      return s.guests.filter(q=>q.st==='sleep').map(q=>{const p=Ryokan.poseOf(s.building,q);return p.x>q.bed.c*192&&p.x<(q.bed.c+2)*192&&p.y<q.actor.y})})()`;
    const inBed = await ev(stage);
    check('แขกนอนบนฟูกของห้องตัวเองทั้ง 6 คน', inBed.length === 6 && inBed.every(Boolean), inBed);
    const view = (zoom, x, y) => ev(`(()=>{const k=${G}.camera;k.zoom=${zoom};k.x=${x};k.y=${y};k.clamp()})()`);
    await view(1, 3.2 * 192, -520); await sleep(200); await shot('art-sleep');
    await view(0.95, 3.6 * 192, -200); await sleep(200); await shot('art-species');
    const tapBed = await ev(`(()=>{const g=${G},q=g.sim.guests[0],p=Ryokan.poseOf(g.building,q),k=g.camera;k.x=p.x;k.y=p.y;k.clamp();return [(p.x+50-k.x)*k.zoom+k.w/2,(p.y-20-k.y)*k.zoom+k.h/2]})()`);
    await click(...tapBed); await sleep(100);
    check('กดที่ตัวแขกที่นอนแล้วเปิดข้อมูลแขก', /กำลังนอน/.test(await body()), await body());
    await open(844, 390, true); await ev(put([[0, 2, 'guest-room'], [2, 2, 'guest-room'], [0, 3, 'guest-room']])); await ev(stage);
    await view(0.6, 1.6 * 192, -420); await sleep(200); await shot('art-mobile');
  }

  if (part('entrance')) {
    console.log('\n== ทางเข้าด้านซ้าย ==');
    const C = 'Ryokan.config', view = (z, x, y) => ev(`(()=>{const k=${G}.camera;k.zoom=${z};k.x=${x};k.y=${y};k.clamp();return k.x})()`);
    await open(1280, 720, false);
    await ev(`${G}.speed=0`);
    const files = await ev(`Ryokan.loadImages().then(im=>({f:im['entrance-facade']&&[im['entrance-facade'].width,im['entrance-facade'].height],a:im['entrance-approach']&&[im['entrance-approach'].width,im['entrance-approach'].height]}))`);
    check('มีภาพหน้าตึก 192×224 และทางเดิน 960×224', JSON.stringify(files) === '{"f":[192,224],"a":[960,224]}', files);
    check('หน้าตึกอยู่นอกเขตก่อสร้าง 28 บล็อก ห้องแรกชิดขอบขวา', await ev(`${C}.FACADE_X===-192&&${C}.LEFT===-1152&&${C}.COLS===28&&${G}.building.get(0,0)==='reception'&&!!${G}.building.placeError(-1,0,'stairs')`));
    const seen = await ev(`(()=>{const k=${G}.camera;return (-192-k.x)*k.zoom+k.w/2})()`);
    check('เปิดเกมเห็นหน้าตึกทั้งบล็อก', seen >= 0, seen);
    await shot('entrance-start');
    check('เลื่อนกล้องไปถึงปลายทางเดิน ไม่เลยออกไป', await view(1, -5000, -200) === -1152);
    // แขกหนึ่งกลุ่มเข้า พัก แล้วออก เก็บทุกก้าวนอกอาคาร
    const trip = await ev(`(()=>{const s=new Ryokan.Sim(3),F=Ryokan.floorY(0);s.minutes=600;const n=s.guests.length;s.arrive({seg:s.plan[0].seg,size:2,nights:0});const g=s.guests[n],a=g.actor,from=a.x;let bad=0,door=false,alpha=[];
      const go=(stop)=>{for(let i=0;i<60*60&&!stop();i++){const x=a.x;a.update(1/60);if(a.x<0&&(a.y!==F||a.r!==0))bad++;if((x+96)*(a.x+96)<=0)door=true;if(a.x<-1100)alpha.push(Ryokan.poseOf(s.building,g).alpha)}};
      go(()=>a.arrived);const inside=a.x>0&&door,first=alpha[0],piece=s.building.pieceAt(...a.cell);door=false;alpha=[];s.settle(g,false);const straight=a.points.length===1;go(()=>a.arrived);
      return {from,inside,at:piece&&piece.type,bad,first,straight,door,end:a.x,last:alpha[alpha.length-1]}})()`);
    check('แขกเข้าจากซ้ายสุด ผ่านประตู ถึงโถงต้อนรับ', trip.from === -1152 && trip.first < 0.1 && trip.inside && trip.at === 'reception' && !trip.bad, trip);
    check('ขากลับเดินทางเดิม ผ่านประตู จางหายที่ปลายทาง', trip.straight && trip.door && trip.end === -1152 && trip.last === 0, trip);
    // แขกที่ออกจากชั้นบน และอาคารเปลี่ยนระหว่างเดินออก
    check('ออกจากชั้น 2 ลงบันไดแล้วออกประตู', await ev(`(()=>{const b=new Ryokan.Building(${G}.building.cells),a=new Ryokan.Animal(b,{species:'fox',outfit:'guest'},2,1);if(!a.exit())return false;for(let i=0;i<60*60&&!a.arrived;i++){a.update(1/60);if(i===300)a.onBuildingChanged()}return a.x===-1152&&a.r===0})()`));
    // ภาพ
    await ev(`(()=>{const s=${S};s.arrive({seg:s.plan[0].seg,size:3,nights:0});s.guests.forEach((g,i)=>{g.actor.x=-1000+i*230;g.actor.moving=true})})()`);
    await view(0.95, -560, -200); await sleep(200); await shot('entrance-approach');
    const [gx, gy] = await ev(`(()=>{const k=${G}.camera,a=${S}.guests[1].actor;return [(a.x-k.x)*k.zoom+k.w/2,(a.y-40-k.y)*k.zoom+k.h/2]})()`);
    await click(gx, gy);
    check('แตะแขกบนทางเดินเปิดรายละเอียดได้', await ev("!document.getElementById('panel').hidden"));
    await press('close');
    await view(2, -40, -150); await sleep(200); await shot('entrance-joint');
    await open(844, 390, true); await ev(`${G}.speed=0`); await sleep(200); await shot('entrance-mobile-start');
    await ev(`(()=>{const s=${S};s.arrive({seg:s.plan[0].seg,size:3,nights:0});s.guests.forEach((g,i)=>{g.actor.x=-1000+i*230;g.actor.moving=true})})()`);
    await view(0.8, -560, -120); await sleep(200); await shot('entrance-mobile');

    // เซฟเก่า: อาคารอยู่กลางที่ดิน เลื่อนมาชิดหน้าตึกโดยของทุกอย่างอยู่ครบ
    const moved = await ev(`(()=>{const mk=()=>{const s=new Ryokan.Sim(7);for(let i=0;i<60*15*30;i++)s.update(1/60);return s},s=mk(),now=JSON.parse(JSON.stringify(s.save())),old=JSON.parse(JSON.stringify(now)),N=8,D=N*192;old.schemaVersion=3;
      for(const p of old.pieces)p.column+=N;for(const {actor:a} of [...old.staff,...old.guests]){a.x+=D;if(a.target)a.target[0]+=N;for(const p of a.points){p.x+=D;if(p.flight)p.flight.c+=N}if(a.leaving&&a.points.length)a.points[a.points.length-1].x=-160}
      const x=Ryokan.Sim.load(old),got=JSON.parse(JSON.stringify(x.save())),J=(v)=>JSON.stringify(v,(k,n)=>typeof n==='number'?+n.toFixed(6):n),same=J(got)===J(now);let ran=true;try{for(let i=0;i<60*360;i++)x.update(1/60)}catch(e){ran=String(e)}
      const again=JSON.stringify(Ryokan.Sim.load(now).save().pieces)===JSON.stringify(now.pieces);
      const out=structuredClone(old);out.guests.forEach(g=>{g.actor.x=-160});const y=Ryokan.Sim.load(out);
      return {same,diff:same?0:Object.keys(now).filter(k=>J(now[k])!==J(got[k])),ran,again,guests:now.guests.length,left:Math.min(...got.pieces.map(p=>p.column)),edge:y.guests.every(g=>g.actor.x>=-1152)}})()`);
    check('เซฟเก่า: อาคารเลื่อนมาชิด ห้อง เงิน พนักงาน แขกครบ เล่นต่อได้', moved.same && moved.ran === true && moved.left === 0 && moved.guests > 0 && moved.edge, moved);
    check('เซฟรุ่นใหม่ไม่ถูกเลื่อนซ้ำ', moved.again);
    const gap = await ev(`(()=>{const d=JSON.parse(JSON.stringify(new Ryokan.Sim(1).save()));d.schemaVersion=3;return [null,[],[null],'x'].map(p=>{try{Ryokan.Sim.load({...d,pieces:p});return 'เปิดได้'}catch(e){return 'ok'}}).join()})()`);
    check('เซฟเก่าที่ข้อมูลห้องเสียยังถูกปฏิเสธ', gap === 'ok,ok,ok,ok', gap);
  }

  if (part('backdrop')) {
    console.log('\n== ฉากหลังและแสงตามเวลา ==');
    const view = (z, x, y) => ev(`(()=>{const k=${G}.camera;k.zoom=${z};k.x=${x};k.y=${y};k.clamp()})()`);
    const at = (season, hour) => ev(`(()=>{const s=${S};s.minutes=(${season}*7+2)*1440+${hour}*60;s.bank=0;return s.season.id})()`);
    const names = ['spring', 'summer', 'autumn', 'winter'];
    await open(1280, 720, false);
    await ev(`${G}.speed=0`);
    const sizes = await ev(`Ryokan.loadImages().then(im=>Object.fromEntries(Object.keys(im).filter(k=>k.startsWith('backdrop-')).map(k=>[k.slice(9),im[k].width+'x'+im[k].height])))`);
    const want = { ridge: '2304x160', foundation: '768x128' };
    for (const t of ['morning', 'day', 'evening', 'night']) want['sky-' + t] = '1024x768';
    for (const s of names) Object.assign(want, { ['woods-' + s]: '1920x110', ['ground-' + s]: '768x64', ['edge-' + s]: '576x224' });
    check('ภาพฉากครบ 18 ไฟล์ ขนาดตรงรายการ', Object.keys(sizes).length === 18 && Object.keys(want).every((k) => want[k] === sizes[k]), sizes);
    const light = await ev(`(()=>{const L=Ryokan.lightAt,ids=['morning','day','evening','night'],w=(l)=>ids.map(i=>(l.from===i?1-l.t:0)+(l.to===i?l.t:0));let jump=0,prev=null;
      for(let m=0;m<=1440*4;m++){const l=L(m/240%24),v=[...w(l),...l.out,...l.room];if(prev)jump=Math.max(jump,...v.map((x,i)=>Math.abs(x-prev[i])));prev=v}
      return {jump,main:[3,6,8,12,18,22,23.9,0].map(h=>{const v=w(L(h));return ids[v.indexOf(Math.max(...v))]}).join(),night:L(2).out.concat(L(2).room),day:L(13).out.concat(L(13).room)}})()`);
    check('แสงเปลี่ยนต่อเนื่องทั้งวันและข้ามเที่ยงคืน', light.jump < 0.01, light.jump);
    check('ช่วงเวลาและตัวคูณแสงตรงรายการ', light.main === 'night,morning,morning,day,evening,night,night,night' && light.night.join() === '0.37,0.46,0.65,0.76,0.66,0.56' && light.day.every((v) => v === 1), light);
    const change = await ev(`(()=>{const s=new Ryokan.Sim(1),f=(m)=>{s.minutes=m;return Ryokan.seasonsAt(s)};return [f(0),f(7*1440-1),f(7*1440),f(7*1440+30),f(7*1440+60),f(28*1440)].map(x=>x.map(y=>y.join(':')).join('+')).join(' ')})()`);
    check('เปลี่ยนฤดูแบบผสม ไม่กระโดด', change === 'spring:1 spring:1 spring:1+summer:0 spring:1+summer:1 summer:1 winter:1+spring:0', change);
    // ท้องฟ้าอยู่กับที่เมื่อเลื่อนกล้อง ภูเขาและป่าเลื่อนช้ากว่าพื้น
    const pan = await ev(`Ryokan.loadImages().then(im=>{const c=document.createElement('canvas'),r=new Ryokan.Renderer(c,im),k=new Ryokan.Camera();k.resize(1280,720);r.resize(1280,720);k.zoom=.5;
      const run=(x)=>{k.x=x;k.y=-200;const o={sky:[],shift:{}},d=r.ctx.drawImage;r.ctx.drawImage=function(i,...a){if(i.width===1024)o.sky.push(a.join());return d.call(this,i,...a)};
        const t=r.backdrop.tile;r.backdrop.tile=function(c,n,l,x){o.shift[n.split('-')[0]]=x;return t.apply(this,arguments)};r.draw({camera:k,sim:${S},building:${G}.building});delete r.ctx.drawImage;delete r.backdrop.tile;return o};
      const a=run(1000),b=run(2000),m=(n)=>Math.round((1-(b.shift[n]-a.shift[n])/1000)*100)/100;return {sky:a.sky.length>0&&a.sky.join()===b.sky.join(),ridge:m('ridge'),woods:m('woods'),ground:m('ground')}})`);
    check('parallax ท้องฟ้า 0 ภูเขา 0.16 ป่า 0.42 พื้น 1', pan.sky && pan.ridge === 0.16 && pan.woods === 0.42 && pan.ground === 1, pan);
    // ไฟล์ไม่ครบ: ทุกไฟล์หาย และหายทีละไฟล์
    const lost = await ev(`Ryokan.loadImages().then(im=>{const c=document.createElement('canvas'),k=${G}.camera,s=${S},m=s.minutes,all=Object.keys(im).filter(n=>n.startsWith('backdrop-')),bad=[];
      for(const gone of [all,...all.map(n=>[n])])for(const h of [8,17,23]){const some={...im};for(const n of gone)delete some[n];s.minutes=h*60;try{const r=new Ryokan.Renderer(c,some);r.resize(400,300);r.draw({camera:k,sim:s,building:${G}.building})}catch(e){bad.push(gone.length+gone[0]+e.message)}}
      s.minutes=m;return bad})`);
    check('ไฟล์ฉากไม่ครบ เกมยังวาดได้', !lost.length, lost);
    const cost = await ev(`Ryokan.loadImages().then(im=>{const c=document.createElement('canvas'),r=new Ryokan.Renderer(c,im),s=${S},m=s.minutes;r.resize(1280,720);const t=[];for(let i=0;i<120;i++){s.minutes=20.5*60+i/2;const a=performance.now();r.draw({camera:${G}.camera,sim:s,building:${G}.building});t.push(performance.now()-a)}s.minutes=m;t.sort((a,b)=>a-b);return {mid:+t[60].toFixed(1),p95:+t[114].toFixed(1)}})`);
    check('วาดช่วงแสงเปลี่ยนทันเฟรม (คำสั่งวาดค่ากลางไม่เกิน 16 ms)', cost.mid <= 16, cost);
    // ภาพ
    for (const [i, name] of names.entries()) for (const [time, hour] of [['day', 13], ['night', 23.5]]) {
      await at(i, hour); await view(0.5, -100, -330); await sleep(400); await shot(`backdrop-${name}-${time}`);
    }
    await at(0, 8); await sleep(300); await shot('backdrop-spring-morning');
    await at(2, 18.5); await sleep(300); await shot('backdrop-autumn-evening');
    await at(1, 13); await view(0.9, 5300, -200); await sleep(300); await shot('backdrop-right-edge');
    await open(844, 390, true); await ev(`${G}.speed=0`);
    for (const [i, name] of names.entries()) for (const [time, hour] of [['day', 13], ['night', 23.5]]) {
      await at(i, hour); await view(0.55, -250, -190); await sleep(400); await shot(`backdrop-mobile-${name}-${time}`);
    }
  }

  if (part('rotate')) {
    console.log('\n== แนวนอนอย่างเดียว ==');
    const turn = async (w, h, mobile = true) => { await t.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await sleep(250); };
    // หน้าให้หมุนบังทั้งจอจริง และส่วนอื่นของหน้าใช้ไม่ได้
    const cover = () => ev("(()=>{const e=document.getElementById('rotate'),b=e.getBoundingClientRect();return {shown:!e.hidden,full:b.left===0&&b.top===0&&b.width===innerWidth&&b.height===innerHeight&&[[5,5],[.5,.5],[.98,.98]].every(([x,y])=>e.contains(document.elementFromPoint(x<1?x*innerWidth:x,y<1?y*innerHeight:y))),text:e.innerText.includes('กรุณาหมุนเป็นแนวนอน'),icon:!!e.querySelector('#rotate-icon').getClientRects().length,off:[...document.body.children].every(x=>x===e||x.tagName==='SCRIPT'||x.inert)}})()");
    const covered = (c) => c.shown && c.full && c.text && c.icon && c.off;
    const free = () => ev("document.getElementById('rotate').hidden&&![...document.body.children].some(x=>x.inert)");
    const state = () => ev(`JSON.stringify([${G}.speed,${G}.tool,${G}.pending,Ryokan.ui.open,document.getElementById('panel').hidden,document.getElementById('dialog').hidden,${G}.camera.x,${G}.camera.y,${G}.camera.zoom,${G}.camera.w,document.querySelector('#panel .body')?.scrollTop])`);

    await open(390, 844, true, 'title'); await sleep(400);
    await shot('rotate-390x844-title');
    check('390×844 เปิดเกม: เห็นหน้าให้หมุนเต็มจอ', covered(await cover()), await cover());
    await turn(844, 390); await sleep(300);
    await shot('rotate-844x390-title');
    check('หมุนเป็น 844×390: เห็นหน้าเริ่มเกม ใช้ปุ่มได้', await ev("document.getElementById('rotate').hidden&&!document.getElementById('title').inert&&document.getElementById('nav').inert&&document.getElementById('title').style.backgroundImage.includes('/background.png')"));
    await touchBtn('title-new'); await sleep(300);
    check('แตะเกมใหม่แล้วเข้าเกม แม้ล็อกจอไม่ได้', await ev("document.getElementById('title').hidden&&!document.getElementById('nav').inert"));

    for (const speed of [0, 1, 2]) {
      await open(844, 390, true);
      await touchBtn('speed', speed);
      const k = await cam(); await ev(`(()=>{const k=${G}.camera;k.zoom=.7;k.x=4*192;k.y=-300;k.clamp()})()`);
      if (speed === 1) { await touchBtn('panel', 'build'); await touchBtn('tool', 'onsen'); }
      if (speed === 2) { await touchBtn('panel', 'staff'); await sleep(100); await ev("document.querySelector('#panel .body').scrollTop=40;0"); }
      if (speed === 0) await shot('rotate-844x390-game');
      const before = await state();
      await turn(390, 844);
      if (speed === 1) await shot('rotate-390x844-game');
      const c = await cover(), time = await ev(`${S}.minutes+':'+${G}.paused`), cash = await ev(`${S}.cash`);
      for (const p of [[195, 60], [60, 800], [195, 300], [330, 800]]) await tap(...p);
      for (const x of [['1'], ['2'], [' ', 'Space'], ['b'], ['Escape']]) await key(...x);
      await sleep(1200);
      const after = await ev(`${S}.minutes+':'+${G}.paused`);
      check(`ความเร็ว ${speed}×: ตั้งจอแล้วหน้าให้หมุนขึ้น เวลาหยุด`, covered(c) && time === after && /true$/.test(after), [c, time, after]);
      await turn(844, 390);
      const back = await state();
      check(`ความเร็ว ${speed}×: หมุนกลับแล้วสถานะเดิมครบ แตะและคีย์ระหว่างบังไม่มีผล`, back === before && await ev(`${S}.cash`) === cash && await free(), [before, back]);
      const m = await ev(`${S}.minutes`); await sleep(1200);
      check(`ความเร็ว ${speed}×: เวลา${speed ? 'เดินต่อ' : 'ยังหยุดตามเดิม'}`, (await ev(`${S}.minutes`) > m) === speed > 0);
    }
    await open(768, 1024, true);
    check('แท็บเล็ต 768×1024 ก็ให้หมุน', covered(await cover()), await cover());

    // การล็อกจอทุกแบบที่เบราว์เซอร์อาจตอบ
    const stub = async (js) => t.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const P=ScreenOrientation.prototype;window.__calls=[];let full=null;Object.defineProperty(document,'fullscreenElement',{get:()=>full});Element.prototype.requestFullscreen=async function(){__calls.push('full');full=this};Document.prototype.exitFullscreen=async()=>{__calls.push('exit');full=null};${js}})()` });
    const cases = [
      ['ล็อกได้ทันที', "P.lock=async(x)=>{__calls.push(x)}", 'landscape'],
      ['ต้องเต็มจอก่อน', "P.lock=async(x)=>{__calls.push(x);if(!full)throw new DOMException('x','SecurityError')}", 'landscape,full,landscape'],
      ['ล็อกไม่ได้เลย', "P.lock=async(x)=>{__calls.push(x);throw new DOMException('x','NotSupportedError')}", 'landscape,full,landscape,exit'],
      ['ล็อกไม่ตอบกลับ', "P.lock=(x)=>{__calls.push(x);return new Promise(()=>{})}", 'landscape'],
      ['เต็มจอไม่ได้', "P.lock=async(x)=>{__calls.push(x);throw new DOMException('x','SecurityError')};Element.prototype.requestFullscreen=async()=>{__calls.push('full');throw new TypeError('x')}", 'landscape,full'],
      ['ไม่มีคำสั่งล็อก', 'delete P.lock', ''],
    ];
    for (const [name, js, want] of cases) {
      const hook = await stub(js);
      await open(844, 390, true, 'title');
      await touchBtn('title-new'); await touchBtn('guide-skip'); await sleep(150);
      const calls = await ev('__calls.join()'), m = await ev(`${S}.minutes`);
      await sleep(900);
      const runs = await ev(`${S}.minutes`) > m && await free();
      await turn(390, 844);
      const c = await cover(), button = await ev("!document.getElementById('rotate-lock').hidden");
      let again = true;
      if (button) { await ev('__calls.length=0'); await tap(...await ev("(()=>{const b=document.getElementById('rotate-lock').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()")); await sleep(100); again = await ev("__calls[0]==='landscape'"); }
      check(`${name}: เข้าเกมได้ ไม่ค้าง และยังมีหน้าให้หมุน`, calls === want && runs && covered(c) && button === !!want && again, { calls, runs, button, again });
      await t.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: hook.identifier });
    }

    for (const [w, h] of [[1280, 720], [600, 900]]) {
      const hook = await stub("P.lock=async(x)=>{__calls.push(x)}");
      await open(w, h, false); await sleep(200);
      check(`คอม ${w}×${h}: ไม่มีหน้าให้หมุน ไม่ขอล็อกจอ`, await free() && await ev(`!${G}.paused&&!__calls.length`));
      await shot(`rotate-${w}x${h}`);
      await t.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: hook.identifier });
    }
  }

  if (part('float')) {
    console.log('\n== แผงลอยและรายการเลือก ==');
    const rect = () => ev("(()=>{const b=document.getElementById('panel').getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)})()");
    const inside = ([l, t0, r, b], [w, h]) => l >= 0 && t0 >= 0 && r <= w && b <= h;
    // จับที่จุดหัวแผง แล้วลากไป (dx, dy)
    const drag = async (finger, dx, dy) => {
      const [x, y] = await ev("(()=>{const b=document.querySelector('#panel header').getBoundingClientRect();return [b.x+14,b.y+b.height/2]})()");
      const steps = Array.from({ length: 6 }, (_, i) => [x + dx * (i + 1) / 6, y + dy * (i + 1) / 6]);
      if (finger) { await touch('touchStart', [[x, y]]); for (const p of steps) await touch('touchMove', [p]); await sleep(150); await touch('touchEnd', []); await sleep(300); }
      else { await move(x, y); await mouse('mousePressed', x, y); for (const p of steps) await mouse('mouseMoved', ...p); await mouse('mouseReleased', ...steps[5]); }
    };
    const fill = `${G}.speed=0;(()=>{const s=${S};s.cash=1e6;for(let i=0;i<30*15*60;i++)s.update(1/60)})()`;
    for (const [w, h, finger] of [[1280, 720, false], [1024, 768, true], [844, 390, true], [640, 360, true]]) {
      const size = `${w}×${h} ${finger ? 'สัมผัส' : 'เมาส์'}`, hit = finger ? touchBtn : press;
      await open(w, h, finger);
      await ev(`localStorage.removeItem('ryokan-panel');Ryokan.ui.pos=null;${fill}`);
      const view = JSON.stringify(await cam());
      await hit('panel', 'staff'); await sleep(80);
      const home = await rect();
      await drag(finger, -150, 40);
      const moved = await rect();
      const spot = [home[0] - 150, Math.min(home[1] + 40, h - (home[3] - home[1]) - 4)];
      check(`${size}: ลากแผงได้ ภาพเกมไม่ขยับ`, Math.abs(moved[0] - spot[0]) <= 2 && Math.abs(moved[1] - spot[1]) <= 2 && JSON.stringify(await cam()) === view, { home, moved });
      await shot(`float-${w}`);
      const edges = [];
      for (const [dx, dy] of [[-3000, -3000], [3000, 3000]]) { await drag(finger, dx, dy); edges.push(await rect()); }
      check(`${size}: ลากเกินขอบแล้วยังอยู่ในจอทั้งแผง`, edges.every((r) => inside(r, [w, h])) && edges[0][0] < 10 && edges[1][2] > w - 10, edges);
      await hit('tab', 'applicants'); await sleep(80);
      check(`${size}: เปลี่ยนแท็บแล้วแผงยังอยู่ในจอ`, inside(await rect(), [w, h]), await rect());
      await hit('close');
      check(`${size}: ปุ่มปิดใช้ได้หลังลาก`, await ev("document.getElementById('panel').hidden"));
      if (w === 1280) {
        await hit('panel', 'staff'); await drag(false, -600, -100); const left = await rect();
        await reload(); await hit('panel', 'staff');
        const again = await rect();
        check('โหลดใหม่แล้วจำตำแหน่ง', Math.abs(again[0] - left[0]) <= 1 && Math.abs(again[1] - left[1]) <= 1, [left, again]);
        await drag(false, 3000, 0);
        await t.cdp('Emulation.setDeviceMetricsOverride', { width: 800, height: 600, deviceScaleFactor: 1, mobile: false }); await sleep(200);
        check('ย่อหน้าต่างแล้วแผงยังอยู่ในจอ', inside(await rect(), [800, 600]), await rect());
      }
    }

    // รายการเลือก: เปิดแล้วต้องค้างผ่านการวาดแผงใหม่หลายรอบ (ทุก 0.5 วินาที) เลือกแล้วมีผล
    const isOpen = () => ev("!!document.querySelector('#panel select:open')");
    for (const [w, h, finger] of [[1280, 720, false], [1024, 768, true], [390, 844, true]]) {
      const size = `${w}×${h} ${finger ? 'สัมผัส' : 'เมาส์'}`, hit = finger ? touchBtn : press;
      await openFit(w, h, finger);
      await ev(`${fill};${G}.speed=2`);
      let opened = 0, stayed = 0, n = 0;
      for (const [menu, tab, act] of [['staff', 'team', 'sort'], ['staff', 'team', 'filter'], ['staff', 'team', 'assign'], ['food', 'menu', 'sort'], ['food', 'stock', 'filter'], ['guests', 'staying', 'sort']]) {
        if (await ev(`!Ryokan.ui.open||Ryokan.ui.open.kind!=='${menu}'`)) await hit('panel', menu);
        await hit('tab', tab); await sleep(60);
        n++;
        await hit(act); await sleep(150);
        if (await isOpen()) opened++;
        await sleep(1200);
        if (await isOpen()) stayed++;
        if (n === 1) {
          await key('ArrowDown'); await key('Enter', 'Enter'); await sleep(150);
          check(`${size}: เลือกจากรายการแล้วเรียงใหม่และปิดรายการ`, await ev("Ryokan.ui.view('staff.team').sort") === await ev("Ryokan.data.menus.menus.find(m=>m.id==='staff').tabs[0].sorts[1]") && !await isOpen());
        } else { await key('Escape', 'Escape'); await sleep(150); }
        if (await ev("document.getElementById('panel').hidden")) { n = -99; break; }
      }
      check(`${size}: รายการเปิดทุกครั้งและไม่ปิดเอง`, opened === 6 && stayed === 6, { opened, stayed, n });
      // ปิดรายการโดยไม่เลือกแล้ว แผงต้องอัปเดตต่อ
      const t1 = await ev('document.querySelector("#panel .body").innerText'); await ev(`(()=>{const s=${S};for(let i=0;i<3*15*60;i++)s.update(1/60)})()`); await sleep(900);
      check(`${size}: ปิดรายการโดยไม่เลือก แผงอัปเดตต่อ`, await ev('document.querySelector("#panel .body").innerText') !== t1);
    }
  }
  if (part('eventcard')) {
    console.log('\n== หน้าจอเหตุการณ์และเป้าหมาย ==');
    // เริ่มเหตุการณ์จริงบนจอ แล้วเดินผ่านเวลาประกาศ 07:00
    const start = (id, cash = 20000) => ev(`(()=>{const s=${S},v=s.events;${G}.speed=0;Ryokan.ui.closePanel(true);s.cash=${cash};s.plan=[];s.minutes=8*1440+419;v.cur=null;v.begin(Ryokan.data.events.events.find(e=>e.id==='${id}'),9);s.minute();Ryokan.ui.refresh()})()`);
    const chip = () => ev("(()=>{const e=document.getElementById('event');return e.hidden?null:{text:e.innerText,ask:e.classList.contains('ask')}})()");
    const fits = () => ev("(()=>{const e=document.getElementById('event').getBoundingClientRect(),t=document.getElementById('topbar').getBoundingClientRect(),p=document.getElementById('panel');const q=p.getBoundingClientRect();return e.left>=0&&e.right<=innerWidth&&e.top>=t.bottom&&e.height>=44&&(p.hidden||q.top>=e.bottom||q.left>=e.right)&&p.scrollWidth<=p.clientWidth})()");
    for (const [w, h, finger] of [[1280, 720, false], [360, 640, true], [390, 844, true], [844, 390, true], [640, 360, true]]) {
      const size = `${w}×${h} ${finger ? 'สัมผัส' : 'เมาส์'}`, hit = finger ? touchBtn : press;
      await openFit(w, h, finger);
      await ev(`${G}.speed=0;0`);
      const goal = await chip();
      check(`${size}: ไม่มีเหตุการณ์ ปุ่มบอกเป้าหมายถัดไป`, /20/.test(goal.text) && /อีก 10 คะแนน/.test(goal.text) && !goal.ask, goal);
      await start('boiler-trouble');
      const now = await chip();
      check(`${size}: มีเรื่องให้เลือก ปุ่มเน้นและบอกเวลา เกมไม่เปิดแผงเอง`, now.ask && /ก่อน 10:00/.test(now.text) && await ev('Ryokan.ui.open===null'), now);
      await hit('panel', 'event'); await sleep(60);
      const text = await body();
      check(`${size}: การ์ดบอกผล ตัวเลือก ค่าใช้จ่าย และข้อที่ใช้ถ้าไม่เลือก`, /−50%/.test(text) && /เรียกช่างด่วน/.test(text) && /−¥800/.test(text) && /ใช้ข้อนี้ถ้าไม่เลือก/.test(text) && /อีก 10 คะแนน/.test(text), text);
      check(`${size}: ปุ่มและแผงไม่ทับกัน ไม่ล้นจอ`, await fits());
      check(`${size}: ข้อความแจ้งไม่บังปุ่มเหตุการณ์`, await ev("(()=>{const a=document.getElementById('toast').getBoundingClientRect(),b=document.getElementById('event').getBoundingClientRect();return a.width>0&&(a.top>=b.bottom||a.left>=b.right)})()"));
      await shot(`event-${w}`);
      await hit('event-answer', 'fix'); await sleep(60);
      check(`${size}: กดเลือกแล้วจ่ายเงินและแสดงคำตอบ`, await ev(`${S}.cash===19200&&!!${S}.events.cur.answer&&!document.querySelector('[data-act="event-answer"]')`) && /เลือกแล้ว/.test(await body()) && !(await chip()).ask);
      await hit('panel', 'event');
      check(`${size}: กดปุ่มซ้ำแล้วแผงปิด`, await ev("document.getElementById('panel').hidden"));
    }
    await open(1280, 720, false);
    await start('boiler-trouble', 500); await press('panel', 'event');
    check('เงินไม่พอ: ปุ่มกดไม่ได้และบอกเหตุผล', await ev(`document.querySelector('[data-act="event-answer"][data-id="fix"]').disabled&&document.querySelector('.choice .bad').textContent!==''`), await ev("document.querySelector('.choice .bad').textContent"));
    await start('boiler-trouble', 900); await press('panel', 'event'); await press('event-answer', 'fix');
    check('เงินเหลือน้อยหลังจ่าย: ถามก่อน ยังไม่จ่าย', !await ev("document.getElementById('dialog').hidden") && await ev(`${S}.cash===900&&${S}.events.cur.answer===null`));
    await press('dialog-yes');
    check('ยืนยันแล้วจึงจ่าย', await ev(`${S}.cash===100&&${S}.events.cur.answer==='fix'`));
    await press('panel', 'guests'); await press('tab', 'ledger');
    check('บัญชีเรียกว่า เหตุการณ์ ไม่แสดงคีย์ดิบ', /เหตุการณ์/.test(await body()) && !/\bevent\b/.test(await body()));
    await start('lost-item'); await press('panel', 'event');
    await ev(`${S}.minutes=8*1440+719;${S}.minute();Ryokan.ui.refresh()`);
    check('หมดเวลา: ตัวเลือกหาย แสดงข้อที่ใช้แทน', await ev(`!document.querySelector('[data-act="event-answer"]')`) && /เลือกแล้ว/.test(await body()));
    const every = await ev(`Ryokan.data.events.events.map(e=>{const s=${S},v=s.events;s.minutes=8*1440+419;v.cur=null;v.begin(e,9);s.minute();const h=Ryokan.ui.event().body;Ryokan.ui.refresh();const src=document.querySelector('#event img').getAttribute('src');return h.includes(e.nameTh)&&!/undefined|null|NaN|[{]/.test(h)&&!/undefined/.test(src)||e.id}).filter(x=>x!==true)`);
    check('ครบ 16 เหตุการณ์: การ์ดและไอคอนไม่มีข้อมูลหาย', !every.length, every);
    await ev(`(()=>{const v=${S}.events,L=Ryokan.data.events.events;v.cur=null;v.log=[{id:'vip-stay',start:7,staff:0,answer:null,result:'good'},{id:'inspector',start:5,staff:0,answer:null,result:'bad'}];Ryokan.ui.closePanel(true);Ryokan.ui.openPanel('event')})()`);
    check('ดูเหตุการณ์ที่ผ่านมาได้', /ที่ผ่านมา/.test(await body()) && /วันที่ 7/.test(await body()) && /วันที่ 5/.test(await body()));
    await shot('event-history');
    const tags = await ev(`(()=>{const s=${S},u=Ryokan.ui;for(let i=0;i<60*15*60&&!s.guests.some(g=>g.st!=='leave');i++)s.update(1/60);const g=s.guests.find(g=>g.st!=='leave');const has=()=>u.animal(g).body.includes('แขกของเหตุการณ์')&&u.staying([g]).includes('แขกของเหตุการณ์'),out=[has()];g.event='vip-stay';out.push(has());g.event='food-critic';out.push(has());delete g.event;return out})()`);
    check('ทำเครื่องหมายแขกพิเศษ แต่ไม่เฉลยนักวิจารณ์', tags.join() === 'false,true,false', tags);
    await ev('Ryokan.ui.closePanel(true)'); await press('panel', 'build'); await press('tool', 'stairs');
    check('ก่อสร้างบนคอม ปุ่มเหตุการณ์ยังอยู่', !!await chip());
  }

  if (part('events')) {
    console.log('\n== เหตุการณ์สุ่มและเป้าหมายชื่อเสียง ==');
    await open(1280, 720, false);
    // ใช้เกมแยกจากหน้าจอ บังคับเหตุการณ์ได้: at(id) = เกมใหม่ 06:00 ของวันประกาศ ในฤดูที่เกิดได้
    await ev(`${G}.speed=0;window.T=(()=>{
      const D=Ryokan.data.events,E=Ryokan.data.economy,EV=Object.fromEntries(D.events.map(e=>[e.id,e]));
      const step=(s,m)=>{const end=s.minutes+m;while(s.minutes<end)s.update(1/60)};
      const until=(s,day,h)=>step(s,(day-1)*1440+h*60-s.minutes);
      const at=(id,seed=7)=>{
        const e=EV[id],s=new Ryokan.Sim(seed),k=e.seasons.length?E.seasons.findIndex(x=>x.id===e.seasons[0]):0,day=k*E.time.daysPerSeason+9;
        s.msgs=[];s.onEvent=(text,kind)=>s.msgs.push([kind,text]);
        s.minutes=(day-1)*1440+360;s.plan=[];s.rep=s.maxRep=30;s.events.claimed=[20];s.cash=20000;s.events.begin(e,day);return s};
      const score=(s,x)=>{s.review=()=>{};s.satisfaction=()=>({score:x,factors:{food:x}})};
      const money=(s)=>(s.today.income.event||0)-(s.today.expense.event||0);
      const copy=(s)=>JSON.parse(JSON.stringify(s.save()));
      return {D,E,EV,step,until,at,score,money,copy};
    })();0`);

    // จังหวะการเกิด: เดินเฉพาะตารางเหตุการณ์ 60 เกม เกมละ 112 วัน
    const plan = await ev(`(()=>{
      const {D,E,EV}=T,S=D.schedule,bad=new Set(),seen={};let n=0,days=0;
      const season=(d)=>E.seasons[Math.floor((d-1)/E.time.daysPerSeason)%4].id;
      const play=(seed)=>{const s=new Ryokan.Sim(seed),v=s.events,out=[];
        for(let d=1;d<=112;d++){s.minutes=(d-1)*1440;s.rep=s.maxRep=50;s.cash=1e5;s.repLost=0;
          if(d>1){v.close(d-1);const had=v.cur;v.roll();if(v.cur&&v.cur!==had)out.push({...v.cur})}
          for(const h of [7,10,12,14,18]){s.minutes=(d-1)*1440+h*60;v.tick()}}
        return out};
      for(let seed=1;seed<=60;seed++){
        const L=play(seed);days+=108;n+=L.length;
        if(seed<4&&JSON.stringify(play(seed))!==JSON.stringify(L))bad.add('ซ้ำไม่ได้');
        L.forEach((x,i)=>{const e=EV[x.id];seen[x.id]=(seen[x.id]||0)+1;
          if(x.day<S.firstDay||x.start<e.minDay)bad.add('เร็วไป');
          if(e.seasons.length&&!(e.seasons.includes(season(x.start))&&e.seasons.includes(season(x.end))))bad.add('ผิดฤดู '+x.id);
          if(i&&x.day-L[i-1].end-1<S.minQuietDays)bad.add('ซ้อนหรือติดกัน');
          if(x.day-(i?L[i-1].end+1:S.firstDay)>S.guaranteeAfterQuietDays)bad.add('ว่างนานเกิน');
          if(L.slice(Math.max(0,i-S.noRepeatLast),i).some(y=>y.id===x.id))bad.add('ซ้ำสองครั้งล่าสุด');
          const p=L.slice(0,i).reverse().find(y=>y.id===x.id);if(p&&x.start-p.end<=e.cooldownDays)bad.add('คูลดาวน์ '+x.id)})}
      return {bad:[...bad],kinds:Object.keys(seen).length,perWeek:+(n/days*7).toFixed(2)}})()`);
    check('ตาราง 60 เกม × 112 วัน: เกิดครบ 16 เหตุการณ์ ไม่ซ้อน ไม่ผิดฤดู ไม่ซ้ำถี่ seed เดิมได้ผลเดิม', !plan.bad.length && plan.kinds === 16, plan);
    check('ความถี่อยู่ในช่วงของสเปก', await ev(`(([a,b])=>${plan.perWeek}>=a&&${plan.perWeek}<=b)([1,2.2])`), plan.perWeek);
    check('ชื่อเสียงไม่ถึงหรือไม่มีห้องที่ต้องใช้ ไม่เกิด', await ev(`(()=>{const s=new Ryokan.Sim(1),v=s.events,{EV}=T;s.minutes=20*1440;s.rep=5;const low=v.fits(EV['vip-stay'],21);s.rep=50;const ok=v.fits(EV['vip-stay'],21),has=s.has;s.has=(t)=>t!=='onsen'&&has.call(s,t);return !low&&ok&&!v.fits(EV['travel-writer'],21)&&!v.fits(EV['boiler-trouble'],21)&&v.fits(EV.inspector,21)})()`));

    // ทุกเหตุการณ์: ประกาศ 07:00 เริ่มและจบตามวัน ตัวคูณตรงข้อมูล
    const each = await ev(`(()=>{const {EV,at,until}=T,bad=[];
      for(const e of Object.values(EV)){
        const s=at(e.id),v=s.events,d0=s.day,say=(x)=>bad.push(e.id+': '+x);
        if(v.view())say('แสดงก่อนประกาศ');
        until(s,d0,7);
        if(!v.view()||!s.msgs.some(m=>m[1]===v.view().text)||/[{]/.test(v.view().text))say('ไม่ประกาศ');
        if(v.view().phase!==(e.leadDays?'soon':'now')||v.view().startsIn!==e.leadDays)say('ช่วงผิด');
        if(e.leadDays&&(v.mult('dayDemand')!==1||v.mult('ingredientCost')!==1))say('มีผลก่อนเริ่ม');
        s.minutes=(d0+e.leadDays-1)*1440+600;s.crews=null;
        const get=()=>{s.crews=null;const g=s.groupsOf('onsen')[0],crew=s.crew;s.crew=()=>[1,1,1,1];const cap=s.openCap(g);s.crew=crew;return [s.demand('day'),s.demand('overnight'),cap,s.orderCost([{id:'rice',q:1000}])]};
        const on=get();v.on=false;const off=get();v.on=true;
        ['dayDemand','overnightDemand','onsenCapacity','ingredientCost'].forEach((k,i)=>{const m=e.modifiers[k]||1,want=off[i]*m;if(Math.abs(on[i]-want)>(i===2?.51:.6)||(m!==1&&on[i]===off[i]))say(k+' '+on[i]+' ควรเป็น '+want)});
        if(e.boostActivity&&!e.boostActivity.rooms.every(r=>v.boost(r)===1.3))say('โอกาสใช้ห้อง');
        const extra=v.plan();
        const want=(e.modifiers.extraDayGuests?1:0)+(e.guest?1:0);
        if(extra.length!==want||(e.modifiers.extraDayGuests&&(extra[0].size!==5||extra[0].t<600||extra[0].t>=720)))say('แขกเพิ่มผิด');
        if(v.view().effects.length<Object.keys(e.modifiers).length)say('หน้าจอไม่บอกผล');
        s.events.close(v.cur.end-1);if(!v.cur)say('จบก่อนเวลา');
        s.minutes=v.cur.end*1440;v.close(v.cur.end);
        if(v.cur||v.log[0].id!==e.id||v.history()[0].nameTh!==e.nameTh)say('ไม่จบ');
      }
      return bad})()`);
    check('ครบ 16 เหตุการณ์: ประกาศ เริ่ม จบ ตัวคูณ และแขกเพิ่มตรงข้อมูล', !each.length, each);

    // แขกพิเศษและทัวร์: เดินเกมจริงจนแขกมาถึง แล้วกำหนดคะแนนตอนจ่ายเงินออก
    const judged = await ev(`(()=>{const {EV,at,step,until,score,money}=T,out={};
      for(const id of ['vip-stay','food-critic','travel-writer','tour-group','festival-sakura'])for(const [name,x] of [['good',90],['bad',20],['ok',70]]){
        const s=at(id),v=s.events,e=EV[id],d=s.day,day=d+e.leadDays;until(s,day,e.guest?8:12.2);while(e.guest&&!s.guests.some(g=>g.event)&&s.day===day)step(s,5);
        const mine=s.guests.filter(g=>g.event===id&&g.st!=='leave');
        s.today=s.blankDay();s.repLost=0;v.cur.sum=v.cur.n=0;s.rep=30;s.events.claimed=[20,40];score(s,x);for(const g of mine)g.score.food=[x];
        const hidden=mine.every(g=>!v.isGuest(g)),all=e.guest?mine:s.guests.filter(g=>g.st!=='leave');
        const count=all.length;for(const g of all)s.settle(g,false);
        if(e.judge.at==='end')v.close(v.cur.end);
        const c=v.cur||v.log[0],o=e.outcomes[name],rep=!o?0:o.reputation>0?o.reputation*.7:o.reputation;
        out[id+' '+name]=c.result===name&&count>0&&money(s)===(o?o.cash:0)&&Math.abs(s.rep-30-rep)<1e-9&&hidden===!!(e.guest&&e.guest.hidden||!e.guest)&&mine.every(g=>v.isGuest(g))||{result:c.result,count,cash:money(s),rep:s.rep,hidden};
      }
      return out})()`);
    check('แขกพิเศษ ทัวร์ และเทศกาล: ตัดสินดี แย่ และกลางถูกทุกแบบ เงินและชื่อเสียงตรง นักวิจารณ์ไม่เปิดเผยตัวก่อนจ่ายเงิน', Object.values(judged).every((x) => x === true), judged);
    const tasted = await ev(`[[[76,20],'good'],[[20,72],'ok'],[[60,74],'bad'],[[20,20],'bad'],[[],'bad']].map(([food,want])=>{const {at,step,until}=T,s=at('food-critic'),d=s.day;until(s,d+1,8);while(!s.guests.some(g=>g.event)&&s.day===d+1)step(s,5);const g=s.guests.find(g=>g.event);if(!g)return 'ไม่มา';g.score.food=food;s.settle(g,false);const r=(s.events.cur||s.events.log[0]).result;return r===want||[food,want,r]})`);
    check('นักวิจารณ์ตัดสินจากมื้อที่ได้กินจริง ไม่ได้กินเลยคือแย่', tasted.every((x) => x === true), tasted);
    const inspect = await ev(`[[95,'good'],[65,'ok'],[30,'bad']].map(([x,want])=>{const {at,until,money}=T,s=at('inspector'),d=s.day;until(s,d+1,13);s.today=s.blankDay();s.repLost=0;s.building.pieces().forEach(p=>p.clean=p.type==='stairs'?0:x);s.minutes=d*1440+14*60;s.events.tick();const r=s.events.cur.result;return r===want&&money(s)===(want==='bad'?-500:0)||[want,r,money(s)]})`);
    check('ผู้ตรวจความสะอาด: ตรวจ 14:00 ไม่นับบันได ค่าปรับเฉพาะเมื่อแย่', inspect.every((x) => x === true), inspect);
    check('แขกพิเศษค้างคืน: ข้ามวันแล้วรอผล จ่ายเงินออกจึงจบ', await ev(`(()=>{const {at,until,score}=T,s=at('vip-stay'),v=s.events,d=s.day;until(s,d+1,20);until(s,d+2,1);const w=v.view(),n=s.guests.filter(g=>g.event).length;v.roll();const still=v.cur&&v.cur.id==='vip-stay';score(s,90);for(const g of s.guests.filter(g=>g.event&&g.st!=='leave'))s.settle(g,false);return n>0&&w.phase==='waiting'&&still&&v.cur===null&&v.log[0].result==='good'})()`));
    check('ห้องเต็ม: บอกผู้เล่น ไม่มีรางวัลหรือโทษ แล้วเกิดเหตุการณ์ต่อไปได้', await ev(`(()=>{const {at,until,money}=T,s=at('vip-stay'),v=s.events,d=s.day;s.findBeds=()=>null;until(s,d+1,23);const c=v.cur.result,m=money(s);until(s,d+2,1);return c==='full'&&m===0&&(v.cur===null||v.cur.id!=='vip-stay')&&v.log[0].result==='full'&&s.msgs.some(x=>/ห้องพักเต็ม/.test(x[1]))})()`));
    check('ชื่อเสียงที่เสียจากเหตุการณ์ใช้เพดานวันเดียวกับรีวิว', await ev(`(()=>{const s=T.at('vip-stay'),max=T.E.reviews.maxDailyLoss;s.repLost=max-.5;s.events.apply({reputation:-1.5});const a=s.rep;s.events.apply({reputation:-1});return Math.abs(a-29.5)<1e-9&&s.rep===a&&s.repLost===max})()`));

    // ทางเลือก
    const chosen = await ev(`(()=>{const {EV,at,until,money}=T,out={};
      for(const e of Object.values(EV).filter(e=>e.choices))for(const o of e.choices.options){
        const s=at(e.id),v=s.events,d=s.day;until(s,d,7.5);s.today=s.blankDay();s.rep=30;s.repLost=0;s.staff.forEach(x=>x.mood=50);
        const w=v.view(),asked=w.options.length===e.choices.options.length&&w.answerBy===e.choices.answerBy&&s.msgs.some(m=>m[0]==='ask');
        const error=v.answer(o.id),again=v.answer(o.id),star=s.staff.find(x=>x.id===v.cur.staff);
        const rep=o.reputation>0?o.reputation*.7:o.reputation;
        const ok=asked&&!error&&!!again&&money(s)===o.cash&&Math.abs(s.rep-30-rep)<1e-9&&v.view().answerTh===o.labelTh&&!v.view().options.length
          &&(!e.modifiers.onsenCapacity||v.mult('onsenCapacity')===(o.removesModifiers?1:.5))&&(!o.staffMood||star.mood===50+o.staffMood)
          &&(!o.staffAwayMinutes||(s.away(star)&&!s.onDuty(star)&&(until(s,d,9.4),s.away(star))&&(until(s,d,9.6),!s.away(star))));
        out[e.id+' '+o.id]=ok||{asked,error,again,cash:money(s),rep:s.rep};
      }
      return out})()`);
    check('ทางเลือกครบ 7 แบบ: เงิน ชื่อเสียง อารมณ์ และพนักงานไปช่วย 2 ชั่วโมงแล้วกลับ', Object.keys(chosen).length === 7 && Object.values(chosen).every((x) => x === true), chosen);
    const late = await ev(`(()=>{const {EV,at,until}=T;return Object.values(EV).filter(e=>e.choices).map(e=>{const [h,m]=e.choices.answerBy.split(':'),s=at(e.id),v=s.events,d=s.day;until(s,d,7.5);s.cash=-100;const err=v.view().options.filter(o=>e.choices.options.find(x=>x.id===o.id).cash<0).every(o=>o.error&&v.answer(o.id)===o.error&&v.cur.answer===null);until(s,d,+h-.05);const wait=v.cur.answer===null;until(s,d,+h+.05);return err&&wait&&v.cur.answer===e.choices.default||[e.id,err,wait,v.cur.answer]})})()`);
    check('ไม่เลือก: ใช้ค่าเริ่มต้นตามเวลา แม้เงินติดลบ ตัวเลือกที่จ่ายไม่ไหวบอกเหตุผล', late.length === 3 && late.every((x) => x === true), late);
    check('ไม่มีพนักงานว่าง ให้ไปช่วยหาไม่ได้', await ev(`(()=>{const s=T.at('lost-item');T.until(s,s.day,7.5);s.staff.forEach(x=>x.breakUntil=s.day);return /พนักงาน/.test(s.events.view().options[0].error)&&!!s.events.answer('search')&&s.events.cur.answer===null})()`));

    // เป้าหมายชื่อเสียง
    const goals = await ev(`(()=>{const s=new Ryokan.Sim(3),out=[],got=()=>s.today.income.event||0;let had=0;const first=s.events.nextGoal().text;
      for(const x of [19.9,20,10,25,40,60,80,50,90,100,20,100]){s.setRep(x);out.push([x,got()-had]);had=got()}
      const j=new Ryokan.Sim(3);j.setRep(95);return {out,first,done:s.events.nextGoal(),jump:j.today.income.event,claimed:s.events.claimed}})()`);
    check('เป้าหมาย 20/40/60/80/90 จ่ายครั้งเดียว ¥2,000 ถึง ¥12,000 ข้ามขั้นได้ครบ', JSON.stringify(goals.out.map((x) => x[1])) === '[0,2000,0,0,4000,6000,8000,0,12000,0,0,0]' && goals.jump === 32000 && goals.done === null && /อีก 10 คะแนน/.test(goals.first), goals);

    // เซฟระหว่างเหตุการณ์: โหลดแล้วเล่นต่อได้ผลเดียวกันทั้งเซฟ
    const resumed = await ev(`(()=>{const {at,until,step,copy}=T,out={};
      const cases={'รอเริ่ม':['festival-sakura',0,8],'กำลังเกิด':['ingredient-surge',1,10],'รอเลือก':['boiler-trouble',0,8],'พนักงานไปช่วย':['lost-item',0,8,'search'],'แขกพิเศษพักอยู่':['vip-stay',1,21],'รอจ่ายเงินออก':['vip-stay',2,1]};
      for(const [name,[id,plus,h,pick]] of Object.entries(cases)){
        const s=at(id),d=s.day;until(s,d+plus,h);if(pick)s.events.answer(pick);
        const before=copy(s),x=Ryokan.Sim.load(copy(s));
        const same=JSON.stringify(copy(x))===JSON.stringify(before);
        step(s,600);step(x,600);
        const a=copy(s),b=copy(x);
        out[name]=same&&!!before.events.cur&&JSON.stringify(a.events)===JSON.stringify(b.events)&&a.cash===b.cash&&a.rep===b.rep||{same,cur:before.events.cur,a:a.events,b:b.events,cash:[a.cash,b.cash],rep:[a.rep,b.rep]};
      }
      return out})()`);
    check('เซฟแล้วโหลดระหว่างเหตุการณ์ 6 ช่วง เล่นต่อได้ผลเดิม', Object.values(resumed).every((x) => x === true), resumed);
    check('เซฟรุ่น 1 และ 2: เริ่มนับวันว่างใหม่ เป้าหมายที่ผ่านแล้วไม่จ่ายย้อนหลัง', await ev(`[1,2].every(v=>{const s=new Ryokan.Sim(5);s.minutes=30*1440+500;s.rep=35;s.maxRep=45;const d=T.copy(s);delete d.events;d.schemaVersion=v;if(v===1)delete d.schemaVersion;const x=Ryokan.Sim.load(d),n=x.events;x.setRep(46);return n.on&&n.cur===null&&n.quietFrom===31&&n.claimed.join()==='20,40'&&!x.today.income.event&&T.copy(x).schemaVersion===4})`));
    const broken = await ev(`(()=>{const s=T.at('vip-stay');T.until(s,s.day,8);const good=T.copy(s),out=[];Ryokan.Sim.load(T.copy(s));
      const edits={none:d=>{delete d.events},seed:d=>{d.events.seed='x'},last:d=>{d.events.last={'vip-stay':'<b>'}},recent:d=>{d.events.recent=5},end:d=>{d.events.cur.end+=5},staff:d=>{d.events.cur.staff='<b>'},answer:d=>{d.events.cur.answer='<b>'},result:d=>{d.events.cur.result='<b>'},log:d=>{d.events.log=[{id:'vip-stay',start:'<b>',staff:0,answer:null,result:'ok'}]}};
      for(const [k,f] of Object.entries(edits)){const d=structuredClone(good);f(d);try{Ryokan.Sim.load(d);out.push(k)}catch{}}
      const d=structuredClone(good);d.events.cur.id='gone';d.events.recent=['gone'];d.events.last={gone:3};const x=Ryokan.Sim.load(d);if(x.events.cur||x.events.recent.length||Object.keys(x.events.last).length)out.push('gone');return out})()`);
    check('ข้อมูลเหตุการณ์ในเซฟเสียถูกปฏิเสธ เหตุการณ์ที่ไม่มีแล้วถูกตัดทิ้ง', !broken.length, broken);

    // เกมจริงทั้งวัน: ก่อนมีเหตุการณ์ต้องเหมือนไม่มีระบบ และเล่นซ้ำได้
    const real = await ev(`(()=>{const run=(on,days)=>{const s=new Ryokan.Sim(11);s.events.on=on;T.step(s,days*1440);const d=T.copy(s);delete d.events;return [JSON.stringify(d),s]};
      const a=run(true,4),b=run(false,4),c=run(true,7),d=run(true,7);
      return {quiet:a[0]===b[0],again:c[0]===d[0]&&JSON.stringify(c[1].events.save())===JSON.stringify(d[1].events.save())}})()`);
    check('วันที่ 1–4 เหมือนเกมที่ไม่มีเหตุการณ์ และ seed เดิมเล่นซ้ำได้ผลเดิม', real.quiet && real.again, real);
    await ev(`(()=>{const s=${S},e=T.EV['boiler-trouble'];s.minutes=8*1440+7*60-1;s.events.begin(e,9);s.minute()})()`);
    let said = ''; for (let i = 0; i < 60 && !/น้ำร้อนไม่พอ/.test(said); i++) { await sleep(200); said = await toast(); } // รอข้อความก่อนหน้าในคิวหมดเวลา
    check('ข้อความประกาศขึ้นบนจอ', /น้ำร้อนไม่พอ/.test(said), said);
    await shot('event');
  }

  check('ไม่มีข้อผิดพลาดในคอนโซล', errors.length === 0, errors);
} catch (e) { failed++; console.error(e); } finally { await t.close(); }
console.log(failed ? `\nไม่ผ่าน ${failed} ข้อ` : '\nผ่านทั้งหมด');
process.exit(failed ? 1 : 0);
