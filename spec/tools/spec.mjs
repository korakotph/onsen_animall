// ตรวจความสอดคล้องของ JSON, จำลองสมดุลแบบหยาบ และเติมตาราง AUTO ในเอกสารสเปก
// ใช้: node spec/tools/spec.mjs          (ตรวจ + เขียนตารางใหม่)
//      node spec/tools/spec.mjs --check  (ตรวจอย่างเดียว ล้มเหลวถ้าตารางในเอกสารไม่ตรง JSON)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const spec=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), root=path.join(spec,'..');
const load=n=>JSON.parse(fs.readFileSync(path.join(spec,'data',n),'utf8'));
const an=load('animals.json'), rm=load('rooms.json'), ec=load('economy.json'), mn=load('menus.json'), au=load('audio.json');
const errs=[]; const ok=(c,m)=>{if(!c)errs.push(m)};
const sum=a=>a.reduce((x,y)=>x+y,0), avg=a=>a.length?sum(a)/a.length:0, clamp=(x,a=0,b=100)=>Math.min(b,Math.max(a,x));
const R=Object.fromEntries(rm.rooms.map(r=>[r.id,r])), A=Object.fromEntries(an.animals.map(a=>[a.id,a]));
const I=Object.fromEntries(ec.ingredients.map(i=>[i.id,i]));
const seasonIds=ec.seasons.map(s=>s.id), tags=new Set([...ec.menu,...ec.souvenirs].flatMap(x=>x.tags));
const roleRoom={}; rm.rooms.forEach(r=>r.staff.roles.forEach(x=>{ok(!roleRoom[x],`หน้าที่ ${x} อยู่หลายห้อง`);roleRoom[x]=r.id}));

// ---------- ตรวจ
// imageSet = placeholder คือยังไม่มีภาพ จึงไม่ตรวจไฟล์ เมื่อเปลี่ยนเป็นชื่อโฟลเดอร์ใน design/ จะตรวจครบทุกไฟล์
const image=(o,tpl,v,label)=>{ok(tpl.includes('{set}'),`${label}: พาธภาพต้องมี {set}`);if(o.imageSet!=='placeholder'){const p=Object.entries({set:o.imageSet,...v}).reduce((x,[k,y])=>x.replace(`{${k}}`,y),tpl);ok(fs.existsSync(path.join(root,p)),`ไม่มีภาพ ${p}`)}};
ok(rm.imageSet&&an.imageSet&&rm.placeholder?.text,'ต้องระบุ imageSet และ placeholder');
{const f=ec.staff.fatigue,l=ec.staff.leave,[a,b]=ec.time.hours.staffDay,seg=Object.fromEntries(ec.segments.map(s=>[s.id,s.patienceMultiplier]));
 for(const x of an.animals){const day=x.staff.fatiguePerWorkHour*(b-a);ok(day<=ec.staff.mood.overworkedFatigue&&day<f.forcedRestAt,`${x.id} ทำงานคนเดียวเต็มวันแล้วเหนื่อย ${day.toFixed(0)} เกินเกณฑ์`);ok(x.staff.recoveryPerSleepHour*(24-b+a)>=day,`${x.id} นอนแล้วฟื้นไม่หมด`)}
 ok(l.maxShareOffPerDay>1/(l.requestAfterWorkDays+1)&&l.maxShareOffPerDay<1,'โควตาลาต่อวันต้องพอให้ทุกตัวได้หยุดตามรอบ');
 ok(seg.relaxer<seg.traveller&&seg.vip>seg.traveller,'patienceMultiplier คือตัวคูณการเสียความอดทน: สายพักผ่อนต้องต่ำกว่า 1 แขกพิเศษต้องสูงกว่า 1')}
ok(an.animals.length===16&&Object.keys(A).length===16,'ต้องมีสัตว์ 16 ชนิดไม่ซ้ำ');
ok(rm.rooms.length===12&&Object.keys(R).length===12,'ต้องมีห้อง 12 ประเภทไม่ซ้ำ');
ok(Object.keys(I).length===ec.ingredients.length,'วัตถุดิบ id ซ้ำ');
{const o=ec.money.openingSupport;ok(Number.isInteger(o.days)&&o.days>=0&&o.shareOfWagesAndUpkeep>=0&&o.shareOfWagesAndUpkeep<=1&&o.labelTh,'openingSupport: days ต้องเป็นจำนวนเต็มไม่ติดลบ ส่วนแบ่งอยู่ใน 0–1 และมี labelTh')}
// เสียง: audioSet = placeholder คือยังไม่มีไฟล์ จึงไม่ตรวจไฟล์ เมื่อเปลี่ยนเป็นชื่อชุดจะตรวจครบทุกไฟล์
{const all=[...au.music,...au.ambience,...au.sfx], ids=new Set(all.map(x=>x.id)), unit=x=>typeof x==='number'&&x>=0&&x<=1;
 ok(ids.size===all.length,'เสียง id ซ้ำ'); ok(['{set}','{file}'].every(x=>au.audioPath.includes(x)),'audioPath ต้องมี {set} และ {file}');
 for(const [dir,list] of Object.entries({music:au.music,ambience:au.ambience,sfx:au.sfx}))for(const x of list){
  ok(/^[a-z]+(-[a-z]+)*$/.test(x.id)&&x.file===`${dir}/${x.id}.${au.format.type}`,`เสียง ${x.id}: ชื่อไฟล์ต้องเป็น ${dir}/{id}.${au.format.type}`); ok(x.lengthSec>0,`เสียง ${x.id}: ต้องมีความยาว`);
  if(dir!=='music')ok(unit(x.gain),`เสียง ${x.id}: gain ต้องอยู่ใน 0–1`);
  if(dir!=='sfx')ok(x.seasons.length&&x.seasons.every(s=>seasonIds.includes(s))&&x.hours.every(h=>h>=0&&h<=24),`เสียง ${x.id}: ฤดูหรือเวลาไม่ถูกต้อง`);
  if(au.audioSet!=='placeholder'){const p=au.audioPath.replace('{set}',au.audioSet).replace('{file}',x.file);ok(fs.existsSync(path.join(root,p)),`ไม่มีเสียง ${p}`)}}
 for(const x of au.music)ok(x.lengthSec>au.mix.loopCrossfadeSec*2,`เพลง ${x.id} สั้นเกินไปสำหรับการวน`);
 for(const x of au.ambience)ok(x.layer==='room'?x.rooms.length&&x.rooms.every(r=>R[r]):x.layer==='outdoor'&&!x.rooms.length,`เสียง ${x.id}: layer หรือห้องไม่ถูกต้อง`);
 for(const x of au.sfx)ok(['ui','world','notice'].includes(x.scope)&&[1,2,3].includes(x.priority)&&x.cooldownSec>=0&&x.hook&&x.eventTh,`เสียง ${x.id}: scope, priority, cooldownSec, hook หรือ eventTh ไม่ถูกต้อง`);
 const inHours=([a,b],h)=>a<b?h>=a&&h<b:h>=a||h<b;
 for(const [k,list] of [['เพลง',au.music],['เสียงกลางแจ้ง',au.ambience.filter(x=>x.layer==='outdoor')]])for(const s of seasonIds)for(let h=0;h<24;h+=.5)ok(list.filter(x=>x.seasons.includes(s)&&inHours(x.hours,h)).length===1,`${k}: ฤดู ${s} เวลา ${h} ต้องมีหนึ่งไฟล์พอดี`);
 const sfxIds=new Set(au.sfx.map(x=>x.id)); for(const m of Object.values(au.fallbackByKind))for(const id of Object.values(m))ok(id===null||sfxIds.has(id),`fallbackByKind: ไม่รู้จัก ${id}`);
 const {muted,...vol}=au.volume.defaults; ok(muted===false&&Object.values(vol).every(unit)&&Object.keys(au.volume.defaults).every(k=>au.volume.labelsTh[k]),'volume: ค่าเริ่มต้นหรือป้ายไม่ถูกต้อง')}
const brief=fs.readFileSync(path.join(root,'design/design-brief-th.md'),'utf8');
const effectKeys=['speed','quality','patienceGain','sales','wasteRate','xpRate','serviceScore'];
const checkLike=(c,w)=>{
 const need={quietRoom:[],facilityUsed:['room'],consumedTag:['tag'],cleanlinessAtLeast:['room','value'],housekeepingQualityAtLeast:['value'],facilitySizeAtLeast:['room','size'],season:['season'],occupancyAtMost:['room','value'],guestRoomFloorAtLeast:['floor'],all:['checks'],any:['checks']}[c.type];
 ok(need,`${w}: ไม่รู้จักเงื่อนไข ${c.type}`); (need||[]).forEach(k=>ok(c[k]!==undefined,`${w}: ${c.type} ขาด ${k}`));
 if(c.room)ok(R[c.room],`${w}: ไม่มีห้อง ${c.room}`); if(c.tag)ok(tags.has(c.tag),`${w}: ไม่มีสินค้าแท็ก ${c.tag}`);
 if(c.season)ok(seasonIds.includes(c.season),`${w}: ฤดู ${c.season}`); (c.checks||[]).forEach(x=>checkLike(x,w));};
