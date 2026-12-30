'use strict';
// เสียงทั้งหมด: เพลง บรรยากาศ เอฟเฟกต์ ตาม spec/audio-th.md ค่าทุกตัวมาจาก spec/data/audio.json
// audioSet = 'placeholder' คือยังไม่มีไฟล์: ไม่ขอไฟล์ ไม่มีเสียง ไฟล์ที่หายหรือเสียถูกข้ามเงียบ ๆ
// ใช้ HTMLAudioElement อย่างเดียว (เปิดจาก file:// ได้) และเริ่มหลังผู้เล่นกดครั้งแรก
(function () {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const within = ([a, b], h) => a < b ? h >= a && h < b : h >= a || h < b;
  const toward = (x, to, step) => x < to ? Math.min(to, x + step) : Math.max(to, x - step);
  const LOOP_PLAYERS = 10; // ตัวเล่นที่เตรียมไว้ตอนกดครั้งแรก พอสำหรับเพลงและบรรยากาศช่วงซ้อนกัน

  // เพลงหรือบรรยากาศหนึ่งไฟล์ วนด้วยตัวเล่นสองตัวที่ซ้อนกันช่วงรอยต่อ ไม่ใช้ loop ของเบราว์เซอร์
  class Loop {
    constructor(sound, item) {
      this.sound = sound;
      this.item = item;
      this.level = 0;          // ไล่ระดับเข้าออก 0-1
      this.tail = null;        // ตัวเดิมที่กำลังจบ
      this.lead = false;       // ตัวหลักเริ่มแบบซ้อนกับตัวเดิมหรือไม่
      this.held = false;
      this.main = sound.start(sound.take(), item);
    }
    step(volume) {
      if (this.held) this.resume();
      const mix = this.sound.spec.mix, el = this.main;
      const len = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : this.item.lengthSec, over = Math.min(mix.loopCrossfadeSec, len / 3);
      if (el.currentTime >= len - over || el.ended) {
        if (this.tail) this.sound.give(this.tail);
        this.tail = el;
        this.end = len;
        this.lead = true;
        this.main = this.sound.start(this.sound.take(), this.item);
      }
      const v = volume * this.level;
      this.main.volume = clamp(v * (this.lead ? Math.min(1, this.main.currentTime / over) : 1));
      if (this.tail) {
        const left = (this.end - this.tail.currentTime) / over;
        if (this.tail.ended || left <= 0) { this.sound.give(this.tail); this.tail = null; } else this.tail.volume = clamp(v * left);
      }
    }
    players() { return this.tail ? [this.main, this.tail] : [this.main]; }
    hold() { if (!this.held) { this.held = true; for (const el of this.players()) el.pause(); } }
    resume() { this.held = false; for (const el of this.players()) if (!el.ended) this.sound.run(el, this.item); }
    stop() { for (const el of this.players()) this.sound.give(el); }
  }

  class Sound {
    constructor(spec) {
      this.spec = spec;
      this.sfx = Object.fromEntries(spec.sfx.map((x) => [x.id, x]));
      this.unlocked = false;     // ผู้เล่นกดแล้วหรือยัง
      this.paused = false;
      this.loops = new Map();    // id -> Loop
      this.voices = new Map();   // id -> { item, el, from, until } เอฟเฟกต์ที่กำลังเล่น
      this.players = new Map();  // id เอฟเฟกต์ -> ตัวเล่นที่โหลดไว้
      this.spare = [];
      this.last = {};            // id -> เวลาจริงที่เล่นล่าสุด
      this.broken = new Set();
      this.duck = 1;
      this.settings = this.load();
    }
    now() { return performance.now() / 1000; }

    // ---------- ค่าของผู้เล่น เก็บแยกจากเซฟเกม ----------
    load() {
      const { storageKey, defaults } = this.spec.volume;
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* อ่านไม่ได้ใช้ค่าเริ่มต้น */ }
      const ok = (k, x) => typeof x === typeof defaults[k] && (typeof x !== 'number' || (x >= 0 && x <= 1));
      return Object.fromEntries(Object.keys(defaults).map((k) => [k, saved && ok(k, saved[k]) ? saved[k] : defaults[k]]));
    }
    set(key, value) {
      this.settings = { ...this.settings, [key]: typeof value === 'number' ? Math.round(clamp(value) * 100) / 100 : value };
      try { localStorage.setItem(this.spec.volume.storageKey, JSON.stringify(this.settings)); } catch { /* เก็บไม่ได้ก็ยังใช้ได้จนปิดหน้า */ }
      if (this.settings.muted || !this.settings.master) this.silence();
    }
    volume(kind) { return this.settings.muted ? 0 : this.settings.master * this.settings[kind]; }

    // ---------- ไฟล์และตัวเล่น ----------
    get ready() { return this.spec.audioSet !== 'placeholder'; }
    url(item) { return this.spec.audioPath.replace(/^game\//, '').replace('{set}', this.spec.audioSet).replace('{file}', item.file); }
    take() { return this.spare.pop() || new Audio(); }
    give(el) { el.onerror = null; el.pause(); this.spare.push(el); }
    start(el, item) {
      el.preload = 'auto';
      el.volume = 0;
      el.onerror = () => this.fail(item);
      el.src = this.url(item);
      this.run(el, item);
      return el;
    }
    run(el, item) {
      let wait;
      try { wait = el.play(); } catch (err) { wait = Promise.reject(err); }
      if (wait && wait.catch) wait.catch((err) => {
        if (err && err.name === 'NotAllowedError') { if (!this.sfx[item.id]) { this.unlocked = false; this.silence(); } } // รอการกดครั้งถัดไป
        else if (!err || err.name !== 'AbortError') this.fail(item);
      });
    }
    fail(item) {
      this.broken.add(item.id);
      const loop = this.loops.get(item.id), voice = this.voices.get(item.id);
      if (loop) { this.loops.delete(item.id); loop.stop(); }
      if (voice) { this.voices.delete(item.id); voice.el.pause(); }
    }

    // เรียกจากการกดของผู้เล่นทุกครั้ง ต้องทำงานให้เสร็จในจังหวะกด (iOS อนุญาตเป็นรายตัวเล่น)
    unlock() {
      if (!this.ready) { this.unlocked = true; return; }
      if (!this.players.size) {
        for (const item of this.spec.sfx) {
          const el = new Audio();
          el.preload = 'auto';
          el.onerror = () => this.fail(item);
          el.src = this.url(item);
          el.load();
          this.players.set(item.id, el);
        }
        while (this.spare.length < LOOP_PLAYERS) { const el = new Audio(); el.load(); this.spare.push(el); }
      }
      if (this.unlocked) return;
      this.unlocked = true;
      if (!this.settings.muted && this.settings.master && !document.hidden) for (const x of this.loops.values()) if (x.held) x.resume();
    }

    // ---------- เอฟเฟกต์ ----------
    // seen: เหตุการณ์อยู่ในมุมกล้องหรือไม่ มีผลเฉพาะเสียงในฉาก  คืน true เมื่อเล่น
    play(id, seen = true) {
      const item = this.sfx[id], el = this.players.get(id), volume = this.volume('sfx');
      if (!item || !el || !this.unlocked || !volume || document.hidden || this.broken.has(id)) return false;
      if ((item.scope === 'world' && !seen) || (item.scope !== 'ui' && this.paused)) return false;
      const now = this.now();
      if (now - this.last[id] < item.cooldownSec) return false;
      this.sweep(now);
      if (!this.voices.has(id) && this.voices.size >= this.spec.mix.maxSfxVoices) {
        const low = [...this.voices.values()].sort((a, b) => a.item.priority - b.item.priority || a.from - b.from)[0];
        if (low.item.priority >= item.priority) return false;
        this.voices.delete(low.item.id);
        low.el.pause();
      }
      this.last[id] = now;
      this.voices.set(id, { item, el, from: now, until: now + item.lengthSec + 2 }); // เผื่อโหลดช้า ปกติจบด้วย ended
      el.volume = clamp(volume * item.gain);
      try { el.currentTime = 0; } catch { /* ยังโหลดไม่เสร็จ เริ่มจากต้นอยู่แล้ว */ }
      this.run(el, item);
      return true;
    }
    sweep(now) {
      for (const [id, v] of this.voices) if (v.el.ended || now >= v.until) { this.voices.delete(id); if (!v.el.ended) v.el.pause(); }
    }

    // ---------- เพลงและบรรยากาศ ----------
    // scene: { paused, season, hour, rooms: [ประเภทห้องที่มีเสียง ใกล้กลางจอก่อน] }
    wanted({ paused, season, hour, rooms }) {
      const fits = (x) => x.seasons.includes(season) && within(x.hours, hour) && !this.broken.has(x.id);
      const out = new Set();
      if (this.volume('music')) { const x = this.spec.music.find(fits); if (x) out.add(x); }
      if (paused || !this.volume('ambience')) return out;
      const list = this.spec.ambience.filter(fits), outdoor = list.find((x) => x.layer === 'outdoor');
      if (outdoor) out.add(outdoor);
      const near = new Set(rooms.map((type) => list.find((x) => x.layer === 'room' && x.rooms.includes(type))).filter(Boolean));
      for (const x of [...near].slice(0, this.spec.mix.maxRoomAmbience)) out.add(x);
      return out;
    }
    update(real, scene) {
      this.paused = scene.paused;
      if (!this.ready || !this.unlocked || this.settings.muted || !this.settings.master || document.hidden) return;
      const mix = this.spec.mix, want = this.wanted(scene);
      this.sweep(this.now());
      const loud = [...this.voices.values()].some((v) => v.item.priority >= mix.duckOnPriority);
      this.duck = toward(this.duck, loud ? mix.duckMusicTo : 1, real * (1 - mix.duckMusicTo) / mix.duckFadeSec);
      for (const item of want) if (!this.loops.has(item.id)) this.loops.set(item.id, new Loop(this, item));
      for (const [id, x] of this.loops) {
        const music = !x.item.layer, volume = this.volume(music ? 'music' : 'ambience');
        x.level = toward(x.level, want.has(x.item) ? 1 : 0, real / (music ? mix.musicCrossfadeSec : mix.ambienceFadeSec));
        if (!volume || (!x.level && !want.has(x.item))) { this.loops.delete(id); x.stop(); } // หยุดจริง เพราะ iOS ตั้งความดังไม่ได้
        else x.step(music ? volume * this.duck : volume * x.item.gain);
      }
    }
    // เงียบทันที: เพลงค้างตำแหน่งไว้ เอฟเฟกต์ทิ้ง
    silence() {
      for (const x of this.loops.values()) x.hold();
      for (const v of this.voices.values()) v.el.pause();
      this.voices.clear();
    }
  }

  const sound = Ryokan.sound = new Sound(Ryokan.data.audio);
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(type, () => sound.unlock(), true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sound.silence(); });
  window.addEventListener('pagehide', () => sound.silence());
})();
