/* Tactical sprint, in the Arcade modes only: a short, faster burst that empties a bar and fills up again. Bomb defusal keeps its normal pace,
   where Shift walks quietly. Keyboard: hold Shift while moving, in any direction but backwards. Phones: push the stick up past its ring, or tap the sprint button. Bots use it on open ground. */
const Sprint = {
  FAST: 1.45, TAC: 4, REST: 7, tap: false, lift: false, spent: false, shot: 0, k: 0, told: false, // times as fast; seconds a full bar lasts; seconds to fill it again
  get live() { return Game.state === 'play' && Game.mode === 'tdm'; },
  reset(e) { e.stam = 1; e.tac = 0; e.tacR = 0; if (e === Game.me) { this.tap = this.spent = false; this.shot = 0; } },
  pull(x, y) { // how far the thumb is from the middle of the stick, 1 being the edge; it lets go a little lower than it starts, so it never flickers
    const was = this.lift; this.lift = -y > (was ? 1.2 : 1.5) && Math.abs(x) < -y; if (!this.lift) this.spent = false; else if (!was && this.live && Game.me.alive) { K.KeyC = false; Pad.ln = 0; }
  },
  stop(e) { e.tac = 0; if (e === Game.me) this.tap = false; },
  step(e, c, dt) {
    const g = Game, me = e === g.me && !e.bot, n = Math.hypot(c.wx, c.wz), fwd = n > .3 && (c.wx * -Math.sin(e.yaw) + c.wz * -Math.cos(e.yaw)) / n > -.3; let want; e.stam ??= 1;
    if (me) { if (e.stam > .98) this.spent = false; want = this.tap || this.lift && !this.spent || !TOUCH && (K.ShiftLeft || K.ShiftRight); if (!TOUCH) c.walk = false; } else want = !!e.bot && !e.ai.tgt && !e.ai.nade && !e.ai.wantUse && e.ai.path.length - e.ai.pi > (e.tac ? 4 : 12) && (e.tac || e.stam > .9);
    const can = want && fwd && !c.crouch && e.cr < .3 && !e.use && !e.reload && !e.scoped && Math.abs(e.lean || 0) < .3 && !(me && (Ads.on || M.l && !e.tac || this.shot)) && g.phase !== 'over' && g.t - (e.lastS || -9) > .25 && e.stam > 0 && (e.tac || e.stam > .18);
    if (can) { if (!e.tac && me) { Inspect.stop(); Snd.noise(null, .12, .2, 700, 1, 'bandpass'); } e.tac = 1; e.stam = Math.max(0, e.stam - dt / this.TAC); e.tacR = g.t + 1; c.walk = false; }
    else { if (e.tac) this.stop(e); if (g.t > (e.tacR || 0)) e.stam = Math.min(1, e.stam + dt / this.REST); if (me && e.stam <= .18) { this.tap = false; this.spent = true; } }
  },
  press() { const m = Game.me; if (!this.live || !m.alive) return; if (this.tap) return this.stop(m); if ((m.stam ?? 1) <= .18) return; this.tap = true; K.KeyC = false; Pad.ln = 0; Ads.tog = false; },
  hud() {
    const m = Game.me, on = this.live && m.alive, k = Math.round((m.stam ?? 1) * 50) / 50, go = !!m.tac || this.tap;
    if (TOUCH) return Pad.put('spr', on + '|' + go + '|' + k, () => { const s = $('t-sprint'); s.hidden = !on; s.classList.toggle('on', go); s.setAttribute('aria-pressed', go); s.style.setProperty('--k', k * 100 + '%'); $('stick').classList.toggle('up', on); $('stick').classList.toggle('run', on && !!m.tac); });
    this.bar.style.opacity = on && (m.tac || k < .98) ? 1 : 0; this.bar.firstElementChild.style.width = k * 100 + '%';
  },
};
{
  $('t-leanr').insertAdjacentHTML('afterend', '<button id="t-sprint" aria-label="Tactical sprint" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="15" cy="4" r="2.200"/><path d="M9 7.500l4.500-1.300 2.500 1 1.700 3 2.800.8-.5 1.900-3.700-1-1-1.500-1.200 3.200 2.700 2.600 1 5.300-2.200.4-.9-4.500-3.300-2.700-1.200 2.900-4.700 2.300-1-1.900 3.900-2 2.600-7.300-1.500.5-1.200 2.700-1.900-.7zM1 8h4v1.500H1zM0 12h4v1.500H0zM1 16h3v1.500H1z"/></svg></button>');
  $('stick').insertAdjacentHTML('beforeend', '<b aria-hidden="true">' + $('t-sprint').innerHTML + '</b>');
  $('t-sprint').onclick = () => Sprint.press(); HudEdit.ITEMS['t-sprint'] = ['Tactical sprint', 1]; Taps.now += ',#t-sprint'; Sprint.bar = document.createElement('div'); Sprint.bar.id = 'tacbar'; Sprint.bar.setAttribute('aria-hidden', 'true'); Sprint.bar.innerHTML = '<i></i>'; $('hud').append(Sprint.bar);
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  w(Game, 'move', (go, e, c, dt) => { if (Sprint.live) Sprint.step(e, c, dt); go(e, c, dt); });
  w(Game, 'spawnEnt', (go, e, ...a) => { go(e, ...a); Sprint.reset(e); });
  w(Game, 'fire', (go, e, ...a) => { /* the weapon has to come up first; a quick press is kept and goes off once it has */
    if (e.tac && Sprint.live) { Sprint.stop(e); e.next = Math.max(e.next, Game.t + .2); if (e === Game.me && !e.bot && a[0] && !a[1]) Sprint.shot = e.next; return; } return go(e, ...a); });
  w(UI, 'control', (go, e, dt) => { const now = Sprint.shot && Game.t >= Sprint.shot; if (now && !UI.screen) M.lp = true; go(e, dt); if (now) Sprint.shot = 0; }); /* cleared last, so holding Shift can't start the next sprint before the shot */
  w(Game, 'start', (go, ...a) => { const r = go(...a); if (Sprint.live && !Sprint.told) { Sprint.told = true; UI.toast(TOUCH ? 'Push the stick all the way up to sprint' : 'Hold Shift to sprint'); } return r; });
  w(Game, 'animate', (go, dt) => { go(dt); if (Sprint.live) for (const e of Game.ents) if (e.alive && e.av) { e.slope = lerp(e.slope || 0, (e.tac || e.ground && e.spd > 5.9 * G[e.cur].spd * 1.15) && (e !== Game.me || Game.third) ? .2 : 0, Math.min(1, dt * 9)); e.av.body.rotation.x = -e.slope; } }); // everyone who sprints leans into it
  w(Game, 'camera', (go, dt) => { // the weapon tips up and swings while you sprint, and the view widens a little
    go(dt); const g = Game, m = g.me, k = Sprint.k = lerp(Sprint.k, Sprint.live && m.alive && m.tac ? 1 : 0, Math.min(1, dt * 9)); if (k < .01 || !m.alive) return; const p = g.vmP || 0, v = g.vm;
    v.rotation.x += k * .75; v.rotation.z += k * .18 + Math.sin(p) * .03 * k; v.position.x += (Math.cos(p) * .012 - .03) * k; v.position.y += (Math.abs(Math.sin(p)) * .018 - .03) * k; if (m.tac) g.fovTo(Opt.fov * .82 * 1.1, dt * 2); });
  w(UI, 'hud', (go, dt) => { go(dt); Sprint.hud(); });
}