for(const a of an.animals){
 for(const o of ['staff','guest'])image(an,an.spritePath,{id:a.id,outfit:o},a.id);
 const row=brief.split('\n').find(l=>l.startsWith(`| ${a.nameTh} |`)); ok(row,`${a.id}: ไม่พบใน design brief`);
 if(row){const c=row.split('|').map(s=>s.trim());ok(c[2]===a.heightPercent+'%'&&+c[3]===a.spriteHeightPx,`${a.id}: ความสูงไม่ตรง brief`);ok(c[4]===a.personalityTh,`${a.id}: นิสัยไม่ตรง brief`);ok(an.skillLabelsTh[a.staff.primarySkill]===c[5],`${a.id}: ทักษะไม่ตรง brief`)}
 [a.staff.primarySkill,...a.staff.secondarySkills].forEach(s=>ok(an.skillLabelsTh[s]&&roleRoom[s],`${a.id}: ทักษะ ${s} ไม่มีห้อง`));
 Object.keys(a.staff.trait.effects).forEach(k=>ok(effectKeys.includes(k),`${a.id}: ผลนิสัย ${k}`));
 a.guest.favoriteSeasons.forEach(s=>ok(seasonIds.includes(s),`${a.id}: ฤดู ${s}`));
 checkLike(a.guest.primaryLike.check,a.id); checkLike(a.guest.secondaryLike.check,a.id);
}
Object.keys(roleRoom).forEach(k=>ok(an.skillLabelsTh[k],`หน้าที่ ${k} ไม่มีชื่อ`));
for(const r of rm.rooms){
 for(const k of ['slotCost','upkeepPerDay','capacity','quality','ambience','chargePerGuest'])ok(r[k].length===3&&(k==='chargePerGuest'||k==='ambience'||r[k].every((x,i)=>!i||x>r[k][i-1])),`${r.id}.${k} ต้องมี 3 ค่าและเพิ่มตามขนาด`);
 r.staff.roles.slice(1).forEach(x=>ok(rm.supportRoleEffects[x],`${r.id}: หน้าที่เสริม ${x} ไม่มีผล`));
 r.staff.min.forEach((m,i)=>ok(m<=r.staff.recommended[i],`${r.id}: พนักงานขั้นต่ำเกินจำนวนแนะนำ`));
 for(const s of [1,2,3])image(rm,rm.imagePath,{id:r.id,blocks:s*rm.grid.blocksPerSlot},r.id);
}
for(const [k,w] of Object.entries(ec.satisfaction.weights))ok(Math.abs(sum(Object.values(w))-1)<1e-9,`น้ำหนัก ${k} รวมไม่ได้ 1`);
for(const s of ec.segments){ok(Math.abs(sum(Object.values(s.partySizeChance))-1)<1e-9,`${s.id}: ขนาดกลุ่มรวมไม่ได้ 1`);if(s.stay==='overnight')ok(Math.abs(sum(Object.values(s.nightsChance))-1)<1e-9,`${s.id}: จำนวนคืนรวมไม่ได้ 1`);Object.keys(s.activityChance).forEach(k=>ok(ec.demand.optionalRoomTypes.includes(k),`${s.id}: กิจกรรม ${k}`))}
for(const m of ec.menu){ok(R[m.madeAt],`${m.id}: madeAt`);Object.keys(m.ingredients).forEach(i=>ok(I[i],`${m.id}: วัตถุดิบ ${i}`));m.seasons.forEach(s=>ok(seasonIds.includes(s),`${m.id}: ฤดู`));ok(m.price>dishCost(m)*1.5,`${m.id}: กำไรต่อจานต่ำ`)}
for(const s of ec.souvenirs)ok(s.price>s.cost,`${s.id}: ขายขาดทุน`);
for(const s of ec.seasons)for(const k of Object.keys(s.activityMultiplier))ok(R[k],`${s.id}: ห้อง ${k}`);
ec.staff.starter.forEach(s=>ok(A[s]?.minReputation<=ec.reputation.start,`พนักงานเริ่มต้น ${s}`));
{const G=rm.grid,st=rm.stairs; ok(G.columns===28&&G.blockWidthPx===192&&G.blocksPerSlot===2&&G.maxFloors===null,'กริดต้องกว้าง 28 บล็อก (บล็อกละ 192 px) ห้องเริ่มที่ 2 บล็อก และไม่จำกัดจำนวนชั้น'); ok(st.widthBlocks===1&&st.widthBlocks*G.blockWidthPx===st.widthPx&&st.heightPx===G.blockHeightPx,'ขนาดบันไดไม่ตรงกริด');
 ok(st.imageSet,'บันไดต้องระบุ imageSet'); image(st,st.imagePath,{},'stairs');}
{const L=rm.starterLayout,W=x=>x.room==='stairs'?rm.stairs.widthBlocks:rm.grid.blocksPerSlot,over=(a,b)=>Math.max(0,Math.min(a.column+W(a),b.column+W(b))-Math.max(a.column,b.column));
 const on=f=>L.filter(x=>x.floor===f), below=x=>sum(on(x.floor-1).map(y=>over(x,y)));
 L.forEach(x=>{ok(Number.isInteger(x.column)&&x.column>=0&&x.column+W(x)<=rm.grid.columns,`ผังเริ่มต้น ${x.room} อยู่นอกกริด`);
  ok(!on(x.floor).some(y=>y!==x&&over(x,y)>0),'ผังเริ่มต้นซ้อนกัน');
  ok(x.column===Math.min(...on(x.floor).map(y=>y.column))||on(x.floor).some(y=>y.column+W(y)===x.column),'ผังเริ่มต้นมีช่องโหว่')});
 L.forEach(x=>{ok(x.room==='stairs'||R[x.room]?.unlockReputation<=ec.reputation.start,`ผังเริ่มต้น ${x.room}`);ok(x.floor===1||below(x)>=W(x),'ผังเริ่มต้นไม่มีฐานรองรับ')})}
