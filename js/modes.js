/* Extra match types, next to bomb defusal and team deathmatch: Domination, Hardpoint, Kill confirmed, Gun game, Frontline and
   One shot one kill. All of them are respawn matches, so Game.mode stays 'tdm' for them and Game.kind says which one it is.
   The page that runs the match keeps the rules; other pages get the result in the shared state ("mo") and only draw it. */
const MODES = {
  bomb: { n: 'Bomb defusal', d: 'Plant or stop the bomb. No respawns until the next round.' },
  tdm: { n: 'Team deathmatch', d: 'Every kill is a point. First team to 40.', lim: 40, t: 300 },
  front: { n: 'Frontline', d: 'Deathmatch where each team always comes back at its own base. First to 50.', lim: 50, t: 420 },
  dom: { n: 'Domination', d: 'Take and hold flags A, B and C. Each flag you hold keeps scoring. First to 200.', lim: 200, t: 420 },
  hp: { n: 'Hardpoint', d: 'Hold the marked zone. It moves every 40 seconds. First to 120.', lim: 120, t: 420 },
  kc: { n: 'Kill confirmed', d: 'Kills drop dog tags. Grab theirs to score, grab yours to stop them. First to 30.', lim: 30, t: 420 },
  gun: { n: 'Gun game', d: 'Two kills with each weapon, then one with the knife. First player to finish wins.', lim: 17, t: 600 },
  one: { n: 'One shot one kill', d: 'Snipers and knives only. First team to 30.', lim: 30, t: 360 },
};
const LADDER = ['p9', 'mag44', 'wasp', 'breach', 'kite', 'ak', 'hog', 'long', 'shiv']; // two kills each, then one with the knife
const Modes = {
  S: null, root: null, seen: null,
  get k() { return Game.kind || 'bomb'; }, get cfg() { return MODES[this.k] || MODES.tdm; }, get live() { return Game.state === 'play' && Game.mode === 'tdm' && !!Game.me; },
  get fixed() { return Game.mode === 'tdm' && (this.k === 'gun' || this.k === 'one'); }, // the mode hands out the weapons
  get byKill() { return ['tdm', 'front', 'one'].includes(this.k); },
  base: k => k === 'bomb' ? 'bomb' : 'tdm', ok: k => typeof k === 'string' && Object.hasOwn(MODES, k),
  step: e => Math.min(LADDER.length - 1, Math.floor((e.gs || 0) / 2)),

  /* ----- places ----- */
  spots() { // [x, z, y, radius]: the first three are flags A and B, on the sites with those letters, and C in the middle. Hardpoint walks through all of them from C
    if (Maps.cur && Maps.cur.id === 'lodge') { const U = Lodge.UP; return [[29.5, 27.5, 0, 2.6], [57.5, 30.5, U, 2.4], [46.5, 34, 0, 2.6], [29, 44, 0, 2.4], [45, 24.5, U, 2.4]]; }
    if (!Maps.cur) return [[70, 15.8, .5, 3], [13, 21.5, 0, 3], [44, 33, 0, 3.2], [59.5, 34.5, 1, 2.4], [14, 39.7, 0, 3]];
    const open = r => Maps.cells.filter(i => { const x = i % MW, z = Math.floor(i / MW); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const j = cellI(x + a, z + b); if (j < 0 || !NAVC[j] || Math.abs(HT[j] - HT[i]) > .1) return false; } return true; });
    let r = 2, L = open(2); if (L.length < 12) { r = 1; L = open(1); } if (L.length < 5) { r = 1; L = Maps.cells.slice(); } const P = L.map(i => [i % MW + .5, Math.floor(i / MW) + .5, HT[i]]), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const mid = P.reduce((a, p) => d(p, [cx, cz]) < d(a, [cx, cz]) ? p : a), out = [mid], can = p => findPath(mid[0], mid[1], p[0], p[1], mid[2], p[2]).length > 0; let left = P.slice(); const near = s => P.filter(can).sort((a, b) => d(a, [s.x, s.z]) - d(b, [s.x, s.z]))[0]; if (Maps.plan && Maps.plan.bomb) for (const s of [SITES.A, SITES.B]) { const p = near(s); if (p && !out.includes(p)) out.push(p); }
    while (out.length < 5 && left.length) { left.sort((a, b) => Math.min(...out.map(o => d(b, o))) - Math.min(...out.map(o => d(a, o)))); const p = left.shift(); if (Math.min(...out.map(o => d(p, o))) < 3) break; if (can(p)) out.push(p); if (left.length > 400) left = left.filter((_, i) => i % 2 < 1 || i < 40); }
    while (out.length < 3) out.push(mid); return [out[1], out[2], out[0], ...out.slice(3)].map(p => [...p, r + .4]);
  },
  inside(e, p) { return e.alive && Math.hypot(e.pos.x - p[0], e.pos.z - p[1]) < p[3] && Math.abs(e.pos.y - p[2]) < 1.3; },
  make() {
    const S = this.S = { k: this.k, P: [], tags: [], flags: [], i: 2, t: 40, hold: -1, acc: 0 }; if (['dom', 'hp'].includes(this.k)) S.P = this.spots(); if (this.k === 'dom') S.flags = [0, 1, 2].map(() => ({ own: -1, by: -1, p: 0, acc: 0, clash: 0 })); this.seen = null; this.build(); return S;
  },
  clear() { if (this.root) { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); Game.scene.remove(this.root); } this.root = null; this.S = null; this.seen = null; this.ob = ''; if (this.box) { this.box.textContent = ''; this.marks.textContent = ''; } },

  /* ----- rules, only on the page that runs the match ----- */
  rules(dt) {
    const S = this.S, g = Game, E = g.ents;
    if (this.k === 'dom') S.flags.forEach((f, i) => {
      const n = [0, 1].map(q => E.filter(e => e.q === q && this.inside(e, S.P[i])).length); f.clash = n[0] && n[1] ? 1 : 0;
      if (!f.clash) { const q = n[0] ? 0 : n[1] ? 1 : -1, v = dt / 3.5 * (1 + .5 * ((n[q] || 1) - 1));
        if (q < 0 || q === f.own) f.p = Math.max(0, f.p - (q < 0 ? dt * .15 : v)); else if (f.by !== q && f.p > 0) f.p = Math.max(0, f.p - v * 2);
        else { f.by = q; f.p += v; if (f.p >= 1) { f.p = 0; if (f.own >= 0) f.own = -1; else { f.own = q; f.acc = 0; for (const e of E) if (e.q === q && this.inside(e, S.P[i])) e.o = (e.o || 0) + 1; } } } }
      if (f.own >= 0 && (f.acc += dt) >= 2) { f.acc -= 2; g.score[f.own]++; }
    });
    if (this.k === 'hp') {
      if ((S.t -= dt) <= 0) { S.t = 40; S.i = (S.i + 1) % S.P.length; S.acc = 0; for (const e of E) { e.ai.path = []; e.ai.goal = null; e.ai.mp = null; } } const n = [0, 1].map(q => E.filter(e => e.q === q && this.inside(e, S.P[S.i]))); S.hold = n[0].length && n[1].length ? 2 : n[0].length ? 0 : n[1].length ? 1 : -1;
      if (S.hold === 0 || S.hold === 1) { if ((S.acc += dt) >= 1) { S.acc -= 1; g.score[S.hold]++; for (const e of n[S.hold]) e.o = (e.o || 0) + 1; } }
    }
    if (this.k === 'kc') S.tags = S.tags.filter(t => { if ((t.t += dt) > 30) return false; if (t.t < .35) return true; for (const e of E) if (e.alive && Math.hypot(e.pos.x - t.x, e.pos.z - t.z) < 1.3 && Math.abs(e.pos.y - t.y) < 1.5) { if (e.q !== t.q) g.score[e.q]++; e.o = (e.o || 0) + 1; return false; } return true; });
  },
  killed(e, by, wid) {
    const S = this.S || this.make(); if (this.k === 'kc') { S.nid = (S.nid || 0) + 1; S.tags.push({ id: S.nid, x: e.pos.x, y: groundAt(e.pos.x, e.pos.z, e.pos.y + .3), z: e.pos.z, q: e.q, t: 0 }); if (S.tags.length > 10) S.tags.shift(); }
    if (this.k === 'gun' && by !== e) { const was = this.step(by); if (wid === LADDER[was]) { by.gs = (by.gs || 0) + 1; Game.score[by.q] = Math.max(Game.score[by.q], by.gs); if (this.step(by) !== was && by.alive) this.hand(by); } if (wid === 'shiv') e.gs = Math.max(0, (this.step(e) - 1) * 2); }
  },
  arm(e) { const id = this.k === 'one' ? 'long' : LADDER[this.step(e)], s = G[id].slot; e.w = { 1: s === 1 ? newGun(id) : null, 2: s === 2 ? newGun(id) : null, 4: { frag: 0, flash: 0, smoke: 0 } }; e.armor = e.helm = e.kit = 0; e.cur = id; e.last = null; },
  hand(e) { this.arm(e); e.reload = 0; e.scoped = false; e.spray = 0; e.next = Math.max(e.next, Game.t + .3); e.held = null; Game.hold(e); if (e === Game.me) Game.draw = 1; },

  /* ----- shared with the other pages ----- */
  wire() { if (!this.S || Game.mode !== 'tdm') return null; const S = this.S, f = Net.flip, A = q => q < 0 || q > 1 ? q : q ^ f; let v = 0; if (S.k === 'dom') v = S.flags.map(a => [A(a.own), A(a.by), Math.round(a.p * 50) / 50, a.clash]); if (S.k === 'hp') v = [S.i, Math.ceil(S.t), A(S.hold)]; if (S.k === 'kc') v = S.tags.map(t => [t.id, r2(t.x), r2(t.y), r2(t.z), A(t.q)]); if (S.k === 'gun') v = Game.ents.map(e => e.gs || 0); return [v, Game.ents.map(e => e.o || 0)]; },
  read(w) { // everything from another page is checked before it is used
    if (Game.mode !== 'tdm' || !Array.isArray(w)) return; const S = this.S || this.make(), v = w[0], f = Net.flip, N = cNum, A = q => q === 0 || q === 1 ? q ^ f : q === 2 ? 2 : -1; if (Array.isArray(w[1])) Game.ents.forEach((e, i) => { e.o = N(w[1][i], 0, 999, 0) | 0; }); if (!Array.isArray(v)) return;
    if (S.k === 'dom') S.flags.forEach((a, i) => { const x = v[i]; if (Array.isArray(x)) { a.own = Math.min(1, A(x[0])); a.by = Math.min(1, A(x[1])); a.p = N(x[2], 0, 1, 0); a.clash = x[3] ? 1 : 0; } });
    if (S.k === 'hp') { S.i = N(v[0], 0, S.P.length - 1, 0) | 0; S.t = N(v[1], 0, 60, 0); S.hold = A(v[2]); }
    if (S.k === 'kc') S.tags = v.slice(0, 10).filter(Array.isArray).map(x => ({ id: N(x[0], 0, 1e6, 0) | 0, x: N(x[1], 0, MW, 0), y: N(x[2], -2, 30, 0), z: N(x[3], 0, MH, 0), q: x[4] === f ? 0 : 1, t: 1 }));
    if (S.k === 'gun') Game.ents.forEach((e, i) => { e.gs = N(v[i], 0, 17, 0) | 0; });
  },

  /* ----- where bots go ----- */
  goal(e) {
    const S = this.S, a = e.ai, t = Game.t; if (!S) return false; let p = null;
    if (this.k === 'dom') { if (a.fl === undefined || t > a.flT || S.flags[a.fl].own === e.q && !(S.flags[a.fl].by === 1 - e.q && S.flags[a.fl].p > 0) && !a.keep) { const L = [0, 1, 2].map(i => { const f = S.flags[i], bad = f.own !== e.q || f.by === 1 - e.q && f.p > 0, mates = Game.ents.filter(o => o.bot && o !== e && o.q === e.q && o.ai.fl === i).length; return [i, Math.hypot(S.P[i][0] - e.pos.x, S.P[i][1] - e.pos.z) * .6 + mates * 16 + (bad ? 0 : 45) + rand(8)]; }).sort((x, y) => x[1] - y[1]); a.fl = L[0][0]; a.keep = S.flags[a.fl].own === e.q; a.flT = t + rand(12, 20); a.mp = null; } p = S.P[a.fl]; }
    if (this.k === 'hp') p = S.P[S.i];
    if (this.k === 'kc') { let d = 26, n = null; for (const g of S.tags) { const k = Math.hypot(g.x - e.pos.x, g.z - e.pos.z) + Math.abs(g.y - e.pos.y) * 4 + (e.id * 5) % 7; if (k < d) { d = k; n = g; } } if (!n) return false; a.wantUse = false; a.roam = null; Game.go(e, n.x, n.z, .4, n.y); return true; }
    if (!p) return false; a.wantUse = false; if (!a.mp || a.mpP !== p || t > a.mpT) { const r = Math.sqrt(Math.random()) * p[3] * .7, q = rand(TAU); a.mp = [p[0] + Math.cos(q) * r, p[1] + Math.sin(q) * r]; a.mpP = p; a.mpT = t + rand(5, 11); }
    if (Game.go(e, a.mp[0], a.mp[1], .8, p[2])) a.look = (a.look ?? e.yaw) + Math.sin(t * .8 + e.id * 2) * .12; return true;
  },

  /* ----- every frame ----- */
  tick(dt) {
    if (!this.live) return; if (!this.S || this.S.k !== this.k) this.make(); const g = Game; if (!Net.client && g.phase === 'live') this.rules(dt); if (this.fixed) for (const e of g.ents) { const w = g.gun(e); if (w) w.res = Math.max(w.res, G[w.id].mag); } this.notice(); this.draw(dt);
  },
  notice() { // sounds and messages for what changed, the same on every page
    const S = this.S, m = Game.me, n = { f: S.flags.map(f => f.own), i: S.i, h: S.hold, o: m.o || 0, s: this.step(m) }, w = this.seen; this.seen = n; if (!w) return; const good = () => { Snd.tone(null, .2, .1, 660, 660, 'triangle'); Snd.tone(null, .2, .18, 990, 990, 'triangle', .1); }, poor = () => { Snd.tone(null, .18, .13, 392, 392, 'triangle'); Snd.tone(null, .18, .2, 294, 294, 'triangle', .12); };
    n.f.forEach((q, i) => { if (q === w.f[i]) return; const L = 'ABC'[i]; if (q === 0) { UI.toast(`Your team captured ${L}`); good(); } else if (q === 1) { UI.toast(`The other team captured ${L}`); poor(); } else if (w.f[i] === 0) { UI.toast(`Your team lost ${L}`); poor(); } });
    if (this.k === 'hp') { if (n.i !== w.i) { UI.banner('New hardpoint', 'Get to the marked zone'); good(); } else if (n.h === 0 && w.h !== 0) good(); else if (n.h === 1 && w.h !== 1) poor(); } if (this.k === 'kc' && n.o > w.o) { UI.toast(this.last && this.last.q === 0 ? 'Kill denied' : 'Kill confirmed'); good(); }
    if (this.k === 'gun' && n.s !== w.s) { n.s > w.s ? good() : poor(); UI.toast(n.s > w.s ? `${G[LADDER[n.s]].n}. ${n.s + 1 === LADDER.length ? 'One knife kill to win' : `Weapon ${n.s + 1} of ${LADDER.length}`}` : `Knifed. Back to the ${G[LADDER[n.s]].n}`); }
    if (this.k === 'kc') { let b = 3, t = null; for (const g of S.tags) { const d = Math.hypot(g.x - m.pos.x, g.z - m.pos.z); if (d < b) { b = d; t = g; } } this.last = t; }
  },

  /* ----- in the world ----- */
  col(q) { return q === 0 || q === 1 ? (q ? Ledger.THEM : Ledger.US) : '#f5ecdc'; },
  build() {
    const r = this.root = new THREE.Group(), S = this.S; this.zones = S.P.slice(0, this.k === 'dom' ? 3 : undefined).map(p => { const g = new THREE.Group(), M = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o }), a = new THREE.Mesh(new THREE.RingGeometry(p[3] - .16, p[3], 48), M({ opacity: .9 })), b = new THREE.Mesh(new THREE.CircleGeometry(p[3] - .16, 48), M({ opacity: .13 })), c = new THREE.Mesh(new THREE.CylinderGeometry(p[3], p[3], .9, 48, 1, true), M({ opacity: .16 })); a.rotation.x = b.rotation.x = -Math.PI / 2; a.position.y = .05; b.position.y = .04; c.position.y = .5; g.add(a, b, c); g.position.set(p[0], p[2], p[1]); g.m = [a, b, c].map(o => o.material); r.add(g); return g; });
    if (this.k === 'kc') { this.pool = Array.from({ length: 10 }, () => { const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, .09, .11, 0, Math.PI); s.absarc(0, -.09, .11, Math.PI, TAU); s.closePath(); const h = new THREE.Path(); h.absarc(0, .13, .022, 0, TAU); s.holes.push(h); const geo = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 10 }), m = new THREE.MeshBasicMaterial({ fog: false }), m2 = new THREE.MeshBasicMaterial({ fog: false }), a = new THREE.Mesh(geo, m), b = new THREE.Mesh(geo, m2); a.position.set(-.05, 0, .03); a.rotation.z = .22; b.position.set(.06, -.03, -.03); b.rotation.z = -.2; g.add(a, b); g.m = [m, m2]; g.visible = false; r.add(g); return g; }); }
    Game.scene.add(r);
  },
  draw(dt) {
    const S = this.S, t = Game.t; this.zones.forEach((z, i) => { let q = -1, on = true, clash = 0; if (S.k === 'dom') { q = S.flags[i].own; clash = S.flags[i].clash; } else { on = i === S.i; q = S.hold; clash = q === 2; } z.visible = on; if (!on) return; const c = clash && Math.sin(t * 9) > 0 ? '#ffd23c' : this.col(q); z.m.forEach(m => m.color.set(c)); z.m[2].opacity = .14 + .05 * Math.sin(t * 2.5); });
    if (S.k === 'kc') this.pool.forEach((g, i) => { const T = S.tags[i]; g.visible = !!T; if (!T) return; g.position.set(T.x, T.y + .55 + Math.sin(t * 2.4 + T.id) * .07, T.z); g.rotation.y = t * 2 + T.id; const c = T.q ? '#ffc42e' : '#5fd0ff'; g.m[0].color.set(c); g.m[1].color.set(c).multiplyScalar(.62); });
  },

  /* ----- on screen ----- */
  hud() {
    if (!this.live || !this.S) { if (this.ob) { this.ob = ''; this.box.textContent = ''; this.marks.textContent = ''; } return; } const S = this.S, m = Game.me, cut = v => Math.round(v * 20) * 5; let h = '';
    if (S.k === 'dom') { h = S.flags.map((f, i) => `<i class="${f.clash ? 'hot' : ''}" style="--c:${this.col(f.own)};--p:${cut(f.p)}%;--d:${this.col(f.by)}">${'ABC'[i]}</i>`).join(''); const i = S.P.slice(0, 3).findIndex(p => this.inside(m, p)); if (i >= 0) { const f = S.flags[i]; h += `<b>${f.clash ? 'Contested' : f.own === 0 && f.p <= 0 ? `Holding ${'ABC'[i]}` : f.own === 1 ? `Clearing ${'ABC'[i]}` : `Capturing ${'ABC'[i]}`}</b>`; } }
    else if (S.k === 'hp') h = `<b style="--c:${this.col(S.hold)}" class="${S.hold === 2 ? 'hot' : ''}">${S.hold === 2 ? 'Contested' : S.hold === 0 ? 'Your team holds it' : S.hold === 1 ? 'Enemy holds it' : 'Zone is empty'}</b><b>Moves in ${Math.max(0, Math.ceil(S.t))}</b>`;
    else if (S.k === 'gun') { const s = this.step(m), n = LADDER[s + 1]; h = `<b>${s + 1} of ${LADDER.length}: ${G[LADDER[s]].n}${n ? `, ${2 - (m.gs || 0) % 2} to go` : ', last one'}</b>`; } else h = `<b>${Ledger.word()}, first to ${this.cfg.lim}</b>`;
    if (h !== this.ob) { this.ob = h; this.box.innerHTML = h; } this.pins();
  },
  pins() { // flags and the hardpoint, shown through walls and held at the edge of the screen
    const S = this.S, L = S.k === 'dom' ? S.P.slice(0, 3).map((p, i) => [p, 'ABC'[i], this.col(S.flags[i].own), S.flags[i].p, this.col(S.flags[i].by), S.flags[i].clash]) : S.k === 'hp' ? [[S.P[S.i], '', this.col(S.hold), 0, '#fff', S.hold === 2]] : S.k === 'kc' ? S.tags.map(t => [[t.x, t.z, t.y - .7], t.q ? 'x' : 'o', t.q ? '#ffc42e' : '#5fd0ff', 0, '#fff', 0, 1]) : [], box = this.marks, m = Game.me; while (box.children.length > L.length) box.lastChild.remove(); if (!L.length) return; Game.cam.updateMatrixWorld();
    L.forEach(([p, t, c, k, d, clash, tag], i) => { let n = box.children[i]; if (!n) { n = box.appendChild(document.createElement('div')); n.innerHTML = '<i><u></u></i><span></span>'; } const v = this.v.set(p[0], p[2] + (tag ? 1.9 : 2.3), p[1]).applyMatrix4(Game.cam.matrixWorldInverse), back = v.z > 0; if (back) v.y = -Math.abs(v.y) - 2; v.applyMatrix4(Game.cam.projectionMatrix); let x = back ? -v.x : v.x, y = back ? -.8 : v.y; if (back) { const s = Math.max(Math.abs(x), .01); x = x / s * Math.max(s, .9); } const far = Math.hypot(p[0] - m.pos.x, p[1] - m.pos.z); x = TOUCH ? clamp(x, -.68, .72) : clamp(x, -.9, .9); /* clear of the buttons */ y = clamp(y, TOUCH ? -.1 : -.35, .62);
      const s = `translate(${Math.round((x + 1) * innerWidth / 2)}px,${Math.round((1 - y) * innerHeight / 2)}px) translate(-50%,-50%)`; if (n.s !== s) { n.s = s; n.style.transform = s; } const cl = (tag ? 'tag ' : S.k === 'hp' ? 'hp ' : '') + (clash ? 'hot' : ''); if (n.c !== cl) { n.c = cl; n.className = cl; } const q = c + d + Math.round(k * 20); if (n.q !== q) { n.q = q; n.style.setProperty('--c', c); n.style.setProperty('--d', d); n.style.setProperty('--p', Math.round(k * 20) * 5 + '%'); } const u = n.firstChild.firstChild; if (u.textContent !== t) u.textContent = tag ? '' : t; const f = tag ? '' : Math.round(far) + ' m'; if (n.lastChild.textContent !== f) n.lastChild.textContent = f; const hide = tag && far > 40 || far < (tag ? 1.5 : p[3]); if (n.hidden !== hide) n.hidden = hide; });
  },
  radar() { const S = this.S; if (!this.live || !S) return; const x = $('radar').getContext('2d'), z = Game.radarZoom || 1; x.save(); x.translate(88, 72); x.scale(z, z); x.translate(-88, -72); x.textAlign = 'center'; x.textBaseline = 'middle'; const dot = (p, c, t) => { x.beginPath(); x.arc(p[0] * 2, p[1] * 2, 8 / z, 0, TAU); x.fillStyle = c; x.globalAlpha = .85; x.fill(); x.globalAlpha = 1; x.lineWidth = 1.5 / z; x.strokeStyle = '#1f1210'; x.stroke(); if (t) { x.fillStyle = '#1f1210'; x.font = `800 ${12 / z}px sans-serif`; x.fillText(t, p[0] * 2, p[1] * 2 + .5); } }; if (S.k === 'dom') S.flags.forEach((f, i) => dot(S.P[i], this.col(f.own), 'ABC'[i])); if (S.k === 'hp') dot(S.P[S.i], S.hold === 2 ? '#ffd23c' : this.col(S.hold), '!'); if (S.k === 'kc') for (const t of S.tags) { x.fillStyle = t.q ? '#ffc42e' : '#5fd0ff'; const w = 5 / z; x.fillRect(t.x * 2 - w / 2, t.z * 2 - w / 2, w, w); } x.restore(); },
  banner() { UI.banner(this.cfg.n, { front: 'First team to 50 kills. You come back at your own base', dom: 'Capture and hold A, B and C', hp: 'Hold the marked zone. It moves every 40 seconds', kc: 'Pick up the tags your kills drop', gun: 'Two kills with each weapon, then one with the knife', one: 'Snipers and knives only. First team to 30' }[this.k] || 'First team to 40 kills'); },
  head() { return { dom: 'Captures', hp: 'Zone time', kc: 'Tags', gun: 'Weapon' }[Game.mode === 'tdm' ? this.k : ''] || ''; },
  cell(e) { return this.k === 'gun' ? this.step(e) + 1 : this.k === 'hp' ? `${Math.floor((e.o || 0) / 60)}:${String((e.o || 0) % 60).padStart(2, '0')}` : e.o || 0; },
  tile(e) { return this.k === 'gun' ? this.step(e) + 1 : e.k; },
  pay(e) { return Game.mode !== 'tdm' ? 0 : (e.o || 0) * ({ dom: 20, hp: 2, kc: 10 }[this.k] || 0); },

  /* ----- choosing a mode ----- */
  ICON: { bomb: 'M10 10h22v20H10zM15 5h3v5h-3zM24 5h3v5h-3zM14 14h14v6H14z', tdm: 'M21 4a12 12 0 0 1 9 20v6H12v-6A12 12 0 0 1 21 4zM14 16h5v5h-5zM23 16h5v5h-5zM14 32h14v5H14z', front: 'M4 8l12 13L4 34zM38 8L26 21l12 13zM19 6h4v30h-4z', dom: 'M8 4h4v34H8zM14 6h22l-6 8 6 8H14z', hp: 'M21 4a17 17 0 1 0 0 34 17 17 0 0 0 0-34zm0 5a12 12 0 1 1 0 24 12 12 0 0 1 0-24zm0 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z', kc: 'M12 14a9 9 0 0 1 18 0v14a9 9 0 0 1-18 0zM21 8a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM16 18v3h10v-3zM16 24v3h10v-3z', gun: 'M4 38V28h8V20h8V12h8V4h10v34z', one: 'M21 4a17 17 0 1 0 0 34 17 17 0 0 0 0-34zm-2 4v7h4V8a13 13 0 0 1 11 11h-7v4h7a13 13 0 0 1-11 11v-7h-4v7A13 13 0 0 1 8 23h7v-4H8A13 13 0 0 1 19 8z' },
  list() { this.pick.innerHTML = `<div class="paper"><header><h2>Arcade modes</h2><button id="mddone" class="pri">Done</button></header><div class="mdlist">${Object.entries(MODES).filter(([k]) => k !== 'bomb').map(([k, v]) => `<button data-md="${k}" aria-pressed="${Opt.mode === k}"><svg viewBox="0 0 42 42" aria-hidden="true"><path fill-rule="evenodd" d="${this.ICON[k]}"/></svg><b>${v.n}</b><span>${v.d}</span></button>`).join('')}</div></div>`; },
  play(arc) { // Competitive is bomb defusal, Arcade is everything with respawns; the last arcade mode is remembered
    if (arc === (Opt.mode !== 'bomb')) return; if (arc) Opt.mode = this.ok(Opt.arc) && Opt.arc !== 'bomb' ? Opt.arc : 'tdm'; else { const m = Maps.find(Opt.map); Opt.arc = Opt.mode; Opt.mode = 'bomb'; if (m && m.dm) Opt.map = 'depot'; } Game.applyOpt(); UI.setup(); Lobby.draw(); const b = document.querySelector(`[data-fam=${arc ? 'arc' : 'comp'}]`); b && b.focus({ preventScroll: true });
  },
  open() { this.list(); this.pick.hidden = false; const b = this.pick.querySelector('[aria-pressed=true]'); b && b.focus({ preventScroll: true }); }, close() { this.pick.hidden = true; UI.setup(); Lobby.draw(); },
  init() {
    this.v = new THREE.Vector3(); this.box = document.createElement('div'); this.box.id = 'obj'; $('mid').append(this.box); this.marks = document.createElement('div'); this.marks.id = 'marks'; this.marks.setAttribute('aria-hidden', 'true'); $('hud').prepend(this.marks);
    this.pick = document.createElement('section'); this.pick.id = 'modes'; this.pick.className = 'scr over'; this.pick.hidden = true; this.pick.setAttribute('aria-label', 'Arcade modes'); document.body.append(this.pick);
    this.pick.addEventListener('click', e => { const b = e.target.closest('button'); if (e.target === this.pick) return this.close(); if (!b) return; Snd.click(); if (b.dataset.md) { Opt.mode = b.dataset.md; Game.applyOpt(); } this.close(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !this.pick.hidden) this.close(); }); $('setup').addEventListener('click', e => { if (e.target.dataset.fam) { Snd.click(); this.play(e.target.dataset.fam === 'arc'); } if (e.target.id === 'modeopen') { Snd.click(); this.open(); } });
  },
};
{
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  w(Game, 'cleanRound', (go) => { Modes.clear(); go(); });
  w(Game, 'canBuy', (go, e) => !Modes.fixed && go(e)); w(Game, 'nearDrop', (go, e) => Modes.fixed ? undefined : go(e)); w(Game, 'drop', (go, ...a) => { if (Modes.fixed) return; go(...a); const L = Game.drops; if (Game.mode === 'tdm' && !Net.client) while (L.length > 20) Game.scene.remove(L.shift().m); });
  w(Game, 'spawnEnt', function (go, e, x, z, yaw) { if (Modes.fixed) Modes.arm(e); const F = Game.mode === 'tdm' && Modes.k === 'front'; go(e, x, z, yaw); if (F) { const o = SPAWN[e.team === 'atk' ? 'def' : 'atk']; e.yaw = Math.atan2(e.pos.x - o.x, e.pos.z - o.z); e.safe = Game.t + 2.5; } });
  w(Game, 'dmSpawn', function (go, e) {
    if (Game.mode !== 'tdm') return go(e); if (Modes.k === 'front') { const S = SPAWN[e.team]; let best = null, bs = -1; for (let i = 0; i < 10; i++) { const n = nearestNav(S.x + rand(-6, 6), S.z + rand(-4, 4)); if (n < 0) continue; const x = n % MW + .5, z = Math.floor(n / MW) + .5; let d = 99; for (const o of Game.ents) if (o.alive && o !== e) d = Math.min(d, Math.hypot(o.pos.x - x, o.pos.z - z)); if (d > bs) { bs = d; best = [x, z]; } } return best || [S.x, S.z]; }
    let p = go(e); const S = Modes.S; if (S && Modes.k === 'hp') { const h = S.P[S.i], max = Lodge.on ? 9 : 15; for (let i = 0; i < 5 && Math.hypot(p[0] - h[0], p[1] - h[1]) < max; i++) p = go(e); } return p; });
  w(Game, 'hurt', (go, e, d, by, ...a) => { if (e.safe > Game.t && by !== e && Modes.k === 'front') return; go(e, d, by, ...a); }); w(Game, 'fire', (go, e, ...a) => { const n = e.next; go(e, ...a); if (e.next !== n) e.safe = 0; });
  w(Game, 'kill', (go, e, by, wid, h) => { const up = e.alive; go(e, by, wid, h); if (up && !e.alive && Game.mode === 'tdm' && !Net.client) Modes.killed(e, by, wid); });
  w(Game, 'botGoal', (go, e) => { if (Game.mode === 'tdm' && Modes.goal(e)) return; go(e); });
  w(Game, 'sim', (go, dt) => { go(dt); Modes.tick(dt); });
  w(UI, 'hud', (go, dt) => { go(dt); Modes.hud(); }); w(UI, 'radar', (go, m) => { go(m); Modes.radar(); });
  w(UI, 'init', go => { Modes.init(); go(); });
}
