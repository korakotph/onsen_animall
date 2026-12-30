'use strict';
window.Ryokan = window.Ryokan || {};

// ค่าสมดุลเกมทั้งหมดอยู่ใน spec/data/*.json (ฝังไว้ใน js/data.js) ไฟล์นี้มีเฉพาะการแสดงผลและค่าที่คำนวณต่อ
(function () {
  const { rooms, economy } = Ryokan.data;
  const grid = rooms.grid;

  // ---------- ปรับขนาดตัวละครทั้งเกมที่ค่านี้ค่าเดียว ----------
  const ANIMAL_SCALE = 0.60; // จิ้งจอกสูง 200 px ในสไปรต์ = 120 px ในห้องสูง 224 px

  // ภาพของสัตว์หนึ่งชนิด height, sleepHeight = ความสูงของตัวตอนยืนและนอนในเฟรม 256 px (ใช้วางป้ายและพื้นที่แตะ ไม่ได้ใช้ย่อขยาย)
  const animal = (id, height, sleepHeight, more) => [id, {
    height, sleepHeight,
    staff: { stand: `animals/${id}-staff`, walk: [`animals/${id}-staff-walk-right-01`, `animals/${id}-staff-walk-right-02`] },
    guest: { stand: `animals/${id}-guest-stand`, walk: [`animals/${id}-guest-walk1`, `animals/${id}-guest-walk2`] },
    sleep: `animals/${id}-sleep`,
    ...more,
  }];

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
    // ทางเข้าซ้ายสุดของชั้น 1: หน้าตึก 192×224 และทางเดิน 960×224 ไฟล์ที่ไม่มีจะไม่วาด
    entrance: { facade: 'entrance/entrance-facade', approach: 'entrance/entrance-approach' },
    // ฉากนอกอาคาร {id} = ฤดูหรือช่วงเวลา ไฟล์ที่ไม่มีใช้สีพื้นแทน ตำแหน่งและแสงอยู่ใน js/backdrop.js
    backdrop: {
      sky: 'backdrop/sky-{id}', ridge: 'backdrop/ridge-far', woods: 'backdrop/woods-{id}',
      ground: 'backdrop/ground-tile-{id}', foundation: 'backdrop/foundation-tile', edge: 'backdrop/right-edge-{id}',
    },
    icons: 'assets/ui/icons/{name}.png',
    // หน้าเริ่มเกม: วางไฟล์ตามชื่อนี้แล้วขึ้นเอง ไฟล์ที่ไม่มีใช้พื้นสีและชื่อเกมเป็นตัวหนังสือ
    title: {
      background: 'assets/ui/title/background.png', // 1920×1080 เกมเล่นแนวนอนอย่างเดียว
      logo: 'assets/ui/title/logo.png',             // 1200×400 พื้นโปร่งใส
    },
    animals: {
      frameW: 256, frameH: 256,             // ขนาดเฟรมที่ ANIMAL_SCALE อ้างอิง
      footX: 128, footY: 240,               // จุดกึ่งกลางเท้าในเฟรม
      fallback: 'fox',                      // ชนิดที่ยังไม่มีภาพใช้ตัวนี้แทนและมีป้ายชื่อ
      // guest: null = ยังไม่มีชุดแขก ใช้ชุดพนักงาน
      species: Object.fromEntries([
        animal('fox', 200, 106, { guest: null }),
        animal('calico-cat', 190, 101), animal('rabbit', 180, 95), animal('panda', 210, 111),
        animal('bear', 220, 117), animal('otter', 180, 81), animal('tanuki', 196, 104),
        animal('red-panda', 192, 102), animal('shiba', 202, 107), animal('macaque', 194, 103),
        animal('sika-deer', 220, 117), animal('hedgehog', 180, 95), animal('flying-squirrel', 182, 96),
        animal('crane', 218, 102), animal('harbor-seal', 188, 94), animal('goat', 208, 110),
      ]),
      // ฟูกในภาพห้องพักตามจำนวนห้องที่รวมกัน: [กึ่งกลางฟูกจากขอบซ้ายห้อง, ความสูงจากพื้น]
      futons: { 1: [[159, 23]], 2: [[200, 17], [547, 17]], 3: [[227, 17], [510, 17], [886, 17]] },
    },
  };

  const H = grid.blockHeightPx, S = grid.blockWidthPx;
  const FACADE = 1, APPROACH = 5; // หน้าตึกและทางเดินกว้างกี่บล็อก อยู่ซ้ายของเขตก่อสร้าง ไม่กินช่องของผู้เล่น
  const walk = economy.time.walkPxPerRealSecond;

  // พิกัดโลก: x ไปทางขวา, y ลงล่าง, y = 0 คือขอบล่างของชั้น 1 (r = 0)
  // c ทุกที่ในโค้ดคือลำดับบล็อก (1 บล็อก = 192×224 px) ห้องกว้าง 2 บล็อก รวมเป็น 4 หรือ 6 บันไดกว้าง 1
  Ryokan.config = {
    ANIMAL_SCALE, ASSETS,
    BLOCK_W: S,
    CELL_W: grid.blockWidthPx * grid.blocksPerSlot,
    CELL_H: H,
    COLS: grid.columns,
    FACADE_X: -FACADE * S,              // ขอบซ้ายของหน้าตึก ขอบขวาชนบล็อก 0
    LEFT: -(FACADE + APPROACH) * S,     // ขอบซ้ายของทางเดิน แขกเข้าและออกที่นี่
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
