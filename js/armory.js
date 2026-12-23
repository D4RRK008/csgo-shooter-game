/* Weapons menu: every weapon by type, the skins you own for it, and which one you hold in the lobby. */
const RACK = [[['Sidearms', ['p9', 'mag44']], ['Melee', ['shiv']]], [['SMGs', ['wasp']], ['Shotguns', ['breach']]], [['Rifles', ['ak', 'kite']]], [['Sniper rifles', ['long']], ['Machine guns', ['hog']]]];
const heldGun = c => { const g = c && c.guns || {}; return SKINNABLE.includes(g.hold) ? g.hold : g.ak ? 'ak' : LONGGUNS.find(i => g[i]) || 'ak'; }; // kept with the gun skins, so it stays when you change character
const handGun = (a, c) => { const id = heldGun(c), m = gunMesh(id, c.gun, (c.guns || {})[id]); m.scale.setScalar(HS); a.hand.add(m); a.gunId = id; return m; };
const Armory = {
  gun: null, sel: null, pics: {}, yaw: 0,
  skins(id) { const own = Mine.list().filter(i => i.kind === 'gun' && i.gun === id); return [{ key: '', name: 'Default', r: '', data: null, own: 1 }, ...own.map(i => ({ key: i.key, name: i.name, r: i.prize ? i.prize.r : 'Saved skin', data: i.data, own: 1 })), ...PRIZES.filter(p => p.k === 'gun' && FX[p.id].gun === id && !own.some(i => i.key === '@p' + p.id)).map(p => ({ key: '@p' + p.id, name: p.n, r: p.r, data: { c: {}, p: null, fx: p.id }, own: 0 }))]; },
  worn(id) { const L = this.skins(id), i = L.find(s => s.key && s.own && Mine.on(Mine.find(s.key))); return i || L[0]; },
  wear(id, key) { const now = this.worn(id).key; if (key === now) return; if (key) Locker.wear(key); else { delete (UI.cfg.guns ||= {})[id]; Mine.set(id, null); UI.rebuild(); Snd.click(); Account.touch(); } this.draw(); },
  hold(id) { (UI.cfg.guns ||= {}).hold = id; UI.rebuild(); Snd.click(900); Account.touch(); this.draw(); },
  shot(id, data, w, h, yaw = 0) { const g = new THREE.Group(), m = gunMesh(id, UI.cfg.gun, data); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, l = b.max.z - b.min.z; m.position.set(0, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2); g.add(m); g.scale.setScalar(Math.min(1.24 * w / h / l, 1.12 / (b.max.y - b.min.y), 4.6)); g.rotation.set(.1, Math.PI / 2 - .16 + yaw, 0, 'XYZ'); return Pics.render(g, w, h, 2.7, 0, null); },
  open(gun = null) { UI.show('arms'); this.gun = gun; this.sel = gun ? this.worn(gun).key : null; this.yaw = 0; this.draw(); $('armsbox').scrollTop = 0; },
  pick(id) { Snd.click(); this.back = id; this.open(id); $('arback').focus({ preventScroll: true }); },
  draw() {
    if (UI.screen !== 'arms') return; const id = this.gun, held = heldGun(UI.cfg), box = $('armsbody'); $('arback').hidden = !id; $('arh').textContent = id ? G[id].n : 'Weapons';
    if (!id) {
      box.innerHTML = `<div class="rack">${RACK.map(col => `<div>${col.map(([t, L]) => `<h3>${t}</h3>${L.map(g => { const S = this.skins(g), w = this.worn(g), n = S.filter(s => s.own).length; return `<button class="gcard${g === held ? ' held' : ''}" data-ar="gun" data-v="${g}" aria-label="${esc(G[g].n)}, wearing ${esc(w.name)}, ${n} of ${S.length} skins owned${g === held ? ', in your hands' : ''}"><img alt="" data-g="${g}" data-k="${w.key}">${g === held ? '<em>In hand</em>' : ''}<b>${esc(G[g].n)}</b><i aria-hidden="true">${S.map(s => `<s class="${s.own ? 'got' : ''}"></s>`).join('')}</i></button>`; }).join('')}`).join('')}</div>`).join('')}</div>`;
    } else {
      const S = this.skins(id), s = S.find(q => q.key === this.sel) || S[0], w = this.worn(id); this.sel = s.key;
      box.innerHTML = `<div class="gview"><div><div id="arbig" role="img" aria-label="${esc(s.name)}. Drag to turn it"><img alt="" draggable="false"></div><div class="gbar"><div><b>${esc(s.name)}</b><span${RCOL[s.r] ? ` style="--r:${RCOL[s.r]}" class="rar"` : ''}>${s.r}</span></div>${s.own ? s === w || s.key === w.key ? '<button disabled>Equipped</button>' : '<button class="pri" data-ar="wear">Equip skin</button>' : '<button class="pri" data-ar="packs">Find it in packs</button>'}<button data-ar="hold" ${id === held ? 'disabled' : ''}>${id === held ? 'In your hands' : 'Hold in lobby'}</button></div></div><div class="gskins" role="group" aria-label="Skins">${S.map(q => `<button data-ar="skin" data-v="${q.key}" aria-pressed="${q.key === s.key}" class="gcard${q.own ? '' : ' no'}" style="--r:${RCOL[q.r] || '#8d7b70'}"><img alt="" data-g="${id}" data-k="${q.key}"><b>${esc(q.name)}</b><span>${q.key === w.key ? 'Equipped' : q.own ? 'Owned' : 'Not owned'}</span></button>`).join('')}</div></div>`;
      this.big(1);
    }
    for (const n of box.querySelectorAll('img[data-g]')) { const u = this.pics[this.id(n)]; if (u) n.src = u; } clearTimeout(this.pt); this.paint();
  },
  id: n => [n.dataset.g, n.dataset.k, UI.cfg.gun].join(), data(g, k) { const s = this.skins(g).find(s => s.key === k); return s && s.data; },
  paint() { const n = UI.screen === 'arms' && document.querySelector('#armsbody img[data-g]:not([src])'); if (!n) return; const k = this.id(n); try { this.pics[k] ||= this.shot(n.dataset.g, this.data(n.dataset.g, n.dataset.k), 400, 190); } catch (e) { this.pics[k] = 'data:,'; } n.src = this.pics[k]; this.pt = setTimeout(() => this.paint(), 0); },
  big(fine) { const n = document.querySelector('#arbig img'); if (n) n.src = this.shot(this.gun, this.data(this.gun, this.sel), fine ? 960 : 480, fine ? 460 : 230, this.yaw); },
  bind() {
    $('goarms').onclick = () => { Snd.click(); this.open(); }; $('arclose').onclick = () => UI.show('menu'); $('arback').onclick = () => { Snd.click(); const g = this.gun; this.open(); const n = document.querySelector(`[data-ar=gun][data-v="${g}"]`); if (n) n.focus({ preventScroll: true }); };
    $('arms').addEventListener('click', e => { const b = e.target.closest('[data-ar]'); if (!b) return; const v = b.dataset.v, k = b.dataset.ar; if (k === 'gun') return this.pick(v); if (k === 'packs') { Packs.sel = this.sel.slice(2); return Packs.open(); } if (k === 'hold') this.hold(this.gun); if (k === 'wear') this.wear(this.gun, this.sel); if (k === 'skin') { Snd.click(); this.sel = v; this.draw(); const n = document.querySelector(`[data-ar=skin][data-v="${v}"]`); if (n) n.focus({ preventScroll: true }); } });
    let at = null, due = 0; $('arms').addEventListener('pointerdown', e => { if (e.target.closest('#arbig')) { at = e.clientX; e.preventDefault(); } }); addEventListener('pointermove', e => { if (at === null) return; this.yaw += (e.clientX - at) * .012; at = e.clientX; if (!due) due = requestAnimationFrame(() => { due = 0; if (at !== null) this.big(0); }); }); const up = () => { if (at !== null) { at = null; this.big(1); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (e.key === 'Escape' && UI.screen === 'arms') { this.gun ? $('arback').click() : UI.show('menu'); } });
  },
};
