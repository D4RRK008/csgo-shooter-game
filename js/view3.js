/* First or third person, switched at any time in a match: V on a keyboard, the camera button on phones, or in the settings. The choice is kept.
   In third person the camera stands over your right shoulder. Aiming brings it back to your eye, so sights and scopes work as always, and letting go steps back again.
   Shots go where the crosshair points, although the camera stands beside you: they leave from your eye as usual, turned towards what is under the crosshair. */
if (!['first', 'third'].includes(Opt.view)) Opt.view = 'first';
const View3 = {
  k: 0, FAR: 2.5, SIDE: .52, UP: .16, near: false, // k: 0 at your eye, 1 over your shoulder
  get on() { return Opt.view === 'third'; },
  flip() { const m = Game.me; if (Game.state !== 'play') return; Opt.view = this.on ? 'first' : 'third'; store.set('opt', Opt); Snd.click(1300, .08); UI.toast(this.on ? 'Third person' : 'First person'); if (m && m.alive && this.on && !m.emo) Inspect.stop(); },
  step(dt) { // before bodies are posed
    const m = Game.me; if (!m) return; if (!m.alive) { this.k = this.on ? 1 : 0; Game.third = false; return; } const eye = Ads.on || m.scoped, to = this.on && !eye ? 1 : 0;
    this.k = clamp(this.k + clamp(to - this.k, -dt / .15, dt / .2), 0, 1); if (!m.emo || m.emo.out) Game.third = this.k > .3; else Emotes.was = this.on; // an emote has its own camera
  },
  spot(m, y, p, k = 1) { // where the camera stands; walls push it in
    const g = Game, e = g.eye(m), d = g.dir(y, p), c = Math.cos(y), s = Math.sin(y), n = Math.hypot(this.SIDE, this.UP), u = [c * this.SIDE / n, this.UP / n, -s * this.SIDE / n], a = Math.min(n, Math.max(0, rayWorld(e.x, e.y, e.z, u[0], u[1], u[2], n + .2) - .2)) * k, o = new THREE.Vector3(e.x + u[0] * a, e.y + u[1] * a, e.z + u[2] * a);
    let b = this.FAR; for (const [i, j] of [[0, 0], [.16, .1], [-.16, .1], [.16, -.1], [-.16, -.1]]) b = Math.min(b, rayWorld(o.x + c * i, o.y + j, o.z - s * i, -d.x, -d.y, -d.z, this.FAR + .2) - .2); o.addScaledVector(d, -Math.max(.05, b) * k); if (k > .5) for (const [q, i] of [['x', 1], ['x', -1], ['z', 1], ['z', -1], ['y', 1], ['y', -1]]) { const r = rayWorld(o.x, o.y, o.z, q === 'x' ? i : 0, q === 'y' ? i : 0, q === 'z' ? i : 0, .14); if (r < .14) o[q] -= i * (.14 - r); } return o;
  },
  aim(e) { // [yaw, pitch] from your eye to what is under the crosshair
    const g = Game, y = e.yaw + e.py, p = e.pitch + e.pp, d = g.dir(y, p), c = this.spot(e, y, p, this.ease), o = g.eye(e), skip = Math.max(0, o.clone().sub(c).dot(d)) + .35, from = c.addScaledVector(d, skip), h = g.trace(from, d, 120, e), q = from.addScaledVector(d, Math.max(h.t, 1.2)).sub(o); return [Math.atan2(-q.x, -q.z), Math.asin(clamp(q.y / q.length(), -1, 1))];
  },
  get ease() { return this.k * this.k * (3 - 2 * this.k); },
  turned(e, f, flat) { // do something as if you looked straight at it
    if (e !== Game.me || e.bot || !Game.third || e.emo || Game.state !== 'play') return f(); const y = e.yaw, p = e.pitch, [Y, P] = this.aim(e); e.yaw = y + angDiff(Y - e.py, y); if (!flat) e.pitch = clamp(P - e.pp, -1.55, 1.55); try { return f(); } finally { e.yaw = y; e.pitch = p; }
  },
  camera(dt) {
    const g = Game, m = g.me; if (!m || !m.alive || m.emo || this.k <= 0) return; const p = this.spot(m, g.sy, g.sp, this.ease); g.cam.position.copy(p); g.cam.rotation.z *= 1 - this.ease * .6;
    m.av.root.visible = !(g.third && p.distanceTo(g.eye(m)) < .62); // backed against a wall: not the inside of your own head
  },
};
{
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  $('t-chat').insertAdjacentHTML('beforebegin', '<button id="t-view" class="sq" aria-label="Third person view" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="6" r="3.200"/><path d="M2.500 21v-6.500A4 4 0 0 1 6.500 10.500h3a4 4 0 0 1 4 4V21h-3v-5h-.8v5H6.300v-5h-.8v5zM15 4h4.500v2h3v6.500H14.500V6H15zm3.500 3a2.100 2.100 0 1 0 0 4.200 2.100 2.100 0 0 0 0-4.200z" fill-rule="evenodd"/></svg></button>');
  $('t-view').onclick = () => View3.flip(); HudEdit.ITEMS['t-view'] = ['First or third person', 1]; Taps.now += ',#t-view';
  w(Pad, 'tick', (go, m) => { go(m); if (TOUCH) { Pad.put('v3', View3.on, v => { $('t-view').classList.toggle('on', v); $('t-view').setAttribute('aria-pressed', v); }); Pad.put('v3s', !!(m && m.alive), v => { $('t-view').hidden = !v; }); } });
  w(Ads, 'can', (go, e) => { if (!Game.third || !e || e.emo || !View3.on && View3.k <= 0) return go(e); Game.third = false; try { return go(e); } finally { Game.third = true; } }); // aiming goes back to the eye
  w(Game, 'animate', (go, dt) => { View3.step(dt); go(dt); });
  w(Game, 'camera', (go, dt) => { go(dt); if (Game.state === 'play') View3.camera(dt); });
  w(Game, 'fire', (go, e, ...a) => View3.turned(e, () => go(e, ...a), Nades.is(e.cur)));
  w(Game, 'throwNade', (go, e, ...a) => View3.turned(e, () => go(e, ...a), true));
  w(Game, 'start', (go, ...a) => { View3.k = View3.on ? 1 : 0; return go(...a); });
}
