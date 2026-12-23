/* Match simulation, rendering, effects and bots. Interface code lives in ui.js. */
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('hardplastic.' + k), packV); return v ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('hardplastic.' + k, JSON.stringify(v, packR)); } catch (e) { } } };
const Opt = Object.assign({ sens: 1, fov: 78, vol: .6, gore: 'full', aim: 'hold', cross: '#f7f2e6', quality: matchMedia('(pointer:coarse)').matches ? 'medium' : 'high', invert: false, mode: 'bomb', size: 5, len: 5, diff: 1, side: 'def' }, store.get('opt', {}));
const SIDE = { atk: { n: 'Raiders', c: '#e0672b' }, def: { n: 'Wardens', c: '#3aa8a4' } };
const NAMES = 'Moss,Kettle,Dutch,Vega,Biscuit,Hex,Rook,Juno,Tank,Sparrow,Grit,Pixel,Ozzy,Nails,Echo,Mags,Clutch,Domino,Fritz,Sable,Havoc,Wren,Bolt,Marrow'.split(',');
const BUYT = 18, FREEZE = 6, ROUNDT = 105, BOMBT = 40;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _o = new THREE.Object3D(), _c = new THREE.Color();
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const Game = {
  state: 'menu', paused: false, t: 0, ents: [], me: null, phase: 'none', nades: [], smokes: [], gibs: [], drops: [], bomb: null, third: false, camYaw: 0, fx: 0,
  init(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#eeb48a', 45, 190); this.cam = new THREE.PerspectiveCamera(70, 1, .05, 500); this.cam.rotation.order = 'YXZ';
    s.add((window.SKYL = new THREE.HemisphereLight('#cfe6f2', '#a8705a', 2.0))); const sun = this.sun = new THREE.DirectionalLight('#ffdcae', 3.1); sun.position.set(MW / 2 + 38, 52, MH / 2 + 30); sun.target.position.set(MW / 2, 0, MH / 2); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 50, bottom: -50, near: 5, far: 150 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; s.add(sun, sun.target);
    this.flashL = new THREE.PointLight('#ffb35c', 0, 14, 1.6); s.add(this.flashL);
    buildMap(s); this.radarImg = radarBase(); this.initFx();
    this.vs = new THREE.Scene(); this.vc = new THREE.PerspectiveCamera(58, 1, .01, 5); this.vs.add(new THREE.HemisphereLight('#dcecf5', '#a8705a', 2.2)); const vl = new THREE.DirectionalLight('#ffdcae', 2.4); vl.position.set(1.5, 2, 1); this.vs.add(vl); this.vm = new THREE.Group(); this.vs.add(this.vm);
    this.applyOpt(); this.resize(); addEventListener('resize', () => this.resize()); this.last = performance.now(); r.setAnimationLoop(() => this.frame());
  },
  applyOpt() { store.set('opt', Opt); Snd.setVol(Opt.vol); const q = Opt.quality, sz = q === 'high' ? 4096 : q === 'medium' ? 2048 : 1024; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.25 : .8)); if (this.sun.shadow.mapSize.x !== sz) { this.sun.shadow.mapSize.set(sz, sz); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } this.sun.castShadow = q !== 'low'; this.resize(); document.documentElement.style.setProperty('--cross', Opt.cross); },
  resize() { const w = innerWidth || 800, h = innerHeight || 600; this.r.setSize(w, h, false); this.cam.aspect = this.vc.aspect = w / h; this.vc.updateProjectionMatrix(); this.cam.updateProjectionMatrix(); },

  /* ----- effects ----- */
  initFx() {
    const s = this.scene, mk = (g, m, n) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); _o.scale.setScalar(0); _o.updateMatrix(); for (let k = 0; k < n; k++) { i.setMatrixAt(k, _o.matrix); i.setColorAt(k, _c.set('#fff')); } s.add(i); return i; };
    this.pt = mk(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 700); this.pts = Array.from({ length: 700 }, () => ({ l: 0 })); this.ptN = 0;
    const blob = canvasTex(128, 128, x => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, r = 34 + Math.random() * 14; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); for (let i = 0; i < 16; i++) { const a = rand(TAU), r = rand(40, 60); x.beginPath(); x.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, rand(1.5, 5), 0, TAU); x.fill(); } }, false);
    const hole = canvasTex(32, 32, x => { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(16, 16, 15, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 8, 0, TAU); x.fill(); }, false);
    const dm = t => new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), pg = new THREE.PlaneGeometry(1, 1);
    this.bd = mk(pg, dm(blob), 260); this.bdN = 0; this.bh = mk(pg, dm(hole), 140); this.bhN = 0;
    this.tr = mk(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: .8 }), 24); this.trs = Array.from({ length: 24 }, () => ({ l: 0 })); this.trN = 0;
    const soft = (a, b) => canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, a); g.addColorStop(.55, b); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }, false);
    this.smT = soft('rgba(214,206,196,1)', 'rgba(204,194,184,.8)'); this.fT = soft('rgba(255,250,220,1)', 'rgba(255,150,50,.8)'); this.sprites = [];
    this.mf = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fT, blending: THREE.AdditiveBlending, depthWrite: false })); this.mf.visible = false; s.add(this.mf);
  },
  cube(x, y, z, vx, vy, vz, size, col, life, blood) { const pi = this.ptN, p = this.pts[pi]; this.ptN = (pi + 1) % 700; Object.assign(p, { x, y, z, vx, vy, vz, s: size, l: life, m: life, b: blood }); this.pt.setColorAt(pi, _c.set(col)); this.pt.instanceColor.needsUpdate = true; },
  decal(im, i, x, y, z, nx, ny, nz, size, col) { _o.position.set(x + nx * .012, y + ny * .012, z + nz * .012); _q.setFromUnitVectors(_v.set(0, 0, 1), new THREE.Vector3(nx, ny, nz)); _o.quaternion.copy(_q); _o.rotateZ(rand(TAU)); _o.scale.set(size, size, 1); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); im.setColorAt(i, _c.set(col)); im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; },
  bloodDecal(x, y, z, nx, ny, nz, s) { this.decal(this.bd, this.bdN, x, y, z, nx, ny, nz, s, pick(['#6d0a0c', '#7d0d0e', '#5c0709'])); this.bdN = (this.bdN + 1) % 260; },
  clearDecals() { _o.scale.setScalar(0); _o.updateMatrix(); for (const [m, n] of [[this.bd, 260], [this.bh, 140]]) { for (let i = 0; i < n; i++) m.setMatrixAt(i, _o.matrix); m.instanceMatrix.needsUpdate = true; } },
  blood(x, y, z, dx, dy, dz, n) { if (Opt.gore === 'off') { for (let i = 0; i < 4; i++) this.cube(x, y, z, rand(-1, 1), rand(1, 2), rand(-1, 1), .03, '#f0e6d2', .4); return; } if (Opt.gore === 'low') n = Math.ceil(n * .35); for (let i = 0; i < n; i++) { const k = rand(1, 5); this.cube(x, y, z, dx * k + rand(-1.4, 1.4), dy * k + rand(-.4, 2.6), dz * k + rand(-1.4, 1.4), rand(.02, .065), pick(['#8e0f10', '#a31514', '#6d0a0c']), rand(.6, 1.6), 1); } if (Opt.gore === 'full') { const t = rayWorld(x, y, z, dx, dy, dz, 3.5); if (t < 3.5) this.bloodDecal(x + dx * t, y + dy * t, z + dz * t, RH.nx, RH.ny, RH.nz, rand(.4, 1)); } },
  tracer(a, b, e) { const f = e && fxOf(e.cur, (e.w[G[e.cur].slot] && e.w[G[e.cur].slot].sk || { s: (e.cfg.guns || {})[e.cur] }).s); if (f && f.trace) return Fx.trace(a, b, f); const l = a.distanceTo(b); if (l < 3) return; const p = this.trs[this.trN]; p.i = this.trN; this.trN = (this.trN + 1) % 24; p.l = .055; const s = rand(.2, .6), len = Math.min(6, l * .4); _o.position.lerpVectors(a, b, s); _o.lookAt(b); _o.scale.set(.018, .018, len); _o.updateMatrix(); this.tr.setMatrixAt(p.i, _o.matrix); this.tr.instanceMatrix.needsUpdate = true; },
  sprite(tex, x, y, z, s, life, o = {}) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: o.a ?? 1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: rand(TAU) })); m.position.set(x, y, z); m.scale.setScalar(s); this.scene.add(m); this.sprites.push({ m, l: life, L: life, s, grow: o.grow || 0, a: o.a ?? 1, smoke: o.smoke, sp: o.sp }); },
  updateFx(dt) {
    let ch = false; this.pts.forEach((p, i) => { if (p.l <= 0) return; ch = true; p.l -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const g = groundAt(p.x, p.z, p.y + .3); if (p.y < g + .01) { if (g - p.y > .3) { p.vx = p.vz = 0; p.l = Math.min(p.l, .1); } else { if (p.b && p.vy < -1 && Math.random() < .22 && Opt.gore === 'full') this.bloodDecal(p.x, g, p.z, 0, 1, 0, rand(.12, .42)); p.y = g + .01; p.vy = 0; p.vx *= .5; p.vz *= .5; } } _o.position.set(p.x, p.y, p.z); _o.rotation.set(i, i * 2, 0); _o.scale.setScalar(p.l <= 0 ? 0 : p.s * Math.min(1, p.l * 5)); _o.updateMatrix(); this.pt.setMatrixAt(i, _o.matrix); }); if (ch) this.pt.instanceMatrix.needsUpdate = true;
    for (const p of this.trs) if (p.l > 0 && (p.l -= dt) <= 0) { _o.scale.setScalar(0); _o.updateMatrix(); this.tr.setMatrixAt(p.i, _o.matrix); this.tr.instanceMatrix.needsUpdate = true; }
    this.sprites = this.sprites.filter(s => { s.l -= dt; if (s.l <= 0) { this.scene.remove(s.m); s.m.material.dispose(); return false; } const age = s.L - s.l; if (s.smoke) { const k = Math.min(1, age * 1.6); s.m.scale.setScalar(s.s * (.3 + .7 * k)); s.m.position.lerpVectors(s.sp[0], s.sp[1], k); s.m.material.opacity = s.a * Math.min(1, s.l / 2); s.m.material.rotation += dt * .06; } else { s.m.scale.setScalar(s.s + s.grow * age); s.m.material.opacity = s.a * s.l / s.L; } return true; });
    this.flashL.intensity *= Math.exp(-dt * 22); if (this.mfT > 0 && (this.mfT -= dt) <= 0) this.mf.visible = false;
    this.gibs = this.gibs.filter(g => { g.t += dt; if (g.t > 24) { this.scene.remove(g.m); return false; } if (g.rest) return true; const p = g.m.position; g.v.y -= 14 * dt; const nx = p.x + g.v.x * dt, nz = p.z + g.v.z * dt, gy = groundAt(nx, nz, p.y); if (gy > p.y + .1) { g.v.x *= -.4; g.v.z *= -.4; } else { p.x = nx; p.z = nz; } p.y += g.v.y * dt; const fl = groundAt(p.x, p.z, p.y + .25) + g.r; if (p.y < fl) { p.y = fl; if (Math.abs(g.v.y) > 1.4) { g.v.y *= -.35; Snd.step(p, .2); if (Opt.gore === 'full') this.bloodDecal(p.x, fl - g.r, p.z, 0, 1, 0, rand(.3, .7)); } else g.v.y = 0; g.v.x *= .7; g.v.z *= .7; g.w.multiplyScalar(.6); if (g.v.length() < .15) g.rest = true; } g.m.rotation.x += g.w.x * dt; g.m.rotation.z += g.w.z * dt; g.m.rotation.y += g.w.y * dt; if (g.t < 1.2 && Math.random() < dt * 40) this.cube(p.x, p.y, p.z, rand(-.6, .6), rand(.5, 1.5), rand(-.6, .6), rand(.02, .05), '#8e0f10', .8, 1); return true; });
  },

  /* ----- avatars on the field ----- */
  setAvatar(e) { if (e.av) e.av.dispose(); e.av = buildAvatar(e.cfg); this.scene.add(e.av.root); e.av.gore = []; e.held = null; },
  detach(e, part, vx, vy, vz) {
    const a = e.av, P = a.parts[part]; if (!P.visible) return; if (e === this.me) FP.body(e, false); P.updateWorldMatrix(true, true); const g = P.clone(); const gun = g.getObjectByName('hand'); if (gun) gun.removeFromParent(); this.scene.add(g); P.matrixWorld.decompose(g.position, g.quaternion, g.scale);
    const w = new THREE.Group(); w.position.copy(g.position); const off = part === 'head' ? .21 : -.3; _v.set(0, off, 0).applyQuaternion(g.quaternion); w.position.add(_v); g.position.sub(w.position); this.scene.remove(g); w.add(g);
    const s = part === 'head' ? .17 : .14, cap = new THREE.Mesh(mergeGeo([Bx(s, .05, s, 0, part === 'head' ? .0 : .03, 0, '#7a0c0e', 0, 0, 0, .015), Cy(.03, .03, .09, 0, part === 'head' ? -.02 : .06, 0, '#ecdcc0', 0, 0, 0, 8)]), VC); g.add(cap); this.scene.add(w);
    this.gibs.push({ m: w, v: new THREE.Vector3(vx, vy, vz), w: new THREE.Vector3(rand(-9, 9), rand(-5, 5), rand(-9, 9)), t: 0, r: part === 'head' ? .2 : .12 });
    const st = new THREE.Mesh(mergeGeo([Bx(s * 1.1, .05, s * 1.1, 0, 0, 0, '#7a0c0e', 0, 0, 0, .015), Cy(.032, .032, .08, 0, .03, 0, '#ecdcc0', 0, 0, 0, 8)]), VC); st.position.copy(P.position); if (part.startsWith('arm')) { st.rotation.z = Math.PI / 2; st.position.x *= .82; st.position.y -= .06; } P.parent.add(st); a.gore.push(st); P.visible = false;
  },
  skinned(e, id) { const w = [1, 2].map(s => e.w[s]).find(w => w && w.id === id), k = w && w.sk || { a: e.cfg.gun, s: (e.cfg.guns || {})[id] }; return gunMesh(id, k.a, k.s, true); },
  hold(e) { const id = e.planting ? 'bomb' : e.cur; if (e.held === id) return; e.held = id; const h = e.av.hand; h.clear(); const m = this.skinned(e, id); if (id === 'bomb') m.position.y = -.05; else m.scale.setScalar(HS); h.add(m); if (e === this.me) this.buildVM(); },
  buildVM() {
    const e = this.me; if (!e) return; this.vm.clear(); const id = e.held, g = this.vmGun = this.skinned(e, id); g.castShadow = false; const inner = this.vmIn = new THREE.Group(); this.vm.add(inner); inner.add(g);
    Inspect.stop(); Inspect.k = 0; if (G[id] && G[id].melee) Knife.build(e, inner, g); else FP.build(e, inner);
  },

  /* ----- match flow ----- */
  start() {
    this.leave(true); this.state = 'play'; this.lift = 0; if (SKYL.userData.g) { SKYL.groundColor.copy(SKYL.userData.g); SKYL.intensity = SKYL.userData.i; } this.paused = false; this.mode = Opt.mode; this.score = [0, 0]; this.round = 0; this.half = Opt.len - 1; this.streak = [0, 0]; this.sq = [Opt.side, Opt.side === 'atk' ? 'def' : 'atk'];
    const names = NAMES.slice().sort(() => Math.random() - .5); Lobby.hide(); for (let q = 0; q < 2; q++) for (let i = 0; i < Opt.size; i++) {
      const bot = q || i, e = { q, bot: !!bot, id: this.ents.length, name: bot ? names.pop() : UI.cfgName(), pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, money: 800, k: 0, d: 0, a: 0, w: { 1: null, 2: newGun('p9'), 4: { frag: 0, flash: 0, smoke: 0 } }, cur: 'p9', armor: 0, helm: 0, kit: 0, alive: false, cr: 0, cfg: bot ? randomCfg() : cloneCfg(UI.cfg), ai: {}, dmgBy: {}, skill: clamp(Opt.diff + rand(-.35, .35), 0, 3) };
      this.ents.push(e);
    }
    this.me = this.ents[0]; this.dress(); this.menuAv && (this.menuAv.root.visible = false); this.cam.clearViewOffset(); this.newRound(); UI.onMatch();
  },
  dress() { for (const e of this.ents) { e.team = this.sq[e.q]; if (e.bot) { const h = new THREE.Color(SIDE[e.team].c).offsetHSL(rand(-.02, .02), rand(-.1, .05), rand(-.1, .06)); e.cfg.shirtC = '#' + h.getHexString(); if (e.cfg.shirt === 'suit' || e.cfg.shirt === 'tank') e.cfg.shirt = 'tactical'; e.cfg.shirtC2 = e.team === 'atk' ? '#3a2c24' : '#1f3236'; } this.setAvatar(e); } },
  leave(quiet) { for (const e of this.ents) e.av && e.av.dispose(); this.cleanRound(); this.ents = []; this.me = null; this.state = 'menu'; this.phase = 'none'; this.vm.clear(); if (this.menuAv) this.menuAv.root.visible = true; if (!quiet) UI.toMenu(); },
  cleanRound() { Frosty.clear(); for (const l of [this.gibs, this.nades, this.drops]) for (const g of l) this.scene.remove(g.m); this.gibs = []; this.nades = []; this.drops = []; this.smokes = []; for (const s of this.sprites || []) { this.scene.remove(s.m); s.m.material.dispose(); } this.sprites = []; if (this.bomb && this.bomb.m) this.scene.remove(this.bomb.m); this.bomb = null; this.clearDecals(); },
  spawnEnt(e, x, z, yaw) { const i = nearestNav(x, z); e.pos.set(i % MW + .5, HT[i], Math.floor(i / MW) + .5); e.vel.set(0, 0, 0); e.yaw = yaw; e.pitch = 0; e.hp = 100; e.alive = true; e.ground = true; e.cr = 0; e.next = 0; e.reload = 0; e.pp = e.py = 0; e.spray = 0; e.blind = 0; e.use = 0; e.planting = false; e.scoped = false; e.dead = 0; e.camY = 0; e.lean = 0; e.dmgBy = {}; e.ai = { seen: 0, think: rand(.3), lk: null, path: [], pi: 0 }; resetPose(e.av); for (const g of e.av.gore) g.parent && g.parent.remove(g); e.av.gore = []; e.av.root.visible = true; if (!G[e.cur] || (G[e.cur].nade && !e.w[4][e.cur])) e.cur = this.best(e); this.hold(e); },
  best(e) { return e.w[1] ? e.w[1].id : e.w[2] ? e.w[2].id : 'shiv'; },
  newRound() {
    this.cleanRound(); this.round++;
    if (this.mode === 'bomb' && this.round === this.half + 1) { this.sq.reverse(); this.streak = [0, 0]; for (const e of this.ents) { e.money = 800; e.w = { 1: null, 2: newGun('p9'), 4: { frag: 0, flash: 0, smoke: 0 } }; e.armor = e.helm = e.kit = 0; e.alive = false; e.cur = 'p9'; } this.dress(); UI.banner('Switching sides', `You are now ${SIDE[this.sq[0]].n}`); }
    const n = { atk: 0, def: 0 }; for (const e of this.ents) {
      if (!e.alive && this.round > 1) { e.w = { 1: null, 2: newGun('p9'), 4: { frag: 0, flash: 0, smoke: 0 } }; e.armor = e.helm = e.kit = 0; e.cur = 'p9'; } for (const s of [1, 2]) if (e.w[s]) e.w[s] = newGun(e.w[s].id, e.w[s].sk);
      const S = SPAWN[e.team], i = n[e.team]++; this.spawnEnt(e, S.x + (e.team === 'def' ? -2 : 2) + [0, 2.4, -2.4, 4.8, -4.8][i % 5], S.z + (i > 4 ? 2 : 0) + (i % 2), e.team === 'atk' ? 0 : Math.PI);
    }
    this.phase = this.mode === 'tdm' ? 'live' : 'freeze'; this.clock = this.mode === 'tdm' ? 300 : FREEZE; this.roundT = 0; this.third = false; this.spec = null; this.mvp = null; this.first = 0;
    if (this.mode === 'bomb') { const T = this.ents.filter(e => e.team === 'atk'), c = pick(T); this.bomb = { carrier: c, planted: false, pos: new THREE.Vector3() }; this.plan = { site: pick(['A', 'B']), route: Math.random() < .5 ? 0 : 1 }; this.defPlan(); }
    else for (const e of this.ents) { e.money = 16000; const p = this.dmSpawn(e); this.spawnEnt(e, p[0], p[1], rand(TAU)); }
    for (const e of this.ents) if (e.bot) this.botBuy(e); this.camYaw = this.me.yaw; UI.onRound();
  },
  defPlan() { const D = this.ents.filter(e => e.team === 'def' && e.bot), hp = { A: HOLD.A.slice().sort(() => Math.random() - .5), B: HOLD.B.slice().sort(() => Math.random() - .5), M: HOLD.M.slice() }, order = pick(['ABMAB', 'BAMBA', 'ABABM']); D.forEach((e, i) => { const s = order[i % 5]; e.ai.hold = hp[s].pop() || pick(HOLD.A); e.ai.site = s; }); },
  dmSpawn(e) { let best = null, bs = -1; for (let i = 0; i < 14; i++) { const n = nearestNav(rand(4, 84), rand(4, 68)), x = n % MW + .5, z = Math.floor(n / MW) + .5; let d = 99; for (const o of this.ents) if (o.alive && o.q !== e.q) d = Math.min(d, Math.hypot(o.pos.x - x, o.pos.z - z)); if (d > bs) { bs = d; best = [x, z]; } } return best; },
  endRound(win, why) {
    if (this.phase === 'end' || this.phase === 'over') return; const q = this.sq.indexOf(win), l = 1 - q; this.score[q]++; this.phase = 'end'; this.clock = 5.5; this.streak[q] = 0; this.streak[l] = Math.min(4, this.streak[l] + 1);
    for (const e of this.ents) { this.stopUse(e); e.money = Math.min(16000, e.money + (e.q === q ? 3250 : 1400 + (this.streak[l] - 1) * 500 + (e.team === 'atk' && this.bomb && this.bomb.planted ? 800 : 0))); }
    const top = this.ents.filter(e => e.q === q).sort((a, b) => (b.rk || 0) - (a.rk || 0))[0]; for (const e of this.ents) e.rk = 0; Snd.jingle(q === 0); UI.banner(`${SIDE[win].n} win the round`, `${why}. Best player: ${top.name}`, q === 0);
    const need = Opt.len, max = this.half * 2; if (this.score[q] >= need || this.round >= max) this.final = true;
  },
  over() { this.phase = 'over'; this.final = false; UI.onOver(); },

  /* ----- economy ----- */
  canBuy(e) { return e.alive && (this.mode === 'tdm' || this.mode === 'range' || (this.phase === 'freeze' || (this.phase === 'live' && this.roundT < BUYT)) && dist2(e.pos, SPAWN[e.team]) < 14); },
  buy(e, id) {
    if (!this.canBuy(e)) return false; const g = G[id] || GEAR[id]; let price = g.price; if (id === 'helm' && e.armor >= 100) price = 350; if (e.money < price) return false;
    if (GEAR[id]) { if (id === 'kit') { if (e.kit || e.team !== 'def') return false; e.kit = 1; } else { if (e.armor >= 100 && (id === 'vest' || e.helm)) return false; e.armor = 100; if (id === 'helm') e.helm = 1; } }
    else if (g.nade) { if (e.w[4][id] >= (id === 'flash' ? 2 : 1)) return false; e.w[4][id]++; }
    else { if (e.w[g.slot] && e.w[g.slot].id === id) return false; if (e.w[1] && g.slot === 1 && !e.bot) this.drop(e, e.w[1]); e.w[g.slot] = newGun(id); e.cur = id; e.scoped = false; e.reload = 0; this.hold(e); }
    e.money -= price; return true;
  },
  botBuy(e) { if (!e.w[1]) { const o = e.money >= 5700 && Math.random() < .3 ? ['long'] : e.money >= 3700 ? ['ak', 'kite', 'kite', 'ak', 'hog'] : e.money >= 2900 ? ['ak', 'kite'] : e.money >= 2100 ? ['wasp', 'breach'] : e.money >= 1400 && Math.random() < .4 ? ['wasp'] : Math.random() < .3 ? ['mag44'] : []; if (o.length) this.buy(e, pick(o)); } this.buy(e, e.money > 1000 ? 'helm' : 'vest'); for (const n of ['frag', 'flash', 'smoke']) if (e.money > 700 && Math.random() < .5) this.buy(e, n); if (e.team === 'def' && e.money > 500) this.buy(e, 'kit'); },
  drop(e, gun) { gun.sk = gun.sk || { a: e.cfg.gun, s: (e.cfg.guns || {})[gun.id] }; const m = gunMesh(gun.id, gun.sk.a, gun.sk.s); m.position.copy(e.pos); m.position.y += .12; m.rotation.set(0, rand(TAU), Math.PI / 2); m.scale.setScalar(1.15); this.scene.add(m); this.drops.push({ m, gun, t: this.t }); },
  nearDrop(e) { return this.drops.find(d => this.t - d.t > .6 && dist2(d.m.position, e.pos) < 1.4 && Math.abs(d.m.position.y - e.pos.y) < 1.2); },
  take(e, d) { const s = G[d.gun.id].slot; if (e.w[s]) this.drop(e, e.w[s]); e.w[s] = d.gun; e.cur = d.gun.id; this.scene.remove(d.m); this.drops.splice(this.drops.indexOf(d), 1); e.reload = 0; e.scoped = false; e.held = null; this.hold(e); if (e === this.me) Snd.click(900); },
  select(e, id) { if (!id || e.cur === id) return; e.last = e.cur; e.cur = id; e.reload = 0; e.scoped = false; e.next = Math.max(e.next, this.t + .35); e.spray = 0; this.hold(e); if (e === this.me) { this.draw = 1; Snd.click(1300, .1); } },
  slot(e, n) { if (n === 3) return this.select(e, 'shiv'); if (n === 4) { const L = ['frag', 'flash', 'smoke'].filter(k => e.w[4][k]); if (L.length) this.select(e, L[(L.indexOf(e.cur) + 1) % L.length]); return; } if (e.w[n]) this.select(e, e.w[n].id); },
  gun(e) { const g = G[e.cur]; return g.slot < 3 ? e.w[g.slot] : null; },

  /* ----- movement ----- */
  blocked(x, z, y, step, h) { const r = .32; for (let c = Math.floor(z - r); c <= Math.floor(z + r); c++) for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++) { if (a < 0 || c < 0 || a >= MW || c >= MH) return true; const i = a + c * MW; if (HT[i] > y + step) return true; if (SPAN && SPAN[i]) for (const s of SPAN[i]) if (s[1] > y + step && s[0] < y + h) return true; if (RAIL && RAIL[i]) for (const s of RAIL[i]) if (y + step < s[5] && y + h > s[4] && x + .24 > s[0] && x - .24 < s[2] && z + .24 > s[1] && z - .24 < s[3]) return true; if (OV[i] && HT[i] < OV[i] && y + h > OV[i] && y < OVT) return true; } return false; },
  floor(x, z, y) { const r = .3; let m = 0; for (let c = Math.floor(z - r); c <= Math.floor(z + r); c++) for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++) { const i = a + c * MW, h = HT[i]; if (h <= y + STEP && h > m) m = h; if (SPAN && SPAN[i]) for (const s of SPAN[i]) if (s[1] <= y + STEP && s[1] > m) m = s[1]; } return m; },
  move(e, c, dt) {
    const g = G[e.cur], h = 1.8 - e.cr * .5; e.cr = clamp(e.cr + (c.crouch ? dt : -dt) * 7, 0, 1); const froze = this.phase === 'freeze' || e.use > 0;
    let max = 5.9 * g.spd * (e.scoped ? .45 : 1) * Ads.slow(e) * (e.cr > .5 ? .42 : c.walk ? .52 : 1) * (e.slow > this.t ? .6 : 1) * (1 - .35 * Math.abs(e.lean || 0)); if (froze) max = 0; const v = e.vel;
    if (e.ground) { const s = Math.hypot(v.x, v.z), d = Math.max(0, s - Math.max(s, 2) * 7.5 * dt) / (s || 1); v.x *= d; v.z *= d; }
    const cap = e.ground ? max : Math.min(max, .9), cur = v.x * c.wx + v.z * c.wz, add = clamp(cap - cur, 0, (e.ground ? 11 : 14) * max * dt); v.x += c.wx * add; v.z += c.wz * add;
    if (c.jump && e.ground && !froze) { v.y = 6.7; e.ground = false; if (e === this.me) Snd.step(null, .1); }
    if (!e.ground) v.y -= 19 * dt; const p = e.pos, st = e.ground ? STEP : .22;
    let nx = p.x + v.x * dt; if (this.blocked(nx, p.z, p.y, st, h)) v.x = 0; else p.x = nx; let nz = p.z + v.z * dt; if (this.blocked(p.x, nz, p.y, st, h)) v.z = 0; else p.z = nz;
    const fl = this.floor(p.x, p.z, p.y), oy = p.y; if (e.ground) { if (p.y - fl > STEP + .02) e.ground = false; else { p.y = fl; if (Math.abs(oy - fl) > .05) e.camY += oy - fl; } } else { const ny = p.y + v.y * dt, i = cellI(p.x, p.z); if (v.y > 0 && OV[i] && ny + h > OV[i] && p.y < OVT || v.y > 0 && SPAN && SPAN[i] && SPAN[i].some(s => s[0] >= p.y + 1 && ny + h > s[0])) v.y = 0; else p.y = ny; if (v.y <= 0 && p.y <= fl) { if (v.y < -13 && this.phase !== 'freeze') this.hurt(e, (-v.y - 13) * 9, e, 'fall', {}); if (v.y < -4) Snd.step(e === this.me ? null : p, .25); p.y = fl; v.y = 0; e.ground = true; } }
    e.camY *= Math.exp(-dt * 14); for (const o of this.ents) if (o !== e && o.alive) { const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = Math.hypot(dx, dz); if (d < .62 && d > .001 && Math.abs(p.y - o.pos.y) < 1.7) { const k = (.62 - d) / d * .5; if (!this.blocked(p.x + dx * k, p.z + dz * k, p.y, STEP, h)) { p.x += dx * k; p.z += dz * k; } } }
    e.spd = Math.hypot(v.x, v.z); if (e.ground && e.spd > 3.4) { e.stp = (e.stp || 0) + e.spd * dt; if (e.stp > 2.3) { e.stp = 0; Snd.step(e === this.me ? null : p, e === this.me ? .07 : .3); e.noise = this.t; } }
  },
  eye(e) { const y = 1.62 - e.cr * .5, k = this.tilt(e, y); return new THREE.Vector3(e.pos.x + k * Math.cos(e.yaw), e.pos.y + y - Math.abs(e.lean || 0) * .05 + e.camY, e.pos.z - k * Math.sin(e.yaw)); },
  tilt(e, y) { return e.lean ? e.lean * .42 * y / (1.62 - e.cr * .5) : 0; }, // how far sideways a leaning body is at height y, to its right
  lean(e, want, dt) { // lean is -1 (left) to 1 (right), and stops before the head would touch a wall
    if (!e.ground || e.use > 0 || e.planting) want = 0; const y = e.pos.y + 1.62 - e.cr * .5, c = Math.cos(e.yaw), s = Math.sin(e.yaw), room = d => clamp((Math.min(...[-.12, .1].map(h => rayWorld(e.pos.x, y + h, e.pos.z, c * d, 0, -s * d, .7))) - .2) / .42, 0, 1);
    let v = (e.lean || 0) + clamp(want - (e.lean || 0), -dt * 6.5, dt * 6.5); if (v) { const m = room(Math.sign(v)); v = clamp(v, -m, m); } e.lean = Math.abs(v) < .001 ? 0 : v;
  },

  /* ----- shooting ----- */
  spread(e) { const g = G[e.cur]; let s = e.scoped && g.scoped !== undefined ? g.scoped : g.sp || 0; s += Math.max(0, e.spd - 1.7) / 4.2 * .055 * (g.move || 1) * (g.pel ? .4 : 1); if (!e.ground) s += .09; s += Math.min(e.spray, 12) * (g.auto ? .0011 : .003); return s * Ads.tight(e) * (e.cr > .5 && e.ground ? .7 : 1); },
  fire(e, press, alt) {
    const g = G[e.cur], t = this.t; if (t < e.next || this.phase === 'freeze' || this.phase === 'over' || e.use > 0) return;
    if (g.nade) { if (press) Nades.start(e, alt); return; }
    if (g.melee) { e.next = t + (alt ? 1 : g.rate); e.swing = t; e.swingB = alt; if (e === this.me) this.kick = 1; Snd.noise(e === this.me ? null : e.pos, .2, .12, 1800, 1, 'bandpass', 500); const h = this.trace(this.eye(e), this.dir(e.yaw, e.pitch), 1.9, e); if (h.e) { const back = Math.abs(angDiff(h.e.yaw, e.yaw)) < 1; this.hurt(h.e, (alt ? 65 : 34) * (back ? 3 : 1), e, 'shiv', h); } else if (h.t < 1.9) this.impact(h); return; }
    if (e.reload) return; const w = e.w[g.slot]; if (!g.auto && !press) return; if (w.mag <= 0) { if (press && e === this.me) Snd.click(2600, .12); this.startReload(e); return; }
    w.mag--; e.next = t + g.rate; if (t - (e.lastS || 0) > .35 + g.rate) e.spray = 0; e.lastS = t; e.noise = t + (g.quiet ? -2 : 1);
    const o = this.eye(e), sp = this.spread(e), mine = e === this.me; Snd.shot(e.cur, mine ? null : e.pos); let muz;
    if (mine && !this.third) { _v.set(lerp(.16, 0, Ads.e), lerp(-.13, -.05, Ads.e), -.8).applyQuaternion(this.cam.quaternion); muz = o.clone().add(_v); } else { muz = new THREE.Vector3(0, 0, e.av.hand.children[0] ? e.av.hand.children[0].userData.muzzle * 1.6 : -.5); e.av.root.updateMatrixWorld(true); e.av.hand.localToWorld(muz); }
    if (!mine || this.third) { this.mf.position.copy(muz); this.mf.scale.setScalar(rand(.35, .6)); this.mf.visible = true; this.mfT = .04; } else this.vmFlash = .045; this.flashL.position.copy(muz); this.flashL.intensity = g.quiet ? 2 : 9;
    let any = 0, head = 0; for (let i = 0; i < (g.pel || 1); i++) {
      const a = rand(TAU), r = sp * Math.sqrt(Math.random()), d = this.dir(e.yaw + e.py + Math.cos(a) * r, e.pitch + e.pp + Math.sin(a) * r), h = this.trace(o, d, 120, e), end = o.clone().addScaledVector(d, h.t); if (i < 3) this.tracer(muz, end, e);
      if (h.e) { let dm = g.dmg * Math.pow(g.fall, h.t / 12) * ({ head: e.cur === 'long' ? 2.5 : g.pel ? 2 : 4, leg: .75 }[h.part] || 1); any = 1; if (h.part === 'head') head = 1; this.hurt(h.e, dm, e, e.cur, h); } else if (h.t < 120) this.impact(h, i);
    }
    if (mine && any) { Snd.hit(head); UI.hitmark(head); }
    const n = e.spray++; const climb = g.kick * (n < 9 ? 1 : .22), sway = g.auto && n > 3 ? Math.sin(n * .55) * g.kick * .75 : rand(-.2, .2) * g.kick; e.pp += climb * Ads.kick(e) * (e.cr > .5 ? .8 : 1); e.py += sway; if (mine) this.kick = 1; if (w.mag <= 0 && e.bot) this.startReload(e);
  },
  dir(y, p) { const c = Math.cos(p); return new THREE.Vector3(-Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c); },
  trace(o, d, max, who) { // nearest wall or enemy body along a ray
    let t = rayWorld(o.x, o.y, o.z, d.x, d.y, d.z, max); const H = { t, nx: RH.nx, ny: RH.ny, nz: RH.nz, m: RH.m, d, o, e: null };
    for (const e of this.ents) {
      if (!e.alive || e.q === who.q) continue; const px = o.x - e.pos.x, pz = o.z - e.pos.z, c = Math.cos(e.yaw), s = Math.sin(e.yaw), lx = px * c - pz * s, lz = px * s + pz * c, dx = d.x * c - d.z * s, dz = d.x * s + d.z * c, ly = o.y - e.pos.y, dr = e.cr;
      for (const [part, x, y0, y1, z] of [['head', .14, 1.55 - dr * .42, 1.88 - dr * .42, .16], ['body', .28, .86 - dr * .38, 1.55 - dr * .42, .2], ['leg', .2, 0, .86 - dr * .38, .17 + dr * .14]]) { let a = 0, b = H.t; const lean = this.tilt(e, (y0 + y1) / 2); for (const [p, v, lo, hi] of [[lx - lean, dx, -x, x], [ly, d.y, y0, y1], [lz, dz, -z, z]]) { if (Math.abs(v) < 1e-7) { if (p < lo || p > hi) { b = -1; break; } } else { let q = (lo - p) / v, w = (hi - p) / v; if (q > w) [q, w] = [w, q]; a = Math.max(a, q); b = Math.min(b, w); } } if (b >= a && a < H.t) { H.t = a; H.e = e; H.part = part; H.side = lx - lean + dx * a; } }
    } return H;
  },
  impact(h, i = 0) { const x = h.o.x + h.d.x * h.t, y = h.o.y + h.d.y * h.t, z = h.o.z + h.d.z * h.t; this.decal(this.bh, this.bhN, x, y, z, h.nx, h.ny, h.nz, .11, '#2a201c'); this.bhN = (this.bhN + 1) % 140; const c = ['#b7a48f', '#a8513a', '#e3cba8', '#b32d25', '#2b7f80', '#d99a2b', '#b98a52', '#a99c8b', '#444'][h.m]; for (let k = 0; k < (i ? 2 : 5); k++) this.cube(x, y, z, h.nx * 2 + rand(-1, 1), h.ny * 2 + rand(0, 2), h.nz * 2 + rand(-1, 1), rand(.015, .045), c, rand(.3, .7)); if (!i) { this.sprite(this.smT, x + h.nx * .1, y + h.ny * .1, z + h.nz * .1, .2, .35, { grow: 1.2, a: .5 }); if (Math.hypot(x - this.cam.position.x, z - this.cam.position.z) < 14) Snd.noise({ x, z }, .16, .05, 3500, 2, 'bandpass'); } },
  hurt(e, dmg, by, wid, h = {}) {
    if (!e.alive || this.phase === 'over') return; const g = G[wid]; let d = dmg; if (wid !== 'fall' && wid !== 'bomb' && e.armor > 0 && h.part !== 'leg' && (h.part !== 'head' || e.helm)) { const ap = g ? g.ap || .6 : .6; d = dmg * ap; e.armor = Math.max(0, e.armor - (dmg - d) * .5); } d = Math.round(d); if (d < 1) return; e.hp -= d; e.slow = this.t + .25; e.pp += rand(.004, .012) * (h.part === 'head' && !e.helm ? 3 : 1);
    if (by !== e) e.dmgBy[by.id] = (e.dmgBy[by.id] || 0) + d; if (h.d) this.blood(h.o.x + h.d.x * h.t, h.o.y + h.d.y * h.t, h.o.z + h.d.z * h.t, h.d.x, h.d.y, h.d.z, h.part === 'head' ? 16 : 7);
    if (e.bot && by !== e) { const a = e.ai; if (!a.tgt) { a.lk = by.pos.clone(); a.lkT = this.t; a.alert = this.t; } } if (e === this.me) { UI.hurt(by, d); Snd.noise(null, .4, .12, 500, 1); } if (e.hp <= 0) this.kill(e, by, wid, h);
  },
  kill(e, by, wid, h) {
    e.hp = 0; e.alive = false; e.d++; e.dead = 0; e.scoped = false; e.use = 0; e.planting = false; const head = h.part === 'head', V = h.d || { x: rand(-1, 1), y: .3, z: rand(-1, 1) }; e.fall = (V.x * -Math.sin(e.yaw) + V.z * -Math.cos(e.yaw)) < 0 ? 1 : -1; e.fallR = rand(-.5, .5);
    if (by !== e) { by.k++; by.rk = (by.rk || 0) + 1; by.money = Math.min(16000, by.money + (G[wid] ? G[wid].kill || 300 : 0)); } for (const id in e.dmgBy) if (+id !== by.id && e.dmgBy[id] > 38) this.ents[id].a++;
    if (!this.quiet) UI.feed(by, e, wid, head); if (by === this.me && e !== by) UI.killed(e, head); if (e === this.me) { if (!this.quiet) UI.died(by, wid); this.third = false; document.body.classList.remove('scoped'); }
    if (e.w[1]) { this.drop(e, e.w[1]); e.w[1] = null; } e.av.hand.clear(); e.held = null; if (this.bomb && this.bomb.carrier === e) this.dropBomb(e);
    e.snow = Frosty.on(by, wid, e); if (e.snow) { e.pool = 9; Frosty.start(e); } else { Snd.gore(e.pos); } if (Opt.gore === 'full' && !e.snow) {
      const boom = wid === 'frag' || wid === 'bomb', f = (k = 3) => [V.x * k + rand(-1.5, 1.5), rand(2, 5), V.z * k + rand(-1.5, 1.5)]; e.av.root.updateMatrixWorld(true);
      if (boom) for (const p of ['head', 'armL', 'armR', 'legL', 'legR']) { if (Math.random() < .85) this.detach(e, p, ...f(5)); } else if (head && (wid === 'long' || wid === 'breach' || wid === 'mag44' || wid === 'ak' || Math.random() < .5)) this.detach(e, 'head', ...f()); else if (wid === 'breach') { this.detach(e, h.side > 0 ? 'armR' : 'armL', ...f()); if (Math.random() < .6) this.detach(e, pick(['legL', 'legR', 'armL', 'armR']), ...f()); } else if (h.part === 'leg' && Math.random() < .6) this.detach(e, h.side > 0 ? 'legR' : 'legL', ...f(2)); else if (wid === 'shiv' && Math.random() < .6) this.detach(e, 'head', ...f(1)); else if (Math.abs(h.side) > .27 && Math.random() < .7) this.detach(e, h.side > 0 ? 'armR' : 'armL', ...f(2));
      this.blood(e.pos.x, e.pos.y + (head ? 1.5 : 1), e.pos.z, V.x * .4, .5, V.z * .4, boom ? 70 : 34); e.pool = 0;
    } if (this.mode === 'tdm') { this.score[by === e ? 1 - e.q : by.q]++; e.resp = this.t + 3; }
  },
  explode(pos, by, wid, R, D) { Snd.boom(pos); this.flashL.position.copy(pos); this.flashL.position.y += .6; this.flashL.intensity = 60; const k = R / 7; this.sprite(this.fT, pos.x, pos.y + .6, pos.z, 1.5 * k, .28, { grow: 16 * k, add: 1 }); for (let i = 0; i < 9; i++) this.sprite(this.smT, pos.x + rand(-1, 1) * k, pos.y + rand(.3, 1.8) * k, pos.z + rand(-1, 1) * k, 1.2 * k, rand(.7, 1.6), { grow: 1.6 * k, a: .55 }); for (let i = 0; i < 40; i++) this.cube(pos.x, pos.y + .3, pos.z, rand(-8, 8), rand(2, 9), rand(-8, 8), rand(.03, .09), pick(['#ffb03b', '#3a2c26', '#8c7a68']), rand(.4, 1.1)); const d0 = this.me ? this.cam.position.distanceTo(pos) : 99; this.shake = Math.max(this.shake || 0, clamp(1.4 - d0 / (R * 3), 0, 1));
    for (const e of this.ents) { if (!e.alive || (by !== e && by.q === e.q && wid !== 'bomb')) continue; const dx = e.pos.x - pos.x, dz = e.pos.z - pos.z, d = Math.hypot(dx, e.pos.y + .9 - pos.y, dz); if (d > R) continue; const see = clearLine(pos.x, pos.y + .3, pos.z, e.pos.x, e.pos.y + 1.2, e.pos.z); if (!see && wid !== 'bomb') continue; this.hurt(e, D * Math.pow(1 - d / R, wid === 'bomb' ? .7 : 1.1), by, wid, { d: { x: dx / (d || 1), y: .4, z: dz / (d || 1) }, o: { x: e.pos.x, y: e.pos.y + 1, z: e.pos.z }, t: 0, part: 'body', side: 0 }); } },
  throwNade(e, lob) { const id = e.cur; if (!e.w[4][id]) return; e.w[4][id]--; e.next = this.t + .7; const m = Nades.fly(gunMesh(id, e.cfg.gun)), d = this.dir(e.yaw, e.pitch + .13), o = this.eye(e); m.position.copy(o).addScaledVector(d, .4); if (groundAt(m.position.x, m.position.z, m.position.y) > m.position.y) m.position.copy(o); this.scene.add(m); this.nades.push({ m, id, by: e, v: d.multiplyScalar(lob ? 7 : 16).add(new THREE.Vector3(e.vel.x * .6, 0, e.vel.z * .6)), t: 0 }); Snd.noise(e === this.me ? null : e.pos, .2, .15, 1200, 1, 'bandpass'); if (e === this.me) this.kick = 1; },
  updateNades(dt) {
    this.nades = this.nades.filter(n => { n.t += dt; const p = n.m.position; n.v.y -= 15 * dt; const l = n.v.length() * dt; if (l > 1e-5) { const d = n.v.clone().normalize(), t = rayWorld(p.x, p.y, p.z, d.x, d.y, d.z, l + .06); if (t < l + .06) { p.addScaledVector(d, Math.max(0, t - .06)); const N = new THREE.Vector3(RH.nx, RH.ny, RH.nz), k = n.v.dot(N); n.v.addScaledVector(N, -1.45 * k); n.v.multiplyScalar(RH.ny > 0 ? .68 : .75); if (Math.abs(k) > 1.2) Snd.noise(p, .25, .05, 2800, 4, 'bandpass'); } else p.add(d.multiplyScalar(l)); } n.m.rotation.x += n.v.length() * dt * 2; n.m.rotation.z += n.v.length() * dt;
      const fuse = n.id === 'smoke' ? 1.7 : 1.6; if (n.t < fuse) return true; this.scene.remove(n.m); if (n.id === 'frag') this.explode(p, n.by, 'frag', 7.5, 115);
      if (n.id === 'flash') { Snd.noise(p, 1.2, .4, 5000, .4, 'highpass'); this.flashL.position.copy(p); this.flashL.intensity = 90; this.sprite(this.fT, p.x, p.y + .2, p.z, 3, .2, { grow: 14, add: 1 }); for (const e of this.ents) if (e.alive) { const y = this.eye(e), d = y.distanceTo(p); if (d > 32 || !clearLine(p.x, p.y + .15, p.z, y.x, y.y, y.z)) continue; const f = this.dir(e.yaw, e.pitch).dot(p.clone().sub(y).normalize()), k = (f > .45 ? 1 : f > -.1 ? .45 : .16) * clamp(1.25 - d / 32, .2, 1); if (e.q === n.by.q && e.bot) continue; e.blind = Math.max(e.blind, this.t + k * 3.6); if (e === this.me) { UI.flash(k); this.earring = 1; Snd.tone(null, .18 * k, 2.2 * k + .1, 3900, 3700); } } }
      if (n.id === 'smoke') { Snd.noise(p, .6, 1.4, 3000, .5, 'highpass', 900); this.smokes.push({ p: p.clone().setY(p.y + 1.2), t: this.t, r: 3.3 }); for (let i = 0; i < 26; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * 2.5; this.sprite(this.smT, p.x, p.y, p.z, rand(2.6, 3.8), rand(14, 16), { smoke: 1, a: .96, sp: [p.clone(), new THREE.Vector3(p.x + Math.cos(a) * r, p.y + rand(.4, 2.6), p.z + Math.sin(a) * r)] }); } } return false; });
    this.smokes = this.smokes.filter(s => this.t - s.t < 14);
  },
  smoked(a, b) { for (const s of this.smokes) { if (this.t - s.t < .5) continue; const ab = _v.copy(b).sub(a), k = clamp(((s.p.x - a.x) * ab.x + (s.p.y - a.y) * ab.y + (s.p.z - a.z) * ab.z) / ab.lengthSq(), 0, 1); if (Math.hypot(a.x + ab.x * k - s.p.x, a.y + ab.y * k - s.p.y, a.z + ab.z * k - s.p.z) < s.r * .85) return true; } return false; },
  startReload(e) { const g = G[e.cur], w = this.gun(e); if (!w || e.reload || w.mag >= g.mag || w.res <= 0) return; e.reload = this.t + Reload.begin(e); e.scoped = false; e.spray = 0; if (e !== this.me) Snd.noise(e.pos, .12, .06, 1500, 2, 'bandpass'); },

  /* ----- bomb ----- */
  dropBomb(e) { const b = this.bomb; b.carrier = null; b.pos.copy(e.pos); b.m = gunMesh('bomb'); b.m.position.copy(b.pos); this.scene.add(b.m); UI.toast(this.me.team === 'atk' ? 'The bomb was dropped' : ''); },
  siteAt(p) { for (const k in SITES) { const s = SITES[k]; if (p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1 && (s.y === undefined || Math.abs(p.y - s.y) < 1.2)) return k; } return null; },
  useable(e) { const b = this.bomb; if (!b || !e.alive || !e.ground) return null; if (this.phase === 'live' && b.carrier === e && this.siteAt(e.pos)) return 'plant'; if (this.phase === 'planted' && e.team === 'def' && b.pos.distanceTo(e.pos) < 1.7) return 'defuse'; return null; },
  stopUse(e) { e.use = 0; if (e.planting) { e.planting = false; if (e.alive) this.hold(e); } if (this.bomb && this.bomb.by === e) this.bomb.by = null; },
  doUse(e, dt) { const k = this.useable(e); if (!k || (k === 'defuse' && this.bomb.by && this.bomb.by !== e)) return this.stopUse(e); e.scoped = false; const total = k === 'plant' ? 3.2 : e.kit ? 5 : 10, b = this.bomb; if (!e.use) { if (k === 'plant') { e.planting = true; this.hold(e); } else { b.by = e; Snd.click(800, .3); } } e.use += dt; e.useK = e.use / total; if (Math.random() < dt * 5) Snd.click(rand(1500, 2400), .06);
    if (e.use >= total) { this.stopUse(e); if (k === 'plant') { b.planted = true; b.carrier = null; b.site = this.siteAt(e.pos); b.pos.copy(e.pos); b.m = gunMesh('bomb'); b.m.position.copy(b.pos); this.scene.add(b.m); b.who = e; b.beep = 0; this.phase = 'planted'; this.clock = BOMBT; e.money = Math.min(16000, e.money + 300); e.rk = (e.rk || 0) + 2; UI.banner('Bomb planted', `Site ${b.site}. ${BOMBT} seconds to detonation`, this.me.team === 'atk'); for (const o of this.ents) o.ai.path = []; } else { e.rk = (e.rk || 0) + 4; e.money = Math.min(16000, e.money + 300); this.scene.remove(b.m); this.endRound('def', `${e.name} defused the bomb`); } } },

  /* ----- bots ----- */
  canSee(e, o) { const a = this.eye(e), dx = o.pos.x - a.x, dz = o.pos.z - a.z, d = Math.hypot(dx, dz); if (d > 75) return false; const hot = this.t - (e.ai.alert || -9) < 2; if (d > 3 && Math.abs(angDiff(Math.atan2(-dx, -dz), e.yaw)) > (hot ? 2.2 : 1.0)) return false; const hy = o.pos.y + 1.6 - o.cr * .5, by = o.pos.y + 1.0 - o.cr * .3; const at = y => { const k = this.tilt(o, y - o.pos.y); return [o.pos.x + k * Math.cos(o.yaw), y, o.pos.z - k * Math.sin(o.yaw)]; }; if (!clearLine(a.x, a.y, a.z, ...at(hy)) && !clearLine(a.x, a.y, a.z, ...at(by))) return false; return !this.smoked(a, new THREE.Vector3(...at(by))); },
  go(e, x, z, r = 1.2, y) { const a = e.ai; if (Math.hypot(e.pos.x - x, e.pos.z - z) < r && (!NAV2 || y === undefined || Math.abs(e.pos.y - y) < 1.4)) { a.path = []; a.goal = null; return true; } if (!a.goal || Math.hypot(a.goal[0] - x, a.goal[1] - z) > 2 || NAV2 && y !== undefined && Math.abs((a.goal[2] ?? y) - y) > 1.4 || !a.path.length) { if (this.t < (a.reT || 0)) return false; a.reT = this.t + .5; a.goal = [x, z, y]; a.path = findPath(e.pos.x, e.pos.z, x, z, e.pos.y, y); a.pi = 1; } return false; },
  botGoal(e) {
    const a = e.ai, b = this.bomb, t = this.t; a.wantUse = false; if (this.mode === 'tdm') { let n = null, d = 1e9; for (const o of this.ents) if (o.alive && o.q !== e.q) { const k = dist2(o.pos, e.pos) + (o.id * 7 + e.id * 13) % 17; if (k < d) { d = k; n = o; } } if (!a.roam || t > a.roam[2]) a.roam = n ? [n.pos.x + rand(-6, 6), n.pos.z + rand(-6, 6), t + rand(4, 8), n.pos.y] : [44, 36, t + 4, 0]; this.go(e, a.roam[0], a.roam[1], 2, a.roam[3]); return; }
    if (a.lk && t - a.lkT < 5 && !(b.carrier === e) && (e.id + this.round) % 3 && this.phase !== 'planted') { if (!this.go(e, a.lk.x, a.lk.z, 2.5, a.lk.y)) return; a.lk = null; }
    if (e.team === 'atk') {
      if (this.phase === 'planted') { if (!a.post || a.postR !== 'p') { a.post = [b.pos.x + rand(-7, 7), b.pos.z + rand(-6, 6)]; a.postR = 'p'; } if (this.go(e, a.post[0], a.post[1], 1.5, b.pos.y)) a.look = Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z) + Math.sin(t * .6 + e.id) * 1.8; return; }
      if (!b.carrier && !b.planted) { const near = this.ents.filter(o => o.bot && o.alive && o.team === 'atk').sort((p, q) => dist2(p.pos, b.pos) - dist2(q.pos, b.pos))[0]; if (near === e) { this.go(e, b.pos.x, b.pos.z, .3, b.pos.y); return; } }
      if (!a.route) { const solo = b.carrier !== e && Math.random() < .25; a.route = ROUTES[this.plan.site][solo ? 1 - this.plan.route : this.plan.route].slice(); a.wait = rand(0, 2.2); }
      if (this.roundT < a.wait) return; if (a.route.length && this.clock > 30) { if (this.go(e, a.route[0][0], a.route[0][1], 3, a.route[0][2])) a.route.shift(); return; }
      const s = SITES[this.plan.site]; if (b.carrier === e) { const there = this.go(e, s.x + a.off, s.z + 1.5, 2.6, s.y); if (this.siteAt(e.pos) && (there || !a.path.length || this.clock < 12)) { a.path = []; a.wantUse = !a.tgt; } return; }
      if (!a.post || a.postR !== 's') { a.post = [rand(s.x0 - 3, s.x1 + 3), rand(s.z0 - 3, s.z1 + 5)]; a.postR = 's'; } if (this.go(e, a.post[0], a.post[1], 1.6, s.y)) a.look = (a.look || e.yaw) + Math.sin(t * .5 + e.id) * .06;
    } else {
      if (this.phase === 'planted') { const near = this.ents.filter(o => o.bot && o.alive && o.team === 'def').sort((p, q) => dist2(p.pos, b.pos) - dist2(q.pos, b.pos))[0], meOn = b.by && b.by !== e; const mates = this.ents.filter(o => o.alive && o.team === 'def'); if (this.clock > 25 && dist2(e.pos, b.pos) > 15 && dist2(e.pos, b.pos) < 21 && mates.some(o => o.bot && dist2(o.pos, b.pos) > 23)) { a.path = []; a.goal = null; a.look = Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z); return; } if (near === e && !meOn) { if (this.go(e, b.pos.x, b.pos.z, 1.1, b.pos.y)) a.wantUse = !a.tgt || this.clock < (e.kit ? 6 : 11); } else { if (!a.post) a.post = [b.pos.x + rand(-5, 5), b.pos.z + rand(-5, 5)]; if (this.go(e, a.post[0], a.post[1], 1.5, b.pos.y)) a.look = (a.look || e.yaw) + Math.sin(t * .6 + e.id) * .07; } return; }
      if (!a.rot) { const n = { A: 0, B: 0 }; for (const o of this.ents) if (o.alive && o.team === 'atk' && t - (o.spot || -9) < 2.5) for (const k in SITES) if (dist2(o.pos, SITES[k]) < 27) n[k]++; for (const k in n) if (n[k] >= 2 && a.site !== k && (a.site === 'M' || n[k] > 2 || e.id % 2)) { a.rot = 1; a.site = k; a.hold = pick(HOLD[k]); } }
      const h = a.hold || (a.hold = pick(HOLD.A)); if (this.go(e, h[0], h[1], .8, h[4])) a.look = Math.atan2(e.pos.x - h[2], e.pos.z - h[3]) + Math.sin(t * .7 + e.id * 2) * .3;
    }
  },
  bot(e, dt) {
    const a = e.ai, t = this.t, k = e.skill, L = (p, q) => lerp(p, q, k / 3), c = { wx: 0, wz: 0 }; if (a.off === undefined) a.off = rand(-2.5, 2.5); if (this.phase === 'freeze') return this.move(e, c, dt);
    if (t < e.blind) { a.tgt = null; c.wx = Math.sin(t * 3 + e.id); c.wz = Math.cos(t * 2 + e.id); if (Math.random() < .1 && a.lk) this.fire(e, true); return this.move(e, c, dt); }
    if ((a.think -= dt) <= 0) {
      a.think = rand(.09, .16); let best = null, bd = 1e9; for (const o of this.ents) if (o.alive && o.q !== e.q) { if (this.canSee(e, o)) { o.spot = t; const d = dist2(o.pos, e.pos) * (o === a.tgt ? .7 : 1); if (d < bd) { bd = d; best = o; } } else if (o.noise && t - o.noise < .3 && dist2(o.pos, e.pos) < (o.noise > t ? 38 : 11) && !a.tgt) { a.lk = o.pos.clone(); a.lkT = t; a.alert = t; } }
      if (best !== a.tgt) { if (best) { a.see = t; a.ex = rand(-1, 1); a.ey = rand(-.6, .6); a.hd = Math.random() < L(.05, .65); } a.tgt = best; } if (best) { a.lk = best.pos.clone(); a.lkT = t; a.alert = t; } this.botGoal(e);
      const w = this.gun(e); if (!a.tgt && w && w.mag < G[e.cur].mag * .4 && t - (a.lkT || -9) > 2) this.startReload(e); if (G[e.cur].slot > 2 && !G[e.cur].nade) this.select(e, this.best(e)); if (w && w.mag <= 0 && w.res <= 0) this.select(e, e.w[2] && e.cur !== e.w[2].id && (e.w[2].mag + e.w[2].res) ? e.w[2].id : 'shiv');
      if (!a.tgt && a.lk && !G[e.cur].nade && t - a.lkT > .8 && t - a.lkT < 3 && t > (a.nadeT || 0)) { a.nadeT = t + rand(6, 14); const d = dist2(a.lk, e.pos), n = ['frag', 'flash'].find(q => e.w[4][q]); if (n && d > 8 && d < 22 && Math.random() < .5) { this.select(e, n); a.nade = t + .55; e.ai.nyaw = Math.atan2(e.pos.x - a.lk.x, e.pos.z - a.lk.z); a.npitch = clamp(d * .014, .05, .35); } }
      if (e.team === 'atk' && !e.w[1]) { const d = this.nearDrop(e); if (d) this.take(e, d); }
    }
    let wy = null, wp = 0; const T = a.tgt && a.tgt.alive ? a.tgt : null;
    if (a.nade) { wy = a.nyaw; wp = a.npitch; if (t > a.nade) { if (G[e.cur].nade) this.fire(e, true); a.nade = 0; } }
    else if (T) {
      const o = this.eye(e), d = dist2(T.pos, e.pos), age = t - a.see, err = L(.085, .014) * Math.max(.3, 1.3 - age * L(.35, 1)), ty = T.pos.y + (a.hd ? 1.6 : 1.15) - T.cr * .4, tk = this.tilt(T, ty - T.pos.y); wy = Math.atan2(o.x - T.pos.x - tk * Math.cos(T.yaw), o.z - T.pos.z + tk * Math.sin(T.yaw)) + a.ex * err + Math.sin(t * 2.3 + e.id) * err * .5 - e.py * L(.3, .9); wp = Math.atan2(ty - o.y, d) + a.ey * err - e.pp * L(.35, .92);
      const g = G[e.cur]; if (g.zoom) e.scoped = d > 8; const on = Math.abs(angDiff(wy, e.yaw)) < .07 + .5 / d; if (age > L(.75, .17) && on) { if (g.melee) { if (d < 1.8) this.fire(e, true); } else { if (!a.burst || t > a.burst + a.bl) { a.burst = t + (d > 16 ? rand(.25, .5) : rand(.05, .2)); a.bl = d > 22 ? rand(.12, .3) : d > 10 ? rand(.25, .6) : 1.2; } if (t > a.burst) this.fire(e, !g.auto && t > (a.tap || 0) && (a.tap = t + g.rate + L(.25, .04), true)); } }
      if (t > (a.sT || 0)) { a.sT = t + rand(.35, .9); a.sD = pick([-1, 0, 1, 1, -1]); a.cr = d > 14 && Math.random() < .3; } const s = g.melee ? 0 : a.sD, sx = Math.cos(e.yaw) * s, sz = -Math.sin(e.yaw) * s, close = g.melee || g.pel && d > 6 || g.move && d > 14 ? 1 : 0; c.wx = sx - Math.sin(e.yaw) * close; c.wz = sz - Math.cos(e.yaw) * close; c.walk = !g.move && !close && k > .8; c.crouch = a.cr;
    } else {
      e.scoped = false; if (a.path.length) { while (a.pi < a.path.length && Math.hypot(a.path[a.pi][0] - e.pos.x, a.path[a.pi][1] - e.pos.z) < .55) a.pi++; if (a.pi >= a.path.length) a.path = []; else { const p = a.path[a.pi], dx = p[0] - e.pos.x, dz = p[1] - e.pos.z, l = Math.hypot(dx, dz) || 1; c.wx = dx / l; c.wz = dz / l; const f = a.path[Math.min(a.path.length - 1, a.pi + 6)]; wy = Math.atan2(e.pos.x - f[0], e.pos.z - f[1]); wp = clamp(((f[2] ?? HT[cellI(f[0], f[1])]) - e.pos.y) * .1, -.15, .15); } }
      else if (a.look !== undefined) wy = a.look; if (a.lk && t - a.lkT < 3.5) { wy = Math.atan2(e.pos.x - a.lk.x, e.pos.z - a.lk.z); } if (a.wantUse) this.doUse(e, dt); else if (e.use) this.stopUse(e);
      if (c.wx || c.wz) { a.st = (a.st || 0) + dt; if (a.st > .7) { if (a.sp && Math.hypot(a.sp.x - e.pos.x, a.sp.z - e.pos.z) < .35 && !e.use) { c.jump = true; a.path = []; a.goal = null; a.reT = 0; } a.sp = { x: e.pos.x, z: e.pos.z }; a.st = 0; } }
    }
    if (T && e.use) this.stopUse(e); if (wy !== null) { const m = dt * L(5, 13), d = angDiff(wy, e.yaw); e.yaw += clamp(d * Math.min(1, dt * L(9, 20)), -m, m); e.pitch += (wp - e.pitch) * Math.min(1, dt * L(8, 18)); } const l = Math.hypot(c.wx, c.wz); if (l > 1) { c.wx /= l; c.wz /= l; } this.move(e, c, dt);
  },

  /* ----- frame ----- */
  sim(dt) {
    this.t += dt; const t = this.t, me = this.me; this.clock -= dt; if (this.phase === 'live' || this.phase === 'planted') this.roundT += dt;
    if (this.phase !== 'over') for (const e of this.ents) {
      if (e.reload && t >= e.reload) { const w = this.gun(e), g = G[e.cur]; e.reload = 0; if (w) { const n = Math.min(g.mag - w.mag, w.res); w.mag += n; w.res -= n; } }
      const k = t - (e.lastS || 0) > .12 ? 9 : 1.2; e.pp *= Math.exp(-dt * k); e.py *= Math.exp(-dt * k);
      if (!e.alive) { if (this.mode === 'tdm' && this.phase === 'live' && t > e.resp) { const p = this.dmSpawn(e); e.w[4] = { frag: 1, flash: 1, smoke: 0 }; e.w[1] = e.bot ? null : e.lastW ? newGun(e.lastW) : null; e.w[2] = newGun('p9'); e.cur = this.best(e); e.money = 16000; this.spawnEnt(e, p[0], p[1], rand(TAU)); if (e.bot) this.botBuy(e); else if (e === me) { this.camYaw = e.yaw; UI.respawned(); } } continue; }
      if (e.bot) this.bot(e, dt); else if (e.peer) Net.remote(e, dt); else { if (e.w[1]) e.lastW = e.w[1].id; UI.control(e, dt); if (!e.w[1]) { const d = this.nearDrop(e); if (d && G[d.gun.id].slot === 1) this.take(e, d); } }
      const b = this.bomb; if (b && !b.carrier && !b.planted && e.team === 'atk' && b.pos.distanceTo(e.pos) < 1.2 && e.alive) { b.carrier = e; this.scene.remove(b.m); b.m = null; if (e === me) UI.toast('You have the bomb'); else if (me.team === 'atk') UI.toast(`${e.name} picked up the bomb`); }
    }
    this.updateNades(dt);
    if (this.mode === 'tdm') { if (this.phase === 'live' && (this.clock <= 0 || Math.max(...this.score) >= 40)) this.over(); }
    else if (this.phase === 'freeze') { if (this.clock <= 0) { this.phase = 'live'; this.clock = ROUNDT; UI.live(); } }
    else if (this.phase === 'live' || this.phase === 'planted') {
      const al = s => this.ents.some(e => e.alive && e.team === s); if (this.phase === 'planted') { const b = this.bomb; b.beep -= dt; if (b.beep <= 0) { b.beep = clamp(this.clock / 34, .09, 1); Snd.beep(b.pos); this.flashL.position.copy(b.pos).y += .4; this.flashL.intensity = 4; } if (this.clock <= 0) { this.scene.remove(b.m); this.explode(b.pos.clone(), b.who, 'bomb', 20, 320); this.endRound('atk', 'The bomb went off'); } else if (!al('def')) this.endRound('atk', 'All Wardens eliminated'); }
      else if (!al('atk')) this.endRound('def', 'All Raiders eliminated'); else if (!al('def')) this.endRound('atk', 'All Wardens eliminated'); else if (this.clock <= 0) this.endRound('def', 'Time ran out');
    } else if (this.phase === 'end' && this.clock <= 0) { if (this.final) this.over(); else this.newRound(); }
  },
  animate(dt) {
    for (const e of this.ents) {
      const a = e.av, r = a.root; r.position.copy(e.pos); r.rotation.y = e.yaw; if (e.alive) { r.position.y += e.camY; poseAvatar(a, dt, { speed: e.spd || 0, crouch: Math.max(e.cr, e.use ? 1 : 0), pitch: e.pitch, armed: !e.dummy, air: !e.ground, gun: e.planting ? 'bomb' : e.cur }); { const k = Math.asin(this.tilt(e, 1)); a.body.rotation.z = -k; a.parts.head.rotation.z += k * .4; for (const l of [a.parts.legR, a.parts.legL]) l.rotation.z += k * .4; } Reload.third(e); r.visible = true; if (e === this.me) { const fp = !this.third; FP.body(e, fp); if (fp) { const k = FP.back(e, dt); r.position.x += Math.sin(e.yaw) * k; r.position.z += Math.cos(e.yaw) * k; } } }
      else { if (e === this.me && !e.dead) FP.body(e, false); e.dead += dt; const k = Math.min(1, e.dead / .5), q = e.snow ? 0 : k * k * (3 - 2 * k); r.visible = e.dead < (e.snow ? .3 : 25); a.body.scale.y = e.snow && r.visible ? 1 - e.dead * .9 : 1; a.body.rotation.x = e.fall * 1.5 * q; a.body.rotation.z = e.fallR * q * .3; a.body.position.y = .16 * q; limp(a, q); const P = a.parts; P.armR.rotation.set(1.4 * (1 - q) + .2, 0, .9 * q); P.armL.rotation.set(1.4 * (1 - q) - .2, 0, -1.2 * q); P.legL.rotation.set(.1, 0, -.2 * q); P.legR.rotation.set(-.1, 0, .25 * q); P.head.rotation.set(0, .4 * q, 0); { const f = groundAt(e.pos.x, e.pos.z, e.pos.y + .1); e.pos.y = Math.max(f > e.pos.y + STEP ? 0 : f, e.pos.y - dt * 6); } if (e.dead > .5 && e.pool < 3 && Opt.gore === 'full') { e.pool++; const f = -e.fall; this.bloodDecal(e.pos.x - Math.sin(e.yaw) * f * (.9 + rand(-.2, .2)), e.pos.y, e.pos.z - Math.cos(e.yaw) * f * (.9 + rand(-.2, .2)), 0, 1, 0, 1 + e.pool * .35); e.dead += .001; } }
    }
    Frosty.tick(dt);
  },
  camera(dt) {
    const m = this.me, c = this.cam; let v = m; if (!m.alive) { if (m.dead < 2.2) { c.position.lerp(_v.set(m.pos.x + Math.sin(m.yaw) * 2.6, m.pos.y + 2.3, m.pos.z + Math.cos(m.yaw) * 2.6), Math.min(1, dt * 5)); if (groundAt(c.position.x, c.position.z, c.position.y) > c.position.y) c.position.y = m.pos.y + 2.2; c.lookAt(m.pos.x, m.pos.y + .5, m.pos.z); this.fovTo(70, dt); this.vm.visible = false; return; } if (!this.spec || !this.spec.alive) this.spec = this.ents.find(e => e.alive && e.q === 0) || this.ents.find(e => e.alive); v = this.spec || m; }
    const third = v !== m || this.third, y = v.yaw + v.py, p = v.pitch + v.pp, eye = this.eye(v); if (v !== m) { this.sy = this.sy === undefined ? y : this.sy + angDiff(y, this.sy) * Math.min(1, dt * 9); this.sp = lerp(this.sp || 0, p, Math.min(1, dt * 9)); } else { this.sy = y; this.sp = p; } this.camYaw = this.sy;
    c.rotation.set(this.sp, this.sy, (v.lean || 0) * -.13); if (third) { const d = this.dir(this.sy, this.sp), o = eye.clone(); o.x += Math.cos(this.sy) * .5; o.z -= Math.sin(this.sy) * .5; o.y += .15; const t = rayWorld(eye.x, eye.y, eye.z, o.x - eye.x, .15, o.z - eye.z, 1); if (t < 1) o.lerpVectors(eye, o, t * .7); const b = rayWorld(o.x, o.y, o.z, -d.x, -d.y, -d.z, 2.6); c.position.copy(o).addScaledVector(d, -Math.max(.2, b - .2)); } else c.position.copy(eye);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake * .05; c.rotation.x += rand(-s, s); c.rotation.y += rand(-s, s); c.rotation.z += rand(-s, s); }
    const sc = v === m && m.scoped; document.body.classList.toggle('scoped', sc && !third); const az = v === m ? Ads.step(m, dt) : 0; this.fovTo(sc ? 20 : Opt.fov * .82 * (az ? Ads.zoom(m) : 1), sc || az ? 1 : dt * 2); this.vm.visible = !third && !sc && m.alive;
    if (this.vm.visible) { const s = Math.min(1, m.spd / 5.5) * (m.ground ? 1 : .2), ph = this.vmP = (this.vmP || 0) + dt * (3 + m.spd * 1.5); this.kick = (this.kick || 0) * Math.exp(-dt * 13); this.draw = (this.draw || 0) * Math.exp(-dt * 10); const g = G[m.cur], k = this.kick, ro = this.vmGun ? Reload.view(m, this.vmGun, this.vmIn, dt) : Reload.Z; this.swx = lerp(this.swx || 0, clamp((this.lookDX || 0) * .0009, -.05, .05), Math.min(1, dt * 9)); this.swy = lerp(this.swy || 0, clamp((this.lookDY || 0) * .0009, -.05, .05), Math.min(1, dt * 9)); this.lookDX = this.lookDY = 0;
      const near = m.held === 'bomb' ? 0 : g.slot === 1 ? 0 : 1, aim = (near ? .15 : m.held === 'bomb' ? .03 : .19) * clamp(this.vc.aspect / 1.25, .4, 1); this.vm.scale.setScalar(.82); this.vm.position.set(aim + ro[0] + Math.cos(ph) * .008 * s - this.swx, -.175 + near * .045 + Math.abs(Math.sin(ph)) * .009 * s + ro[1] - this.draw * .3 + this.swy + (m.vel.y || 0) * -.003, -.5 - (near ? .12 : m.held === 'bomb' ? .15 : 0) + (g.melee ? -k * .18 : k * .05) + ro[2]); this.vm.rotation.set((g.melee ? -k * .5 : k * .07) + ro[3] - this.draw * .7, g.melee ? k * .7 : ro[4], ro[5]); Ads.view(m, k); if (this.vmIn) Reload.hand(m, this.vmIn); if (this.vmIn && this.vmIn.userData.knife) Knife.frame(m, s, ph); else if (this.vmIn) Inspect.frame(m, dt); if (this.vmFlash > 0) { this.vmFlash -= dt; if (!this.vf) { this.vf = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fT, blending: THREE.AdditiveBlending, depthTest: false })); } if (!this.vf.parent && this.vmGun) { this.vmGun.add(this.vf); this.vf.position.set(0, .05, this.vmGun.userData.muzzle - .05); this.vf.scale.setScalar(rand(.16, .3) * (g.quiet ? .4 : 1)); this.vf.material.rotation = rand(TAU); } } else if (this.vf && this.vf.parent) this.vf.parent.remove(this.vf); }
  },
  fovTo(f, k) { const w = this.cam.aspect < 1 ? f * 1.15 : f; if (Math.abs(this.cam.fov - w) > .05) { this.cam.fov = lerp(this.cam.fov, w, k >= 1 ? 1 : Math.min(1, k * 7)); this.cam.updateProjectionMatrix(); } },
  menuCam(dt) {
    const a = this.menuAv, c = this.cam, lob = UI.screen === 'menu', px = 45, pz = 42.5; if (a) { a.root.position.set(px, 0, pz); a.root.rotation.y = Math.PI + (this.menuYaw || 0) - .25; a.hand.visible = true; poseAvatar(a, dt, { speed: 0, armed: true, pitch: -.25, idle: true }); }
    const w = innerWidth, h = innerHeight, wide = w > 760 || w > h; let d = wide ? 5.1 : 5.9; const B = lob && Lobby.box, tf = Math.tan((w < h ? 64.4 : wide ? 42 : 56) * Math.PI / 360); if (B) d = Math.max(3.6, 2.75 * h / Math.max(120, B.b - B.t) / (2 * tf), (Lobby.count ? 2.9 : 1.5) * h / Math.max(120, B.r - B.l) / (2 * tf) + .4); _v.set(px, 1.27, pz + d); c.position.lerp(_v, this.camSnap ? 1 : Math.min(1, dt * 6)); this.camSnap = false; c.rotation.set(-.06, 0, 0); this.camYaw = 0;
    c.setViewOffset(w, h, B ? w / 2 - (B.l + B.r) / 2 : wide ? 66 : 0, B ? h / 2 - (B.t + B.b) / 2 : h * (wide ? .05 : .15), w, h); this.fovTo(wide ? 42 : 56, 1); Lobby.tick(dt);
  },
  frame() {
    const now = performance.now(), dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.tick(dt);
  },
  tick(dt) {
    Net.tick(dt); Chat.tick(); Fx.tick(dt);
    if (this.state === 'play') { if (!this.paused) { const n = this.fast && !Net.on && !this.me.alive ? 4 : 1; for (let i = 0; i < n && this.state === 'play'; i++) this.sim(dt); this.animate(dt); this.updateFx(dt); this.camera(dt); UI.hud(dt); } }
    else this.menuCam(dt);
    if (this.state === 'menu' && this.menuAv) this.menuAv.bare(UI.cfg.offGame);
    if (Opening.on) return Opening.frame(dt); const r = this.r; r.clear(); r.render(this.scene, this.cam); if (this.state === 'play' && this.vm.visible) { r.clearDepth(); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(this.vs, this.vc); r.shadowMap.autoUpdate = sh; }
  },
};
