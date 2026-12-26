/* Stims, for the Arcade modes and the shooting range: a quick jab that heals you, clears the hurt blur and refills tactical sprint.
   Everyone has one per life, or two with Full pockets. Keyboard: Z. Phones: the syringe button. Bots use theirs behind cover.
   The heal starts at the jab, so switching weapon before it keeps the stim. In online matches the page that runs the match does the healing. */
const Stim = {
  T: 1.12, HIT: .56, POP: .3, RATE: 105, cap: 0, told: false, // seconds: the whole move, the jab, the cap coming off; health per second
  get live() { return Game.state === 'play' && !!Game.me && (Game.mode === 'tdm' || Game.mode === 'range'); },
  skin(e) { const f = fxOf('stim', e.cfg && e.cfg.guns && e.cfg.guns.stim); return f && f.stim || null; }, // a skin brings its own model, moves, sounds and effects
  max: e => Game.mode === 'range' ? 9 : !Modes.fixed && Kits.has(e, 'nades') ? 2 : 1,
  left(e) { return Game.mode === 'range' ? 1 : Math.max(0, this.max(e) - (e.stims || 0)); },
  reset(e) { e.stims = 0; e.stim = null; e.heal = 0; },
  can(e) { return this.live && e.alive && !e.stim && !e.nt && !(e.use > 0) && e.held !== 'bomb' && !['over', 'freeze'].includes(Game.phase) && this.left(e) > 0 && (Game.mode === 'range' || e.hp < 100 || (e.stam ?? 1) < .9); },
  press() {
    const m = Game.me; if (!this.live || !m.alive || m.stim) return; if (!this.left(m)) return UI.toast('No stims left this life'); if (!this.can(m)) { if (m.hp >= 100) UI.toast('You are already at full health'); return; }
    this.begin(m); this.tell(m, 0);
  },
  tell(e, k) { if (Net.on !== true) return; if (Net.client) Net.act('j', k); else if (Net.host) Net.tellAll('j', e.id, k); },
  begin(e, far) { // far: someone else's, only shown here
    e.stim = { t0: Game.t, hit: false, cur: e.cur, far: !!far }; if (!far) { e.reload = 0; e.scoped = false; e.spray = 0; e.next = Math.max(e.next, Game.t + this.T); Sprint.stop(e); }
    if (e === Game.me) { Inspect.stop(); Ads.tog = false; Snd.noise(null, .07, .16, 900, .7, 'bandpass', 500); }
  },
  jab(e) { // the needle goes in
    e.stim.hit = true; const p = e === Game.me ? null : e.pos, X = this.skin(e); if (!X) { Snd.tone(p, .3, .07, 190, 80, 'triangle'); Snd.noise(p, .22, .03, 2400, 3, 'bandpass'); Snd.noise(p, .17, .42, 5200, 1.6, 'bandpass', 2600); } Snd.tone(p, .05, .4, 420, 760, 'sine', .05);
    if (e === Game.me) { this.fx = 1; UI.hu = 0; e.stam = 1; Sprint.spent = false; if (!X) Game.shake = Math.max(Game.shake || 0, .12); $('stimfx').classList.toggle('vape', !!X); }
  },
  use(e) { e.stims = (e.stims || 0) + 1; if (!Net.client) { e.heal = 100; e.stam = 1; } },
  step(e, dt) {
    const s = e.stim, t = Game.t; if (e.heal > 0 && !Net.client) { if (!e.alive || e.hp >= 100) e.heal = 0; else { e.healA = (e.healA || 0) + this.RATE * dt; const n = Math.min(Math.floor(e.healA), 100 - e.hp, e.heal); if (n > 0) { e.healA -= n; e.heal -= n; e.hp += n; } } }
    if (!s) return; if (!e.alive || Game.phase === 'over' || !s.far && !s.hit && e.cur !== s.cur) { if (e.alive) e.next = Math.min(e.next, t + .35); e.stim = null; return; }
    const u = t - s.t0, X = this.skin(e); if (X) X.step(e, s, u); else if (e === Game.me && !s.pop && u >= this.POP) { s.pop = true; Snd.click(2600, .22); Snd.noise(null, .1, .05, 3600, 4, 'bandpass'); }
    if (!s.hit && u >= this.HIT) { this.jab(e); if (!s.far) { this.use(e); this.tell(e, 1); } } if (u >= this.T) e.stim = null;
  },
  from(e, k) { // told by another page. The one running the match checks that they still have one
    if (!this.live || !e || e === Game.me || !e.alive) return; if (k === 1) { if (Net.host && this.left(e) > 0 && Game.phase !== 'over') this.use(e); } else if (!e.stim) this.begin(e, true);
  },
  bot(e) { const a = e.ai; if (e.hp < 45 && !a.tgt && !a.nade && !e.reload && Game.t > (e.stimW || 0) && Game.t - (e.lastS || -9) > .8 && this.can(e)) { e.stimW = Game.t + 3; if (Math.random() < .6) { this.begin(e); this.tell(e, 0); } } },

  /* ----- the injector: a short pen with a window of green fluid. It stands along y, needle down ----- */
  mesh() {
    const K = this.geo ||= (() => {
      const cy = (r0, r1, h, y, c, n = 22) => tint(new THREE.CylinderGeometry(r1, r0, h, n).translate(0, y, 0), c), B = [], rib = (y, r, c) => B.push(tint(new THREE.TorusGeometry(r, .0016, 6, 22).rotateX(Math.PI / 2).translate(0, y, 0), c));
      B.push(cy(.0165, .0175, .108, .024, '#2c3138'), cy(.0175, .0165, .004, .08, '#20242a'), cy(.0105, .01, .014, .088, '#ef7d22'), cy(.02, .0185, .014, -.0915, '#2c3138'), cy(.0145, .0197, .022, -.1095, '#e9ecee'), cy(.0085, .0145, .008, -.1245, '#aab0b6')); for (const y of [.034, .046, .058, .07]) rib(y, .0174, '#40474f'); rib(-.0835, .0195, '#ef7d22'); rib(-.031, .0195, '#ef7d22');
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; B.push(tint(new THREE.BoxGeometry(.005, .056, .003).translate(0, -.058, .0186).rotateY(a), '#2c3138')); }
      return { body: mergeGeo(B), fluid: new THREE.CylinderGeometry(.0152, .0152, .052, 18).translate(0, .026, 0), glass: new THREE.CylinderGeometry(.018, .018, .054, 22, 1, true).translate(0, -.058, 0), needle: new THREE.CylinderGeometry(.0013, .0006, .03, 8).translate(0, -.142, 0), cap: mergeGeo([cy(.011, .0155, .04, -.137, '#ef7d22'), cy(.0165, .0165, .006, -.117, '#d9661a')]) };
    })(), M = this.mat ||= { fluid: new THREE.MeshBasicMaterial({ color: '#5dff9a', toneMapped: false }), glass: new THREE.MeshPhongMaterial({ color: '#dff7ff', transparent: true, opacity: .22, shininess: 120, specular: '#ffffff', depthWrite: false }), steel: new THREE.MeshPhongMaterial({ color: '#dfe5ea', shininess: 120, specular: '#ffffff' }) };
    const g = new THREE.Group(), add = (a, m, n) => { const q = new THREE.Mesh(a, m); g.add(q); if (n) g.userData[n] = q; return q; }; add(K.body, GUNMAT); add(K.fluid, M.fluid, 'fluid').position.y = -.084; add(K.glass, M.glass); add(K.needle, M.steel); add(K.cap, GUNMAT, 'cap'); return g;
  },
  set(g, u) { const k = clamp((u - this.HIT) / .3, 0, 1); g.userData.fluid.scale.y = Math.max(.02, 1 - k); g.userData.cap.visible = u < this.POP; },

  /* ----- your own view: a left hand of its own, with the sleeve of whoever you are playing ----- */
  hand(e, X) {
    const { pad, wrist } = Hands, cfg = e.cfg, glove = cfg.gloves !== 'none', c = glove ? cfg.gloves : cfg.skin, S = Hands.R, r = .0175, d = Flesh.trim(c), tp = glove ? tone(c, .86) : Hands.blush(c, .13), L = [], F = (P, n, q = S, root) => L.push(...Hands.finger(P, q, c, tp, glove ? null : n, root)), x = r + S + .001; Hands.nail = cfg.shirt === 'beach' ? cfg.shirtC : null;
    for (let i = 0; i < 4; i++) { const y = -.012 + i * .0218, k = [.92, 1, 1.02, .98][i]; F([[-x - .003, y, .045], [-x - .004, y, .016], [-x + .001, y, -.012], [-x * .5, y, -x * .92], [x * .35, y, -x], [x * .95, y, -x * .35], [x, y, .012 * k]], [1, 0, 0]); if (glove) L.push(pad(-x - .0145, -x - .0055, y - .0085, y + .0085, .012, .034, d)); }
    F(X ? [[.004, .046, .052], [.02, .064, .046], [.031, .073, .02], [.0265, .075, -.008]] : [[.004, .05, .052], [.017, .072, .044], [.014, .096, .024], [.002, .1045, .002]], X ? [1, 0, 0] : [0, 1, 0], .0112, .5); L.push(pad(-x - .012, x - .002, -.03, .066, r + .009, r + .038, c), Hands.flesh([[-.016, .008, .043], [-.002, .036, .046], [.008, .058, .049]], [.024, .022, .014], c)); if (glove) L.push(pad(-x - .004, x - .012, -.016, .048, r + .03, r + .0415, d));
    const out = X ? FP.join([-.034, -.034, -.03], [-.5, -.8, .3], .004) : FP.join([-.046, .008, -.026], [-.86, -.3, .36], .004); const g = new THREE.Group(), m = new THREE.Mesh(Hands.melt(L, X ? 'stimV' : 'stimL', c, glove)[0], VC); m.rotation.y = Math.PI; /* palm away from you, so the arm comes in from the left */ const wr = new THREE.Group(), part = (P, R, k, to) => to.add(new THREE.Mesh(Hands.melt([Flesh.limb(P, R, c)], k, c, glove)[0], VC)); g.add(m); part([[.006, .016, -.038], X ? [-.016, -.008, -.036] : [-.022, .013, -.033], out.at], [.026, .0285, .0275], 'stimW', g); part([[0, 0, 0], [0, .045, 0], [0, .09, 0]], [.0278, .0282, .0305], 'stimF', wr); wr.position.set(...out.at); g.add(wr); /* the wrist bends with the arm */
    const A = new THREE.Vector3(...out.at), D = new THREE.Vector3(...out.to).sub(A).normalize(), SL = e.av.sleeve('armL'), real = SL[0].userData.real, k = real || .4 * .235 / e.av.D.aw, len = real ? real * 1.2 : .95, a = new THREE.Group(); if (real) A.addScaledVector(D, .045); a.scale.set(k, len, k); for (const q of SL) { const n = q.clone(); n.castShadow = false; n.material = q.material; a.add(n); } g.add(a); g.userData = { a, A, D, len, wr }; return g;
  },
  /* where the hand goes, from the eye: [time, x, y, z, pitch, turn, roll] */
  K: [[0, -.3, -.52, -.36, .3, .3, .5], [.2, -.1, -.055, -.44, .1, .25, .62], [.34, -.09, -.045, -.43, .06, .2, .72], [.46, -.13, .015, -.45, .12, .15, .5], [.56, -.055, -.085, -.38, -.3, .15, .42], [.6, -.055, -.092, -.375, -.33, .15, .42], [.88, -.057, -.086, -.38, -.3, .15, .42], [1.12, -.34, -.56, -.3, -.3, .3, .5]],
  view(e, dt) {
    const vs = Game.vs, s = e === Game.me && Game.vm.visible && e.alive ? e.stim : null; if (!s) { if (this.rig) this.rig.visible = false; if (this.loose) this.loose.visible = false; if (this.hid) { this.hid = 0; const L = Game.vmIn && Game.vmIn.userData.left; if (L && !Nades.is(e.held)) L.visible = true; } return; }
    const X = this.skin(e); if (this.by !== e.av || !this.rig || this.bx !== X) { if (this.rig) this.rig.removeFromParent(); this.by = e.av; this.bx = X; if (this.loose) this.loose.removeFromParent(); this.rig = this.hand(e, X); this.pen = X ? X.mesh() : this.mesh(); this.rig.add(this.pen); this.loose = X ? new THREE.Group() : new THREE.Mesh(this.geo.cap, GUNMAT); this.rig.scale.setScalar(.82); this.loose.scale.setScalar(.82); vs.add(this.rig, this.loose); }
    const u = Game.t - s.t0, w = clamp(Game.vc.aspect / 1.6, .45, 1), v = Reload.at2(X ? X.K : this.K, u), R = this.rig, q = R.userData; R.visible = true; R.position.set(v[0] * w, v[1], v[2]); R.rotation.set(v[3], v[4], v[5]); (X || this).set(this.pen, u);
    { const z = clamp((u - this.HIT) / .26, 0, 1); this.pen.position.y = 0; if (!X && u > this.HIT && z < 1) R.position.y += Math.sin(u * 70) * .0011 * (1 - z); }
    { const to = new THREE.Vector3(-.46 * w, -.62, -.02).sub(R.position).multiplyScalar(1 / .82).applyQuaternion(R.quaternion.clone().invert()).sub(q.A).normalize(), D = q.D.clone().lerp(to, .9).normalize(); Reload.arm({ g: q.a, A: q.A, len: q.len }, D); q.wr.quaternion.copy(q.a.quaternion); }
    if (!X) { const c = this.loose, k = u - this.POP; if (k < 0) { c.visible = false; s.c = null; } else { if (!s.c) { R.updateMatrixWorld(true); R.matrixWorld.decompose(c.position, c.quaternion, new THREE.Vector3()); s.c = { v: new THREE.Vector3(.42, .34, .1) }; } c.visible = k < .7; s.c.v.y -= 4.6 * dt; c.position.addScaledVector(s.c.v, dt); c.rotateX(13 * dt); c.rotateZ(7 * dt); } }
    // the weapon steps aside: guns dip and tip in the right hand, two-handed things leave the picture
    const f = (a, b) => { const k = clamp((u - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, k = f(0, .2) * (1 - f(.86, this.T)), vm = Game.vm, I = Game.vmIn, gun = I && !I.userData.knife && !Nades.is(e.held) && e.held !== 'bomb'; if (!gun) { vm.position.y -= .55 * k; return; }
    const kick = !X && u > this.HIT ? Math.exp(-(u - this.HIT) * 16) : 0; vm.position.x += (.07 * w) * k; vm.position.y -= .075 * k + kick * .012; vm.position.z += .03 * k; vm.rotation.x -= .16 * k; vm.rotation.z -= .3 * k; vm.rotation.y -= .1 * k; const L = I.userData.left; if (L) { const o = f(0, .16) * (1 - f(.94, this.T)); this.hid = 1; L.visible = o < .97; L.position.add(new THREE.Vector3(-.16 * o, -.5 * o, .05 * o)); }
  },
  /* everyone else, and you in third person: the left hand brings the pen to the chest */
  third(e) {
    const a = e.av, s = e.alive ? e.stim : null; if (!s) { if (a.stim && a.stim.visible) a.stim.visible = false; return; } const J = a.joints, V = a.upper; if (!J || !V || !J.palmL) return; const u = Game.t - s.t0, f = (x, y) => { const k = clamp((u - x) / (y - x), 0, 1); return k * k * (3 - 2 * k); }, k = f(0, .24) * (1 - f(.84, this.T)), j = f(.42, this.HIT);
    const X = this.skin(e); if (a.stim && a.stimX !== X) { a.stim.removeFromParent(); a.stim = null; } if (!a.stim) { a.stimX = X; a.stim = X ? X.mesh() : this.mesh(); a.stim.scale.setScalar(1.25); J.palmL.add(a.stim); a.stim.position.set(0, -.07, -.03); a.stim.rotation.set(0, 0, Math.PI / 2); } a.stim.visible = k > .25; (X || this).set(a.stim, u); V.updateWorldMatrix(true, true);
    const at = V.worldToLocal(J.palmL.getWorldPosition(new THREE.Vector3())), to = X ? new THREE.Vector3(-.16, .4, -.5).lerp(new THREE.Vector3(...X.AT), f(.24, .42)) : new THREE.Vector3(-.16, .1, -.46).lerp(new THREE.Vector3(-.13, .02, -.31), j); const q = reachTo(a.parts.armL, J.foreL, at.lerp(to, k), new THREE.Vector3(-1, -.7, .1)).clone().invert(); J.palmL.quaternion.slerp(q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(X ? X.TURN : [1.5, 0, -1.2])))), k);
    if (X) { J.palmL.updateWorldMatrix(true, false); const w = new THREE.Quaternion(), p = new THREE.Quaternion(); V.getWorldQuaternion(w); J.palmL.getWorldQuaternion(p); a.stim.quaternion.copy(p.invert().multiply(w).multiply(_q1.setFromUnitVectors(_v1.set(0, 1, 0), _v2.set(...X.TIP).normalize()))); } // the mouthpiece points at the mouth
  },

  /* ----- on screen ----- */
  icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.200 1.600l6.200 6.200-1.500 1.500-1.300-1.300-2.200 2.200 1.300 1.300-1.500 1.500-.9-.9-7.600 7.600H5.600l-3.100 3.100-1-1 3.100-3.100v-3.100l7.600-7.600-.9-.9 1.500-1.500 1.300 1.300 2.200-2.200-1.300-1.300zM12.900 9.900l-1.700 1.700 1.500 1.500-1 1-1.500-1.500-1.200 1.200 1.500 1.500-1 1-1.500-1.500-1.300 1.300v1.500h1.500l6.200-6.200z"/></svg>',
  hud(dt) {
    const m = Game.me, on = this.live && m.alive, n = on ? this.left(m) : 0, low = n > 0 && m.hp < 50 && !m.stim, key = on + '|' + n + '|' + low + '|' + !!m.stim; this.fx = Math.max(0, (this.fx || 0) - dt * .85); const o = m.alive ? (this.fx * this.fx).toFixed(2) : '0'; if (this.fo !== o) { this.fo = o; $('stimfx').style.opacity = o; }
    if (this.was === key) return; this.was = key; const b = $('t-stim'), d = $('stimk'); b.hidden = d.hidden = !on; b.classList.toggle('on', !!m.stim); for (const x of [b, d]) { x.classList.toggle('low', low); x.classList.toggle('none', !n); } const c = Game.mode === 'range' ? '' : n; b.querySelector('b').textContent = c; b.querySelector('b').hidden = c === ''; b.setAttribute('aria-label', n ? 'Use a stim' : 'No stims left'); d.querySelector('b').textContent = c === '' ? 'Stim' : n ? 'Stim' + (n > 1 ? ' x' + n : '') : 'No stim';
  },
};
/* The stim is something you can put a skin on, like a weapon, so the Weapons menu, crates, Locker and online play all know it. It is added after
   the list online matches number weapons by, so it can never be held or bought. */