// เมนูจัดการ: ทุกการอ้างอิงต้องมีจริง และเกณฑ์แสดงผลต้องตรงกับกฎเกม
{const tabs=new Map(mn.menus.flatMap(m=>m.tabs.map(t=>[m.id+'.'+t.id,t]))), E=ec.staff, same=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),`menus: ${m}`), uniq=(a,m)=>ok(new Set(a).size===a.length,`menus: ${m} ซ้ำ`);
 const at=(o,b,k)=>o.bands[b].find(x=>x.id===k)?.below, icon=i=>ok(fs.existsSync(path.join(root,'design/ui/icons',i+'.png')),`menus: ไม่มีไอคอน ${i}`);
 same(mn.menus.map(m=>m.id),['staff','food','guests'],'ต้องมีสามเมนู'); mn.menus.forEach(m=>{icon(m.icon);ok(m.tabs.some(t=>t.id===m.defaultTab),`menus: ${m.id} defaultTab`)});
 uniq(mn.actions.map(a=>a.id),'action'); uniq(mn.alerts.map(a=>a.id),'alert');
 mn.actions.forEach(a=>{ok(tabs.has(a.tab),`menus: ${a.id} แท็บ ${a.tab}`);ok(a.effectTh,`menus: ${a.id} ไม่มีผล`);a.blockedWhen.forEach(b=>ok(mn.blockedReasonsTh[b],`menus: เหตุผล ${b}`))});
 Object.keys(mn.blockedReasonsTh).forEach(b=>ok(mn.actions.some(a=>a.blockedWhen.includes(b)),`menus: เหตุผล ${b} ไม่มีที่ใช้`));
 mn.details.forEach(d=>d.openFrom.forEach(t=>ok(tabs.has(t),`menus: ${d.id} เปิดจาก ${t}`)));
 mn.alerts.forEach(a=>{ok(tabs.has(a.menu+'.'+a.tab),`menus: ${a.id} แท็บ`);ok(mn.metricsTh[a.when.metric],`menus: ตัววัด ${a.when.metric}`)});
 Object.keys(mn.metricsTh).forEach(k=>ok(mn.alerts.some(a=>a.when.metric===k),`menus: ตัววัด ${k} ไม่มีที่ใช้`));
 for(const o of [mn.staff,mn.food,mn.guests])for(const [k,b] of Object.entries(o.bands)){b.forEach((x,i)=>{ok(!i||x.below===null||x.below>b[i-1].below,`menus: แถบ ${k} ไม่เรียง`);if(x.icon)icon(x.icon)});ok([101,null].includes(b.at(-1).below),`menus: แถบ ${k} ไม่ครบช่วง`)}
 same(mn.staff.bands.fatigue.map(b=>b.below),E.fatigue.efficiencyBands.map(b=>b.below),'แถบความเหนื่อยไม่ตรงกฎ');
 same([at(mn.staff,'mood','burnout'),at(mn.staff,'mood','low'),at(mn.staff,'mood','fine')],[E.leave.moodBreakBelow,E.mood.lowBelow,E.mood.highFrom],'แถบอารมณ์ไม่ตรงกฎ');
 same(at(mn.guests,'patience','irritated'),ec.patience.irritatedBelow,'แถบความอดทนไม่ตรงกฎ');
 same(mn.guests.bands.satisfaction.map(b=>b.below).slice(0,4),[2,3,4,5].map(k=>ec.reviews.starMinSatisfaction[k]),'แถบความพึงพอใจไม่ตรงเกณฑ์ดาว');
 same(at(mn.food,'freshness','last'),ec.food.freshnessAtLastDay+1,'แถบความสดไม่ตรงกฎ');
 mn.staff.autoAssign.roomPriority.forEach(x=>ok(R[x],`menus: ห้อง ${x}`)); same([...mn.staff.autoAssign.roomPriority].sort(),rm.rooms.filter(x=>x.staff.roles.length).map(x=>x.id).sort(),'ลำดับจัดคนไม่ครบห้อง');
 same(Object.keys(mn.guests.reviews.templatesTh),Object.keys(ec.satisfaction.factorLabelsTh),'ข้อความรีวิวไม่ครบปัจจัย');
 ec.demand.optionalRoomTypes.forEach(x=>ok(mn.guests.needsTh[x],`menus: ความต้องการ ${x}`));
 const P0=mn.playerDefaults, M0=P0.activeMenu.map(id=>ec.menu.find(m=>m.id===id)); same(Object.keys(P0.priceMultipliers),ec.pricing.categories,'หมวดราคาไม่ตรง economy');
 ok(M0.every(m=>m&&m.unlockReputation<=ec.reputation.start&&(!m.seasons.length||m.seasons.includes(ec.time.startSeason))&&rm.starterLayout.some(x=>x.room===m.madeAt)),'menus: เมนูตั้งต้นยังขายไม่ได้'); ok(M0.length<=ec.food.maxActiveMenu,'menus: เมนูตั้งต้นเกินเพดาน');
 ['breakfast','lunch','dinner'].forEach(x=>ok(M0.some(m=>m?.meals.includes(x)),`menus: มื้อ ${x} ไม่มีเมนูตั้งต้น`));}
function dishCost(m){return sum(Object.entries(m.ingredients).map(([i,q])=>I[i].unitCost*q))}

