/* Customize HUD: on phones every button and readout can be dragged, resized, faded or hidden.
   Places are kept as a share of the screen, one layout for sideways and one for upright, on this device. */
const HudEdit = {
  // [name, may it be hidden, which point is kept: c middle, r top right, l top left]
  ITEMS: {
    stick: ['Move stick', 0], 't-fire': ['Fire', 0], 't-fire2': ['Left fire', 1], 't-scope': ['Aim', 1], 't-jump': ['Jump', 1], 't-crouch': ['Crouch', 1], 't-leanl': ['Lean left', 1], 't-leanr': ['Lean right', 1], 't-reload': ['Reload and inspect', 1], 't-knife': ['Knife', 1], 't-nade': ['Grenade', 1], 't-spray': ['Spray', 1], 't-heal': ['Heal', 1], 't-sprint': ['Tactical sprint', 1],
    't-use': ['Plant, defuse and pick up', 0], 't-buy': ['Buy', 1], 't-pause': ['Settings', 0], 't-board': ['Scoreboard', 1], 't-chat': ['Chat', 1], cards: ['Weapons', 1], radar: ['Map', 1], vit: ['Health and armour', 1], cash: ['Money', 1, 'l'], top: ['Score and time', 1], feed: ['Kill feed', 1, 'r'], kbadge: ['Kill badge', 1],
  },
  on: false, lay: { l: {}, p: {} }, sel: null, drag: null,
  get key() { return Pad.portrait.matches ? 'p' : 'l'; }, get now() { return this.lay[this.key]; },
  clean(r) { const o = { l: {}, p: {} }, n = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d; for (const k of ['l', 'p']) for (const id in this.ITEMS) { const v = r && r[k] && r[k][id]; if (v && typeof v === 'object') o[k][id] = { x: n(v.x, 0, 1, .5), y: n(v.y, 0, 1, .5), s: n(v.s, .6, 1.8, 1), o: n(v.o, .2, 1, 1), h: !!v.h && !!this.ITEMS[id][1] }; } return o; },
  apply(id) {
    const el = $(id), v = this.now[id], a = this.ITEMS[id][2] || 'c', S = {}; el.toggleAttribute('data-off', !!(v && v.h));
    if (v) { const X = `clamp(18px,${(v.x * 100).toFixed(3)}%,calc(100% - 18px))`; Object.assign(S, { top: `clamp(${a === 'c' ? 18 : 0}px,${(v.y * 100).toFixed(3)}%,calc(100% - 18px))`, bottom: 'auto', left: a === 'r' ? 'auto' : X, right: a === 'r' ? `calc(100% - ${X})` : 'auto', translate: a === 'c' ? '-50% -50%' : 'none', scale: String(v.s), opacity: String(v.h && this.on ? .28 : v.o), 'transform-origin': { c: '50% 50%', r: '100% 0', l: '0 0' }[a] }); if (id !== 'stick') S.transform = 'none'; if (['top', 't-use', 'feed', 'cash'].includes(id)) S.width = 'max-content'; }
    for (const k of ['top', 'bottom', 'left', 'right', 'translate', 'scale', 'opacity', 'transform-origin', 'width', ...(id === 'stick' ? [] : ['transform'])]) S[k] === undefined ? el.style.removeProperty(k) : el.style.setProperty(k, S[k], 'important');
  },
  all() { for (const id in this.ITEMS) this.apply(id); },
  size(id) { const v = this.now[id]; return v ? v.s : 1; },
  walks(x, y) { // does a touch here start walking? the half of the screen the stick is on, or right by it
    const v = this.now.stick; if (!v) return x < innerWidth * .42; const r = $('stick').getBoundingClientRect(); return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width * .6 || (v.x < .5 ? x < innerWidth * .42 : x > innerWidth * .58);
  },
  hold(id) { // this item's own settings, starting from where it stands
    if (!this.now[id]) { const r = $(id).getBoundingClientRect(), a = this.ITEMS[id][2]; this.now[id] = { x: (a === 'r' ? r.right : a === 'l' ? r.left : r.left + r.width / 2) / innerWidth, y: (a ? r.top : r.top + r.height / 2) / innerHeight, s: 1, o: 1, h: false }; } return this.now[id];
  },
  inside(id) { // keep all of it on the screen
    const v = this.now[id], r = $(id).getBoundingClientRect(), dx = r.width > innerWidth ? 0 : Math.max(0, -r.left) - Math.max(0, r.right - innerWidth), dy = r.height > innerHeight ? 0 : Math.max(0, -r.top) - Math.max(0, r.bottom - innerHeight); if (dx || dy) { v.x = clamp(v.x + dx / innerWidth, 0, 1); v.y = clamp(v.y + dy / innerHeight, 0, 1); this.apply(id); }
  },
  open() {
    if (this.on) return; this.before = JSON.stringify(this.lay); this.on = true; this.sel = null; this.board = false; UI.board(false); UI.show('hudedit'); document.body.classList.add('hudedit'); document.body.classList.toggle('hudlive', Game.state === 'play'); $('hud').hidden = $('touch').hidden = $('hed').hidden = false; const b = $('hedbar'); b.style.left = b.style.top = ''; this.fill(); this.all(); this.draw();
  },
  fill() { // stand-ins for whatever is empty right now
    const t = (el, s) => { if (!el.textContent.trim()) el.textContent = s; }; t($('clock'), '1:45'); [0, 1].forEach(i => { const s = $('s' + i); if (!s.style.getPropertyValue('--c')) s.style.setProperty('--c', SIDE[i ? 'atk' : 'def'].c); t(s.children[0], '0'); t(s.children[1], '5 alive'); });
    t($('hp'), '100'); t($('ar'), '50'); t($('arl'), 'Armour'); t($('cash'), '$800'); t($('t-use'), 'Hold to plant'); if (!$('t-nade').innerHTML) $('t-nade').innerHTML = Pad.shape('frag') + '<b>1</b>';
    if (!$('cards').children.length) $('cards').innerHTML = [['ak', 30, 90], ['p9', 15, 60]].map(([id, a, c], i) => `<button class="${i ? '' : 'on'}" tabindex="-1">${Pad.shape(id)}<span><b>${a}</b> / ${c}</span></button>`).join('');
    if (!$('feed').children.length) $('feed').innerHTML = `<div class="mine" data-sample><span style="color:${SIDE.def.c}">You</span><em>${G.ak.n}</em><span style="color:${SIDE.atk.c}">Moss</span></div><div data-sample><span style="color:${SIDE.atk.c}">Vega</span><em>${G.p9.n}</em><span style="color:${SIDE.def.c}">Juno</span></div>`;
    if (Game.state !== 'play') { const x = $('radar').getContext('2d'); x.clearRect(0, 0, 176, 144); x.fillStyle = '#f5ecdc'; x.font = '600 24px sans-serif'; x.textAlign = 'center'; x.fillText('Map', 88, 80); }
    clearTimeout(Badges.T); const k = $('kbadge'); k.className = 't3'; k.style.setProperty('--c', Badges.C[3]); k.innerHTML = `<div class="kb">${Badges.svg(3, 'head', 3)}<b>Triple kill</b><span>Moss. Headshot</span></div>`;
  },
  close(keep, back = true) {
    if (!this.on) return; this.on = false; this.drag = null; if (keep) store.set('hudlay', this.lay); else this.lay = this.clean(JSON.parse(this.before));
    document.body.classList.remove('hudedit', 'hudlive', 'hudgrab'); $('hed').hidden = true; if (this.sel) $(this.sel).removeAttribute('data-sel'); this.sel = null; for (const d of $('feed').querySelectorAll('[data-sample]')) d.remove(); Badges.hide(); $('t-use').hidden = true; $('t-use').textContent = ''; $('cards').innerHTML = ''; $('t-nade').innerHTML = ''; $('t-nade').hidden = true; Pad.sig = {}; UI.c = {}; this.all(); if (back) UI.show('pause');
  },
  pick(id) { if (this.sel) $(this.sel).removeAttribute('data-sel'); this.sel = id; if (id) $(id).setAttribute('data-sel', ''); this.draw(); if (id) this.dodge(id); },
  dodge(id) { // the panel steps aside when it sits on the chosen item
    const a = $(id).getBoundingClientRect(), p = $('hedbar'), b = p.getBoundingClientRect(); if (a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom) return; const w = b.width / 2 + 6, h = b.height / 2 + 6, S = [[a.left - w, 0], [a.right + w, 0], [0, a.top - h], [0, a.bottom + h]].map(([x, y]) => [x || clamp(b.left + b.width / 2, w, innerWidth - w), y || clamp(b.top + b.height / 2, h, Math.max(h, innerHeight - h))]).filter(([x, y]) => x >= w - 6 && x <= innerWidth - w + 6 && y >= h - 6 && y <= innerHeight - h + 6)[0]; if (S) { p.style.left = S[0] + 'px'; p.style.top = S[1] + 'px'; }
  },
  over() { // buttons that the chosen one covers
    const box = i => $(i).getBoundingClientRect(), a = box(this.sel), touch = i => i === 'stick' || i === 'cards' || i.startsWith('t-'); if (!touch(this.sel) || (this.now[this.sel] || {}).h) return ''; return Object.keys(this.ITEMS).filter(i => i !== this.sel && touch(i) && !(this.now[i] || {}).h).filter(i => { const b = box(i), w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return w > 0 && h > 0 && w * h > .16 * Math.min(a.width * a.height, b.width * b.height); }).map(i => this.ITEMS[i][0]).join(', ');
  },
  draw() {
    const id = this.sel, v = id && this.now[id] || { s: 1, o: 1, h: false }, row = (k, n, a, b, x) => `<label for="hed-${k}">${n} <output>${Math.round(x * 100)}%</output><input type="range" id="hed-${k}" min="${a}" max="${b}" step="5" value="${Math.round(x * 100)}"></label>`;
    $('hedt').textContent = id ? this.ITEMS[id][0] : 'Customize HUD'; $('hedin').innerHTML = id ? `${row('s', 'Size', 60, 180, v.s)}${row('o', 'Visibility', 20, 100, v.o)}<div class="hr">${this.ITEMS[id][1] ? `<button data-h="hide" aria-pressed="${v.h}">${v.h ? 'Show it' : 'Hide it'}</button>` : ''}<button data-h="one" ${this.now[id] ? '' : 'disabled'}>Reset this</button></div><p class="hw"></p>` : '<p>Drag anything to move it. Tap it to change its size, fade it or hide it.</p>'; this.warn();
  },
  warn() { const w = $('hedin').querySelector('.hw'); if (w) { const o = this.over(); w.textContent = o ? `Covers: ${o}` : ''; } },
  init() {
    document.body.insertAdjacentHTML('beforeend', '<div id="hed" hidden><div id="hedbg"></div><section id="hedbar" aria-label="Customize HUD"><header id="hedgrip"><h3 id="hedt"></h3><span aria-hidden="true"></span></header><div id="hedin"></div><div class="hr"><button data-h="all">Reset all</button><button data-h="no">Cancel</button><button data-h="yes" class="pri">Save</button></div></section></div>');
    for (const id in this.ITEMS) $(id).setAttribute('data-hi', ''); this.lay = this.clean(store.get('hudlay', null)); this.all(); addEventListener('resize', () => { this.all(); if (this.on) this.draw(); }); $('settings').addEventListener('click', e => { if (e.target.closest('#hedopen')) { Snd.click(); this.open(); } });
    $('hedbar').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; Snd.click(); const k = b.dataset.h, id = this.sel; if (k === 'yes' || k === 'no') return this.close(k === 'yes'); if (k === 'all') { this.lay[this.key] = {}; this.all(); this.pick(null); } if (k === 'one') { delete this.now[id]; this.apply(id); this.draw(); } if (k === 'hide') { const v = this.hold(id); v.h = !v.h; this.apply(id); this.draw(); } });
    $('hedbar').addEventListener('input', e => { const k = e.target.id.slice(4), id = this.sel; if (!id || k !== 's' && k !== 'o') return; const v = this.hold(id); v[k] = +e.target.value / 100; this.apply(id); if (k === 's') this.inside(id); e.target.previousElementSibling.textContent = e.target.value + '%'; $('hedin').querySelector('[data-h=one]').disabled = false; this.warn(); });
    // while editing, nothing under the finger does its normal job
    const mine = e => this.on && !(e.target.closest && e.target.closest('#hedbar')), cap = { capture: true };
    for (const n of ['click', 'mousedown', 'mouseup']) addEventListener(n, e => { if (mine(e)) { e.stopPropagation(); e.preventDefault(); } }, cap);
    addEventListener('pointerdown', e => {
      if (!this.on || this.drag) { if (mine(e)) e.stopPropagation(); return; } const g = e.target.closest('#hedgrip'); if (g) { const r = $('hedbar').getBoundingClientRect(); this.drag = { p: e.pointerId, bar: 1, x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; return; } if (!mine(e)) return; e.stopPropagation(); e.preventDefault(); const el = e.target.closest('[data-hi]'), id = el && el.id; this.pick(id || null); if (id) this.drag = { p: e.pointerId, id, x: e.clientX, y: e.clientY, go: 0 };
    }, cap);
    addEventListener('pointermove', e => {
      const d = this.drag; if (!this.on || !d || e.pointerId !== d.p) return; e.stopPropagation(); if (d.bar) { const b = $('hedbar').style; b.left = clamp(e.clientX - d.x, 0, innerWidth - d.w) + d.w / 2 + 'px'; b.top = clamp(e.clientY - d.y, 0, Math.max(0, innerHeight - d.h)) + d.h / 2 + 'px'; return; }
      if (!d.go) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return; d.go = 1; const v = this.hold(d.id); d.vx = v.x; d.vy = v.y; document.body.classList.add('hudgrab'); } const v = this.now[d.id]; v.x = clamp(d.vx + (e.clientX - d.x) / innerWidth, 0, 1); v.y = clamp(d.vy + (e.clientY - d.y) / innerHeight, 0, 1); this.apply(d.id); this.inside(d.id);
    }, cap);
    const end = e => { const d = this.drag; if (!d || e.pointerId !== d.p) return; this.drag = null; if (d.go) { document.body.classList.remove('hudgrab'); this.draw(); this.dodge(d.id); } }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, end, cap);
    const show = UI.show; UI.show = function (s) { if (HudEdit.on && s !== 'hudedit') HudEdit.close(true, false); return show.call(this, s); }; // a match that ends or starts closes the editor and keeps the work
  },
};
if (TOUCH) { const was = Pad.init; Pad.init = function () { was.call(this); HudEdit.init(); }; }
