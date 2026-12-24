/* Online play. Everyone with the game open shares a lobby room; each match is a room of its own.
   One player's page runs the match (bots, health, money, bomb, score) and shares it about 15 times a second.
   Every page moves its own player and reports its own hits. If the page running the match goes away, another takes over.
   Everything heard from another page is untrusted: it is checked, limited, and never used as markup. */
const PROTO = 1, OSIZES = [2, 3], BRN = 18, GID = Object.keys(G), PARTS = ['head', 'body', 'leg'], PHASES = ['freeze', 'live', 'planted', 'end', 'over'], CTRL = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;
const tidy = (s, n) => typeof s === 'string' ? s.replace(CTRL, '').trim().slice(0, n) : '', r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, isId = s => typeof s === 'string' && /^m-[a-z0-9]{6,20}$/.test(s);
function seeded(s, f) { const R = Math.random; let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { return f(); } finally { Math.random = R; } }
const Net = {
  state: 'load', lobby: null, room: null, on: false, client: false, now: 0, hidden: false, queue: null, black: {}, waits: [], muted: new Set(), clear: {},
  get label() { const p = this.lobby && this.lobby.peers().find(p => p.sameTab); return p ? p.peer : ''; },
  get host() { return this.on && !this.client; },
  myName() { return tidy(Opt.name, 16) || 'Player ' + (this.label.slice(-3).toUpperCase() || '1'); },
  who(p) { return tidy(p && p.presence && p.presence.n, 16) || 'Player'; },
  idOf: p => p.by || p.peer,
  async init() {
    if (this.started) return; this.started = true; if (!window.claude || !claude.use) { this.off(); return this.cloud(); }
    try { this.lobby = await claude.use('room'); } catch (e) { this.lobby = null; } if (!this.lobby) return this.off(); this.begin();
  },
  async cloud() { // outside claude.ai: once you're logged in and past the age check
    if (!this.started || this.lobby || this.going) return; const r = Cloud.online; if (!r) return; this.going = true; this.rate = 10; this.state = 'wait'; this.ui(); const slow = setTimeout(() => { this.slowly = true; this.ui(); }, 12000);
    try { this.lobby = await r; } catch (e) { this.lobby = null; } clearTimeout(slow); this.slowly = false; if (!this.lobby) { this.shut = true; return this.off(); } this.begin();
  },
  get why() { return Cloud.down ? "The log-in service can't be reached. Reload the page to try again." : !Cloud.live ? 'Open the game from its claude.ai link while signed in.' : Cloud.user ? "Online play isn't switched on for this copy of the game yet." : 'Log in to play online and add friends.'; },
  begin() {
    this.state = 'wait'; this.lobby.onConnection(c => { this.state = c ? 'on' : 'wait'; this.ui(); }, () => this.off()); this.tell(); this.ui();
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; this.tell(); if (this.on) this.send(); }); this.hidden = document.hidden;
  },
  off() { this.state = 'off'; this.queue = null; this.ui(); },
  bad(e) { if (e && ['revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'transform_error'].includes(e.code)) this.off(); },
  tell() { // what the lobby knows about me
    if (!this.lobby || this.state === 'off') return; const o = this.host && Game.phase !== 'over' && !this.hidden ? { id: this.id, m: Game.mode, s: this.info.sz, f: Game.mode === 'royale' && !Royale.open ? 0 : Math.max(0, Game.ents.filter(e => e.bot && (Game.mode !== 'royale' || e.alive)).length - this.kept()), t: Math.max(...(Game.mode === 'royale' ? Game.sq.map((_, q) => q) : [0, 1]).map(q => Game.ents.filter(e => e.bot && e.q === q).length - this.kept(q))), k: Party.n > 1 ? 1 : 0 } : null, w = this.waits.length ? Math.round(this.waits.reduce((a, b) => a + b, 0) / this.waits.length) : null;
    const v = { v: PROTO, n: this.myName(), q: this.queue && !this.queue.fol ? { m: this.queue.m, s: this.queue.s } : null, o, z: this.hidden ? 1 : null, g: this.on ? 1 : null, w, c: Chat.wire(0), ...Party.wire(), ...Friends.wire() }, s = (v.ll && new TextEncoder().encode(JSON.stringify(v)).length > 3900 && (v.ll = null), JSON.stringify(v)); if (s === this.told) return; this.told = s; this.lobby.presence(v).catch(e => this.bad(e));
  },
  others() { return this.lobby ? this.lobby.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.v === PROTO) : []; },

  /* ----- queue ----- */
  key: () => Opt.mode === 'royale' ? { m: 'royale', s: Math.max(Opt.squad, Party.n) } : ({ m: Opt.mode === 'tdm' ? 'tdm' : 'bomb', s: OSIZES.includes(Opt.size) && Opt.size >= Party.n ? Opt.size : 3 }),
  title: k => k.m === 'royale' ? `Battle royale, ${Royale.SQ[k.s].toLowerCase()}` : `${k.m === 'tdm' ? 'Deathmatch' : 'Bomb defusal'} ${k.s}v${k.s}`,
  valid: q => q && q.m === 'royale' && [1, 2, 3].includes(q.s) ? q : q && (q.m === 'tdm' || q.m === 'bomb') && OSIZES.includes(q.s) ? q : null,
  find() { if (this.state === 'off' || this.on || !Party.lead) return; this.queue = { ...this.key(), t: Date.now(), at: this.now, met: 0 }; this.tell(); this.ui(); },
  cancel() { this.queue = null; this.tell(); this.ui(); },
  look() {
    if (this.queue.fol) { if (!this.busy) this.cancel(); return; } if (!Party.lead) return this.cancel(); if (Party.n > this.queue.s) this.queue.s = 3; const q = this.queue, room = Party.n, L = this.others().filter(p => !p.presence.z), same = p => { const k = this.valid(p.presence.q); return k && k.m === q.m && k.s === q.s; };
    const open = L.map(p => p.presence.o).filter(o => o && isId(o.id) && o.m === q.m && o.s === q.s && o.f > 0 && (room < 2 || o.t >= room) && !this.black[o.id]).sort((a, b) => a.f - b.f)[0]; if (open) return this.join(open.id);
    const g = L.filter(same).map(p => p.peer); if (!g.length) { q.met = 0; return; } q.met ||= this.now; const rank = g.filter(x => x < this.label).length; if (this.now - q.met > 1.5 + rank * 5) this.create(); // the first in line opens the match, the rest follow it in
  },
  merge() { // two people opened the same kind of match at once: while I'm still alone, move into theirs
    if (this.on !== true || this.client || this.busy || Party.n > 1 || Game.state !== 'play' || !(this.now - this.made < 25) || this.own.some(o => o && o !== this.label)) return; const m = Game.mode, s = this.info.sz;
    const o = this.others().filter(p => !p.presence.z).map(p => p.presence.o).find(o => o && isId(o.id) && o.m === m && o.s === s && o.f > 0 && (o.k === 1 || o.id < this.id) && !this.black[o.id]); if (!o) return; this.made = -99; Game.leave(); this.queue = { m, s, t: Date.now(), at: this.now, met: 0 }; this.tell(); this.join(o.id);
  },
  took() { if (this.queue && !this.queue.fol) { this.waits.push(clamp((Date.now() - this.queue.t) / 1000, 0, 900)); this.waits = this.waits.slice(-5); } this.queue = null; },
  async create() {
    if (this.busy || this.on) return; this.busy = true; const k = this.queue || this.key(), id = 'm-' + Array.from({ length: 12 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
    try { const room = await this.lobby.join(id); if (!this.queue) { room.leave().catch(() => {}); return; } this.took(); this.enter(room, id, false); this.made = this.now; this.ep = 1; this.setup({ md: k.m, sz: k.s, len: Opt.len, df: Opt.diff, sd: Math.floor(Math.random() * 1e9) }, 0, 0); this.own[0] = this.label; UI.show(''); Game.newRound(); UI.onMatch(); Chat.system('You opened this match. Players who search now join you and replace bots.'); this.tell(); }
    catch (e) { this.fail(e); } finally { this.busy = false; this.ui(); }
  },
  async join(id) {
    if (this.busy || this.on) return; this.busy = true; this.black[id] = 1; try { const room = await this.lobby.join(id); if (!this.queue) { room.leave().catch(() => {}); return; } this.enter(room, id, true); this.waitT = this.now; this.send(); } catch (e) { this.fail(e); } finally { this.busy = false; this.ui(); }
  },
  fail(e) { this.bad(e); UI.note = 'Couldn\'t open that match. Still searching.'; },
  enter(room, id, client) { Object.assign(this, { room, id, client, ready: false, on: true, ep: 0, tick0: 0, seq: 0, acts: [], ev: [], evs: 0, seen: {}, looks: {}, got: [], own: [], inv: 0, wn: null, nid: 0, hold: {}, sendT: 0, flip: 0, lastH: null, hostSeen: 0, lookT: 0, lookK: 0 }); this.pack(); if (client) this.on = 'join'; room.onConnection(() => {}, e => { if (this.room !== room) return; this.bad(e); if (this.on === true && Game.state === 'play') this.lost(); else this.quit(); }); },
  quit(silent) {
    if (!this.room) return; const r = this.room; this.hidden2 = true; this.send(); this.room = null; this.on = false; this.client = false; this.ready = false; this.hidden2 = false; setTimeout(() => r.leave().catch(() => {}), 700); $('tags').textContent = ''; Chat.match(false); if (!silent) this.tell(); this.ui();
  },

  /* ----- a match ----- */
  setup(o, my, flip) {
    game0.leave.call(Game, true); Pad.wide(); this.on = true; this.ready = true; this.info = o; this.flip = flip; const g = Game; Object.assign(g, { state: 'play', lift: 0, paused: false, fast: false, mode: o.md, score: [0, 0], round: 0, half: o.len - 1, streak: [0, 0], final: false }); if (SKYL.userData.g) { SKYL.groundColor.copy(SKYL.userData.g); SKYL.intensity = SKYL.userData.i; }
    const BR = o.md === 'royale', mt = Math.floor(my / o.sz); g.sq = BR ? Royale.sides(BRN / o.sz) : flip ? ['def', 'atk'] : ['atk', 'def']; const names = seeded(o.sd, () => NAMES.slice().sort(() => Math.random() - .5)); Lobby.hide();
    for (let id = 0; id < (BR ? BRN : o.sz * 2); id++) { const tq = Math.floor(id / o.sz), q = BR ? tq === mt ? 0 : tq < mt ? tq + 1 : tq : (id < o.sz ? 0 : 1) ^ flip, base = seeded(o.sd + id * 77, () => randomCfg()), mine = id === my; g.ents.push({ q, bot: !mine, base, bn: names[id], id, name: mine ? this.myName() : names[id], pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, spd: 0, money: 800, k: 0, d: 0, a: 0, w: { 1: null, 2: newGun('p9'), 4: { frag: 0, flash: 0, smoke: 0 } }, cur: 'p9', armor: 0, helm: 0, kit: 0, alive: false, cr: 0, cfg: mine ? cloneCfg(UI.cfg) : cloneCfg(base), ai: {}, dmgBy: {}, skill: clamp(o.df + seeded(o.sd + id, () => rand(-.35, .35)), 0, 3), sp: 0, sc: 0, ls: 0 }); this.own[id] ||= 0; }
    g.me = g.ents[my]; g.dress(); g.menuAv && (g.menuAv.root.visible = false); g.cam.clearViewOffset(); Chat.match(true);
  },
  dressOne(e) { const g = Game; e.team = g.sq[e.q]; if (e.bot) { e.cfg = cloneCfg(e.base); if (g.mode !== 'royale') seeded(this.info.sd + e.id * 31 + (e.team === 'atk' ? 7 : 0), () => { const h = new THREE.Color(SIDE[e.team].c).offsetHSL(rand(-.02, .02), rand(-.1, .05), rand(-.1, .06)); e.cfg.shirtC = '#' + h.getHexString(); if (e.cfg.shirt === 'suit' || e.cfg.shirt === 'tank') e.cfg.shirt = 'tactical'; e.cfg.shirtC2 = e.team === 'atk' ? '#3a2c24' : '#1f3236'; }); } const dead = !e.alive; g.setAvatar(e); if (dead) e.av.root.visible = false; else g.hold(e); },
  seat(e, label) { // a person takes over a bot
    const g = Game, p = this.room.peers().find(p => p.peer === label); this.own[e.id] = label; g.stopUse(e); e.bot = false; e.peer = label; e.name = this.who(p); e.seenAt = this.now; e.ls = 0; e.m = null; if (this.looks[label] && this.looks[label].cfg) { e.cfg = this.looks[label].cfg; this.dressOne(e); }
    if (this.host) { e.ls = this.seqOf(p); if (g.round <= 1 && g.phase === 'freeze') { e.w = { 1: null, 2: newGun('p9'), 4: { frag: 0, flash: 0, smoke: 0 } }; e.money = 800; e.armor = e.helm = e.kit = 0; e.cur = 'p9'; e.held = null; g.hold(e); } e.sp++; this.tell(); } if (e !== g.me) Chat.system(`${e.name} joined ${g.mode === 'royale' && e.q ? 'the match' : e.q ? 'the other team' : 'your team'}`);
  },
  unseat(e) { Chat.system(`${e.name} left. A bot takes over.`); this.own[e.id] = 0; e.bot = true; e.peer = null; e.name = e.bn; e.m = null; Game.stopUse(e); e.ai = { seen: 0, think: rand(.3), lk: null, path: [], pi: 0 }; this.dressOne(e); if (this.host) { if (Game.mode === 'bomb' && e.team === 'def') { e.ai.hold = pick(HOLD.A); e.ai.site = 'A'; } this.tell(); } },
  seqOf(p) { const a = p && p.presence && p.presence.a; return Array.isArray(a) && a.length ? Math.max(...a.map(x => +(x && x[0]) || 0)) : 0; },

  /* ----- looks: sent once in small pieces ----- */
  pack() { const c = cleanChar(JSON.parse(JSON.stringify(UI.cfg, packR), packV)), g = {}; for (const id in UI.cfg.guns || {}) if (SKINNABLE.includes(id)) g[id] = cleanGun(UI.cfg.guns[id], id); const h = heldGun(UI.cfg), J = () => JSON.stringify({ c, g, h }, packR); let s = J(); if (s.length > 35500) { c.pics = []; s = J(); } if (s.length > 35500) { for (const k in g) delete g[k]; s = J(); } if (s.length > 35500) { c.blocks = c.blocks.slice(0, 20); s = J(); } if (s.length > 35500) { c.paint = {}; s = J(); } this.mine = s.match(/[\s\S]{1,900}/g) || []; },
  hear(p) { const k = p.presence.lk, L = this.looks[p.peer] ||= { parts: [] }; if (L.cfg || !Array.isArray(k) || !Number.isInteger(k[0]) || !Number.isInteger(k[1]) || k[1] < 1 || k[1] > 40 || k[0] < 0 || k[0] >= k[1] || typeof k[2] !== 'string' || k[2].length > 1000) return; L.parts[k[0]] = k[2]; for (let i = 0; i < k[1]; i++) if (L.parts[i] === undefined) return;
    L.cfg = this.readLook(L.parts.slice(0, k[1]).join('')); this.got.push(p.peer); const e = Game.ents.find(e => e.peer === p.peer); if (e) { e.cfg = L.cfg; this.dressOne(e); } },

  readLook(s) { try { const r = JSON.parse(s), c = cleanChar(r.c); if (!c) throw 0; c.guns = {}; for (const id of SKINNABLE) if (r.g && Object.hasOwn(r.g, id)) c.guns[id] = cleanGun(r.g[id], id); if (SKINNABLE.includes(r.h)) c.guns.hold = r.h; return c; } catch (e) { return cloneCfg(DEFAULTS.male); } },

  /* ----- sending ----- */
  act(t, ...d) { const s = ++this.seq; this.acts.push({ s, t: this.now, d: [s, t, ...d] }); if ('bdtn'.includes(t)) this.inv = s; },
  tellAll(t, ...d) { const s = ++this.evs; this.ev.push({ s, t: this.now, d: [s, t, ...d] }); },
  enc(e) { return [r2(e.pos.x), r2(e.pos.y), r2(e.pos.z), r3(angDiff(e.yaw, 0)), r3(e.pitch), r2(e.cr), r2(e.spd || 0), (e.ground ? 1 : 0) | (e.reload ? 2 : 0) | (e.planting ? 4 : 0) | (e.use > 0 ? 8 : 0) | (e.scoped ? 16 : 0), GID.indexOf(e.cur), e.sc % 1000, e.sp, r2(e.lean || 0), e.reload && e.rk === 'e' ? 1 : 0]; },
  snap() { const g = Game, f = this.flip, b = g.bomb, i = this.info; return { ep: this.ep, md: i.md, sz: i.sz, len: i.len, df: i.df, sd: i.sd, r: g.round, ph: g.phase, ck: r2(Math.max(0, g.clock)), sc: [g.score[f], g.score[1 - f]], sq: g.sq[f], own: this.own, fin: g.final ? 1 : 0, wn: this.wn, pl: g.plan ? g.plan.site : 0,
    st: g.ents.map(e => [Math.max(0, Math.round(e.hp || 0)), Math.round(e.armor), (e.helm ? 1 : 0) | (e.kit ? 2 : 0) | (e.alive ? 4 : 0), e.k, e.d, e.a, e.money, e.w[1] ? GID.indexOf(e.w[1].id) : -1, e.w[2] ? GID.indexOf(e.w[2].id) : -1, e.w[4].frag, e.w[4].flash, e.w[4].smoke, e.sp, e.ls]),
    bm: b ? [b.carrier ? b.carrier.id : -1, b.planted ? 1 : 0, r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), b.site || 0] : 0, dr: g.drops.slice(-12).map(d => [d.nid || 0, GID.indexOf(d.gun.id), r2(d.m.position.x), r2(d.m.position.y - .12), r2(d.m.position.z)]) }; },
  send() {
    if (!this.room || !this.lobby) return; const g = Game, live = this.ready && g.me, acked = this.lastAck || 0; this.acts = this.acts.filter(a => this.now - a.t < (a.s > acked && this.client ? 5 : 1.2)); this.ev = this.ev.filter(a => this.now - a.t < 1.2);
    const need = this.room.peers().some(p => !p.sameTab && !(p.presence && Array.isArray(p.presence.gl) && p.presence.gl.includes(this.label))); if (need && this.now - this.lookT > .16) { this.lookT = this.now; this.lookK = (this.lookK + 1) % this.mine.length; }
    const o = { v: PROTO, i: ++this.tick0, n: this.myName(), pf: Packs.prof, pt: Party.code && Party.n > 1 ? [Party.code, Party.n] : null, m: live ? this.enc(g.me) : null, a: this.acts.map(a => a.d).slice(-24), c: Chat.wire(1), gl: this.got.slice(-8), lk: need ? [this.lookK, this.mine.length, this.mine[this.lookK]] : null, z: this.hidden || this.hidden2 ? 1 : null, h: this.host && live ? this.snap() : null, b: this.host && live ? g.ents.map(e => this.enc(e)) : null, x: this.host ? this.ev.map(a => a.d).slice(-24) : null };
    const size = () => new TextEncoder().encode(JSON.stringify(o)).length; if (size() > 3950) o.lk = null; while (size() > 3950 && (o.x && o.x.length || o.a.length)) (o.x && o.x.length > o.a.length ? o.x : o.a).shift(); this.room.presence(o).catch(e => { this.bad(e); if (this.state === 'off') this.lost(); });
  },
  lost() { if (this.on && Game.state === 'play') { UI.note = 'The connection to the match was lost.'; Game.leave(); } },

  /* ----- every frame ----- */
  tick(dt) {
    this.now += dt; if (!this.lobby || this.state === 'off') { if ((this.slow = (this.slow || 0) - dt) < 0) { this.slow = .5; this.ui(); } return; } if ((this.slow = (this.slow || 0) - dt) < 0) { this.slow = .4; for (const p of this.others()) Chat.hear(p, 0); if (this.queue && !this.on && this.state === 'on') this.look(); this.merge(); Party.tick(); this.tell(); this.ui(); }
    if (!this.room) return; const P = this.room.peers(), others = P.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.v === PROTO);
    for (const p of others) { const s = this.seen[p.peer] ||= { i: -1, t: this.now }; if (s.i !== p.presence.i) { s.i = p.presence.i; s.t = this.now; s.p = p.presence; Chat.hear(p, 1); this.hear(p); } }
    this.live = others.filter(p => !p.presence.z && this.now - this.seen[p.peer].t < 4); const H = others.filter(p => p.presence.h && Number.isInteger(p.presence.h.ep) && p.presence.b).sort((a, b) => b.presence.h.ep - a.presence.h.ep || (a.peer < b.peer ? -1 : 1))[0];
    if (this.client) this.follow(H, dt); else { if (H && this.live.includes(H) && (H.presence.h.ep > this.ep || H.presence.h.ep === this.ep && H.peer < this.label)) { this.client = true; this.lastH = null; this.tell(); this.follow(H, dt); } else this.lead(others); }
    if (this.on === true && Game.ents.length) for (const e of Game.ents) if (e.peer && e !== Game.me) { const p = others.find(p => p.peer === e.peer); if (p) this.from(e, p); } this.tags(); if ((this.sendT -= dt) <= 0) { this.sendT = 1 / (this.rate || 15); this.send(); }
  },
  /* seats held for friends who are still on their way in: { party code: { q: team, n: seats, t: since } } */
  hold: {}, partyOf(p) { const t = p && p.presence.pt; return Array.isArray(t) && Party.isCode(t[0]) && Number.isInteger(t[1]) && t[1] > 1 ? { c: t[0], n: Math.min(Party.MAX, t[1]) } : null; },
  held(skip) { const g = Game, H = {}, add = (P, q) => { if (!P) return; const h = H[P.c] ||= { q, n: P.n, in: 0 }; h.in++; }; if (!this.host || !g.me) return []; if (Party.code && Party.n > 1) add({ c: Party.code, n: Party.n }, g.me.q); for (const e of g.ents) if (e.peer && e !== g.me) add(this.partyOf(this.room.peers().find(p => p.peer === e.peer)), e.q); for (const c in this.hold) if (!H[c]) delete this.hold[c]; const L = []; for (const c in H) { const h = H[c], t = this.hold[c] ||= this.now; if (c !== skip && h.in < h.n && this.now - t < 15) L.push({ q: h.q, n: h.n - h.in }); } return L; },
  kept(q, skip) { return this.held(skip).reduce((a, h) => a + (q === undefined || h.q === q ? h.n : 0), 0); },
  seatFor(p) { // friends go to the same team, everyone else evens out the teams
    const g = Game, P = this.partyOf(p), c = P && P.c; if (g.mode === 'royale') return Royale.seat(p, P); const free = q => g.ents.filter(e => e.bot && e.q === q).length, open = q => free(q) - this.kept(q, c), n = q => g.ents.filter(e => !e.bot && e.q === q).length + this.kept(q, c); let q = -1;
    if (c) { const mate = c === Party.code && Party.n > 1 ? g.me : g.ents.find(e => e.peer && (this.partyOf(this.room.peers().find(o => o.peer === e.peer)) || {}).c === c); if (mate && free(mate.q)) q = mate.q; else if (!mate) q = [0, 1].filter(k => open(k) >= P.n).sort((a, b) => n(a) - n(b))[0] ?? -1; }
    if (q < 0) { const L = [0, 1].filter(k => open(k) > 0); if (!L.length) return null; q = L.length < 2 ? L[0] : n(0) < n(1) ? 0 : n(1) < n(0) ? 1 : pick([0, 1]); } return g.ents.filter(e => e.bot && e.q === q).sort((a, b) => b.alive - a.alive)[0];
  },
  lead(others) { // run the match: seat newcomers, replace people who left
    const g = Game; for (const e of g.ents) if (e.peer) { const s = this.seen[e.peer], p = others.find(p => p.peer === e.peer), idle = this.now - Math.max(s ? s.t : 0, e.seenAt || 0); if (idle > 20 || (!p || p.presence.z) && idle > 3.5) this.unseat(e); }
    if (g.phase === 'over') return; for (const p of this.live) if (!this.own.includes(p.peer)) { const e = this.seatFor(p); if (e) this.seat(e, p.peer); }
  },
  follow(H, dt) { // copy the match from the page that runs it
    const h = H && H.presence.h, ok = H && this.live.includes(H); if (h && h !== this.lastH && h.ep >= this.ep) { this.lastH = h; this.ep = h.ep; try { this.apply(h, H.presence, H.peer); } catch (e) { console.error(e); } }
    if (this.on === 'join') { if (this.now - this.waitT > 9) { const q = this.queue; this.quit(); this.queue = q && !q.fol ? q : null; if (q && q.fol) UI.note = `Couldn't get into ${q.fol}'s match.`; this.tell(); } return; } if (ok || Game.phase === 'over') { this.gone = 0; return; }
    this.gone = (this.gone || 0) + dt; const first = this.live.filter(p => this.own.includes(p.peer)).map(p => p.peer).concat(this.label).sort(); if (this.gone > .5 + first.indexOf(this.label) * 2.5 && !this.hidden) this.promote();
  },
  promote() { // the page that ran the match is gone, so this one takes over from the last state it saw
    const g = Game; this.client = false; this.ep++; this.gone = 0; for (const e of g.ents) { if (e.bot) { const a = e.ai; e.ai = { seen: 0, think: rand(.3), lk: null, path: [], pi: 0, hold: a.hold, site: a.site }; } else if (e.peer) e.seenAt = this.now; e.dmgBy = {}; e.resp = g.t + 3; } g.streak = [0, 0]; if (g.mode === 'bomb') { g.plan = { site: g.plan ? g.plan.site : pick(['A', 'B']), route: 0 }; g.defPlan(); if (g.bomb) { g.bomb.beep = 0; g.bomb.by = null; g.bomb.who ||= g.ents.find(e => e.team === 'atk'); } } this.evs += 1000; Chat.system('The player running the match left. You are running it now.'); this.tell(); this.send();
  },

  /* ----- hearing ----- */
  num: (v, a, b, d = 0) => cNum(v, a, b, d),
  sample(m) { if (!Array.isArray(m)) return null; const N = this.num; return { x: N(m[0], 1, MW - 1, 1), y: N(m[1], -3, 130), z: N(m[2], 1, MH - 1, 1), yaw: N(m[3], -7, 7), pitch: N(m[4], -1.6, 1.6), cr: N(m[5], 0, 1), spd: N(m[6], 0, 12), f: N(m[7], 0, 31) | 0, cur: GID[m[8]] || 'shiv', sc: N(m[9], 0, 999) | 0, sp: N(m[10], 0, 1e6), ln: N(m[11], -1, 1), rk: m[12] === 1 ? 'e' : 't' }; },
  put(e, s) { // a new report of where someone is
    if (s.sp !== e.sp || !e.alive) { e.shots = s.sc; return; } const same = e.m && e.msp === s.sp; e.m = s; e.msp = s.sp; if (e.cur !== s.cur && (G[s.cur].slot > 2 || e.w[G[s.cur].slot] && e.w[G[s.cur].slot].id === s.cur)) { e.cur = s.cur; e.reload = 0; } if (!(s.f & 2)) e.reload = 0; else if (!e.reload) { e.reload = Game.t + 9; Reload.begin(e, s.rk); e.rn = 5; } e.scoped = !!(s.f & 16); if (this.client) e.planting = !!(s.f & 4); e.using = !!(s.f & 8); e.ground = !!(s.f & 1); Game.hold(e);
    if (!same) { e.pos.set(s.x, s.y, s.z); e.yaw = s.yaw; e.shots = s.sc; } const n = (s.sc - e.shots + 1000) % 1000; e.shots = s.sc; if (n > 0 && n < 40) for (let i = 0; i < Math.min(2, n); i++) this.fx(e, s);
  },
  glide(e, dt) { const s = e.m; if (!s) return; const d = Math.hypot(s.x - e.pos.x, s.y - e.pos.y, s.z - e.pos.z), k = d > 5 ? 1 : 1 - Math.exp(-dt * 13); e.pos.x += (s.x - e.pos.x) * k; e.pos.y += (s.y - e.pos.y) * k; e.pos.z += (s.z - e.pos.z) * k; const a = 1 - Math.exp(-dt * 18); e.yaw += angDiff(s.yaw, e.yaw) * a; e.pitch += (s.pitch - e.pitch) * a; e.cr += (s.cr - e.cr) * a; e.lean = (e.lean || 0) + ((s.ln || 0) - (e.lean || 0)) * a; e.spd = lerp(e.spd || 0, s.spd, a); e.camY = 0; },
  fx(e, s) { // someone else's shot: sound, flash and tracer, no damage
    const g = G[e.cur], T = Game; e.lastS = T.t; e.noise = T.t + (g.quiet ? -2 : 1); if (g.nade) return; if (g.melee) return Snd.noise(e.pos, .2, .12, 1800, 1, 'bandpass', 500); Snd.shot(e.cur, e.pos); const muz = new THREE.Vector3(0, 0, e.av.hand.children[0] ? e.av.hand.children[0].userData.muzzle * HS : -.5); e.av.root.updateMatrixWorld(true); e.av.hand.localToWorld(muz); T.mf.position.copy(muz); T.mf.scale.setScalar(rand(.35, .6)); T.mf.visible = true; T.mfT = .04; T.flashL.position.copy(muz); T.flashL.intensity = g.quiet ? 2 : 9;
    const o = T.eye(e); for (let i = 0; i < Math.min(3, g.pel || 1); i++) { const d = T.dir(s.yaw + rand(-.012, .012), s.pitch + rand(-.012, .012)), h = T.trace(o, d, 120, e); T.tracer(muz, o.clone().addScaledVector(d, h.t), e); if (!h.e && h.t < 120) T.impact(h, i); }
  },
  from(e, p) { // read one player's own report
    const v = this.seen[p.peer]; if (!v || v.done === v.i) return; v.done = v.i; e.name = this.who(p); e.prof = p.presence.pf; const s = this.sample(p.presence.m); if (s) this.put(e, s); const A = Array.isArray(p.presence.a) ? p.presence.a.slice(0, 40) : []; for (const a of A) if (Array.isArray(a) && Number.isInteger(a[0]) && a[0] > e.ls) { e.ls = a[0]; try { this.did(e, a); } catch (x) { console.error(x); } }
  },
  did(e, a) { // something a player did
    const g = Game, t = a[1]; if (t === 'n') { const id = GID[a[2]]; if (!id || !G[id].nade || this.host && !(e.w[4][id] > 0) || !e.alive && this.host) return; if (this.host) e.w[4][id]--; return this.nade(e, id, a.slice(3, 9)); } if (t === 'y') return Sprays.from(e, a); if (!this.host) return;
    if (t === 'b' && typeof a[2] === 'string' && e.alive && (Object.hasOwn(G, a[2]) && G[a[2]].price || Object.hasOwn(GEAR, a[2]))) g.buy(e, a[2]);
    if (t === 'd' && (a[2] === 1 || a[2] === 2) && e.alive && e.w[a[2]] && g.phase !== 'freeze') { g.drop(e, e.w[a[2]]); e.w[a[2]] = null; }
    if (t === 't' && e.alive) { const d = g.drops.find(d => d.nid === a[2]); if (d && dist2(d.m.position, e.pos) < 4) g.take(e, d); }
    if (t === 'h') return Royale.healed(e); if (t === 'f' && e.alive) g.hurt(e, this.num(a[2], 0, 400), e, 'fall', {});
    if (t === 's' && ['live', 'planted', 'end'].includes(g.phase) && (e.alive || e.dead < .4)) { const id = GID[a[2]], w = id && G[id]; if (!w || w.nade || !w.melee && !(e.w[w.slot] && e.w[w.slot].id === id) && e.alive) return; e.gas = Math.min(5, (e.gas === undefined ? 5 : e.gas) + (this.now - (e.gasT || 0)) / (w.rate || .1)); e.gasT = this.now; if (e.gas < .5) return; e.gas--;
      for (const c of (Array.isArray(a[3]) ? a[3] : []).slice(0, 9)) { const o = Array.isArray(c) && g.ents[c[0]], part = PARTS[c && c[1]]; if (!o || !part || o.q === e.q || !o.alive) continue; const D = dist2(o.pos, e.pos); if (D > (w.melee ? 5 : 130)) continue; const max = w.melee ? 195 : w.dmg * (w.pel || 1) * (part === 'head' ? 4 : 1), l = Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) || 1; g.hurt(o, this.num(c[3], 0, max), e, id, { part, side: c[2] ? .3 : -.3, t: 0, o: { x: o.pos.x, y: o.pos.y + (part === 'head' ? 1.6 : part === 'leg' ? .4 : 1.1), z: o.pos.z }, d: { x: (o.pos.x - e.pos.x) / l, y: .1, z: (o.pos.z - e.pos.z) / l } }); } }
  },
  nade(e, id, v) { const N = this.num, m = Nades.fly(gunMesh(id, e.cfg.gun)); m.position.set(N(v[0], 0, MW), N(v[1], -2, 30), N(v[2], 0, MH)); Game.scene.add(m); Game.nades.push({ m, id, by: e, v: new THREE.Vector3(N(v[3], -25, 25), N(v[4], -25, 25), N(v[5], -25, 25)), t: 0 }); Snd.noise(e.pos, .2, .15, 1200, 1, 'bandpass'); },
  apply(h, pr, hostPeer) {
    const N = this.num, g = Game; if (!this.valid({ m: h.md, s: h.sz }) || !Array.isArray(h.own) || !Array.isArray(h.st) || !PHASES.includes(h.ph) || h.st.length !== (h.md === 'royale' ? BRN : h.sz * 2)) return; const my = h.own.indexOf(this.label), b = Array.isArray(pr.b) ? pr.b : [];
    if (this.on === 'join') { if (my < 0) return; if (UI.screen === 'gate') return; this.took(); this.setup({ md: h.md, sz: h.sz, len: N(h.len, 2, 13, 5) | 0, df: N(h.df, 0, 3, 1), sd: N(h.sd, 0, 2e9) | 0 }, my, h.md === 'royale' || my < h.sz ? 0 : 1); this.fresh = 1; this.evs = 0; UI.show(''); UI.onMatch(); this.lsx = Array.isArray(pr.x) && pr.x.length ? Math.max(...pr.x.map(x => +(x && x[0]) || 0)) : 0; this.tell(); this.ui(); }
    if (my < 0) return; const f = this.flip, first = this.fresh; this.fresh = 0; g.ents.forEach((e, i) => { const o = typeof h.own[i] === 'string' ? h.own[i] : 0; if (i === my) { this.own[i] = this.label; if (g.me !== e) return; } else if (o && e.peer !== o) this.seat(e, o); else if (!o && e.peer) this.unseat(e); }); if (g.me.id !== my) { this.on = 'join'; this.waitT = this.now; return this.apply(h, pr, hostPeer); } // moved to another seat after being away
    const sq = h.sq === 'atk' ? ['atk', 'def'] : ['def', 'atk'], BR = h.md === 'royale', mine = BR ? g.sq : f ? [sq[1], sq[0]] : sq, swap = mine[0] !== g.sq[0], newR = h.r !== g.round; g.sq = mine; g.score = [N(h.sc[f], 0, 999), N(h.sc[1 - f], 0, 999)]; g.final = !!h.fin; if (h.pl === 'A' || h.pl === 'B') g.plan = { site: h.pl, route: 0 };
    if (newR) { g.cleanRound(); g.round = N(h.r, 0, 99); g.roundT = 0; g.third = false; g.spec = null; if (BR) Royale.fresh(); } if (BR) Royale.hear(h.br, first); if (swap) g.dress(); else for (const e of g.ents) e.team = g.sq[e.q]; if (newR && g.mode === 'bomb') g.bomb = { carrier: null, planted: false, pos: new THREE.Vector3(), beep: 0 };
    if (Array.isArray(pr.x)) for (const x of pr.x.slice(0, 40)) if (Array.isArray(x) && x[0] > (this.lsx || 0)) { this.lsx = x[0]; this.heard(x); } this.phase(h, first);
    g.ents.forEach((e, i) => {
      const s = h.st[i], at = this.sample(b[i]); if (!Array.isArray(s) || !at) return; const me = e === g.me, fl = N(s[2], 0, 7) | 0, up = !!(fl & 4), sp = N(s[12], 0, 1e6); e.k = N(s[3], 0, 999); e.d = N(s[4], 0, 999); e.a = N(s[5], 0, 999); const cash = N(s[6], 0, 16000); if (me && cash !== e.money) this.refresh = 1; e.money = cash; e.helm = fl & 1; e.kit = fl & 2 ? 1 : 0; e.armor = N(s[1], 0, 100); if (me) this.lastAck = N(s[13], 0, 1e9);
      if (!me || this.lastAck >= this.inv || sp !== e.sp) { for (const k of [1, 2]) { const id = GID[s[6 + k]], have = e.w[k] && e.w[k].id; if (id && G[id].slot === k && id !== have) { e.w[k] = newGun(id); if (me && !first && sp === e.sp) { e.cur = id; e.reload = 0; e.scoped = false; e.held = null; if (up && e.alive) g.hold(e); this.refresh = 1; } } else if (!id && have) { e.w[k] = null; if (me && e.cur === have) { e.cur = g.best(e); if (e.alive) g.hold(e); } } } ['frag', 'flash', 'smoke'].forEach((n, j) => { e.w[4][n] = N(s[9 + j], 0, 2) | 0; }); }
      if (sp !== e.sp || newR && me) { e.sp = sp; if (up) { for (const k of [1, 2]) if (e.w[k]) e.w[k] = newGun(e.w[k].id, e.w[k].sk); if (G[e.cur].slot < 3 && !(e.w[G[e.cur].slot] && e.w[G[e.cur].slot].id === e.cur)) e.cur = g.best(e); game0.spawnEnt.call(g, e, at.x, at.z, at.yaw); e.pos.set(at.x, at.y, at.z); e.m = null; if (me) { g.camYaw = e.yaw; g.vel; UI.respawned(); if (UI.screen === 'buy' && g.mode === 'tdm') UI.buyMenu(false); } } }
      if (!up && e.alive) { this.dying = 1; g.quiet = 1; try { game0.kill.call(g, e, e, 'fall', {}); } finally { this.dying = g.quiet = 0; } e.k = N(s[3], 0, 999); e.d = N(s[4], 0, 999); } if (first && !up) { e.alive = false; e.dead = 30; e.av.root.visible = false; } e.hp = N(s[0], 0, 100); if (!e.peer && !me || i !== my && h.own[i] === hostPeer) this.put(e, at); else if (!me && !e.m) this.put(e, at);
    }); g.score = [N(h.sc[f], 0, 999), N(h.sc[1 - f], 0, 999)];
    this.bombs(h.bm); if (BR) Royale.floorNet(h.dr); else this.floor(h.dr); if (newR) UI.onRound(); if (this.refresh) { this.refresh = 0; if (UI.screen === 'buy') UI.buyList(); }
    if (Array.isArray(h.wn) && h.wn[0] === g.round && this.wnSeen !== this.id + h.wn[0]) { this.wnSeen = this.id + h.wn[0]; if (!first) { const q = (h.wn[1] ? 1 : 0) ^ f, T = g.ents[h.wn[3]]; Snd.jingle(q === 0); UI.banner(`${SIDE[g.sq[q]].n} win the round`, `${tidy(h.wn[2], 60)}. Best player: ${T ? T.name : ''}`, q === 0); } }
    if (h.ph === 'over' && g.phase !== 'over') g.over();
  },
  phase(h, first) { const g = Game, was = g.phase, c = this.num(h.ck, 0, 999); if (h.ph !== 'over') { g.phase = h.ph; if (was !== h.ph || !(Math.abs(g.clock - c) <= .4)) g.clock = c; } if (!first && was === 'freeze' && h.ph === 'live') UI.live(); if (h.ph === 'planted' && was !== 'planted' && Array.isArray(h.bm)) { g.stopUse(g.me); UI.banner('Bomb planted', `Site ${h.bm[5] === 'B' ? 'B' : 'A'}. ${Math.ceil(c)} seconds to detonation`, g.me.team === 'atk'); } if (h.ph === 'end' && was !== 'end') g.stopUse(g.me); },
  heard(x) { // something the match page announced
    const g = Game, t = x[1], e = g.ents[x[2]], by = g.ents[x[3]]; if (t === 'k' && e && by && e.alive) { const w = x[4]; if (!(w === 'fall' || w === 'zone' || w === 'bomb' || Object.hasOwn(G, w))) return; this.dying = 1; const d = dv => this.num(dv, -1, 1); try { game0.kill.call(g, e, by, w, { part: PARTS[x[5]] || 'body', side: x[6] ? .3 : -.3, d: { x: d(x[7]), y: d(x[8]), z: d(x[9]) } }); } finally { this.dying = 0; } }
    if (t === 'h' && e === g.me && by) { UI.hurt(by, this.num(x[4], 0, 200)); Snd.noise(null, .4, .12, 500, 1); e.slow = g.t + .25; e.pp += rand(.004, .012); } if (t === 'n' && e && e !== g.me) { const id = GID[x[3]]; if (id && G[id].nade) this.nade(e, id, x.slice(4, 10)); } if (t === 'x' && g.mode === 'bomb') g.explode(new THREE.Vector3(this.num(x[2], 0, MW), this.num(x[3], -2, 30), this.num(x[4], 0, MH)), g.me, 'bomb', 20, 320);
  },
  bombs(v) {
    const g = Game, b = g.bomb; if (!b || !Array.isArray(v)) return; const N = this.num, c = g.ents[v[0]] || null, lie = !c && g.phase !== 'end' && g.phase !== 'over'; if (c !== b.carrier && c && this.bombR === g.round) { if (c === g.me) UI.toast('You have the bomb'); else if (g.me.team === 'atk') UI.toast(`${c.name} picked up the bomb`); } if (!c && b.carrier && !v[1] && g.me.team === 'atk') UI.toast('The bomb was dropped'); this.bombR = g.round; b.carrier = c; b.planted = !!v[1]; b.site = v[5] === 'B' ? 'B' : 'A'; if (!c) b.pos.set(N(v[2], 0, MW), N(v[3], -2, 30), N(v[4], 0, MH)); if ((lie || b.planted && g.phase === 'planted') && !b.m) { b.m = gunMesh('bomb'); g.scene.add(b.m); } if (b.m) { b.m.position.copy(b.pos); if (c || g.phase === 'end') { g.scene.remove(b.m); b.m = null; } }
  },
  floor(L) { const g = Game; if (!Array.isArray(L)) return; L = L.slice(0, 12).filter(d => Array.isArray(d) && GID[d[1]] && G[GID[d[1]]].slot < 3); g.drops = g.drops.filter(d => { if (L.some(x => x[0] === d.nid)) return true; g.scene.remove(d.m); return false; }); for (const x of L) if (!g.drops.some(d => d.nid === x[0])) { const id = GID[x[1]], m = gunMesh(id, '#a8141a'); m.position.set(this.num(x[2], 0, MW), this.num(x[3], -2, 30) + .12, this.num(x[4], 0, MH)); m.rotation.set(0, (x[0] * 2.4) % TAU, Math.PI / 2); m.scale.setScalar(1.15); g.scene.add(m); g.drops.push({ m, gun: newGun(id), t: g.t - 1, nid: x[0] }); } },

  /* the match as it runs on a page that only follows it */
  sim(dt) {
    const g = Game; g.t += dt; const t = g.t, me = g.me; g.clock -= dt; if (g.phase === 'live' || g.phase === 'planted') g.roundT += dt;
    if (g.phase !== 'over') for (const e of g.ents) { if (e === me && e.reload && t >= e.reload) { const w = g.gun(e), G1 = G[e.cur]; e.reload = 0; if (w) { const n = Math.min(G1.mag - w.mag, w.res); w.mag += n; w.res -= n; } } const k = t - (e.lastS || 0) > .12 ? 9 : 1.2; e.pp *= Math.exp(-dt * k); e.py *= Math.exp(-dt * k); if (!e.alive) continue; if (e !== me) { this.glide(e, dt); continue; } UI.control(e, dt); if (!e.w[1]) { const d = g.nearDrop(e); if (d && G[d.gun.id].slot === 1) g.take(e, d); } }
    g.updateNades(dt); const b = g.bomb; if (g.phase === 'planted' && b) { b.beep = (b.beep || 0) - dt; if (b.beep <= 0) { b.beep = clamp(g.clock / 34, .09, 1); Snd.beep(b.pos); g.flashL.position.copy(b.pos).y += .4; g.flashL.intensity = 4; } }
  },
  remote(e, dt) { this.glide(e, dt); if (e.w[1]) e.lastW = e.w[1].id; if (e.using) Game.doUse(e, dt); else if (e.use) Game.stopUse(e); }, // a player from another page, on the page that runs the match

  /* ----- on screen ----- */
  tags() { // names over teammates
    const g = Game, L = (this.on === true || g.mode === 'royale') && g.state === 'play' && g.me ? g.ents.filter(e => e.q === 0 && e !== g.me && e.alive) : [], box = $('tags'); while (box.children.length > L.length) box.lastChild.remove(); L.forEach((e, i) => { const s = box.children[i] || box.appendChild(document.createElement('span')), v = new THREE.Vector3(e.pos.x, e.pos.y + 2.15 - e.cr * .5, e.pos.z).project(g.cam), show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; if (s.textContent !== e.name) s.textContent = e.name; s.hidden = !show; if (show) s.style.transform = `translate(${Math.round((v.x + 1) * innerWidth / 2)}px,${Math.round((1 - v.y) * innerHeight / 2)}px) translate(-50%,-100%)`; });
  },
  ui() {
    const q = this.queue, L = this.others(), n = L.length, S = Math.floor(q ? (Date.now() - q.t) / 1000 : 0), time = `${Math.floor(S / 60)}:${String(S % 60).padStart(2, '0')}`, set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }; $('go').hidden = !!q; $('menu').classList.toggle('finding', !!q); $('queue').hidden = !q; $('qpill').hidden = !q || !['arms', 'locker', 'pause', 'packs', 'pass', 'profile', 'party'].includes(UI.screen); set('qpill', `Searching for a match, ${time}`);
    const boss = Party.boss; $('find').disabled = this.state !== 'on' || !!boss; set('find', boss ? 'Waiting for the leader' : Party.n > 1 ? 'Find match together' : 'Find online match'); const o = this.state === 'off' ? Cloud.live ? this.why : `Online play isn't available here. ${this.why}` : this.state !== 'on' ? this.slowly ? "Can't connect to online play. Still trying." : 'Connecting to other players.' : n ? `${n} other ${n === 1 ? 'player' : 'players'} online` : 'Nobody else is online right now'; set('online', UI.note || (boss && this.state === 'on' ? boss.p.presence.q ? `${this.who(boss.p)} is searching for a match` : `${this.who(boss.p)} leads the party and starts the search` : o)); if (UI.note && !this.noteT) this.noteT = setTimeout(() => { UI.note = ''; this.noteT = 0; this.ui(); }, 7000); if (!q) return;
    const same = L.filter(p => !p.presence.z && this.valid(p.presence.q) && p.presence.q.m === q.m && p.presence.q.s === q.s).length, w = [...this.waits, ...L.map(p => p.presence.w).filter(v => typeof v === 'number' && v >= 0 && v < 1000)], avg = w.length ? w.reduce((a, b) => a + b, 0) / w.length : 0, round = v => v < 60 ? `about ${Math.max(5, Math.ceil(v / 5) * 5)} seconds` : `about ${Math.round(v / 60)} min`;
    set('qtime', time); set('qwhat', this.busy || this.on === 'join' ? 'Match found. Joining.' : this.title(q) + (q.fol ? '' : q.m !== 'royale' && Opt.size > q.s ? ' (online goes up to 3v3)' : '')); set('qinfo', `${same + 1} searching, ${n + 1} online`); set('qest', same ? 'Starting in a few seconds' : w.length ? `Usual wait: ${round(avg)}` : 'No wait estimate yet'); $('qnow').hidden = S < (Party.n > 1 ? 2 : 10) || same > 0 || !!this.busy || !!this.on;
    const other = L.map(p => !p.presence.z && this.valid(p.presence.q)).find(k => k && (k.m !== q.m || k.s !== q.s)); $('qswap').hidden = !other || same > 0; if (other) { set('qswap', `Someone wants ${this.title(other)}. Join them`); $('qswap').dataset.k = JSON.stringify({ m: other.m, s: other.s }); }
  },
  mute(id) { this.muted.has(id) ? this.muted.delete(id) : this.muted.add(id); Chat.draw(); this.people(); },
  people() { // mute list in the pause menu
    const box = $('people'); box.textContent = ''; const L = this.on === true ? Game.ents.filter(e => e.peer) : []; box.hidden = !L.length; if (!L.length) return; const h = document.createElement('h3'); h.textContent = 'Players'; box.append(h); for (const e of L) { const p = this.room.peers().find(p => p.peer === e.peer); if (!p) continue; const r = document.createElement('div'), s = document.createElement('span'), b = document.createElement('button'), id = this.idOf(p); s.textContent = `${e.name}, ${e.q ? 'other team' : 'your team'}`; b.textContent = this.muted.has(id) ? 'Unmute' : 'Mute'; b.setAttribute('aria-pressed', this.muted.has(id)); b.onclick = () => this.mute(id); r.append(s); const F = Friends.ok(p.by) && !p.isMe ? Friends.btn(this.others().find(o => o.by === p.by) || p) : ''; if (F) { const a = document.createElement('button'); a.textContent = F; a.disabled = F === 'Request sent'; a.onclick = () => { Friends.add(this.others().find(o => o.by === p.by) || p); this.people(); }; r.append(a); } r.append(b); box.append(r); }
  },
  bind() { $('find').onclick = () => { Snd.init(); Snd.click(); this.find(); }; $('qstop').onclick = () => { Snd.click(); this.cancel(); }; $('qnow').onclick = () => { Snd.init(); this.create(); }; $('qswap').onclick = () => { const k = this.valid(JSON.parse($('qswap').dataset.k)); if (!k) return; Opt.mode = k.m; Opt[k.m === 'royale' ? 'squad' : 'size'] = k.s; Game.applyOpt(); UI.setup(); Lobby.draw(); this.find(); }; },
};