// ---------- จำลองรายวันแบบสุ่มหลายรอบ (จัดกลุ่มเข้าห้อง เวลาเดิน วันลา และเก็บเงินแขกค้างคืนตอนเช็กเอาต์)
const B=ec.balanceScenario, S=ec.satisfaction, Q=an.skillLevels.qualityByLevel[an.skillLevels.start.primary-1];
const groups=n=>[...Array(Math.floor(n/3)).fill(3),...(n%3?[n%3]:[])];
const wavg=(n,key,r,w='capacity')=>{const g=groups(n);return sum(g.map(s=>r[key][s-1]*r[w][s-1]))/sum(g.map(s=>r[w][s-1]))};
const total=(n,arr)=>sum(groups(n).map(s=>arr[s-1]));
const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=(rand,w)=>{let x=rand()*sum(Object.values(w));for(const [k,v] of Object.entries(w))if((x-=v)<0)return k;return Object.keys(w).at(-1)};
const ramp=day=>{const o=ec.demand.openingRamp;return Math.min(1,o.startMultiplier+(1-o.startMultiplier)*(day-1)/(o.fullDay-1))};
function run(rand){
 const n={}; rm.starterLayout.forEach(x=>n[x.room]=(n[x.room]||0)+1);
 const staff=[...ec.staff.starter]; let cash=ec.money.startingCash, rep=ec.reputation.start, step=0, loan=0, loans=0, stays=[]; const hired=staff.map(()=>1), rows=[]; const log=[];
 for(let day=1;day<=B.days;day++){
  const se=ec.seasons[Math.floor((day-1)/ec.time.daysPerSeason)%4];
  const has=id=>n[id]>0;
  const crew=id=>staff.filter(a=>roleRoom[A[a].staff.primarySkill]===id).length;
  const ratio=id=>{const t=total(n[id]||0,R[id].staff.recommended);return t?Math.min(1,crew(id)/t):1};
  const cap=id=>has(id)?total(n[id],R[id].capacity)*(R[id].staff.min[0]===0?1:ratio(id)):0;
  const f=S.facilityBlend, cond=rm.condition.effectivenessAtZero+(1-rm.condition.effectivenessAtZero)*B.assumedCondition/100;
  const score=id=>(f.roomQuality*wavg(n[id],'quality',R[id])+f.staffQuality*(R[id].staff.recommended[0]?Q:wavg(n[id],'quality',R[id])))*cond;
  const vari=1+ec.demand.varietyBonusPerOptionalRoomType*ec.demand.optionalRoomTypes.filter(has).length;
  const D=ec.demand, seg=ec.segments.filter(s=>s.stay==='overnight'&&rep>=s.minReputation), W=sum(seg.map(s=>s.weight));
  const mix=fn=>sum(seg.map(s=>s.weight*fn(s)))/W, day0=ec.segments.find(s=>s.stay==='day');
  const beds=total(n['guest-room'],R['guest-room'].capacity), whole=x=>Math.floor(x)+(rand()<x%1?1:0);
  const swing=()=>D.dailyRandomRange[0]+rand()*(D.dailyRandomRange[1]-D.dailyRandomRange[0]), pull=se.demandMultiplier*vari*ramp(day);
  // เวลาเดิน: ระยะเฉลี่ยราวหนึ่งในสามของความกว้างอาคาร บวกขึ้นลงบันไดเมื่อข้ามชั้น
  const floors=Math.max(1,n.stairs), blocks=(sum(Object.values(n))-n.stairs)*rm.grid.blocksPerSlot+n.stairs*rm.stairs.widthBlocks, gm=60/ec.time.realSecondsPerGameHour;
  const trip=blocks/floors/3*rm.grid.blockWidthPx/ec.time.walkPxPerRealSecond*gm+(1-1/floors)*rm.stairs.climbRealSeconds*gm;
  const H=ec.time.hours, useOf=id=>R[id].useMinutes+trip, chance=(s,id)=>Math.min(1,s.activityChance[id]*(se.activityMultiplier[id]||1)), actNeed=s=>sum(D.optionalRoomTypes.filter(has).map(id=>chance(s,id)*useOf(id)));
  const fitTime=(left,need)=>need>0?clamp(left/need,0,1):1;
  // เช้า: แขกคืนก่อนกินมื้อเช้า แล้วกลุ่มที่ครบคืนจ่ายบิล
  const slept=stays, bf=sum(slept.map(p=>p.size*p.seg.meals.breakfast));
  const free=groups(n['guest-room']).map(s=>R['guest-room'].capacity[s-1]);
  const leaving=slept.filter(p=>p.left===1); stays=slept.filter(p=>p.left>1).map(p=>({...p,left:p.left-1})); stays.forEach(p=>{free[p.group]-=p.size});
  // เย็น: กลุ่มใหม่ต้องมีห้องที่วางได้ทั้งกลุ่ม และแม่บ้านต้องจัดฟูกทัน
  const housekeepers=staff.filter(a=>A[a].staff.primarySkill==='housekeeping').length;
  let ask=whole((D.overnightBase+D.overnightPerReputation*rep)*pull*swing()), ready=Math.floor(housekeepers*7*60/R['guest-room'].cleaningMinutesPerFuton), arrivals=0, lost=0;
  while(ask>0){
   const sid=pick(rand,Object.fromEntries(seg.map(x=>[x.id,x.weight]))), s=seg.find(x=>x.id===sid), size=Math.min(ask,+pick(rand,s.partySizeChance)); ask-=size;
   const g=free.map((v,k)=>[v,k]).filter(([v])=>v>=size).sort((x,y)=>x[0]-y[0])[0];
   if(!g||ready<size){lost+=size;continue}
   free[g[1]]-=size; ready-=size; arrivals+=size; stays.push({seg:s,size,group:g[1],left:+pick(rand,s.nightsChance),bill:0});
  }
  const occ=sum(stays.map(p=>p.size)), inn=fn=>sum(stays.map(p=>p.size*fn(p.seg)));
  const onsenUses=sum(stays.map(p=>p.size*p.seg.onsenVisits/sum(Object.entries(p.seg.nightsChance).map(([k,q])=>k*q))));
  const dayWant=whole((D.dayVisitorBase+D.dayVisitorPerReputation*rep)*pull*swing());
  const onsenDay=cap('onsen')*9*60/R.onsen.useMinutes*.7;
  const dayV=Math.min(dayWant,Math.max(0,onsenDay-onsenUses*.4));
  const onsenUtil=(dayV+onsenUses*.4)/(onsenDay||1);
  const meal=(m,q)=>{const h=ec.time.hours[m],c=Math.min(cap('restaurant')*(h[1]-h[0])*60/(R.restaurant.useMinutes+10),cap('kitchen')*(h[1]-h[0])*60/24*.8);return{q:Math.min(q,c),u:q/(c||1)}};
  const hoursIn=[...Array(14)].map((_,k)=>H.dayArrival[0]+(k+.5)*(H.dayArrival[1]-H.dayArrival[0])/14), startIn=R.reception.useMinutes+trip;
  const lunchReach=avg(hoursIn.map(h=>h*60+startIn<=H.lunch[1]*60-R.restaurant.useMinutes?1:0));
  const dayFit=avg(hoursIn.map(h=>fitTime((H.dayVisitorLeaveBy-h)*60-startIn*2-useOf('onsen')-day0.meals.lunch*lunchReach*useOf('restaurant'),actNeed(day0))));
  const eve=(H.leisure[1]-avg(H.overnightArrival))*60-startIn, stayFit=s=>fitTime(eve-useOf('onsen')-s.meals.dinner*useOf('restaurant'),actNeed(s));
  const M={breakfast:meal('breakfast',bf),lunch:meal('lunch',dayV*day0.meals.lunch*lunchReach),dinner:meal('dinner',inn(s=>s.meals.dinner))};
  const dishes=(m)=>ec.menu.filter(d=>d.meals.includes(m)&&rep>=d.unlockReputation&&(!d.seasons.length||d.seasons.includes(se.id)));
  let food=0,ingr=0,cogs=0,souv=0,svc=0; const waste=1+ec.food.cookingWasteRate+ec.food.leftoverWasteRate+ec.food.autoOrderBuffer*.3;
  for(const m of Object.keys(M)){food+=M[m].q*avg(dishes(m).map(d=>d.price));ingr+=M[m].q*avg(dishes(m).map(dishCost))*waste}
  const actIn=id=>inn(s=>chance(s,id)*stayFit(s)), actDay=id=>dayV*chance(day0,id)*dayFit;
  const act=id=>has(id)?Math.min(actIn(id)+actDay(id),cap(id)*10*60/R[id].useMinutes*.7):0;
  const tea=act('tea-room'), td=dishes('tea'); food+=tea*avg(td.map(d=>d.price)); ingr+=tea*avg(td.map(dishCost))*waste;
  const goods=ec.souvenirs.filter(s=>rep>=s.unlockReputation), ga=sum(goods.map(s=>s.appeal))||1, sq=act('souvenir-shop')*avg([day0,...seg].map(s=>s.souvenirItems));
  souv=sq*sum(goods.map(s=>s.price*s.appeal))/ga; cogs=sq*sum(goods.map(s=>s.cost*s.appeal))/ga;
  for(const id of ['yukata-rental','massage'])if(has(id))svc+=act(id)*wavg(n[id],'chargePerGuest',R[id]);
  const room=occ*wavg(n['guest-room'],'chargePerGuest',R['guest-room'])*se.roomPriceMultiplier, onsen=dayV*wavg(n.onsen,'chargePerGuest',R.onsen)*se.onsenTicketMultiplier;
  // ลาพัก: ทำงานครบแล้วหยุดหนึ่งวัน ห้องที่มีคนเดียวต้องใช้คนช่วยรายวัน
  const lv=ec.staff.leave, offRate=1/(lv.requestAfterWorkDays+1), sole=a=>{const id=roleRoom[A[a].staff.primarySkill];return R[id].staff.min[0]>0&&crew(id)===1};
  const wages=sum(staff.map((a,k)=>{const w=A[a].staff.wagePerDay;return day-hired[k]<lv.requestAfterWorkDays?w:w*(1-offRate*(1-lv.paidShareOfWage))+(sole(a)?offRate*ec.staff.tempHelper.wagePerDay:0)}));
  const upkeep=(sum(rm.rooms.map(r=>total(n[r.id]||0,r.upkeepPerDay)))+n.stairs*rm.stairs.upkeepPerDay)*se.upkeepMultiplier;
  const slots=sum(Object.values(n)), rc=rm.condition;
  const points=slots*(rc.decayPerDay+rc.decayPerUse*6), cover=has('workshop')?total(n.workshop,R.workshop.capacity)*ratio('workshop')/slots:0;
  const repair=points*(Math.min(1,cover)*rc.workshopCostPerPointPerSlot+(1-Math.min(1,cover))*rc.outsourceCostPerPointPerSlot);
  // แยกรายรับ: แขกไปกลับจ่ายวันนี้ แขกค้างคืนสะสมในบิลแล้วจ่ายเช้าวันออก
  const sold={room,onsen,food,souv,svc}, part=(id,x)=>act(id)?x*actDay(id)/(actIn(id)+actDay(id)):0, price=m=>avg(dishes(m).map(d=>d.price));
  const payDay=onsen+M.lunch.q*price('lunch')+part('tea-room',tea*price('tea'))+part('souvenir-shop',souv)+['yukata-rental','massage'].reduce((x,id)=>x+(has(id)?part(id,act(id)*wavg(n[id],'chargePerGuest',R[id])):0),0);
  const bfPay=M.breakfast.q*price('breakfast'), late=sum(Object.values(sold))-payDay-bfPay, bfEach=bf?bfPay/bf:0;
  const payOut=sum(leaving.map(p=>p.bill+bfEach*p.size*p.seg.meals.breakfast));
  stays.forEach(p=>{p.bill+=occ?late*p.size/occ:0;});
  slept.filter(p=>p.left>1).forEach((p,k)=>{stays[k].bill+=bfEach*p.size*p.seg.meals.breakfast});
  const OS=ec.money.openingSupport, support=day<=OS.days?OS.shareOfWagesAndUpkeep*(wages+upkeep):0;
  const income={day:payDay,overnight:payOut}, cost={wages,ingr:ingr+cogs,upkeep:upkeep+repair}, net=sum(Object.values(income))+support-sum(Object.values(cost));
  // ความพึงพอใจตามสูตรหัวข้อ 3
  const wait=u=>Math.max(0,(u-.7)*60), prompt=u=>clamp(100-wait(u)*S.promptnessLossPerWaitMinute);
  const mealU=(M.breakfast.u+M.lunch.u+M.dinner.u)/3, fb=ec.food.qualityBlend, rb=ec.food.restaurantBlend;
  const dq=avg(dishes('dinner').map(d=>fb.base*d.baseQuality+fb.cook*Q+fb.freshness*B.assumedFreshness+(d.tags.includes('seasonalMeal')?ec.food.seasonalDishBonus:0)));
  const amb=clamp(S.facilitiesBase+sum(rm.rooms.map(r=>{const g=groups(n[r.id]||0).map(s=>r.ambience[s-1]).sort((a,b)=>b-a);return g.length?g[0]+S.extraSameTypeAmbienceRate*sum(g.slice(1)):0})));
  const acts=D.optionalRoomTypes.filter(has).map(score);
  const F={room:score('guest-room'),onsen:score('onsen')-(onsenUtil>S.crowdedAbove?S.crowdedPenalty:0),food:rb.dish*dq+rb.restaurant*score('restaurant'),cleanliness:B.assumedCleanliness,service:S.serviceBlend.staffQuality*Q+S.serviceBlend.promptness*prompt(mealU),facilities:S.facilitiesBlend.ambience*amb+S.facilitiesBlend.activities*(acts.length?avg(acts):S.facilitiesBase),value:S.valueBase};
  const like=B.primaryLikeMetShare*S.primaryLikeBonus+B.secondaryLikeMetShare*S.secondaryLikeBonus, annoy=clamp(15+wait(mealU)*.5)*S.patiencePenaltyRate;
  const sat=k=>clamp(sum(Object.entries(S.weights[k]).map(([x,w])=>w*F[x]))+like-annoy);
  const tier=ec.reputation.tiers.findLast(x=>rep>=x.min).expectationOffset, so=clamp(sat('overnight')+mix(s=>s.expectationOffset)+tier), sd=clamp(sat('day')+day0.expectationOffset+tier);
  const cdf=(x,m)=>1/(1+Math.exp(-1.7*(x-m)/8)); const star=ec.reviews.starMinSatisfaction,rd=ec.reviews.reputationDelta;
  const exp=m=>sum([5,4,3,2,1].map(k=>(1-cdf(k===1?-999:star[k],m)-(k===5?0:1-cdf(star[k+1],m)))*rd[k]*(rd[k]>0?1-rep/100:1)));
  const repBefore=rep; rep=clamp(rep+Math.max(-ec.reviews.maxDailyLoss,ec.reviews.chance*(arrivals*exp(so)+dayV*exp(sd))));
  cash+=net; if(net>0&&loan>0){const x=Math.min(loan,net*ec.money.safetyLoan.repayShareOfDailyProfit);cash-=x;loan-=x}
  const SL=ec.money.safetyLoan; if(cash<SL.triggerCashBelow&&loan+SL.amount<=SL.maxOutstanding){cash+=SL.amount;loan+=SL.amount;loans++}
  const bought=[];
  while(step<B.steps.length&&bought.length<B.maxStepsPerDay){
   const s=B.steps[step], base=n[s.room]||0; let c=0;
   for(let i=1;i<=s.slots;i++)c+=s.room==='stairs'?rm.stairs.slotCost:R[s.room].slotCost[(base+i-1)%3];
   c+=sum(s.hire.map(h=>A[h].staff.wagePerDay*ec.staff.hireFeeDays));
   const need=Math.max(s.room==='stairs'?0:R[s.room].unlockReputation,...s.hire.map(h=>A[h].minReputation),0);
   if(rep<need||cash-c<B.reserveCash)break;
   cash-=c; n[s.room]=base+s.slots; staff.push(...s.hire); s.hire.forEach(()=>hired.push(day+1)); bought.push(s); step++;
   log.push({day,text:(s.room==='stairs'?rm.stairs.nameTh:R[s.room].nameTh)+' +'+s.slots,cost:c});
  }
  rows.push({day,season:se,rep:repBefore,occ,beds,dayV,rev:sum(Object.values(income)),wages,ingr:cost.ingr,upkeep:cost.upkeep,support,net,cash,sat:arrivals+dayV?(so*arrivals+sd*dayV)/(arrivals+dayV):so,lost,trip,dayFit,loans,made:sum(Object.values(sold)),staff:staff.length,slots:sum(Object.values(n)),income,onsenUtil,mealU});
 }
 ok((sum(Object.values(n))-n.stairs)*rm.grid.blocksPerSlot+n.stairs*rm.stairs.widthBlocks<=Math.min(rm.grid.maxFloors??Infinity,n.stairs)*rm.grid.columns,'แผนจำลองใช้บล็อกเกินกริด');
 return{rows,log,done:step};
}
// รวมหลายรอบ: ค่าเฉลี่ยรายวัน ช่วง 10–90% และวันซื้อมัธยฐาน
function simulate(){
 const O=B.realism, all=[...Array(O.runs)].map((_,k)=>run(rng(O.seed+k*7919))), q=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))];
 const rows=all[0].rows.map((r0,d)=>{const col=k=>all.map(x=>x.rows[d][k]), o={day:r0.day,season:r0.season};
  for(const k of Object.keys(r0))if(typeof r0[k]==='number'&&k!=='day')o[k]=avg(col(k));
  for(const k of ['rev','net','cash'])o[k+'Range']=[q(col(k),.1),q(col(k),.9)]; return o});
 const log=B.steps.map((s,k)=>{const days=all.map(x=>x.log[k]?.day).filter(Boolean);return days.length>=O.runs/2?{day:q(all.map(x=>x.log[k]?.day??Infinity),.5),text:all.find(x=>x.log[k]).log[k].text}:null}).filter(Boolean);
 const loanShare=avg(all.map(x=>x.rows.at(-1).loans>0?1:0));
 ok(loanShare<=O.maxLoanShare,`แผนจำลองต้องกู้เงินช่วยเหลือ ${Math.round(loanShare*100)}% ของรอบ`); ok(rows.at(-1).rep<100,'ชื่อเสียงเต็มเร็วเกินไป');
 ok(rows[0].net>=-O.maxDayOneLoss,`วันแรกขาดทุนเฉลี่ย ¥${Math.round(-rows[0].net)} เกิน ¥${O.maxDayOneLoss}`);
 O.positiveDays.forEach(d=>ok(rows[d-1].net>0,`วันที่ ${d} กำไรเฉลี่ยต้องเป็นบวก (ได้ ¥${Math.round(rows[d-1].net)})`));
 return{rows,log,done:log.length,loanShare};
}
const sim=simulate();

