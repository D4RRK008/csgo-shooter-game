/* Shooting range: every weapon free, no spare ammo to run out of, dummies at set distances and a 30 second drill.
   It runs on the normal match code with mode 'range', so guns, skins, recoil and damage are exactly what a match uses. Nothing here earns Scrap or counts in your stats. */
const Range = {
  LINE: 59.32, LEN: 30, UP: 3, going: false, def: null, drill: null, panel: null, sig: '', shot: null, arm: null,
  SPOTS: [[36, 49], [44, 49], [52, 49], [32, 39], [42, 39], [52, 39], [37, 29], [50, 29], [41.5, 9], [46.5, 9]], // 10, 20, 30 and 50 m from the firing line
  get on() { return Game.state === 'play' && Game.mode === 'range'; },
  zero() { return { shots: 0, hits: 0, heads: 0, kills: 0 }; },
  map() { // built from the same parts as any custom map
    if (this.def) return this.def; const p = (k, x, z, w, d, y, h, m = 0, c = '') => ({ k, x, z, w, d, y, h, m, c }), P = [p(0, 24, 58, 40, 11, 0, .1), p(2, 24, 59, 40, 10, 3.7, 1.3, 2)];
    for (const [x, w] of [[25, 9], [36, 7], [45, 7], [54, 9]]) P.push(p(0, x, 58, w, 1, 0, 1, 6)); // counter, with three ways through
    for (const x of [24, 63]) P.push(p(0, x, 58, 1, 1, 0, 5, 1)); for (let i = 0; i < 7; i++) for (const x of [24, 62]) P.push(p(0, x, 9 + i * 7, 2, 6, 0, 2.7, 3 + (i + (x > 24 ? 1 : 0)) % 3));
    P.push(p(0, 26, 3, 36, 3, 0, 2.6, 2, '#a88455'), p(0, 39, 8, 10, 3, 0, 1.5, 6), p(0, 28, 43, 2, 2, 0, 1.1, 6), p(0, 58, 33, 2, 2, 0, 1.1, 6), p(0, 30, 21, 3, 1, 0, 1.05, 7), p(0, 55, 19, 2, 2, 0, 1.6, 6), p(6, 40, 61, 8, 4, 0, 1), p(7, 40, 50, 8, 4, 0, 1));
    return this.def = { id: 'range', name: 'Shooting range', dm: true, code: MapKit.encode(MapKit.clean({ n: 'Shooting range', w: 40, d: 66, sky: 'day', gm: 10, p: P })) };
  },
  signs(g) { // distances painted on the grass and on boards at the side
    const flat = (t, w, h, bg, fg) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ transparent: !bg, depthWrite: !!bg, side: THREE.DoubleSide, map: canvasTex(Math.round(128 * w / h), 128, (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.fillStyle = fg; x.font = '900 92px Impact, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * .54, W * .92); }, false) }));
    for (const d of [10, 20, 30, 50]) { const z = 59 - d, line = new THREE.Mesh(new THREE.PlaneGeometry(36, .14), new THREE.MeshLambertMaterial({ color: '#f2ead8' })); line.rotation.x = -Math.PI / 2; line.position.set(44, .02, z + 1.2); if (d < 50) g.add(line); for (const x of [26.9, 61.1]) { const s = flat(d + ' m', 1.8, .9, '#1d3f42', '#f5ecdc'); s.position.set(x, 1.7, z + 1.2); g.add(s); const q = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.3, .08), new THREE.MeshLambertMaterial({ color: '#3a3a3c' })); q.position.set(x, .65, z + 1.18); g.add(q); } }
    const t = flat('SHOOTING RANGE', 15, 1.7, '#b5121b', '#f5ecdc'); t.position.set(44, 3.75, 3.04); g.add(t);
  },
  start() {
    const o = { map: Opt.map, mode: Opt.mode, size: Opt.size }; Object.assign(Opt, { map: 'range', mode: 'tdm', size: 1 }); this.going = true; try { Game.start(); } finally { this.going = false; Object.assign(Opt, o); }
    if (!Maps.cur || Maps.cur.id !== 'range') { Game.leave(); UI.toast("The range couldn't be loaded."); return false; } this.signs(Maps.group); document.body.classList.add('range'); this.word('Guns'); this.sig = ''; UI.banner('Shooting range', 'Any weapon, endless ammo, no Scrap earned'); return true;
  },
  off() { this.drill = null; document.body.classList.remove('range'); this.word('Buy'); if (this.nums) this.nums.innerHTML = ''; },
  word(t) { $('t-buy').lastChild.textContent = t; },
  round() { // takes the place of the first round
    const g = Game, m = g.me, id = heldGun(UI.cfg); g.cleanRound(); Object.assign(g, { mode: 'range', phase: 'range', round: 1, clock: 0, roundT: 0, third: false, spec: null }); this.drill = null; this.s = this.zero(); this.last = ''; this.arm = Opt.rgarm; const main = G[id] && G[id].slot === 1 ? id : 'ak';
    m.w = { 1: newGun(main), 2: newGun(id === 'mag44' ? id : 'p9'), 4: { frag: 2, flash: 2, smoke: 2 } }; m.cur = G[id] ? id : main; m.money = 16000; g.spawnEnt(m, 44, 61, 0); g.camYaw = 0; this.all();
  },
  get dummies() { return Game.ents.filter(e => e.dummy); },
  all() { this.dummies.forEach((e, i) => this.place(e, ...this.SPOTS[i])); },
  place(e, x, z) { e.w = { 1: null, 2: null, 4: {} }; e.cur = 'shiv'; e.held = null; Game.spawnEnt(e, x, z, Math.PI); e.pos.set(x, groundAt(x, z), z); e.home = x; e.ph = rand(TAU); e.spd = 0; e.av.hand.visible = false; this.plate(e); },
  plate(e) { const a = Opt.rgarm && !this.drill; e.armor = a ? 100 : 0; e.helm = a ? 1 : 0; },
  clear() { for (const e of this.dummies) { e.alive = false; e.dead = 30; e.back = 0; e.av.root.visible = false; } },
  pop() { // the next drill target: in the open, in view, away from the others
    const L = this.dummies, e = L.filter(e => !e.alive).sort((a, b) => b.dead - a.dead)[0], eye = Game.eye(Game.me); if (!e) return; let x = 44, z = 40;
    for (let i = 0; i < 60; i++) { x = rand(29, 59); z = rand(13, 50); if (this.free(x, z) && clearLine(eye.x, eye.y, eye.z, x, .5, z) && L.every(o => !o.alive || Math.abs(Math.atan2(o.pos.x - eye.x, eye.z - o.pos.z) - Math.atan2(x - eye.x, eye.z - z)) > .07)) break; } this.place(e, x, z);
  },
  free(x, z) { return [-.4, .4].every(a => [-.4, .4].every(b => groundAt(x + a, z + b) === 0)); },
  use() { // E, or the yellow button
    if (this.drill) { this.drill = null; this.s = this.zero(); this.all(); UI.banner('Drill stopped', ''); return; }
    const m = Game.me; this.clear(); this.drill = { at: Game.t + 3, n: 4 }; if (m.pos.z < this.LINE) Game.spawnEnt(m, 44, 61, 0); for (const s of [1, 2]) if (m.w[s]) m.w[s].mag = G[m.w[s].id].mag; m.reload = 0;
  },
  finish() { const s = this.s, best = this.best, top = s.kills > best; if (top) store.set('range', { best: s.kills }); this.drill = null; this.all(); this.last = ''; UI.banner(`${s.kills} ${s.kills === 1 ? 'target' : 'targets'} down`, `${top ? 'New best' : `Your best is ${best}`}. ${this.acc(s)} accuracy, ${s.heads} ${s.heads === 1 ? 'headshot' : 'headshots'}`); UI.bT = 6; Snd.jingle(true); },
  get best() { const b = +(store.get('range', {}) || {}).best; return b > 0 ? Math.floor(b) : 0; },
  acc: s => s.shots ? Math.round(s.hits / s.shots * 100) + '%' : '0%',
  sim(dt) {
    const g = Game, m = g.me, t = g.t, d = this.drill; m.hp = 100; m.money = 16000; for (const s of [1, 2]) if (m.w[s]) m.w[s].res = G[m.w[s].id].res; for (const k of ['frag', 'flash', 'smoke']) m.w[4][k] = 2; // two, so throwing one never empties your hand
    if (this.arm !== Opt.rgarm) { this.arm = Opt.rgarm; for (const e of this.dummies) if (e.alive) this.plate(e); }
    if (!d) { this.dummies.forEach((e, i) => { if (!e.alive && t > e.back) this.place(e, ...this.SPOTS[i]); }); return; }
    if (m.pos.z < this.LINE) { m.pos.z = this.LINE; m.vel.z = Math.max(0, m.vel.z); }
    if (t < d.at) { const n = Math.ceil(d.at - t); if (n < d.n) { d.n = n; UI.banner(String(n), 'Get ready'); Snd.tone(null, .12, .12, 660, 660, 'triangle'); } return; }
    if (!d.end) { d.end = d.at + this.LEN; this.s = this.zero(); this.last = ''; UI.banner('Go', ''); UI.bT = .7; Snd.tone(null, .2, .25, 990, 990, 'triangle'); for (let i = 0; i < this.UP; i++) this.pop(); }
    if (t >= d.end) return this.finish(); const up = this.dummies.filter(e => e.alive).length; if (up < this.UP) this.pop();
  },
  dummy(e, dt) { // stands, or walks from side to side
    if (this.drill || !Opt.rgmove) { e.spd = 0; e.pos.x += clamp((this.drill ? e.pos.x : e.home) - e.pos.x, -dt * 2, dt * 2); return; } e.ph += dt * .95; const x = e.home + Math.sin(e.ph) * 2.2, v = clamp((x - e.pos.x) / Math.max(dt, .001), -3, 3); e.pos.x += v * dt; e.spd = Math.abs(v);
  },
  hit(e, dmg, h, wid) { // called for damage the player did to a dummy
    const S = this.shot; if (S) { const q = S.get(e) || { n: 0, h }; q.n += dmg; if (h.part === 'head') q.head = 1; S.set(e, q); } else this.show(e, dmg, h, h.part === 'head' && G[wid] && !G[wid].nade);
  },
  show(e, n, h, head) {
    const p = new THREE.Vector3(e.pos.x, e.pos.y + (head ? 2.05 : 1.8), e.pos.z), far = Math.round(p.distanceTo(Game.eye(Game.me))); this.last = `${{ head: 'Head', leg: 'Legs' }[h.part] || 'Body'} ${n}, ${far} m`; p.project(Game.cam); if (p.z > 1) return;
    const s = document.createElement('b'); s.textContent = n; s.className = head ? 'head' : ''; s.style.left = ((p.x + 1) * 50 + rand(-1, 1)).toFixed(1) + '%'; s.style.top = ((1 - p.y) * 50).toFixed(1) + '%'; this.nums.append(s); while (this.nums.children.length > 14) this.nums.firstChild.remove(); setTimeout(() => s.remove(), 800);
  },
  label() { const d = this.drill; return d ? 'Stop drill' : TOUCH ? 'Start drill' : `Start ${this.LEN} second drill`; },
  clock() { const d = this.drill; return d && d.end ? '0:' + String(Math.max(0, Math.ceil(d.end - Game.t))).padStart(2, '0') : d ? 'Ready' : 'Range'; },
  draw() {
    const s = this.s, sig = [s.shots, s.hits, s.heads, s.kills, this.last, this.best].join(); if (sig === this.sig) return; this.sig = sig;
    this.panel.innerHTML = [['Kills', s.kills], ['Accuracy', this.acc(s)], ['Headshots', s.heads], ['Best drill', this.best]].map(([a, b]) => `<p><span>${a}</span><b>${b}</b></p>`).join('') + `<em>${this.last || 'No hits yet'}</em>`;
  },
  hook() {
    const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, was, ...a); }; }, R = this; Opt.rgmove ??= 0; Opt.rgarm ??= 0;
    wrap(Maps, 'find', function (was, id) { return id === 'range' ? R.map() : was.call(this, id); });
    wrap(Game, 'leave', function (was, ...a) { R.off(); return was.apply(this, a); }); wrap(Net, 'setup', function (was, ...a) { R.off(); return was.apply(this, a); });
    wrap(Game, 'dress', function (was) { if (R.going) { const e = this.ents[1]; for (let i = 2; i <= R.SPOTS.length; i++) this.ents.push({ ...e, id: i, pos: new THREE.Vector3(), vel: new THREE.Vector3(), w: { 1: null, 2: null, 4: {} }, ai: {}, dmgBy: {}, cfg: randomCfg() }); this.ents.forEach((e, i) => { if (i) { e.dummy = true; e.name = 'Target'; } }); } return was.call(this); });
    wrap(Game, 'newRound', function (was) { return R.going ? R.round() : was.call(this); });
    wrap(Game, 'sim', function (was, dt) { was.call(this, dt); if (R.on) R.sim(dt); });
    wrap(Game, 'bot', function (was, e, dt) { return e.dummy ? R.dummy(e, dt) : was.call(this, e, dt); });
    wrap(Game, 'fire', function (was, e, ...a) { if (!R.on || e !== this.me) return was.call(this, e, ...a); const w = this.gun(e), n = w ? w.mag : 0; R.shot = new Map(); try { was.call(this, e, ...a); } finally { const S = R.shot; R.shot = null; if (w && w.mag < n) { R.s.shots++; if (S.size) R.s.hits++; if ([...S.values()].some(q => q.head)) R.s.heads++; } for (const [t, q] of S) R.show(t, q.n, q.h, q.head); } });
    wrap(Game, 'hurt', function (was, e, dmg, by, wid, h = {}) { if (!R.on) return was.call(this, e, dmg, by, wid, h); if (e === this.me) return; const n = e.dmgBy[by.id] || 0; was.call(this, e, dmg, by, wid, h); const d = (e.dmgBy[by.id] || 0) - n; if (d > 0) R.hit(e, d, h, wid); });
    wrap(Game, 'kill', function (was, e, by, ...a) { was.call(this, e, by, ...a); if (e.dummy) { e.back = this.t + 2; if (R.on) R.s.kills++; } });
    wrap(Game, 'drop', function (was, ...a) { if (!R.on) return was.apply(this, a); }); // guns put down here just go back on the shelf
    wrap(UI, 'feed', function (was, ...a) { if (!R.on) was.apply(this, a); }); wrap(UI, 'killed', function (was, ...a) { R.on ? this.hitmark(2) : was.apply(this, a); }); wrap(UI, 'board', function (was, v) { was.call(this, v && !R.on); });
    wrap(UI, 'grab', function (was) { R.on ? R.use() : was.call(this); }); wrap(UI, 'hud', function (was, dt) { was.call(this, dt); if (R.on) R.draw(); });
    wrap(UI, 'pause', function (was, v) { was.call(this, v); $('quit').textContent = R.on ? 'Leave range' : 'Leave match'; });
    wrap(UI, 'settings', function (was) { was.call(this); if (R.on) $('settings').insertAdjacentHTML('afterbegin', this.seg('Targets', 'rgmove', [[0, 'Still'], [1, 'Moving']]) + this.seg('Target armour', 'rgarm', [[0, 'Off'], [1, 'On']])); });
    wrap(UI, 'buyList', function (was) { was.call(this); const h = $('buy').querySelector('h2'); h.textContent = R.on ? 'Weapons' : 'Buy'; if (!R.on) return; $('bcash').textContent = 'Everything is free here'; for (const b of $('blist').querySelectorAll('[data-buy]')) { const g = G[b.dataset.buy]; if (!g || g.nade) b.parentNode.parentNode.remove(); else { b.querySelector('b').textContent = 'Free'; if (b.classList.contains('own')) b.querySelector('small').textContent = 'In your hands or pack'; } } });
    wrap(Game, 'buy', function (was, e, id) { if (!R.on || e !== this.me) return was.call(this, e, id); const g = G[id]; if (!g || g.nade) return false; if (e.w[g.slot] && e.w[g.slot].id === id) this.select(e, id); else was.call(this, e, id); UI.buyMenu(false); return true; });
  },
  init() {
    this.panel = document.createElement('div'); this.panel.id = 'rgpanel'; this.nums = document.createElement('div'); this.nums.id = 'rgnums'; this.nums.setAttribute('aria-hidden', 'true'); $('hud').append(this.panel, this.nums); this.hook();
    $('gorange').onclick = () => { Snd.init(); Pad.wide(); if (this.start()) { UI.show(''); UI.lock(); } };
  },
};
if (window.THREE && window.MapKit) Range.init();