/* The game's own functions, with the online differences wrapped around them */
const game0 = {}; for (const k of ['leave', 'start', 'dress', 'spawnEnt', 'kill', 'hurt', 'fire', 'buy', 'drop', 'take', 'throwNade', 'doUse', 'dropBomb', 'endRound', 'explode', 'sim']) game0[k] = Game[k];
Object.assign(Game, {
  leave(q) { Net.quit(); game0.leave.call(this, q); }, start() { if (Net.queue) Net.cancel(); game0.start.call(this); },
  dress() { if (Net.on === true) for (const e of this.ents) Net.dressOne(e); else game0.dress.call(this); },
  spawnEnt(e, ...a) { game0.spawnEnt.call(this, e, ...a); if (Net.host) { e.sp = (e.sp || 0) + 1; e.m = null; } },
  kill(e, by, wid, h) { if (Net.client) return; game0.kill.call(this, e, by, wid, h); if (Net.host) { const d = h.d || { x: 0, y: .3, z: 0 }; Net.tellAll('k', e.id, by.id, wid, Math.max(0, PARTS.indexOf(h.part)), h.side > 0 ? 1 : 0, r2(d.x), r2(d.y), r2(d.z)); } },
  hurt(e, dmg, by, wid, h = {}) { if (Net.client) { if (wid === 'fall') { if (e === this.me) Net.act('f', Math.round(dmg)); } else if (Net.claims && e.alive) { const p = Math.max(0, PARTS.indexOf(h.part)), c = Net.claims.find(c => c[0] === e.id && c[1] === p); if (c) c[3] = r2(c[3] + dmg); else Net.claims.push([e.id, p, h.side > 0 ? 1 : 0, r2(dmg)]); if (h.d) this.blood(h.o.x + h.d.x * h.t, h.o.y + h.d.y * h.t, h.o.z + h.d.z * h.t, h.d.x, h.d.y, h.d.z, p ? 7 : 16); } return; } const was = e.hp; game0.hurt.call(this, e, dmg, by, wid, h); if (Net.host && e.peer && e.hp < was) Net.tellAll('h', e.id, by.id, Math.round(was - e.hp)); },
  fire(e, press, alt) { if (!Net.on) return game0.fire.call(this, e, press, alt); const n = e.next, id = e.cur, c = Net.client ? Net.claims = [] : null; game0.fire.call(this, e, press, alt); Net.claims = null; if (e.next !== n && !G[id].nade) e.sc = (e.sc || 0) + 1; if (c && c.length) Net.act('s', GID.indexOf(id), c); },
  buy(e, id) { if (!Net.client) return game0.buy.call(this, e, id); if (e !== this.me || !this.canBuy(e)) return false; const g = G[id] || GEAR[id]; if (e.money < (id === 'helm' && e.armor >= 100 ? 350 : g.price)) return false; Net.act('b', id); return true; },
  drop(e, gun) { if (Net.client) { if (!Net.dying && e === this.me) Net.act('d', G[gun.id].slot); return; } game0.drop.call(this, e, gun); if (Net.host) this.drops[this.drops.length - 1].nid = ++Net.nid; },
  take(e, d) { if (!Net.client) return game0.take.call(this, e, d); if (e === this.me && !(d.ask > this.t)) { d.ask = this.t + .6; Net.act('t', d.nid); } },
  throwNade(e, lob) { const n = this.nades.length; game0.throwNade.call(this, e, lob); if (!Net.on || this.nades.length === n) return; const d = this.nades[n], v = [d.m.position.x, d.m.position.y, d.m.position.z, d.v.x, d.v.y, d.v.z].map(r2), id = GID.indexOf(d.id); if (Net.client) Net.act('n', id, ...v); else Net.tellAll('n', e.id, id, ...v); },
  doUse(e, dt) { if (!Net.client) return game0.doUse.call(this, e, dt); const k = this.useable(e); if (!k) return this.stopUse(e); e.scoped = false; const total = k === 'plant' ? 3.2 : e.kit ? 5 : 10; if (!e.use && k === 'plant') { e.planting = true; this.hold(e); } e.use = Math.min(total, e.use + dt); e.useK = e.use / total; if (Math.random() < dt * 5) Snd.click(rand(1500, 2400), .06); },
  dropBomb(e) { if (!Net.client) game0.dropBomb.call(this, e); },
  endRound(win, why) { if (Net.host && this.phase !== 'end' && this.phase !== 'over') { const q = this.sq.indexOf(win), top = this.ents.filter(e => e.q === q).sort((a, b) => (b.rk || 0) - (a.rk || 0))[0]; Net.wn = [this.round, q ^ Net.flip, why, top.id]; } game0.endRound.call(this, win, why); },
  explode(p, by, wid, R, D) { if (Net.host && wid === 'bomb') Net.tellAll('x', r2(p.x), r2(p.y), r2(p.z)); game0.explode.call(this, p, by, wid, R, D); },
  sim(dt) { Net.client && Net.on === true ? Net.sim(dt) : game0.sim.call(this, dt); },
});
