/* Phone controls: thumbstick and a second fire button on the left, a fan of round buttons on the right,
   weapon cards at the bottom centre. All icons are drawn here. */
const Pad = {
  on: TOUCH, ln: 0, sig: {}, portrait: matchMedia('(orientation:portrait) and (max-width:760px)'),
  ic: {
    spray: '<path d="M9 9h8v12H9zM10 5h6v3h-6zM11 2h4v2h-4zM4 3h2v2H4zM7 3h2v2H7zM4 6h2v2H4zM1 1h2v2H1zM1 4h2v2H1zM1 7h2v2H1z"/>',
    bullet: '<path d="M9 21h6v-9H9zM9 10.500c0-4 1.300-6.500 3-8 1.700 1.500 3 4 3 8zM8 22h8v1.500H8z"/>',
    scope: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2a7 7 0 1 1 0 14 7 7 0 0 1 0-14z"/><path d="M11 1h2v8h-2zM11 15h2v8h-2zM1 11h8v2H1zM15 11h8v2h-8z"/>',
    jump: '<circle cx="12" cy="6.500" r="2.200"/><path d="M4.500 4 6.300 3l3 5.500h5.400l3-5.500 1.800 1-3.500 7v4l1.500 5-2 .6-2.300-5.100h-.4L9.500 20.600l-2-.6L9 15v-4zM8 22h8v1.500H8z"/>',
    duck: '<circle cx="9" cy="8.500" r="2.300"/><path d="M6.500 11.500h4l4 2.500h3.500v2h-4.200L11 14.700v2l4.500.3V22h-2.200v-3L7 18.800 5.500 22H3l2.300-5z"/><path d="M17 2h3v4.500h2.500l-4 4-4-4H17z"/>',
    leanl: '<circle cx="10" cy="4.600" r="2.900"/><path d="M7.800 9.200 13.400 7.900 18.200 21.300 14.800 22.500 12.300 16 11.800 22.500H8.300L9 15zM7 14H4.800v-2.600L.8 15.600l4 4.200v-2.600H7z"/>',
    eye: '<path fill-rule="evenodd" d="M12 5C6.500 5 2.800 9 1.500 12c1.300 3 5 7 10.500 7s9.200-4 10.500-7C21.200 9 17.500 5 12 5zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"/>',
    reload: '<path d="M12 4a8 8 0 0 1 7.500 5.200l2.300-.8L20.500 14l-5-2.800 2.100-.8A6 6 0 0 0 6.500 9.800L4.700 9A8 8 0 0 1 12 4zM3.500 10l5 2.800-2.100.8a6 6 0 0 0 11.100.6l1.800.8A8 8 0 0 1 4.500 14.800l-2.300.8z"/>',
    knife: '<path d="M21 2c-5 1-10 5-13 9.500l3.500 3.500C16 12 20 7 21 2zM7 12.500l4 4-1.400 1.400-1.300-1.300L4 21l-1.500-1.500L7 15.300 5.600 14z"/>',
    gear: '<path d="M10 2h4l.6 2.700 2 .9L19 4.200 21.800 7l-1.500 2.400.8 2 2.900.6v0l-2.900 1.400-.8 2L21.800 17 19 19.800l-2.400-1.400-2 .9L14 22h-4l-.6-2.700-2-.9L5 19.800 2.200 17l1.500-2.400-.8-2L1 12l1.900-.6.8-2L2.200 7 5 4.200l2.400 1.400 2-.9zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z" fill-rule="evenodd"/>',
    list: '<path d="M3 5h4v3H3zM9 5h12v3H9zM3 10.500h4v3H3zM9 10.500h12v3H9zM3 16h4v3H3zM9 16h12v3H9z"/>',
    talk: '<path d="M3 4h18v12h-9l-5 5v-5H3zM7 8.500v2h10v-2z" fill-rule="evenodd"/>',
    cart: '<path d="M1 3h4l1 3h16l-2.500 9H8L4 5H1zM9 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm9 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
  },
  svg(k) { return `<svg viewBox="0 0 24 24" aria-hidden="true">${this.ic[k]}</svg>`; },
  shape(id) { // side view of a weapon as a flat icon
    if (this.sig['i' + id]) return this.sig['i' + id]; const L = MODELS[id].map(partSide); let a = 9, b = -9, c = 9, d = -9; for (const q of L) for (const [z, y] of q) { a = Math.min(a, z); b = Math.max(b, z); c = Math.min(c, y); d = Math.max(d, y); }
    return this.sig['i' + id] = `<svg viewBox="0 0 ${((b - a) * 200).toFixed(1)} ${((d - c) * 200).toFixed(1)}" aria-hidden="true">${L.map(q => `<path d="M${q.map(([z, y]) => `${((z - a) * 200).toFixed(1)} ${((d - y) * 200).toFixed(1)}`).join('L')}z"/>`).join('')}</svg>`;
  },
  init() {
    const put = (id, k) => { $(id).innerHTML = this.svg(k); }; put('t-fire', 'bullet'); put('t-fire2', 'bullet'); put('t-scope', 'scope'); put('t-jump', 'jump'); put('t-crouch', 'duck'); put('t-leanl', 'leanl'); put('t-leanr', 'leanl'); for (const [id, d] of [['t-leanl', -1], ['t-leanr', 1]]) $(id).onclick = () => this.ln = this.ln === d ? 0 : d; put('t-reload', 'reload'); put('t-knife', 'knife'); put('t-spray', 'spray'); $('t-spray').onclick = () => Sprays.use(); put('t-pause', 'gear'); put('t-board', 'list'); $('t-chat').insertAdjacentHTML('afterbegin', this.svg('talk')); $('t-buy').innerHTML = this.svg('cart') + 'Buy';
    let f2 = null; $('t-fire2').addEventListener('pointerdown', e => { e.stopPropagation(); f2 = e.pointerId; M.l = M.lp = true; }); const off = e => { if (e.pointerId === f2) { f2 = null; if (UI.fid == null) M.l = false; } }; addEventListener('pointerup', off); addEventListener('pointercancel', off);
    $('t-knife').onclick = () => { const m = Game.me; if (m.alive) m.cur === 'shiv' ? Game.select(m, m.w[1] ? m.w[1].id : m.w[2] ? m.w[2].id : 'shiv') : Game.slot(m, 3); };
    $('t-nade').onclick = () => Game.me.alive && Game.slot(Game.me, 4); $('t-board').onclick = () => UI.board($('board').hidden); $('board').addEventListener('pointerdown', () => TOUCH && UI.board(false));
    $('cards').onclick = e => { const b = e.target.closest('[data-w]'); if (b && Game.me.alive) Game.slot(Game.me, +b.dataset.w); };
    $('t-use').addEventListener('pointerdown', () => { if (!Game.me.alive) Game.fast = true; }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $('t-use').addEventListener(k, () => Game.fast = false);
    $('upright').onclick = () => { this.ok = true; this.turn(); }; const t = () => this.turn(); this.portrait.addEventListener('change', t); addEventListener('resize', t); this.turn();
  },
  turn() { $('turn').hidden = !(TOUCH && this.portrait.matches && !this.ok && UI.screen !== 'gate'); if (Game.state === 'play' && !$('turn').hidden && !Game.paused) UI.pause(true); },
  wide() { // full screen and sideways, on phones that let a page ask for it
    if (!TOUCH) return; const el = document.documentElement, lock = () => { try { const o = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (o && o.catch) o.catch(() => {}); } catch (e) { /* not allowed here */ } };
    try { const p = !document.fullscreenElement && el.requestFullscreen && el.requestFullscreen({ navigationUI: 'hide' }); p && p.then ? p.then(lock, () => {}) : lock(); } catch (e) { /* not allowed here */ }
  },
  put(k, v, f) { if (this.sig[k] !== v) { this.sig[k] = v; f(v); } },
  tick(m) {
    if (!TOUCH) return; const g = G[m.cur], u = Game.useable(m), dr = m.alive && Game.nearDrop(m), show = (id, v) => this.put('v' + id, !!v, x => { $(id).hidden = !x; });
    const act = Game.mode === 'range' ? Range.label() : !m.alive ? (Game.mode !== 'tdm' && !Net.on && m.dead > 2.2 ? 'Hold to speed up' : '') : u === 'plant' ? 'Hold to plant' : u === 'defuse' ? 'Hold to defuse' : dr ? `Take ${G[dr.gun.id].n}` : ''; this.put('act', act, v => { $('t-use').hidden = !v; $('t-use').textContent = v; if (!v) { K.KeyF = false; Game.fast = false; } });
    show('t-buy', Game.canBuy(m) || Kits.on); show('t-spray', m.alive && Packs.eq.spray); show('t-scope', m.alive && m.held !== 'bomb'); show('t-reload', m.alive && !g.nade && m.held !== 'bomb'); this.put('rl', Inspect.can(m), v => { $('t-reload').innerHTML = this.svg(v ? 'eye' : 'reload'); $('t-reload').setAttribute('aria-label', v ? 'Inspect weapon' : 'Reload'); }); if (!m.alive || m.use) this.ln = 0; this.put('ln', this.ln, v => { $('t-leanl').classList.toggle('on', v < 0); $('t-leanr').classList.toggle('on', v > 0); $('t-leanl').setAttribute('aria-pressed', v < 0); $('t-leanr').setAttribute('aria-pressed', v > 0); }); for (const k of ['t-leanl', 't-leanr', 't-jump', 't-crouch', 't-fire2', 't-knife']) show(k, m.alive);
    this.put('duck', !!K.KeyC, v => $('t-crouch').classList.toggle('on', v)); this.put('ads', !!m.scoped || Ads.on, v => $('t-scope').classList.toggle('on', v)); this.put('kn', m.cur === 'shiv', v => $('t-knife').classList.toggle('on', v));
    const L = ['frag', 'flash', 'smoke'].filter(k => m.w[4][k]), n = L.includes(m.cur) ? m.cur : L[0], ns = m.alive && n ? n + m.w[4][n] + L.length + (m.cur === n) : ''; this.put('nade', ns, v => { $('t-nade').hidden = !v; if (v) { $('t-nade').innerHTML = this.shape(n) + `<b>${m.w[4][n]}</b>`; $('t-nade').classList.toggle('on', m.cur === n); $('t-nade').setAttribute('aria-label', G[n].n); } });
    const cards = [1, 2].map(s => m.w[s]).map((w, i) => w ? [i + 1, w.id, w.mag, w.res, m.cur === w.id, m.cur === w.id && !!m.reload].join() : '').join('|') + (Game.bomb && Game.bomb.carrier === m ? 'B' : '');
    this.put('cards', cards, () => { $('cards').innerHTML = [1, 2].map(s => { const w = m.w[s]; if (!w) return ''; const on = m.cur === w.id; return `<button data-w="${s}" class="${on ? 'on' : ''} ${on && w.mag <= G[w.id].mag * .25 ? 'low' : ''}" aria-label="${G[w.id].n}">${this.shape(w.id)}<span>${on && m.reload ? 'Reloading' : `<b>${w.mag}</b> / ${w.res}`}</span></button>`; }).join('') + (cards.endsWith('B') ? '<em>You have the bomb</em>' : ''); });
  },
};
/* Buttons that answer every finger. Phones only turn a touch into a click when it is the only one on the screen, so with a thumb on
   the stick a second finger could not press anything that waits for a click. Here each finger is followed by itself. */
const Taps = {
  now: '#t-scope,#t-crouch,#t-leanl,#t-leanr,#t-reload,#t-knife,#t-nade,#t-spray,#cards button', // these act the moment they are touched; the rest when the finger lifts
  held: '#t-fire,#t-fire2,#t-jump,#t-use', // already follow the finger themselves
  f: new Map(), ghosts: [],
  press(el) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(checkbox|radio|button|submit)$/.test(el.type)) el.focus(); else el.click(); },
  init() {
    const cap = { capture: true };
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return; if (e.isPrimary) this.f.clear(); /* the first finger: nothing else can still be down */ const t = { x: e.clientX, y: e.clientY, el: null, done: false, many: this.f.size > 0 }; for (const o of this.f.values()) o.many = true; this.f.set(e.pointerId, t); if (HudEdit.on || Game.state !== 'play') return;
      const el = e.target.closest && e.target.closest('button,a[href],label,input,select,textarea,[role=button]'); if (!el || el.disabled || el.matches(this.held)) return; t.el = el; if (el.matches(this.now)) { t.done = true; this.press(el); }
    }, cap);
    addEventListener('pointercancel', e => this.f.delete(e.pointerId), cap);
    addEventListener('pointerup', e => {
      const t = this.f.get(e.pointerId); if (!t) return; this.f.delete(e.pointerId); if (!t.el || HudEdit.on) return; const go = !t.done && t.many && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 24 && t.el.isConnected && !t.el.disabled;
      if (t.done || go) this.ghosts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (go) this.press(t.el);
    }, cap);
    addEventListener('click', e => { // the phone may still send its own click for the same touch: that one is dropped
      if (!e.isTrusted || !e.detail) return; const n = e.timeStamp; /* when it was touched, not when a busy phone got round to it */ this.ghosts = this.ghosts.filter(g => n - g.t < 450); const i = this.ghosts.findIndex(g => Math.hypot(g.x - e.clientX, g.y - e.clientY) < 30); if (i < 0) return; this.ghosts.splice(i, 1); e.stopPropagation(); e.preventDefault();
    }, cap);
  },
};
{ const was = Pad.init; Pad.init = function () { was.call(this); Taps.init(); }; }
