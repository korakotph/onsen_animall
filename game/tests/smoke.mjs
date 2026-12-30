// ทดสอบเกมจริงในเบราว์เซอร์
// node tests/smoke.mjs [url] [โฟลเดอร์เก็บภาพหน้าจอ] [--only=desktop|systems|walk|tall|mobile]
// ไม่ใส่ url = เปิด index.html ตรง ๆ   แต่ละส่วนไม่ขึ้นต่อกัน รันพร้อมกันคนละโปรเซสได้
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launch } from './chrome.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
if (only && !['desktop', 'systems', 'walk', 'tall', 'mobile'].includes(only)) throw new Error('ไม่รู้จักส่วน ' + only);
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
    check('บันไดใช้ภาพเดียวทุกชั้น เต็มช่องพอดี', await ev(`(()=>{const R=Ryokan,calls=[],ctx=new Proxy({},{get:(_,k)=>(...a)=>{if(k==='drawImage')calls.push(a)},set:()=>true});const r=new R.Renderer({getContext:()=>ctx},new Proxy({},{get:(_,k)=>k}));r.view={x0:-1e6,x1:1e6,y0:-1e6,y1:1e6};r.stairs({c:14,r:0,size:3});return JSON.stringify(calls)===JSON.stringify([0,1,2].map(i=>['stairs',14*192,-224*(i+1),192,224]))})()`));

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
    await press('tool', 'guest-room');
    await click(...await cell(15, 1));
    check('วางห้องชั้น 2 ติดบันได หักเงินตามราคา', await get(15, 1) === 'guest-room' && await ev(`${S}.cash`) === 1e6 - 7500, await toast());
    check('เงาหายหลังคลิกวาง', await ev(`${G}.ghost===null&&!${G}.pending`));
    const h0 = await cell(17, 1);
    await move(...h0); await move(h0[0] + 3, h0[1]);
    check('ขยับเมาส์แล้วเงากลับมา มีราคา', await ev(`${G}.ghost&&${G}.ghost.ok&&/^¥/.test(${G}.ghost.label)`));
    await shot('desktop-build');
    await click(...await cell(17, 1));
    check('ห้องชนิดเดียวกันรวมเป็น 4 บล็อก', (await row(1)).includes('guest-room:2'), await row(1));
    await click(...await cell(9, 2));
    check('วางชั้น 3 ที่ยังเดินไม่ถึงไม่ได้', await get(9, 2) === null, await toast());
    await click(...await cell(22, 1));
    check('วางลอยไม่ได้', await get(22, 1) === null);
    await click(...await cell(8, 0));
    check('วางทับไม่ได้', await get(8, 0) === 'reception');
    await press('tool', 'stairs');
    await click(...await cell(14, 2, 1));
    check('ต่อบันไดเป็น 3 ชั้น กว้าง 1 บล็อก', await get(14, 2) === 'stairs' && await get(13, 2) === null && await get(15, 2) === null);
    await press('tool', 'onsen');
    await click(...await cell(15, 2));
    check('วางห้องชั้น 3 ที่เชื่อมด้วยบันได', await get(15, 2) === 'onsen');

    await press('tool', 'remove');
    const tryRemove = async (c, r, span) => { await click(...await cell(c, r, span)); const s = await ev(`({ok:${G}.ghost?.ok,text:${G}.ghost?.text})`); return s; };
    let q = await tryRemove(8, 0);
    check('คลิกรื้อโถงต้อนรับแล้วยังอยู่', q.ok === false && await get(8, 0) === 'reception', q.text);
    const last = await ev(`(()=>{const s=new Ryokan.Sim(),b=s.building;s.cash=1e6;b.remove(8,1);const one=s.removeQuote(b.pieceAt(8,0)).error;b.place(6,0,'reception',s.fresh(0));const two=s.removeQuote(b.pieceAt(6,0)).error;return {one,two:two||null}})()`);
    check('โถงต้อนรับช่องสุดท้ายรื้อไม่ได้ มีสองช่องรื้อได้หนึ่ง', /โถงต้อนรับ/.test(last.one) && !last.two, last);
    q = await tryRemove(14, 2, 1);
    check('รื้อบันไดที่ห้องอื่นยังใช้ไม่ได้', q.ok === false && await get(14, 2) === 'stairs', q.text);
    q = await tryRemove(15, 2);
    check('รื้อต้องยืนยันก่อน', q.ok && await get(15, 2) === 'onsen', q.text);
    await press('tool-yes');
    check('ยืนยันแล้วรื้อ', await get(15, 2) === null);
    await key('Escape');
    check('Esc ออกจากเครื่องมือ', await ev(`${G}.tool===null`));

    await press('tool', 'move');
    const money = await ev(`${S}.cash`), paid = await ev(`${G}.building.pieceAt(17,1).paid`);
    await click(...await cell(17, 1));
    check('ยกห้องขึ้นมาย้าย', await ev(`!!${G}.moving`));
    await click(...await cell(15, 2));
    check('ย้ายห้อง คิดค่าย้าย 10%', await get(17, 1) === null && await get(15, 2) === 'guest-room' && await ev(`${S}.cash`) === money - Math.round(paid * 0.1), await toast());
    await click(...await cell(14, 1, 1));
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
      for (const [kind, tabs] of [['build', [0]], ['staff', ['team', 'applicants']], ['food', ['menu', 'stock', 'queue', 'souvenir']], ['guests', ['staying', 'reviews', 'prices', 'ledger']], ['settings', [0]]]) {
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
    check('เพิ่มออนเซ็นอีกช่อง', await ev(put([[19, 0, 'onsen']])) === 0);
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
    const putOld = (version) => `(()=>{const d=JSON.parse(${JSON.stringify(original)});d.autoTemp=false;${version};localStorage.setItem('${KEY}',JSON.stringify(d))})()`;
    await reload(putOld('delete d.schemaVersion'));
    check('เซฟเก่าที่ปิดคนช่วยไว้: โหลดแล้วเปิดให้เอง', await ev(`${S}.autoTemp`) === true && await ev(`${S}.day`) >= 4, await toast());
    await press('panel', 'staff');
    await press('tab', 'team');
    await press('auto-temp');
    await press('panel', 'settings'); await press('save');
    check('ปิดคนช่วยเองแล้วบันทึกเป็นเซฟรุ่น 2', await raw('autoTemp') === false && await raw('schemaVersion') === 2);
    await reload();
    check('โหลดอีกครั้งยังปิดตามที่ผู้เล่นเลือก', await ev(`${S}.autoTemp`) === false);
    const loads = await ev(`(()=>{const d=JSON.parse(${JSON.stringify(original)});d.autoTemp=false;return [undefined,1,2,3,0,'2',null].map(v=>{const x={...d,schemaVersion:v};if(v===undefined)delete x.schemaVersion;try{return Ryokan.Sim.load(x).autoTemp}catch{return 'fail'}})})()`);
    check('แปลงเฉพาะเซฟรุ่น 1 และไม่เปิดเซฟเลขรุ่นแปลก', JSON.stringify(loads) === '[true,true,false,"fail","fail","fail","fail"]', loads);

    await press('speed', 0); // โหลดหน้าใหม่แล้วเกมเดินเอง ต้องหยุดก่อนเทียบค่า
    await press('panel', 'settings'); await press('save');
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
        const f=(a.y-F(0))%H;if(Math.abs(f)>1e-6&&Math.abs(f+H)>1e-6){climb++;if(Math.abs(a.x-14.5*192)>1e-6)off++}}
      const p=b.pieceAt(...a.cell);return {there:a.arrived&&a.r===${to}[1]&&p.c===${to}[0],jump:+Math.max(...trace).toFixed(2),climbSec:+(climb/60).toFixed(2),off,frames:a.frame}})()`.replace(/Animal\(b,\{species:'fox'\},\[(\d+),(\d+)\]\)/, "Animal(b,{species:'fox'},$1,$2)").replace(/goTo\(\[(\d+),(\d+)\]\)/, 'goTo($1,$2)'));
    check('เตรียมบันได 3 ชั้น', await ev(put([[15, 1, 'tea-room'], [14, 2, 'stairs'], [15, 2, 'onsen']])) === 0);
    let w = await walk('[8,0]', '[15,2]');
    check('ขึ้นชั้น 3 ผ่านกลางบันไดแนวตั้ง 2.5 วินาทีต่อชั้น', w.there && w.jump < 6 && w.off === 0 && Math.abs(w.climbSec - 5) < 0.1, w);
    w = await walk('[15,2]', '[8,0]');
    check('ลงกลับชั้น 1', w.there && w.jump < 6 && w.off === 0 && Math.abs(w.climbSec - 5) < 0.1, w);
    check('ท่าเดินสลับ 2 เฟรมแล้วกลับท่ายืน', await ev(`(()=>{const a=new Ryokan.Animal(${G}.building,{species:'fox'},8,0),n=Ryokan.spriteOf('fox','staff').set.walk.length,f=new Set();a.goTo(12,0);while(!a.arrived){a.update(1/60);if(a.frame>=0)f.add(a.frame%n)}return f.size===2&&a.frame===-1})()`));
    // สุ่มแก้อาคารระหว่างเดินเอง: ตำแหน่งต้องอยู่บนพื้นที่เดินได้เสมอ
    const fuzz = await ev(`(()=>{const b=new Ryokan.Building(${G}.building.cells),a=new Ryokan.Animal(b,{species:'fox',roam:true},8,0),types=['stairs','stairs','onsen','tea-room'];let bad=0,climbs=0;
      for(let i=0;i<200000;i++){if(i%40===0){const c=8+Math.floor(Math.random()*10),r=Math.floor(Math.random()*5);const e=Math.random()<.5?b.remove(c,r):b.place(c,r,types[Math.floor(Math.random()*4)]);if(!e)a.onBuildingChanged();}
        a.update(1/60);const f=a.points[0]&&a.points[0].flight;if(f)climbs++;
        if(!Number.isFinite(a.x)||(f?!(b.isStairs(f.c,f.low)&&b.isStairs(f.c,f.low+1)):!b.walkable(...a.cell)||Math.abs(a.y-Ryokan.floorY(a.r))>.01))bad++;}
      return {bad,climbs}})()`);
    check('แก้อาคารระหว่างเดิน 5,000 ครั้ง ไม่หลุดพื้น', fuzz.bad === 0 && fuzz.climbs > 0, fuzz);
    // ภาพสัตว์กลางบันได
    await ev(`(()=>{const s=${S},x=s.staff[0].actor;x.goTo(15,2);while(!(x.y<Ryokan.floorY(0)-110))x.update(1/60);const k=${G}.camera;k.zoom=1;k.x=x.x;k.y=x.y-60})()`);
    await sleep(100); await shot('stairs-climb');
  }

  if (part('tall')) {
    console.log('\n== อาคารสูง ==');
    const block = (from, to) => put(Array.from({ length: to - from }, (_, i) => [[8, from + i, 'onsen'], [10, from + i, 'kitchen'], [12, from + i, 'restaurant'], [14, from + i, 'stairs'], [15, from + i, 'guest-room'], [17, from + i, 'guest-room']]).flat());
    for (const [w, h, mobile] of [[1280, 720, false], [390, 844, true], [844, 390, true]]) {
      await open(w, h, mobile);
      const n = 60, size = `${w}×${h}`;
      await ev(`${G}.speed=0;${rich}`);
      await ev(put([[15, 1, 'guest-room'], [17, 1, 'guest-room']]));
      check(`${size} สร้าง ${n} ชั้น`, await ev(block(2, n)) === 0 && await ev(`${G}.building.floors`) === n);
      const hit = mobile ? touchBtn : press;
      await hit('panel', 'settings'); await hit('fit'); await hit('close');
      await sleep(100);
      const fit = await ev(`(()=>{const k=${G}.camera,y=(v)=>(v-k.y)*k.zoom+k.h/2;return {top:y(-${n}*224),bottom:y(0),min:document.getElementById('topbar').getBoundingClientRect().bottom,max:document.getElementById('nav').getBoundingClientRect().top}})()`);
      check(`${size} ดูทั้งอาคาร ${n} ชั้น`, fit.top >= fit.min && fit.bottom <= fit.max, fit);
      await shot(`tall-${w}`);
      await ev(`${S}.rep=${S}.maxRep=50`);
      await hit('panel', 'build'); await hit('tool', 'onsen');
      await ev(`(()=>{const k=${G}.camera;k.zoom=.3;k.x=15*192;k.y=-${n}.5*224;k.clamp()})()`);
      check(`${size} ชั้น ${n + 1} ยังเดินไม่ถึง วางไม่ได้`, await ev(`!!${S}.quote('onsen',15,${n}).error`));
      await ev(put([[14, n, 'stairs']]));
      const p = await cell(15, n);
      if (mobile) { await tap(...p); await touchBtn('tool-yes'); } else await click(...p);
      check(`${size} ต่อบันไดแล้ววางชั้น ${n + 1}`, await get(15, n) === 'onsen', await toast());
      await shot(`tall-top-${w}`);
    }
    check('เดินจากชั้น 1 ถึงชั้น 61', await ev(`(()=>{const a=new Ryokan.Animal(${G}.building,{species:'fox'},8,0);if(!a.goTo(15,60))return false;for(let i=0;i<60*600&&!a.arrived;i++)a.update(1/60);return a.r===60&&a.y===Ryokan.floorY(60)})()`));
    await ev(put(Array.from({ length: 239 }, (_, i) => [[14, 61 + i, 'stairs'], [15, 61 + i, 'guest-room']]).flat()));
    // รอบที่เร็วสุดใน 3 รอบ ตัดผลจากเครื่องที่กำลังทำงานอื่น
    const frames = 'let best=1e9;for(let n=0;n<3;n++){const t0=performance.now();for(let i=0;i<30;i++)await new Promise(requestAnimationFrame);best=Math.min(best,(performance.now()-t0)/30)}return best';
    const ms = await ev(`(async()=>{${G}.camera.setFloors(300);const k=${G}.camera;k.zoom=0;k.clamp();${frames}})()`);
    const near = await ev(`(async()=>{const k=${G}.camera;k.zoom=.3;k.clamp();${frames}})()`);
    check('300 ชั้น ซูมเข้าแล้ววาดลื่น', near < 34, +near.toFixed(1));
    check('300 ชั้น ดูทั้งอาคารไม่ค้าง', ms < 60, +ms.toFixed(1));
  }

  if (part('mobile')) {
    console.log('\n== มือถือ สัมผัส ==');
    await open(390, 844, true);
    await ev(rich);
    await shot('mobile-start');
    let a = await cam();
    await touch('touchStart', [[200, 300]]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [[200 - 16 * i, 300]]);
    await touch('touchEnd', []);
    let b = await cam();
    check('ลากหนึ่งนิ้วเลื่อนแผนที่', (b.x - a.x) * a.z > 60 && b.z === a.z, Math.round((b.x - a.x) * a.z));
    await touch('touchStart', [[150, 400], [250, 400]]);
    for (let i = 1; i <= 8; i++) await touch('touchMove', [[150 - 10 * i, 400], [250 + 10 * i, 400]]);
    await touch('touchEnd', []);
    a = await cam();
    check('จีบสองนิ้วซูมเข้า ไม่เกิดการแตะหลอก', Math.abs(a.z / b.z - 2.6) < 0.1 && await ev("document.getElementById('panel').hidden"), +(a.z / b.z).toFixed(2));
    await touchBtn('panel', 'settings'); await touchBtn('fit');
    await touchBtn('panel', 'build'); await touchBtn('tool', 'onsen');
    await tap(...await cell(15, 1));
    check('แตะครั้งแรกแค่เล็ง เวลาหยุด', await get(15, 1) === null && await ev(`${G}.pending&&${G}.paused&&!document.getElementById('tool-yes').hidden`));
    await shot('mobile-confirm');
    await touchBtn('tool-no');
    check('ยกเลิกแล้วเงาหาย ยังอยู่ในเครื่องมือ', await ev(`!${G}.ghost&&${G}.tool==='onsen'`));
    await tap(...await cell(15, 1)); await touchBtn('tool-yes');
    check('กดยืนยันแล้ววาง', await get(15, 1) === 'onsen');
    await touchBtn('tool-no');
    await touchBtn('speed', 0);
    check('แตะปุ่มหยุด', await ev(`${G}.speed===0`));
    if (await ev("!document.getElementById('panel').hidden")) await touchBtn('close');
    await tap(...await cell(15, 0));
    check('แตะห้องหรือสัตว์เปิดรายละเอียด', await ev("!document.getElementById('panel').hidden&&document.querySelector('#panel h2').textContent.length>0"), await ev("document.querySelector('#panel h2')?.textContent"));

    // ทุกแผง: ปุ่มกดได้อย่างน้อย 44 px ไม่ชิดกัน และไม่ล้นจอ
    for (const [w, h] of [[390, 844], [360, 740], [844, 390]]) {
      await open(w, h, true);
      await ev(`${G}.speed=0;(()=>{const s=${S};for(let i=0;i<28*15*60;i++)s.update(1/60)})()`);
      await shot(`mobile-${w}`);
      const problems = [];
      for (const [kind, tabs] of [['build', [0]], ['staff', ['team', 'applicants']], ['food', ['menu', 'stock', 'queue', 'souvenir']], ['guests', ['staying', 'reviews', 'prices', 'ledger']], ['settings', [0]]]) {
        await touchBtn('panel', kind);
        for (const tab of tabs) {
          if (tab) await touchBtn('tab', tab);
          if (tab === 'menu') await touchBtn('edit', 'udon');
          if (tab === 'stock') await touchBtn('edit', 'rice');
          if (tab === 'queue') await ev(`(()=>{const s=${S};s.guests.filter(g=>g.st!=='leave').slice(0,3).forEach(g=>g.order={dish:'udon',left:null,fresh:80})})()`);
          await sleep(tab === 'queue' ? 600 : 60);
          if (['menu', 'stock', 'queue', 'team'].includes(tab)) await shot(`mobile-${w}-${tab}`);
          problems.push(...(await ev(`(()=>{const out=[],p=document.getElementById('panel'),els=[...document.querySelectorAll('button,select')].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').filter(e=>e.getBoundingClientRect().width);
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
  check('ไม่มีข้อผิดพลาดในคอนโซล', errors.length === 0, errors);
} catch (e) { failed++; console.error(e); } finally { await t.close(); }
console.log(failed ? `\nไม่ผ่าน ${failed} ข้อ` : '\nผ่านทั้งหมด');
process.exit(failed ? 1 : 0);
