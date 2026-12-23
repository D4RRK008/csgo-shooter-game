/* Locker: pack items, the two default characters, looks and gun skins saved from the old character maker, and what you are wearing now. */
const Mine = {
  sure: null, find(key) { return this.list().find(i => i.key === key); }, get worn() { const w = this.w ||= store.get('worn', {}); if (w.char === '@psummer') w.char = '@female'; return w; }, set(k, v) { this.worn[k] = v; store.set('worn', this.worn); },
  sig: c => JSON.stringify(cleanChar(c)),
  stock(c) { return (this.stocks ||= [DEFAULTS.male, DEFAULTS.female, ...Object.values(CHARS).map(c => c.make())].map(d => this.sig(d))).includes(this.sig(c)); },
  keep() { // once: save every custom look and painted gun, because they can't be made again
    if (store.get('kept', 0)) return; const guns = store.get('gunsaves', []), have = new Set(UI.fits.map(f => this.sig(f.cfg))), G0 = new Set(guns.map(g => g.gun + JSON.stringify(g.data))), id = () => Math.random().toString(36).slice(2, 10);
    const looks = [UI.cfg, ...['look.male', 'look.female', 'prevLook'].map(k => store.get(k, null))].filter(c => c && c.body), worn = { char: null }, now = this.sig(UI.cfg);
    for (const c of looks) { const s = this.sig(c); if (!this.stock(c) && !have.has(s)) { have.add(s); UI.fits.push({ cfg: cloneCfg(c), id: id() }); } }
    for (const c of [...looks, ...UI.fits.map(f => f.cfg)]) for (const g of SKINNABLE) { const r = c.guns && c.guns[g] && cleanGun(c.guns[g]); if (!r || !Object.keys(r.c).length && !(r.p && r.p.some(Boolean))) continue; const s = g + JSON.stringify(r); if (!G0.has(s)) { G0.add(s); guns.push({ gun: g, data: r, id: id() }); } if (c === UI.cfg) worn[g] = '@g' + guns.find(x => x.gun + JSON.stringify(x.data) === s).id; }
    UI.fits.forEach(f => { f.id ||= id(); delete f.img; }); const f = UI.fits.find(f => this.sig(f.cfg) === now); worn.char = f ? '@f' + f.id : now === this.sig(NOCTURNE()) ? '@pnoct' : UI.cfg.body === 'female' ? '@female' : '@male';
    store.set('fits', UI.fits); store.set('gunsaves', guns); if (store.get('fits', []).length === UI.fits.length && store.get('gunsaves', []).length === guns.length) { this.w = worn; store.set('worn', worn); store.set('kept', 1); } this.guns = guns;
  },
  list() {
    const L = this.guns ||= store.get('gunsaves', []), n = {}; return [...PRIZES.filter(p => ['gun', 'char'].includes(p.k) && Packs.has(p.id) && Packs.pending !== p.id).map(p => ({ key: '@p' + p.id, prize: p, kind: p.k, gun: p.k === 'gun' ? FX[p.id].gun : null, name: p.n, data: p.k === 'gun' ? { c: {}, p: null, fx: p.id } : (this.chars ||= {})[p.id] ||= CHARS[p.id].make(), base: 1 })), { key: '@male', kind: 'char', name: 'Male', data: DEFAULTS.male, base: 1 }, { key: '@female', kind: 'char', name: 'Female', data: DEFAULTS.female, base: 1 },
      ...UI.fits.map((f, i) => ({ key: '@f' + f.id, kind: 'char', name: `Saved look ${i + 1}`, data: this.full(f), base: 2 })), ...L.filter(g => SKINNABLE.includes(g.gun)).map(g => ({ key: '@g' + g.id, kind: 'gun', gun: g.gun, name: `Saved ${G[g.gun].n} skin${(n[g.gun] = (n[g.gun] || 0) + 1) > 1 ? ' ' + n[g.gun] : ''}`, data: g.data, base: 2 }))];
  },
  full(f) { if (!f.ok) { freshLook(f.cfg); const c = Object.assign(cloneCfg(DEFAULTS[f.cfg.body === 'female' ? 'female' : 'male']), f.cfg); c.paint = Object.assign(blankPaint(), c.paint); f.cfg = c; Object.defineProperty(f, 'ok', { value: 1 }); } return f.cfg; }, // very old looks lack newer settings
  on(i) { if (i.prize && i.kind === 'gun') return Packs.on(i.prize); if (i.kind === 'gun') { const g = UI.cfg.guns && UI.cfg.guns[i.gun]; return !!g && !g.fx && this.worn[i.gun] === i.key; } return this.worn.char === i.key; },
  bin(key) { if (this.sure !== key) { this.sure = key; return Locker.fill(); } this.sure = null; Account.drop(key); const id = key.slice(2); if (key[1] === 'f') { UI.fits = UI.fits.filter(f => f.id !== id); store.set('fits', UI.fits); } else { this.guns = this.guns.filter(g => g.id !== id); store.set('gunsaves', this.guns); } Locker.fill(); },
};