G.stim = { n: 'Stim', slot: 5, d: 'Heals you once a life in Arcade modes' }; GUNS.stim = [[.042, .042, .25, 0, 0, 0, 'k']]; SKINNABLE.push('stim'); RACK[0].push(['Equipment', ['stim']]);
{
  const make = gunMesh; gunMesh = function (id, accent, skin, ...a) {
    if (id !== 'stim') return make(id, accent, skin, ...a); const X = fxOf('stim', skin), p = X ? X.stim.mesh() : Stim.mesh(), B = GUNS.stim[0], g = new THREE.Mesh(new THREE.BoxGeometry(B[0], B[1], B[2]), Stim.none ||= new THREE.MeshBasicMaterial({ visible: false })); (X ? X.stim : Stim).set(p, 0); p.rotation.x = -Math.PI / 2; p.position.z = X ? .05 : -.025; g.add(p); g.userData.muzzle = -.125; if (X) g.userData.fx = X; return g; };
}
{
  $('t-nade').insertAdjacentHTML('afterend', `<button id="t-stim" aria-label="Use a stim" hidden>${Stim.icon}<b></b></button>`); $('t-stim').onclick = () => Stim.press(); HudEdit.ITEMS['t-stim'] = ['Stim', 1]; Taps.now += ',#t-stim';
  $('vit').insertAdjacentHTML('afterend', `<div id="stimk" hidden>${Stim.icon}<b></b><kbd>Z</kbd></div>`); $('hurtfx').insertAdjacentHTML('afterend', '<div id="stimfx"></div>');
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  addEventListener('keydown', e => { if (e.code !== 'KeyZ' || e.repeat || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || UI.screen) return; if (Stim.live) Stim.press(); });
  w(Game, 'spawnEnt', (go, e, ...a) => { go(e, ...a); Stim.reset(e); }); w(UI, 'respawned', go => { Stim.reset(Game.me); go(); if (Stim.live && !Stim.told) Stim.told = true; });
  w(Game, 'sim', (go, dt) => { go(dt); if (Stim.live) for (const e of Game.ents) if (e.stim || e.heal > 0) Stim.step(e, dt); });
  w(Game, 'bot', (go, e, dt) => { go(e, dt); if (Stim.live && Game.phase === 'live' && e.alive && !e.dummy) Stim.bot(e); });
  w(Game, 'startReload', (go, e) => { if (!e.stim || e.stim.far) return go(e); });
  w(Inspect, 'start', (go, e) => { if (!e.stim) go(e); }); w(Nades, 'start', (go, e, ...a) => { if (!e.stim || e.stim.far) go(e, ...a); });
  w(Ads, 'can', (go, e) => go(e) && !e.stim); w(Reload, 'third', (go, e) => { go(e); Stim.third(e); });
  w(Game, 'camera', (go, dt) => { go(dt); if (Game.me) { Stim.view(Game.me, dt); Vape.smoke(dt); } });
  w(Net, 'did', (go, e, a) => a[1] === 'j' ? Stim.from(e, a[2] === 1 ? 1 : 0) : go(e, a)); w(Net, 'heard', (go, x) => x[1] === 'j' ? Stim.from(Game.ents[x[2]], x[3] === 1 ? 1 : 0) : go(x));
  w(UI, 'hud', (go, dt) => { go(dt); Stim.hud(dt); }); w(Game, 'leave', (go, ...a) => { const r = go(...a); if (Stim.rig) { Stim.rig.removeFromParent(); Stim.loose.removeFromParent(); } Vape.clear(); Stim.rig = Stim.by = null; Stim.hid = 0; return r; });
}
