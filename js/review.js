/* New skins wait here until the game's owner adds them. A prize with `wait: 1` is taken out of the packs when the game loads, and only comes back
   once the owner presses Add. What the owner decided is one shared record everyone reads and only the owner can write:
   config/skins on claude.ai, game/skins in Firestore: { s: { <prize id>: 'add' or 'del' } }. */
const Review = {
  all: [], s: {}, tab: 'wait', sel: null, msg: '', err: '', busy: false, db: null, path: '', ready: false,
  TABS: { wait: 'Waiting', add: 'Added', del: 'Deleted' },
  of(k) { return this.all.filter(p => (this.s[p.id] || 'wait') === k); }, get n() { return this.of('wait').length; },
  clean(s) { const o = {}; for (const p of this.all) if (s && ['add', 'del'].includes(s[p.id])) o[p.id] = s[p.id]; return o; },
  take() { for (const p of PRIZES.filter(p => p.wait)) { this.all.push(p); PRIZES.splice(PRIZES.indexOf(p), 1); } this.s = this.clean(store.get('newskins', {})); this.fit(); },
  fit() { // put added skins in the packs and keep the rest out
    let moved = false; for (const p of this.all) { const i = PRIZES.indexOf(p), on = this.s[p.id] === 'add'; if (on && i < 0) { PRIZES.push(p); moved = true; } if (!on && i >= 0) { PRIZES.splice(i, 1); moved = true; } } return moved;
  },
  apply(s) { this.s = this.clean(s); store.set('newskins', this.s); const moved = this.fit(); if (moved) { if (!PRIZES.some(p => p.id === Packs.sel)) Packs.sel = ''; if (Packs.shown && !PRIZES.some(p => p.id === Packs.shown)) Packs.shown = null; if (UI.screen === 'packs') Packs.sel ||= Packs.inside(Packs.set)[0].id; if (Bank.owner && Bank.walletOk) Packs.all(); Packs.draw(); if (UI.screen === 'locker') Locker.fill(); } this.draw(); },
  connect(db, path) { // everyone follows the owner's choices, signed in or not
    if (this.db) return; this.db = db; this.path = path;
    try { db.collection(path).onSnapshot(q => { const d = q.docs.find(d => d.id === 'skins'); if (!d && q.metadata && q.metadata.fromCache) return; this.ready = true; this.err = ''; this.apply(d ? (d.data() || {}).s : {}); }, e => { this.ready = false; this.err = this.why(e); this.draw(); }); } catch (e) { this.err = this.why(e); }
  },
  why(e) { return Cloud.live && e && e.code === 'permission-denied' ? 'Firebase is refusing this. Publish the newest rules from firestore.rules in your Firebase console, then reload the page.' : "Can't reach the saved list right now. Check your internet and reload the page."; },
  async set(p, v) { // v: 'add', 'del' or nothing to put it back in the queue
    if (this.busy || !Bank.owner || !this.db) return; this.busy = true; this.msg = ''; this.draw();
    try {
      const ref = this.db.doc(this.path + '/skins'), d = await ref.get(), s = { ...(d.exists && (d.data() || {}).s || {}) }; if (v) s[p.id] = v; else delete s[p.id]; await ref.set({ s });
      this.err = ''; if (v === 'del') this.off(p); this.apply(s); this.msg = v === 'add' ? `${p.n} is in the game now. Everyone can get it from the ${SETS[setOf(p)]}.` : v === 'del' ? `${p.n} is deleted. Nobody can get it. You can still bring it back from Deleted.` : `${p.n} is waiting again and is out of the packs.`; Snd.jingle(v === 'add');
    } catch (e) { this.msg = this.why(e); }
    this.busy = false; this.draw(); const b = $('rvact').querySelector('button') || $('rvtabs').querySelector('[aria-pressed=true]'); if (b && UI.screen === 'review') b.focus({ preventScroll: true });
  },
  on(p) { return Packs.on(p); },
  off(p) { if (!['gun', 'char'].includes(p.k) || !this.on(p)) return; if (p.k === 'gun') delete UI.cfg.guns[FX[p.id].gun].fx; else { const g = UI.cfg.guns; UI.cfg = Object.assign(cloneCfg(DEFAULTS.male), { paint: blankPaint(), guns: g || {} }); Mine.set('char', '@male'); } UI.rebuild(); Account.touch(); },
  wear(p) { // the owner can use a skin before anyone else gets it
    if (this.on(p)) { this.off(p); this.msg = `${p.n} is off.`; return this.draw(); }
    if (p.k === 'gun') { const G = UI.cfg.guns ||= {}, g = FX[p.id].gun; (G[g] ||= { c: {}, p: null }).fx = p.id; } else { const g = UI.cfg.guns; UI.cfg = CHARS[p.id].make(); UI.cfg.guns = g || {}; Mine.set('char', '@p' + p.id); }
    UI.rebuild(); Account.touch(); this.msg = `${p.n} is on. Close this and press Shooting range to test it.`; this.draw();
  },
  odds(p) { const L = PRIZES.filter(q => setOf(q) === setOf(p) && q !== p); return p.o / (L.reduce((a, q) => a + q.o, 0) + p.o) * 100; },
  open() { if (!Bank.owner) return; this.msg = ''; if (!this.of(this.tab).length) this.tab = 'wait'; UI.show('review'); this.draw(); },
  draw() {
    const go = $('goreview'); go.hidden = !Bank.owner; go.innerHTML = `New skins${this.n ? `<em>${this.n}</em>` : ''}`; if (UI.screen !== 'review') return; const L = this.of(this.tab), p = L.find(p => p.id === this.sel) || L[0]; this.sel = p ? p.id : null;
    $('rvtabs').innerHTML = Object.keys(this.TABS).map(k => `<button data-rt="${k}" aria-pressed="${k === this.tab}">${this.TABS[k]} (${this.of(k).length})</button>`).join('');
    $('rvshow').hidden = !p; $('rvnone').hidden = !!p; $('rvnone').textContent = { wait: 'No new skins are waiting. The next ones made for the game will show up here first.', add: 'Nothing here yet. Skins you add show up here.', del: 'Nothing here. Skins you delete show up here, in case you change your mind.' }[this.tab];
    if (p) {
      const dis = this.busy || !this.ready ? 'disabled' : '', wear = ['gun', 'char'].includes(p.k) && this.tab !== 'del'; $('rvshow').style.setProperty('--r', RCOL[p.r]);
      $('rvpic').className = p.k; $('rvpic').alt = p.n; const src = Packs.pic(p, true); if ($('rvpic').getAttribute('src') !== src) $('rvpic').src = src; $('rvinfo').innerHTML = `<b>${esc(p.n)}</b><span class="rar">${p.r}</span><p>${esc(p.d)}</p><p class="note">${SETS[setOf(p)]}, ${this.odds(p).toFixed(2)}% chance</p>`;
      $('rvact').innerHTML = (this.tab === 'wait' ? `<button class="pri" data-rv="add" ${dis}>Add to the game</button><button data-rv="del" ${dis}>Delete</button>` : this.tab === 'add' ? `<button data-rv="" ${dis}>Take out of the packs</button>` : `<button class="pri" data-rv="" ${dis}>Bring back</button>`) + (wear ? `<button data-rw="1">${this.on(p) ? 'Take off' : 'Try it on'}</button>` : '') + (matchMedia('(prefers-reduced-motion:reduce)').matches ? '' : '<button data-ro="1">See it open</button>');
    } else $('rvact').innerHTML = '';
    $('rvlist').innerHTML = L.length > 1 ? L.map(q => `<li><button data-rs="${q.id}" aria-pressed="${q === p}" style="--r:${RCOL[q.r]}"><b>${esc(q.n)}</b><span>${q.r}</span></button></li>`).join('') : ''; $('rvmsg').textContent = this.err || (!this.ready ? 'Loading your choices.' : this.msg);
  },
  bind() {
    $('goreview').onclick = () => { if (Packs.busy) return; Snd.click(); this.open(); }; $('rvclose').onclick = () => { UI.show('packs'); Packs.draw(); };
    $('review').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, p = this.all.find(p => p.id === this.sel); if (d.rt) { Snd.click(); this.tab = d.rt; this.msg = ''; this.draw(); const n = $('rvtabs').querySelector(`[data-rt="${d.rt}"]`); if (n) n.focus(); } if (d.rs) { Snd.click(); this.sel = d.rs; this.msg = ''; this.draw(); const n = $('rvlist').querySelector(`[data-rs="${d.rs}"]`); if (n) n.focus({ preventScroll: true }); } if (!p) return; if (d.rv !== undefined) this.set(p, d.rv); if (d.rw) { Snd.click(); this.wear(p); } if (d.ro) Opening.play(p, () => Snd.jingle(true), true); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && UI.screen === 'review' && !Opening.on) $('rvclose').onclick(); });
  },
};
{ const was = Packs.bind; Packs.bind = function () { Review.bind(); was.call(this); Review.draw(); }; const show = Bank.show; Bank.show = function () { show.call(this); if ($('goreview').hidden === !!this.owner) Review.draw(); }; }

