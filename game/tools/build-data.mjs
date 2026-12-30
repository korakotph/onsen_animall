// ฝังค่าจาก ../spec/data/*.json ลง js/data.js เพื่อให้เปิด index.html ตรง ๆ ได้ (file:// ใช้ fetch ไม่ได้)
// node tools/build-data.mjs          สร้างใหม่
// node tools/build-data.mjs --check  ตรวจว่าตรงกับสเปก (exit 1 ถ้าไม่ตรง)
import { readFileSync, writeFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../../spec/data/${name}.json`, import.meta.url), 'utf8'));
const { balanceScenario, ...economy } = read('economy'); // balanceScenario ใช้กับ spec.mjs เท่านั้น
const { simulation, ...events } = read('events'); // simulation เช่นเดียวกัน
const data = { economy, rooms: read('rooms'), animals: read('animals'), menus: read('menus'), audio: read('audio'), events };
const text = `'use strict';
// สร้างอัตโนมัติจาก spec/data/*.json ห้ามแก้มือ: node tools/build-data.mjs
window.Ryokan = window.Ryokan || {};
Ryokan.data = ${JSON.stringify(data, null, 1)};
`;
const out = new URL('../js/data.js', import.meta.url);
if (process.argv.includes('--check')) {
  let now = '';
  try { now = readFileSync(out, 'utf8'); } catch {}
  if (now !== text) { console.error('js/data.js ไม่ตรงกับ spec/data ให้รัน node tools/build-data.mjs'); process.exit(1); }
  console.log('js/data.js ตรงกับ spec/data');
} else { writeFileSync(out, text); console.log('เขียน js/data.js แล้ว'); }