// ---------- ตาราง
const N=x=>Math.round(x).toLocaleString('en-US'), P=x=>Math.round(x*100)+'%', X=x=>'×'+x, tri=a=>a.map(N).join(' / ');
const T=(h,rows)=>[`| ${h.join(' | ')} |`,`|${h.map(()=>'---').join('|')}|`,...rows.map(r=>`| ${r.join(' | ')} |`)].join('\n');
const sName=id=>ec.seasons.find(s=>s.id===id).nameTh, hr=h=>String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round(h%1*60)).padStart(2,'0'), span=k=>ec.time.hours[k].map(hr).join('–');
const sk=x=>an.skillLabelsTh[x], t=ec.time, sf=ec.staff, sv=S, pa=ec.patience;
const effTh={speed:v=>`เร็ว ${v>0?'+':''}${P(v)}`,quality:v=>`คุณภาพ ${v>0?'+':''}${v}`,patienceGain:v=>`ความอดทนแขก ${v>0?'+':''}${v}`,sales:v=>`ยอดขาย +${P(v)}`,wasteRate:v=>`ของเสีย/วัสดุ ${P(v)}`,xpRate:v=>`ประสบการณ์ +${P(v)}`,serviceScore:v=>`คะแนนบริการ +${v}`};
const reasonTh={checkIn:'รอเช็กอิน',roomNotReady:'ห้องพักยังไม่พร้อม',onsen:'รอบ่อ',food:'รออาหาร (รวมรอโต๊ะ)',checkout:'รอจ่ายเงิน',activity:'รอกิจกรรมอื่น'};
const eventTh={needUnavailable:'ไม่มีบริการที่ตั้งใจมาใช้ / รอจนเลิกคิว',dirtyFacility:'เจอห้องสกปรก',menuSoldOut:'เมนูหมดทั้งหมด',noisyNight:'ห้องข้างกันเสียงดังตอนนอน',overcrowded:'ห้องแน่น'};
const tab={
 time:()=>T(['ค่า','เริ่มต้น'],[['1 วันในเกม',`${t.dayRealSeconds} วินาทีจริงที่ 1× (${t.dayRealSeconds/60} นาที) และ ${t.dayRealSeconds/2} วินาทีที่ 2×`],['1 ชั่วโมงในเกม',`${t.realSecondsPerGameHour} วินาทีจริง`],['1 ฤดู / 1 ปี',`${t.daysPerSeason} วัน / ${t.daysPerSeason*4} วัน (${t.daysPerSeason*t.dayRealSeconds/60} / ${t.daysPerSeason*4*t.dayRealSeconds/60} นาทีจริงที่ 1×)`],['เริ่มเกม',`วันที่ ${t.startDay} ฤดู${sName(t.startSeason)} เวลา ${hr(t.startHour)}`],['พนักงานทำงาน',span('staffDay')],['ออนเซ็นเปิด',span('onsen')],['เช้า / กลางวัน / เย็น',['breakfast','lunch','dinner'].map(span).join(' / ')],['กิจกรรมอื่น',span('leisure')],['แขกไปกลับมาถึง / ต้องออกภายใน',span('dayArrival')+' / '+hr(t.hours.dayVisitorLeaveBy)],['แขกค้างคืนมาถึง / ออก',span('overnightArrival')+' / '+span('checkOut')],['แขกนอน',span('guestSleep')],['ปิดบัญชีรายวัน',hr(t.hours.ledgerClose)]]),
 seasons:()=>T(['ฤดู','จำนวนลูกค้า','ราคาห้อง','ตั๋วออนเซ็น','ค่าบำรุง','กิจกรรมที่เปลี่ยน','สัตว์ที่มาบ่อยขึ้น'],ec.seasons.map(s=>[s.nameTh,X(s.demandMultiplier),X(s.roomPriceMultiplier),X(s.onsenTicketMultiplier),X(s.upkeepMultiplier),Object.entries(s.activityMultiplier).map(([k,v])=>R[k].nameTh+' '+X(v)).join(', '),an.animals.filter(a=>a.guest.favoriteSeasons.includes(s.id)).map(a=>a.nameTh).join(', ')])),
 roomcost:()=>T(['ห้อง','2 บล็อกแรก','ขยายเป็น 4 บล็อก','ขยายเป็น 6 บล็อก','รวมห้อง 2/4/6 บล็อก','ค่าบำรุงต่อวัน 2/4/6 บล็อก','ชื่อเสียงขั้นต่ำ'],[...rm.rooms.map(r=>[r.nameTh,...r.slotCost.map(N),tri(r.slotCost.map((_,i)=>sum(r.slotCost.slice(0,i+1)))),tri(r.upkeepPerDay),r.unlockReputation]),[rm.stairs.nameTh+' (ต่อบล็อก)',N(rm.stairs.slotCost),'–','–','–',N(rm.stairs.upkeepPerDay),rm.stairs.unlockReputation]]),
 money:()=>T(['ค่า','เริ่มต้น'],[['เงินเริ่มต้น','¥'+N(ec.money.startingCash)],['คืนเงินเมื่อรื้อ',P(rm.construction.refundRate)+' ของราคาที่จ่ายจริง'],['ค่าย้าย',P(rm.construction.moveFeeRate)+' ของราคาที่จ่ายจริง'],['ปรับราคาขาย',`${X(ec.pricing.playerMultiplier.min)} ถึง ${X(ec.pricing.playerMultiplier.max)} ทีละ ${ec.pricing.playerMultiplier.step}`],['เงินสนับสนุนวันเปิดร้าน',`${P(ec.money.openingSupport.shareOfWagesAndUpkeep)} ของค่าจ้างและค่าบำรุง เฉพาะ ${ec.money.openingSupport.days} วันแรก ไม่ต้องคืน`],['เงินช่วยเหลือ',`¥${N(ec.money.safetyLoan.amount)} ต่อครั้ง ค้างได้ไม่เกิน ¥${N(ec.money.safetyLoan.maxOutstanding)} ไม่มีดอกเบี้ย คืน ${P(ec.money.safetyLoan.repayShareOfDailyProfit)} ของกำไรรายวัน`],['ซ่อมโดยช่างนอก / ห้องซ่อมเอง',`¥${rm.condition.outsourceCostPerPointPerSlot} / ¥${rm.condition.workshopCostPerPointPerSlot} ต่อ 1 คะแนนสภาพต่อช่องห้อง`],['ค่าจ้างแรกเข้า',`${sf.hireFeeDays} เท่าของค่าจ้างรายวัน`]]),
 charges:()=>T(['บริการ','2 บล็อก','4 บล็อก','6 บล็อก','หน่วย'],rm.rooms.filter(r=>r.chargePerGuest[0]).map(r=>[r.nameTh,...r.chargePerGuest.map(N),r.id==='guest-room'?'ต่อแขกต่อคืน':r.id==='onsen'?'ตั๋ววันของแขกไปกลับ':'ต่อครั้ง'])),
 weights:()=>T(['ปัจจัย','แขกค้างคืน','แขกไปกลับ'],Object.entries(sv.factorLabelsTh).map(([k,l])=>[l,P(sv.weights.overnight[k]),P(sv.weights.day[k])])),
 reviews:()=>T(['ดาว','คะแนนความพึงพอใจตั้งแต่','ผลต่อชื่อเสียงต่อรีวิว'],[5,4,3,2,1].map(k=>[k,ec.reviews.starMinSatisfaction[k],(ec.reviews.reputationDelta[k]>0?'+':'')+ec.reviews.reputationDelta[k]])),
 tiers:()=>T(['ชื่อเสียง','ระดับ','แขกค้างคืนใหม่/วัน (ฐาน)','แขกไปกลับ/วัน (ฐาน)','ความคาดหวังเพิ่ม (หักคะแนน)','ห้องที่ปลดล็อกในช่วงนี้','กลุ่มลูกค้าใหม่'],ec.reputation.tiers.map((x,i,a)=>{const hi=a[i+1]?.min??101,inn=v=>v>=x.min&&v<hi;return[`${x.min}–${Math.min(100,hi-1)}`,x.nameTh,N(ec.demand.overnightBase+ec.demand.overnightPerReputation*x.min),N(ec.demand.dayVisitorBase+ec.demand.dayVisitorPerReputation*x.min),x.expectationOffset,rm.rooms.filter(r=>inn(r.unlockReputation)).map(r=>`${r.nameTh} (${r.unlockReputation})`).join(', ')||'–',ec.segments.filter(s=>inn(s.minReputation)).map(s=>`${s.nameTh} (${s.minReputation})`).join(', ')||'–']})),
 segments:()=>T(['กลุ่ม','น้ำหนักสุ่ม','คืน','แช่บ่อ (รอบ)','มื้ออาหาร','ไวต่อราคา','คูณการเสียความอดทน','คาดหวัง','กิจกรรมเด่น'],ec.segments.map(s=>[s.nameTh,s.stay==='day'?'แยกคิว':s.weight,Object.entries(s.nightsChance).map(([k,p])=>`${k} คืน ${P(p)}`).join(', ')||'ไม่ค้าง',s.onsenVisits,Object.entries(s.meals).map(([k,p])=>`${{breakfast:'เช้า',lunch:'กลางวัน',dinner:'เย็น'}[k]} ${P(p)}`).join(', '),X(s.priceSensitivity),X(s.patienceMultiplier),s.expectationOffset,Object.entries(s.activityChance).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,p])=>`${R[k].nameTh} ${P(p)}`).join(', ')])),
 animalstaff:()=>T(['สัตว์ (id)','สูง','นิสัย','ความสามารถประจำตัว','ทักษะหลัก','ทักษะรอง','ค่าจ้าง/วัน','เหนื่อย/ชม.','ฟื้นตอนนอน/ชม.','เดิน','ชื่อเสียงขั้นต่ำ'],an.animals.map(a=>[`${a.nameTh} (\`${a.id}\`)`,`${a.heightPercent}%`,a.personalityTh,`${a.staff.trait.nameTh}: ${Object.entries(a.staff.trait.effects).map(([k,v])=>effTh[k](v)).join(', ')}`,sk(a.staff.primarySkill),a.staff.secondarySkills.map(sk).join(', '),N(a.staff.wagePerDay),a.staff.fatiguePerWorkHour,a.staff.recoveryPerSleepHour,X(a.staff.walkSpeedMultiplier),a.minReputation])),
 animalguest:()=>T(['สัตว์','ชอบหลัก','ชอบรอง','คูณการเสียความอดทน','ฤดูที่ชอบ','น้ำหนักสุ่ม'],an.animals.map(a=>[a.nameTh,a.guest.primaryLike.labelTh,a.guest.secondaryLike.labelTh,X(a.guest.patienceMultiplier),a.guest.favoriteSeasons.map(sName).join(', ')||'ทุกฤดูเท่ากัน',a.guest.spawnWeight])),
 roomfn:()=>T(['ห้อง (id)','หน้าที่','ความจุ 2/4/6 บล็อก','หน่วย','ใช้เวลา (นาทีเกม)','พนักงานขั้นต่ำ','พนักงานแนะนำ','หน้าที่ที่รับ','คุณภาพ 2/4/6 บล็อก','บรรยากาศ 2/4/6 บล็อก','มีผลต่อ','เสียงดัง'],rm.rooms.map(r=>[`${r.nameTh} (\`${r.id}\`)`,r.functionTh,tri(r.capacity),r.capacityUnitTh,r.useMinutes||'–',tri(r.staff.min),tri(r.staff.recommended),r.staff.roles.map(sk).join(', ')||'แม่บ้านจากห้องซักผ้า',tri(r.quality),tri(r.ambience),sv.factorLabelsTh[r.satisfactionFactor]||'สภาพห้อง',r.noisy?'ใช่':'–'])),
 upkeep:()=>T(['ค่า','เริ่มต้น'],[['สภาพลด',`${rm.condition.decayPerDay} ต่อวัน + ${rm.condition.decayPerUse} ต่อการใช้หนึ่งครั้ง`],['เริ่มซ่อม / ปิดห้อง',`ต่ำกว่า ${rm.condition.repairBelow} / ต่ำกว่า ${rm.condition.closeBelow}`],['ความสะอาดลด',`${rm.cleanliness.dropPerUse} ต่อการใช้ และห้องพัก ${rm.cleanliness.guestRoomDropPerNight} ต่อคืน`],['ทำความสะอาด',`พนักงานประจำห้อง +${rm.cleanliness.staffRestorePerHour}/ชม. ห้องที่ไม่มีพนักงาน +${rm.cleanliness.selfRestorePerHour}/ชม.`],['ห้องพักหลังแม่บ้านทำเสร็จ',`${rm.cleanliness.guestRoomAfterCleaning} (ใช้ ${R['guest-room'].cleaningMinutesPerFuton} นาทีเกมต่อฟูก)`],['ถือว่าสกปรก',`ต่ำกว่า ${rm.cleanliness.dirtyBelow}`]]),
 patience:()=>T(['สาเหตุ','ผ่อนผัน (นาทีเกม)','ความอดทนลดหลังจากนั้น'],[...Object.entries(pa.waiting).map(([k,v])=>[reasonTh[k],v.graceMinutes,`${v.lossPerMinute} ต่อนาที`]),...Object.entries(pa.events).map(([k,v])=>[eventTh[k],'ทันที',`${v} ต่อครั้ง`])]),
 fatigue:()=>T(['ค่า','เริ่มต้น'],[['พักเมื่อเหนื่อยถึง / กลับเมื่อลดถึง',`${sf.fatigue.breakAt} / ${sf.fatigue.resumeAt}`],['ฟื้นระหว่างพัก',`${sf.fatigue.breakRecoveryPerHour} ต่อชั่วโมง`],['บังคับพัก',`ที่ ${sf.fatigue.forcedRestAt}`],...sf.fatigue.efficiencyBands.filter(b=>b.speed).map(b=>[`ความเหนื่อยต่ำกว่า ${b.below}`,`ความเร็ว ${X(b.speed)} คุณภาพ ${b.qualityOffset}`]),['คนช่วยรายวัน',`¥${sf.tempHelper.wagePerDay} ต่อวัน ทักษะระดับ ${sf.tempHelper.skillLevel}`],['ขอลาพัก',`ทำงานติดกัน ${sf.leave.requestAfterWorkDays} วัน จ่าย ${P(sf.leave.paidShareOfWage)} ของค่าจ้าง`],['อนุญาต / ไม่อนุญาต',`อารมณ์ +${sf.mood.leaveApproved} / ${sf.mood.leaveRefused}`],['อารมณ์ต่ำกว่า '+sf.leave.moodBreakBelow,`หยุดเอง ${sf.leave.moodBreakDays} วันแบบไม่รับค่าจ้าง แล้วกลับมา ไม่ลาออก`]]),
 support:()=>{const l={checkInMinutes:'เวลาเช็กอิน',serviceScore:'คะแนนบริการ',cookMinutes:'เวลาทำอาหาร',onsenCleaningRate:'ความเร็วทำความสะอาดบ่อ',sales:'ยอดขาย',housekeepingMinutes:'เวลาจัดห้อง'};return T(['ห้อง','หน้าที่หลัก','หน้าที่เสริม','ผลเมื่อมีคนทำหน้าที่เสริม'],rm.rooms.filter(r=>r.staff.roles.length).flatMap(r=>r.staff.roles.length===1?[[r.nameTh,sk(r.staff.roles[0]),'–','–']]:r.staff.roles.slice(1).map(x=>[r.nameTh,sk(r.staff.roles[0]),sk(x),Object.entries(rm.supportRoleEffects[x]).map(([k,v])=>`${l[k]} ${v>0?'+':''}${Math.abs(v)<1?P(v):v}`).join(', ')])))},
 skills:()=>T(['ระดับทักษะ','ความเร็ว','คุณภาพงาน','ชั่วโมงทำงานก่อนขึ้นระดับ'],an.skillLevels.speedMultiplierByLevel.map((s,i)=>[i+1,X(s),an.skillLevels.qualityByLevel[i],an.skillLevels.xpToNextLevel[i]?an.skillLevels.xpToNextLevel[i]/an.skillLevels.xpPerWorkHour:'–'])),
 menu:()=>T(['เมนู','ทำที่','มื้อ','ราคา','ต้นทุน','สัดส่วนต้นทุน','เวลาทำ (นาทีเกม)','คุณภาพฐาน','ฤดู','ชื่อเสียงขั้นต่ำ','วัตถุดิบ'],ec.menu.map(m=>[m.nameTh,R[m.madeAt].nameTh,m.meals.map(x=>({breakfast:'เช้า',lunch:'กลางวัน',dinner:'เย็น',tea:'น้ำชา'})[x]).join(', '),N(m.price),N(dishCost(m)),P(dishCost(m)/m.price),m.cookMinutes,m.baseQuality,m.seasons.map(sName).join(', ')||'ทุกฤดู',m.unlockReputation,Object.entries(m.ingredients).map(([i,q])=>`${I[i].nameTh} ${q}`).join(', ')])),
 ingredients:()=>T(['วัตถุดิบ','ราคาต่อหน่วย','เก็บได้ (วัน)'],ec.ingredients.map(i=>[i.nameTh,i.unitCost,i.shelfLifeDays])),
 souvenirs:()=>T(['สินค้า','ราคา','ต้นทุน','น้ำหนักความนิยม','ชื่อเสียงขั้นต่ำ'],ec.souvenirs.map(s=>[s.nameTh,N(s.price),N(s.cost),s.appeal,s.unlockReputation])),
 waste:()=>T(['ค่า','เริ่มต้น'],[['ของเสียจากการปรุง / เหลือจาน',`${P(ec.food.cookingWasteRate)} / ${P(ec.food.leftoverWasteRate)}`],['สั่งเผื่ออัตโนมัติ',P(ec.food.autoOrderBuffer)],['ค่ากำจัดของหมดอายุ',`¥${ec.food.disposalCostPerUnit} ต่อหน่วย`],['สั่งด่วน',X(ec.food.emergencyPriceMultiplier)+' ของราคาปกติ ได้ทันที'],['ของปกติมาถึง',hr(ec.food.orderArrivesHour)],['พื้นที่เก็บของครัว 2/4/6 บล็อก',tri(R.kitchen.storageUnits)+' หน่วย']]),
 ramp:()=>{const n=ec.demand.openingRamp.fullDay;return T(['วันที่',...[...Array(n)].map((_,i)=>i+1===n?`${n} ขึ้นไป`:i+1)],[['ตัวคูณเปิดร้านใหม่',...[...Array(n)].map((_,i)=>X(+ramp(i+1).toFixed(2)))]])},
 menutabs:()=>T(['เมนู','แท็บ','ข้อมูลในแถว','เรียงตาม (ตัวแรกคือค่าเริ่มต้น)','ตัวกรอง','เมื่อว่าง'],mn.menus.flatMap(m=>m.tabs.map(t=>[m.nameTh,`${t.labelTh.replace(/ ?\{.*$/,'')} (\`${t.id}\`)`,t.columns.join(', '),t.sorts.join(', ')||'–',t.filters.join(', ')||'–',t.emptyTh||'–']))),
 menuactions:()=>{const c={none:'ไม่ถาม',always:'ถามทุกครั้ง',whenCashLow:'ถามเมื่อเงินเหลือน้อย',whenRoomBelowMin:'ถามเมื่อห้องจะขาดคน',whenLastDishOfMeal:'ถามเมื่อเป็นเมนูสุดท้ายของมื้อ'};return T(['แท็บ','ปุ่ม','ผล','ยืนยัน','กดไม่ได้เมื่อ'],mn.actions.map(a=>[a.tab,`${a.labelTh} (\`${a.id}\`)`,a.effectTh,c[a.confirm],a.blockedWhen.map(b=>mn.blockedReasonsTh[b]).join(' / ')||'–']))},
 menubands:()=>{const l={fatigue:'ความเหนื่อย',mood:'อารมณ์',quality:'คุณภาพจาน',freshness:'ความสด',daysCover:'ของพอใช้ (วัน)',patience:'ความอดทนแขก',satisfaction:'ความพึงพอใจ'};return T(['ค่า','ช่วง','ป้าย','โทนสี','ไอคอน'],[mn.staff,mn.food,mn.guests].flatMap(o=>Object.entries(o.bands)).flatMap(([k,b])=>b.map((x,i)=>[l[k],`${i?'ตั้งแต่ '+b[i-1].below:'ต่ำสุด'} ${x.below===null||x.below===101?'ขึ้นไป':'ถึงต่ำกว่า '+x.below}`,x.labelTh,x.tone,x.icon||'–'])))},
 menualerts:()=>T(['ลำดับ','เมนู · แท็บ','ข้อความ','เกิดเมื่อ'],[...mn.alerts].sort((a,b)=>a.priority-b.priority).map(a=>[a.priority,`${a.menu}.${a.tab}`,a.textTh,`${mn.metricsTh[a.when.metric]} ${a.when.op} ${a.when.value}`])),
 staffcost:()=>T(['สัตว์','ค่าจ้าง/วัน','ค่าแรกเข้า','จ่ายวันลา','ทำงานติดต่อกันก่อนถึงจุดพัก (ชม.)','พักจนกลับมาทำงาน (ชม.)'],an.animals.map(a=>[a.nameTh,N(a.staff.wagePerDay),N(a.staff.wagePerDay*sf.hireFeeDays),N(a.staff.wagePerDay*sf.leave.paidShareOfWage),((sf.fatigue.breakAt)/a.staff.fatiguePerWorkHour).toFixed(1),((sf.fatigue.breakAt-sf.fatigue.resumeAt)/sf.fatigue.breakRecoveryPerHour).toFixed(1)])),
 dishmargin:()=>{const pm=ec.pricing.playerMultiplier, w=1+ec.food.cookingWasteRate, g=(m,x)=>N(m.price*x-dishCost(m)*w);return T(['เมนู','กำไรต่อจานที่ '+X(pm.min),'ที่ ×1','ที่ '+X(pm.max),'คุณภาพจานเมื่อคนทำระดับ 3 ของสด 100'],ec.menu.map(m=>{const fb=ec.food.qualityBlend,q=clamp(fb.base*m.baseQuality+fb.cook*an.skillLevels.qualityByLevel[2]+fb.freshness*100+(m.tags.includes('seasonalMeal')?ec.food.seasonalDishBonus:0));return[m.nameTh,g(m,pm.min),g(m,1),g(m,pm.max),`${N(q)} ${mn.food.bands.quality.find(b=>q<b.below).labelTh}`]}))},
 priceeffect:()=>{const xs=[.8,.9,1,1.1,1.2,1.3], e=(s,x)=>Math.max(0,1-(x-1)*ec.pricing.demandElasticity*s.priceSensitivity);return T(['กลุ่มลูกค้า','ผลที่แสดง',...xs.map(X)],ec.segments.flatMap(s=>[[s.nameTh,'จำนวนที่อยากมา',...xs.map(x=>P(e(s,x)))],['','รายรับถ้าห้องไม่เต็ม',...xs.map(x=>P(x*e(s,x)))],['','คะแนนคุ้มราคา',...xs.map(x=>N(clamp(sv.valueBase-(x-1)*sv.valuePerPriceStep*s.priceSensitivity)))]]))},
 reviewtext:()=>T(['ปัจจัย','ข้อความเมื่อเด่นสุด','ข้อความเมื่อต่ำสุด'],Object.entries(mn.guests.reviews.templatesTh).map(([k,v])=>[sv.factorLabelsTh[k],v.good,v.bad])),
 balance:()=>{const rs=B.sampleReportDays.map(d=>sim.rows[d-1]);const line=(title,y,k,max,min=0)=>['```mermaid','xychart-beta',`  title "${title}"`,`  x-axis "วัน" [${sim.rows.filter((_,i)=>i%4===3||!i).map(r=>r.day).join(', ')}]`,`  y-axis "${y}" ${min} --> ${max}`,...k.map(x=>`  line [${sim.rows.filter((_,i)=>i%4===3||!i).map(r=>Math.round(r[x])).join(', ')}]`),'```'].join('\n');
  const top=Math.ceil(Math.max(...sim.rows.map(r=>r.rev))/5000)*5000;
  return[T(['วัน','ฤดู','ชื่อเสียง','ค้างคืน/ฟูก','ไปกลับ','ห้องไม่พอ (ตัว)','ความพึงพอใจ','รายรับเฉลี่ย','ช่วงรายรับ 10–90%','ค่าจ้าง','วัตถุดิบและสินค้า','บำรุงและซ่อม','เงินสนับสนุน','กำไร','เงินคงเหลือหลังลงทุน'],rs.map(r=>[r.day,r.season.nameTh,r.rep.toFixed(1),`${r.occ.toFixed(1)}/${r.beds.toFixed(1)}`,r.dayV.toFixed(1),r.lost.toFixed(1),N(r.sat),N(r.rev),r.revRange.map(N).join('–'),N(r.wages),N(r.ingr),N(r.upkeep),r.support?N(r.support):'–',N(r.net),N(r.cash)])),
  line('รายรับ (เส้นบน) และกำไร (เส้นล่าง) ต่อวัน','เยน',['rev','net'],top,-5000),line('ชื่อเสียง','คะแนน',['rep'],100),
  `จำลอง ${B.realism.runs} รอบ · รอบที่ต้องใช้เงินช่วยเหลือ ${P(sim.loanShare)} · เดินหนึ่งเที่ยวเฉลี่ย ${N(sim.rows[0].trip)} นาทีเกมในวันแรก`,
  'วันลงทุนมัธยฐานในแผนจำลอง: '+sim.log.map(l=>`วัน ${l.day} ${l.text}`).join(' · ')].join('\n\n')},
};
// ตารางเสียง
{const seas=x=>x.length===seasonIds.length?'ทุกฤดู':x.map(sName).join(', '), hrs=h=>h.map(hr).join('–'), pathOf=x=>`\`${x.file}\``, V=au.volume;
 const mb=(k,l)=>sum(l.map(x=>x.lengthSec))*au.format[k].kbps/8/1000, scopeTh={ui:'การกดของผู้เล่น',world:'ในฉาก',notice:'ประกาศ'};
 Object.assign(tab,{
  audiomusic:()=>T(['ไฟล์','ฤดู','เวลาในเกม','ยาว (วินาที)','อารมณ์เพลง'],au.music.map(x=>[pathOf(x),seas(x.seasons),hrs(x.hours),x.lengthSec,x.moodTh])),
  audioambience:()=>T(['ไฟล์','ชั้นเสียง','ฤดู','เวลาในเกม','ยาว (วินาที)','ความดัง','เสียงที่ต้องการ'],au.ambience.map(x=>[pathOf(x),x.layer==='outdoor'?'กลางแจ้ง':x.rooms.map(r=>R[r]?.nameTh??r).join(', '),seas(x.seasons),hrs(x.hours),x.lengthSec,x.gain,x.descTh])),
  audiosfx:()=>T(['ไฟล์','เกิดเมื่อ','เสียงที่ต้องการ','ยาว (วินาที)','กลุ่ม','ลำดับ','เว้นอย่างน้อย (วินาที)','ความดัง','จุดเรียกในโค้ด'],au.sfx.map(x=>[pathOf(x),x.eventTh,x.descTh,x.lengthSec,scopeTh[x.scope],x.priority,x.cooldownSec,x.gain,`\`${x.hook}\``])),
  audiovolume:()=>T(['ตัวตั้งค่า','ค่าเริ่มต้น'],Object.entries(V.defaults).map(([k,v])=>[V.labelsTh[k],typeof v==='boolean'?(v?'เปิด':'ไม่เปิด'):P(v)])),
  audiosize:()=>T(['หมวด','จำนวนไฟล์','รวมความยาว (วินาที)','รูปแบบ','ขนาดโดยประมาณ (MB)'],[['music','เพลง'],['ambience','บรรยากาศ'],['sfx','เอฟเฟกต์']].map(([k,n])=>[n,au[k].length,Math.round(sum(au[k].map(x=>x.lengthSec))),`MP3 ${au.format[k].kbps} kbps ${au.format[k].channels===2?'สเตอริโอ':'โมโน'}`,mb(k,au[k]).toFixed(1)]))})}