/* Skins waiting for the owner. Each one is a normal prize with wait: 1. */
finish('venom', 'kite', 'Toxic Kite', '#10240f', 90, { k: '#17201a', t: '#17201a', s: '#c9f24a' }, p => isC(p, 'd') || isC(p, 'a') ? 'c' : '', `
vec3 q = p * vec3(26., 20., 26.) + vec3(0., uT * .16, 0.); float n = vn(q + vn(q * 1.7) * 1.8), m = vn(p * 74. + vec3(0., uT * .5, 0.)); float ooze = smoothstep(.5, .56, n), rim = smoothstep(.07, .0, abs(n - .53));
c = mix(#161c18, #232c25, vn(p * 60.)); vec3 g = mix(#2f9e12, #c6ff2e, smoothstep(.55, .85, n + m * .16)); c = mix(c, g, ooze); c = mix(c, #0a120a, rim * .75); c = mix(c, #f4ffc4, ooze * smoothstep(.8, .86, m)); fGlow = g * ooze * (.42 + .16 * sin(uT * 2. + p.z * 30.));`);
PRIZES.push({ id: 'venom', n: 'Toxic Kite', r: 'Rare', o: 2.5, k: 'gun', d: 'Kite Carbine with glowing green ooze that slides over black metal', wait: 1 });
Review.take();
