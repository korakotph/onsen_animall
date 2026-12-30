'use strict';
window.Ryokan = window.Ryokan || {};

// ค่าสมดุลเกมทั้งหมดอยู่ใน spec/data/*.json (ฝังไว้ใน js/data.js) ไฟล์นี้มีเฉพาะการแสดงผลและค่าที่คำนวณต่อ
(function () {
  const { rooms, economy } = Ryokan.data;
  const grid = rooms.grid;

  // ---------- ปรับขนาดตัวละครทั้งเกมที่ค่านี้ค่าเดียว ----------
  const ANIMAL_SCALE = 0.60; // จิ้งจอกสูง 200 px ในสไปรต์ = 120 px ในห้องสูง 224 px

  // ---------- เปลี่ยนชุดภาพที่นี่ที่เดียว ----------
  // width/height ในกลุ่ม rooms, stairs คิดจากกริด ภาพใหม่ที่ละเอียดกว่าจะถูกย่อให้พอดีเอง
  const ASSETS = {
    // false = ใช้ไฟล์ใน assets/ ตามรายการข้างล่าง
    // true  = ใช้ชุดที่ imageSet ใน spec/data/rooms.json ระบุ (../design/{set}/...) ไฟล์ที่โหลดไม่ได้ใช้ของ assets/ แทน
    useSpecImageSet: false,
    root: 'assets/',
    ext: '.png',
    rooms: 'rooms/{type}-{size}u',          // size 1/2/3 = 2/4/6 บล็อก
    stairs: 'stairs/straight',              // ภาพเดียวใช้ทุกชั้น
    icons: 'assets/ui/icons/{name}.png',
    animals: {
      frameW: 256, frameH: 256,             // ขนาดเฟรมที่ ANIMAL_SCALE อ้างอิง
      footX: 128, footY: 240,               // จุดกึ่งกลางเท้าในเฟรม
      fallback: 'fox',                      // ชนิดที่ยังไม่มีภาพใช้ตัวนี้แทนและมีป้ายชื่อ
      // เพิ่มชนิดใหม่: 'panda': { staff: { stand, walk: [..] }, guest: { stand, walk: [..] } }  ไม่มี guest จะใช้ staff
      species: {
        fox: { staff: { stand: 'animals/fox-staff', walk: ['animals/fox-staff-walk-right-01', 'animals/fox-staff-walk-right-02'] } },
      },
    },
  };

  const H = grid.blockHeightPx;
  const walk = economy.time.walkPxPerRealSecond;

  // พิกัดโลก: x ไปทางขวา, y ลงล่าง, y = 0 คือขอบล่างของชั้น 1 (r = 0)
  // c ทุกที่ในโค้ดคือลำดับบล็อก (1 บล็อก = 192×224 px) ห้องกว้าง 2 บล็อก รวมเป็น 4 หรือ 6 บันไดกว้าง 1
  Ryokan.config = {
    ANIMAL_SCALE, ASSETS,
    BLOCK_W: grid.blockWidthPx,
    CELL_W: grid.blockWidthPx * grid.blocksPerSlot,
    CELL_H: H,
    COLS: grid.columns,
    ROOM_SPAN: grid.blocksPerSlot,
    STAIR_SPAN: rooms.stairs.widthBlocks,
    MAX_GROUP: grid.maxGroupSize,
    FLOOR: 22,            // ระดับที่เท้าเหยียบ สูงจากขอบล่างของช่อง
    STEP_LENGTH: 30,      // ระยะเดินต่อหนึ่งเฟรมท่าเดิน (หน่วยโลก)
    WALK_SPEED: walk,
    CLIMB_FACTOR: H / rooms.stairs.climbRealSeconds / walk,
    GAME_MIN_PER_SEC: 60 / economy.time.realSecondsPerGameHour,
    SPEEDS: economy.time.speeds,
    ROOMS: Object.fromEntries(rooms.rooms.map((r) => [r.id, r.nameTh])),
    START: rooms.starterLayout.map((s) => [s.column, s.floor - 1, s.room]), // [บล็อกขอบซ้าย, ชั้น, ประเภท]
  };
  Ryokan.icon = (name) => ASSETS.icons.replace('{name}', name);
})();