const check=process.argv.includes('--check'), used=new Set();
for(const name of ['game-systems-th.md','menus-th.md','audio-th.md']){
 const mdPath=path.join(spec,name); if(!fs.existsSync(mdPath)){errs.push('ไม่มี '+name);continue}
 const md=fs.readFileSync(mdPath,'utf8').replace(/\r\n/g,'\n');
 const next=md.replace(/<!-- AUTO:(\w+) -->[\s\S]*?<!-- \/AUTO -->/g,(_,k)=>{used.add(k);ok(tab[k],`ไม่รู้จักตาราง ${k}`);return`<!-- AUTO:${k} -->\n${tab[k]?.()}\n<!-- /AUTO -->`});
 if(/undefined|NaN/.test(next))errs.push(name+' มีค่า undefined/NaN');
 if(check)ok(next===md,`ตารางใน ${name} ไม่ตรงกับ JSON ให้รันโดยไม่ใส่ --check`); else if(next!==md)fs.writeFileSync(mdPath,next);
}
Object.keys(tab).forEach(k=>ok(used.has(k),`เอกสารไม่มีตาราง ${k}`));
if(process.argv.includes('--sim'))console.table(sim.rows.filter(r=>r.day%4===1||r.day===B.days).map(r=>({d:r.day,rep:+r.rep.toFixed(1),occ:+r.occ.toFixed(1),beds:+r.beds.toFixed(1),day:+r.dayV.toFixed(1),sat:Math.round(r.sat),rev:Math.round(r.rev),w:Math.round(r.wages),ing:Math.round(r.ingr),up:Math.round(r.upkeep),net:Math.round(r.net),cash:Math.round(r.cash),staff:Math.round(r.staff),slots:Math.round(r.slots),ou:+r.onsenUtil.toFixed(2),mu:+r.mealU.toFixed(2)})));
if(errs.length){console.error('ไม่ผ่าน:\n- '+errs.join('\n- '));process.exit(1)}
console.log(`ผ่าน: สัตว์ ${an.animals.length}, ห้อง ${rm.rooms.length}, เมนู ${ec.menu.length}, ของฝาก ${ec.souvenirs.length}, เสียง ${au.music.length+au.ambience.length+au.sfx.length}; แผนจำลอง ${sim.done}/${B.steps.length} ขั้นใน ${B.days} วัน`);
