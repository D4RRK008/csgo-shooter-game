/* Accounts. On claude.ai, who you are comes from its sign-in. Everywhere else it comes from cloud.js.
   Everything is private to the player, under data/users/<id>/:
   acct { name, stats, worn, at, made }   look { j }   fit-<id> { j }   gun-<id> { j }   and wallet, wheel (locker.js, packs.js) */
const Account = {
  ready: false, busy: false, saved: 0, err: '', made: 0, zero: () => ({ m: 0, w: 0, k: 0, d: 0, bp: 0 }),
  col: n => Bank.db.doc('data/users/' + Bank.uid + '/' + n), str: v => JSON.stringify(v, packR), parse(d) { try { return JSON.parse(d.j, packV); } catch (e) { return null; } },
  nums(s) { const o = this.zero(); for (const k in o) o[k] = Math.floor(cNum((s || {})[k], 0, 1e9, 0)); return o; },
  owner(uid, full) { // this browser last held someone else's progress, or a guest's when the account already has a save (full): put it away before loading this account
    const was = store.get('uid', null); if (was ? was !== uid : full) this.wipe(); store.set('uid', uid);
  },
  wipe() {
    UI.cfg = Object.assign(cloneCfg(DEFAULTS.male), { paint: blankPaint(), guns: {} }); UI.fits = []; Mine.guns = []; Mine.w = { char: '@male' }; Opt.name = ''; Object.assign(Packs, { got: [], eq: {}, paid: 0, fw: 0, fu: 0, ch: 0, shown: null }); Bank.local.earned = 0; Bank.saveLocal(); Friends.clear(); store.set('fits', []); store.set('gunsaves', []); store.set('worn', Mine.w); store.set('stats', this.zero()); store.set('sent', this.zero()); store.set('lookAt', 0); store.set('wheel', Packs.data); store.set('opt', Opt); UI.rebuild();
  },
  async load(docs) { // once, when the saved account first arrives
    const D = {}; for (const d of docs) D[d.id] = d.data() || {}; const a = D.acct, at = a ? cNum(a.at, 0, 9e15, 0) : 0; this.made = a ? cNum(a.made, 0, 9e15, 0) : 0;
    const merge = (L, pre, make) => { const out = L.filter(x => !x.s || D[pre + x.id]); for (const k in D) if (k.startsWith(pre)) { const id = k.slice(pre.length), old = out.find(x => x.id === id), v = this.parse(D[k]); if (old) old.s = 1; else if (/^[a-z0-9]{1,20}$/.test(id) && v) { const m = make(v, id); if (m) out.push(Object.assign(m, { id, s: 1 })); } } return out; };
    UI.fits = merge(UI.fits, 'fit-', v => v.body && { cfg: v }); Mine.guns = merge(Mine.guns || store.get('gunsaves', []), 'gun-', v => SKINNABLE.includes(v.gun) && cleanGun(v.data) && { gun: v.gun, data: cleanGun(v.data) }); this.keep();
    if (a && at > store.get('lookAt', 0)) { const c = D.look && this.parse(D.look); if (c && c.body) { UI.cfg = Object.assign(cloneCfg(DEFAULTS[c.body === 'female' ? 'female' : 'male']), c); UI.cfg.paint = Object.assign(blankPaint(), UI.cfg.paint); freshLook(UI.cfg); } if (typeof a.name === 'string') Opt.name = a.name.slice(0, 16); if (a.worn && typeof a.worn === 'object') { Mine.w = { ...a.worn }; store.set('worn', Mine.w); } store.set('opt', Opt); store.set('lookAt', at); UI.rebuild(); }
    this.ready = true; Friends.load(D.friends); await this.save(); this.fresh();
  },
  keep() { store.set('fits', UI.fits); store.set('gunsaves', Mine.guns); },
  fresh() { if (UI.screen === 'menu') Lobby.draw(); Locker.fill(); Profile.draw(); this.draw(); },
  touch() { store.set('lookAt', Date.now()); this.later(); }, later() { clearTimeout(this.tm); if (this.ready) this.tm = setTimeout(() => this.save(), 900); },
  async save() {
    if (!this.ready || !Bank.write) return; if (this.busy) { this.more = true; return; } this.busy = true; this.err = ''; this.draw();
    try {
      const s = await this.col('acct').get(), c = s.exists ? s.data() : {}, L = this.nums(store.get('stats')), sent = this.nums(store.get('sent')), was = this.nums(c.stats), sum = this.zero(); for (const k in sum) sum[k] = was[k] + Math.max(0, L[k] - sent[k]);
      const at = store.get('lookAt', 0) || 1, mine = at >= cNum(c.at, 0, 9e15, 0); this.made = cNum(c.made, 1, 9e15, 0) || Date.now(); if (mine) { const j = this.str(UI.cfg); if (j !== this.lastLook) { await this.col('look').set({ j }); this.lastLook = j; } }
      await this.col('acct').set({ name: mine ? Opt.name || '' : c.name || '', worn: mine ? JSON.parse(JSON.stringify(Mine.worn)) : c.worn || {}, at: mine ? at : c.at, stats: sum, made: this.made });
      const now = this.nums(store.get('stats')); for (const k in now) now[k] += sum[k] - L[k]; store.set('stats', now); store.set('sent', sum);
      for (const [list, pre, f] of [[UI.fits, 'fit-', x => x.cfg], [Mine.guns || [], 'gun-', x => ({ gun: x.gun, data: x.data })]]) for (const x of list) if (!x.s) { await this.col(pre + x.id).set({ j: this.str(f(x)) }); x.s = 1; } this.keep(); this.saved = Date.now();
    } catch (e) { this.err = e && e.code === 'quota_exceeded' ? 'There is no room left to save. Your progress is still kept in this browser.' : "That didn't save. Your progress is still kept in this browser, and the game will try again."; Bank.denied(e); }
    this.busy = false; if (this.more) { this.more = false; return this.save(); } this.fresh();
  },
  async drop(key) { if (!this.ready || !Bank.write) return; try { await this.col((key[1] === 'f' ? 'fit-' : 'gun-') + key.slice(2)).delete(); } catch (e) { } },
  open() { UI.show('account'); this.draw(); },
  draw() {
    if (UI.screen !== 'account') return; const on = this.ready && Bank.write, wait = ['load', 'slow'].includes(Bank.state), s = Profile.stats, n = Mine.list().length; $('acstate').textContent = on ? 'Signed in' : wait ? 'Signing you in' : 'Playing as a guest'; $('acstate').className = on ? 'on' : '';
    Cloud.draw(); $('acnote').textContent = Cloud.live ? on ? 'Your progress is private to you and loads on any device where you log in.' : wait ? 'Looking for your saved progress.' : 'Your progress is kept in this browser only. Sign up to keep it and play on any device.' : on ? 'You are signed in with your claude.ai account, so there is no extra password. Your progress is private to you and loads on any device where you sign in.' : wait ? 'Looking for your saved progress.' : 'Your progress is kept in this browser only. To save it to an account, open the game from its claude.ai link while signed in. If you already are, the game\'s owner needs to give you access to save.';
    $('aclist').innerHTML = [['Level', Profile.level().n], ['Scrap', Bank.balance], ['Matches played', s.m], ['Characters and weapons', n], ['Items collected', `${PRIZES.filter(p => p.k !== 'scrap' && Packs.has(p.id)).length} of ${PRIZES.filter(p => p.k !== 'scrap' && (!p.off || Packs.has(p.id))).length}`], ...(on && this.made ? [['Account created', new Date(this.made).toLocaleDateString()]] : [])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('acown').hidden = !Bank.owner;
    $('acsave').hidden = !on; $('acsave').disabled = this.busy; $('acmsg').textContent = this.err || (!on ? '' : this.busy ? 'Saving.' : this.saved ? `Saved at ${new Date(this.saved).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : ''); const i = $('acname'); if (document.activeElement !== i) i.value = Opt.name || '';
  },
  bind() { $('goaccount').onclick = () => { Snd.click(); this.open(); }; $('acclose').onclick = () => { Cloud.back ? UI.show('menu') : Profile.open(); Cloud.back = false; }; Cloud.bind(); $('acsave').onclick = () => { Snd.click(); Bank.flush(); this.save(); }; $('acname').oninput = e => { Opt.name = e.target.value.trim().slice(0, 16); store.set('opt', Opt); this.touch(); }; },
};
