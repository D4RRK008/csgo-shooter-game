/* Call of Duty style movement, in the Arcade modes and on the range. Bomb defusal keeps its own pace.
   Slide: crouch while running, in any direction but backwards. Jump, sprint or crouch again to cut it short.
   Dive: crouch in the air. You land flat, in the direction you were going.
   Climb: jump at a ledge up to a little over head height, or reach it in the air. */
const Moves = {
  TALL: 2.15, KINDS: ['', 'slide', 'dive', 'climb'], dip: 0, dv: 0, tilt: 0, told: false, // highest ledge above the ground you left
  get live() { return Game.state === 'play' && (Game.mode === 'tdm' || Game.mode === 'range'); },
  clear(e) { e.mv = null; e.low = 0; e.mvC = e.mvM = false; e.slN = 0; e.slT = -9; e.gy = e.pos.y; },
  is(e, k) { return !!(e.mv && e.mv.k === k); },
  top(e) { return 5.9 * G[e.cur].spd * Kits.quick(e); },
  rel(e, m) { return angDiff(Math.atan2(-m.dx, -m.dz), e.yaw); }, // which way it goes, seen from where you look; left is positive
  begin(e, k, dx, dz, o) {
    e.mv = { k, dx, dz, t: 0, ...o }; if (e === Game.me) { Inspect.stop(); this.keep = Sprint.tap; } const at = e === Game.me ? null : e.pos, v = at ? .3 : .16;
    if (k === 'slide') Snd.noise(at, .5, v, 1500, .8, 'bandpass', 380); else if (k === 'dive') Snd.noise(at, .22, v * .8, 700, 1, 'bandpass', 1500); else { Snd.noise(at, .09, v, 420, 1.2, 'lowpass'); Snd.noise(at, .3, v * .5, 1300, 1, 'bandpass', 600); } e.noise = Game.t;
  },
  end(e, c, up) { // up: get on your feet at once, even with the key still down
    const m = e.mv; e.mv = null; e.slN = Game.t + .3; if (e !== Game.me || e.bot) return; if (this.keep) Sprint.tap = true; this.keep = false;
    if (TOUCH) { if (up || m.k === 'climb' || Math.hypot(c.wx, c.wz) > .3) K.KeyC = false; } else if (up) e.mvM = true; c.crouch = !!K.KeyC && !e.mvM;
  },
  ledge(e, dx, dz) { // a place to climb to straight ahead: [x, y, z], or null
    const g = Game, p = e.pos, base = Math.min(e.gy ?? p.y, p.y), low = p.y + (e.ground ? STEP + .05 : .25), x = p.x + dx * .74, z = p.z + dz * .74, i = cellI(x, z), E = 1.5; if (i < 0 || x < E || z < E || x > MW - E || z > MH - E) return null;
    const L = [HT[i]]; if (SPAN && SPAN[i]) for (const s of SPAN[i]) L.push(s[1]); L.sort((a, b) => a - b);
    for (const y of L) { if (y < low || y > base + this.TALL) continue; const mid = (p.y + y) / 2; if (g.blocked(x, z, y, .05, 1.3) || g.blocked(p.x, p.z, y, .05, 1.3) || g.blocked(p.x, p.z, mid, .05, 1.3) || g.blocked(p.x + dx * .37, p.z + dz * .37, y, .05, 1.3) || Math.abs(g.floor(x, z, y) - y) > .05) continue; return [x, y, z]; } return null;
  },
  start(e, c) { // does a move begin now?
    const g = Game, me = e === g.me && !e.bot, n = Math.hypot(c.wx, c.wz), v = e.vel, s = Math.hypot(v.x, v.z), hit = c.crouch && !e.mvC, free = !e.use && !e.planting && g.phase !== 'freeze' && g.phase !== 'over'; if (!free) return;
    if (me && n > .3 && (c.wx * -Math.sin(e.yaw) + c.wz * -Math.cos(e.yaw)) / n > .5 && (e.ground ? c.jump : v.y < 5.5)) { const q = this.ledge(e, c.wx / n, c.wz / n); if (q) { const p = e.pos, h = q[1] - p.y; this.begin(e, 'climb', c.wx / n, c.wz / n, { a: [p.x, p.y, p.z], b: q, T: .24 + .16 * h }); e.scoped = false; if (e.reload && h > 1) e.reload = 0; return; } }
    if (e.bot) { const T = !!e.ai.tgt; if (T && !e.mvT && e.ground && g.t < (e.tacR || 0) && s > 5 && Math.random() < .35) this.slide(e, v.x / s, v.z / s, s); e.mvT = T; return; }
    if (!me || !hit || e.scoped || Ads.on || s < .1) return; const dx = v.x / s, dz = v.z / s;
    if (e.ground) { if (n > .3 && g.t > (e.slN || 0) && (e.tac || s > this.top(e) * .8) && Math.cos(this.rel(e, { dx, dz })) > -.35) this.slide(e, dx, dz, s); }
    else if (s > 3.6) { this.begin(e, 'dive', dx, dz, { v: clamp(s * 1.12, 7.4, 9.2) }); v.y = Math.max(v.y, 2.6); }
  },
  slide(e, dx, dz, s) { const tired = Game.t - (e.slT ?? -9) < 1.7 ? .84 : 1; e.slT = Game.t; this.begin(e, 'slide', dx, dz, { v: clamp(s * 1.28, 7, 10) * tired, T: .8 * tired }); },
  step(e, c, dt, go) {
    const g = Game, m = e.mv, v = e.vel, p = e.pos, me = e === g.me && !e.bot, fr = Math.max(.3, 1 - 7.5 * dt); m.t += dt; if (e.use) this.end(e, c, true);
    if (m.k === 'climb') {
      const k = Math.min(1, m.t / m.T), E = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, y = E(k / .72), f = E((k - .5) / .5), [a, b] = [m.a, m.b]; p.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * y, a[2] + (b[2] - a[2]) * f); v.set(0, 0, 0); e.spd = 0; e.ground = false; e.cr = Math.min(1, e.cr + dt * 7); e.camY *= Math.exp(-dt * 14);
      if (k >= 1) { const s = Math.min(4.6, this.top(e)); p.y = b[1]; e.ground = true; e.gy = p.y; v.set(m.dx * s, 0, m.dz * s); Snd.step(me ? null : p, .16); this.end(e, c, false); } return;
    }
    const jump = c.jump && !m.j; m.j = c.jump; const cut = me && (TOUCH ? !K.KeyC : c.crouch && !e.mvC) || me && m.k === 'slide' && m.t > .18 && !TOUCH && (K.ShiftLeft || K.ShiftRight) && !m.sh; if (m.t <= dt * 1.5) m.sh = true; else if (!K.ShiftLeft && !K.ShiftRight) m.sh = false;
    if (m.k === 'slide') {
      const k = m.t / m.T, n = Math.hypot(c.wx, c.wz); if (n > .3) { const a = Math.atan2(m.dx, m.dz), d = clamp(angDiff(Math.atan2(c.wx, c.wz), a), -dt * 1.3, dt * 1.3); m.dx = Math.sin(a + d); m.dz = Math.cos(a + d); }
      if (jump && e.ground && m.t > .08) { const s = Math.min(8.6, Math.hypot(v.x, v.z)); v.x = m.dx * s; v.z = m.dz * s; this.end(e, c, true); c.crouch = false; c.wx = m.dx; c.wz = m.dz; return go(e, c, dt); }
      if (k >= 1 || cut && m.t > .12) { this.end(e, c, !!cut); return go(e, c, dt); }
      const s = m.v * (1 - .58 * Math.pow(k, 1.6)); if (e.ground) { v.x = m.dx * s / fr; v.z = m.dz * s / fr; } const x = p.x, z = p.z; e.stp = 0; go(e, { ...c, wx: 0, wz: 0, jump: false, crouch: true, walk: false }, dt); if (Math.hypot(p.x - x, p.z - z) < s * dt * .3 && m.t > .05) { this.end(e, c, false); return; }
      if (e.ground && (m.d = (m.d || 0) - dt) < 0) { m.d = .07; g.sprite(g.smT, p.x + rand(-.15, .15), p.y + .08, p.z + rand(-.15, .15), .16, .4, { grow: 1.5, a: .28 }); } return;
    }
    if (m.k === 'dive') {
      let s = m.v; if (m.l !== undefined) { m.l += dt; s = m.v * .8 * Math.max(0, 1 - m.l / .38); } v.x = m.dx * s / (e.ground ? fr : 1); v.z = m.dz * s / (e.ground ? fr : 1); e.stp = 0; go(e, { ...c, wx: 0, wz: 0, jump: false, crouch: true, walk: false }, dt);
      if (e.ground && m.l === undefined) { m.l = 0; Snd.noise(me ? null : p, .16, me ? .22 : .35, 240, 1, 'lowpass'); for (let i = 0; i < 4; i++) g.sprite(g.smT, p.x + rand(-.4, .4), p.y + .08, p.z + rand(-.4, .4), .2, .5, { grow: 1.6, a: .3 }); if (me) this.dv = -2.4; }
      if (m.l > .46 || m.t > 4) this.end(e, c, false);
    }
  },
  move(go, e, c, dt) {
    if (!this.live || !e.alive) { if (e.mv) this.clear(e); return go(e, c, dt); } const was = e.ground, vy = e.vel.y; if (!c.crouch) e.mvM = false; const held = c.crouch; if (e.mvM) c.crouch = false;
    if (!e.mv) this.start(e, c); if (e.mv) this.step(e, c, dt, go); else { if (!c.crouch && e.cr > .5 && Game.blocked(e.pos.x, e.pos.z, e.pos.y, STEP, 1.8)) c.crouch = true; go(e, c, dt); } // no room to stand up under something low
    e.mvC = held; if (e.ground) { e.gy = e.pos.y; if (!was && vy < -4 && e === Game.me) this.dv += Math.max(-2.2, vy * .16); } e.low = clamp((e.low || 0) + (this.is(e, 'dive') ? dt * 6 : -dt * 4.5), 0, 1);
  },
  lay(e) { // where shots can hit somebody who lies flat; the head is the end that points where they went
    const m = e.mv || e.mvL; return e.low > .5 && m && m.dx !== undefined ? { yaw: Math.atan2(-m.dx, -m.dz), L: [['head', .15, .1, .46, .17, -.3], ['body', .28, 0, .46, .36, .2], ['leg', .22, 0, .36, .42, .95]] } : null;
  },
  /* ----- looks ----- */
  pose(a) { // inside the normal pose, so clothes and hair follow
    const m = a.mv, P = a.parts, J = a.joints, b = m.b, q = this.q ||= new THREE.Quaternion(), Y = this.y ||= new THREE.Quaternion(), e = this.e ||= new THREE.Euler(), L = (leg, shin, foot, th, kn, ft, side) => { leg.quaternion.slerp(Y.setFromAxisAngle(_v2.set(0, 1, 0), clamp(m.rel, -1.5, 1.5)).multiply(q.setFromEuler(e.set(th, 0, side))), b); shin.rotation.x = lerp(shin.rotation.x, -kn, b); foot.rotation.x = lerp(foot.rotation.x, ft, b); };
    if (m.k === 'slide') { const h = lerp(P.legR.position.y, .31, b); P.legR.position.y = P.legL.position.y = a.upper.position.y = h; L(P.legR, J.shinR, J.footR, 1.34, .12, -.1, .06); L(P.legL, J.shinL, J.footL, 1.86, 2.05, .15, -.16); a.upper.rotation.x = lerp(a.upper.rotation.x, .3, b); }
    else if (m.k === 'dive') { L(P.legR, J.shinR, J.footR, -.05, .3, -.9, .08); L(P.legL, J.shinL, J.footL, .05, .12, -.9, -.08); a.upper.rotation.x = lerp(a.upper.rotation.x, 0, b); }
    else if (m.k === 'climb') { const s = Math.sin(Math.min(1, m.p) * Math.PI); m.rel = 0; L(P.legR, J.shinR, J.footR, .5 + s * 1.1, .9 + s * 1.1, 0, .05); L(P.legL, J.shinL, J.footL, .1, .4, -.4, -.05); a.upper.rotation.x = lerp(a.upper.rotation.x, -.3 * s, b); P.armL.quaternion.slerp(q.setFromEuler(e.set(2.5 - 1.9 * m.p, 0, -.1)), b); J.foreL.quaternion.slerp(q.setFromEuler(e.set(.35 + s * .5, 0, 0)), b); J.palmL.quaternion.slerp(q.setFromEuler(e.set(-.9, 0, 0)), b); }
  },
  looks(go, dt) {
    const g = Game, back = []; for (const e of g.ents) {
      const a = e.av; if (!a) continue; const m = e.alive ? e.mv : null, S = a.mv; if (m) e.mvL = m; if (!m && !S) continue; if (!e.alive) { a.mv = null; a.body.position.set(0, 0, 0); a.body.rotation.set(0, 0, 0); continue; }
      const s = a.mv ||= { b: 0 }; if (m) { if (s.k !== m.k) { s.k = m.k; if (m.k !== 'dive' && s.b > .5) s.b = .4; } s.rel = this.rel(e, m); s.p = m.T ? m.t / m.T : 0; } s.b = clamp(s.b + (m ? dt / .14 : -dt / .2), 0, 1); if (!m && !s.b) { a.mv = null; a.body.position.set(0, 0, 0); a.body.rotation.set(0, 0, 0); continue; }
      back.push([e, e.pitch, s]); if (s.k === 'dive') e.pitch = clamp(e.pitch + 1.42 * s.b * Math.cos(s.rel), -1.4, 1.4); else if (s.k === 'slide') e.pitch -= .3 * s.b;
    }
    go(dt); for (const [e, p, s] of back) {
      e.pitch = p; const a = e.av, B = a.body, fp = e === g.me && !g.third; if (s.k !== 'dive') { B.rotation.x = 0; B.position.set(0, 0, 0); if (fp && s.k === 'climb' && s.b > .05) a.root.visible = false; if (fp && s.k === 'slide') { a.root.position.x -= Math.sin(e.yaw) * .42 * s.b; a.root.position.z -= Math.cos(e.yaw) * .42 * s.b; } continue; } /* your own legs, out in front */ const k = s.b * s.b * (3 - 2 * s.b), x = -Math.sin(s.rel), z = -Math.cos(s.rel); // tipped over, head first
      B.quaternion.setFromAxisAngle(_v2.set(z, 0, -x), k * 1.47); B.position.set(-x * 1.2 * k, .2 * k, -z * 1.2 * k); if (fp && k > .05) a.root.visible = false;
    }
  },
  camera(dt) {
    const g = Game, m = g.me; if (!m) return; for (let n = Math.ceil(dt / .02), h = dt / n, i = 0; i < n; i++) { this.dv += (-this.dip * 190 - this.dv * 19) * h; this.dip = clamp(this.dip + this.dv * h, -.22, .1); } const s = m.alive && this.live ? m.mv : null, r = s && s.k === 'slide' ? .045 : 0, k = this.ck = lerp(this.ck || 0, r ? 1 : 0, Math.min(1, dt * 10)), h = this.ch = lerp(this.ch || 0, this.is(m, 'climb') && m.alive ? 1 : 0, Math.min(1, dt * 14)); if (!m.alive || !this.live) { this.dip = this.dv = 0; return; }
    const c = g.cam, V = g.vm; c.position.y += this.dip * .6; c.rotation.z += k * .045; c.rotation.x -= Math.sin(h * Math.PI) * .03; if (s && s.k === 'slide' && !m.scoped && !Ads.on) g.fovTo(Opt.fov * .82 * 1.08, dt * 2);
    V.rotation.z += k * .22 * (1 - Ads.e); V.position.y += this.dip * .25 - h * .22 - (m.low || 0) * .01; V.position.x -= k * .03 * (1 - Ads.e); V.rotation.x += h * .5; V.rotation.z += h * .35;
  },
  ic: '<circle cx="8.500" cy="6.500" r="2.400"/><path d="M5.500 9.500 9 9.800l3.600 3.700 3.400-.9.6 1.900-4.600 1.400-2-1.500.3 2.600 5.700 1.400 5.500-.6.3 2.200-6.200 1-8-1.400-3.400-3.200zM1 9h3v1.500H1zM0 12.500h3V14H0zM1 21h21v1.500H1z"/>',
};
{
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; }, M8 = Math.PI / 4;
  w(Game, 'move', (go, e, c, dt) => Moves.move(go, e, c, dt));
  w(Game, 'eye', (go, e) => { const v = go(e); v.y -= (e.low || 0) * .56; return v; });
  w(Game, 'spawnEnt', (go, e, ...a) => { go(e, ...a); Moves.clear(e); });
  w(Game, 'kill', (go, e, ...a) => { go(e, ...a); if (!e.alive) e.mv = null; });
  w(Game, 'fire', (go, e, ...a) => { if (!e.bot && Moves.is(e, 'climb')) return; return go(e, ...a); }); // both hands are busy
  w(Game, 'animate', (go, dt) => Moves.looks(go, dt));
  w(Game, 'camera', (go, dt) => { go(dt); if (Game.state === 'play') Moves.camera(dt); });
  /* online: what someone is doing and which way travels as one more number; older copies of the page ignore it */
  w(Net, 'enc', (go, e) => { const L = go(e), m = e.mv; L.push(m ? Moves.KINDS.indexOf(m.k) * 8 + (Math.round(Moves.rel(e, m) / M8) + 8) % 8 : 0); return L; });
  w(Net, 'sample', (go, m) => { const s = go(m); if (s) s.mv = Net.num(m[13], 0, 31) | 0; return s; });
  w(Net, 'glide', (go, e, dt) => {
    go(e, dt); const s = e.m; if (!s) return; const k = Moves.live && e.alive ? Moves.KINDS[s.mv >> 3] : ''; if (!k) e.mv = null; else { const y = e.yaw + (s.mv & 7) * M8, dx = -Math.sin(y), dz = -Math.cos(y); if (!Moves.is(e, k)) Moves.begin(e, k, dx, dz, { T: k === 'climb' ? .5 : .8 }); else { e.mv.t += dt; e.mv.dx = dx; e.mv.dz = dz; } } e.low = clamp((e.low || 0) + (k === 'dive' ? dt * 6 : -dt * 4.5), 0, 1); });
  w(Pad, 'tick', (go, m) => {
    go(m); if (!TOUCH) return; const on = Moves.live && m.alive, s = on && !m.mv && (m.ground ? (m.tac || m.spd > Moves.top(m) * .8) && !K.KeyC : m.spd > 3.6); Pad.put('mvs', s, v => { $('t-crouch').innerHTML = v ? `<svg viewBox="0 0 24 24" aria-hidden="true">${Moves.ic}</svg>` : Pad.svg('duck'); $('t-crouch').setAttribute('aria-label', v ? 'Slide' : 'Crouch'); });
    Pad.put('mvl', !!(on && !m.mv && Moves.ledge(m, -Math.sin(m.yaw), -Math.cos(m.yaw))), v => $('t-jump').classList.toggle('on', v)); }); // lights up at something you can climb
  w(Game, 'start', (go, ...a) => { const r = go(...a); if (Moves.live && !Moves.told) { Moves.told = true; setTimeout(() => { if (Moves.live) UI.toast(TOUCH ? 'Crouch while running to slide. Jump at a ledge to climb' : 'C while running to slide, C in the air to dive, Space at a ledge to climb'); }, 7000); } return r; });
}
