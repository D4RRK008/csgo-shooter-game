/* Ranked. Two ladders that never mix:
   Defuse works like a hidden rating: 18 groups, no rank shown until you have won 10 ranked matches. What you gain or lose depends on how strong
   the other team was and on the round difference. After 30 days away the rank is hidden until your next win.
   Arcade works on points you can see: seven ranks, six of them in five steps, with streaks, shields, rewards and a partial reset every two months.
   Everything is stored as counters that only go up (points won, points lost...), so progress from several devices adds up like the other stats. */
const Ranked = {
  MODES: ['tdm', 'dom', 'hp', 'kc'], LEN: 8, SIZE: 3, WINS: 10, AWAY: 30, KEYS: ['rdu', 'rdd', 'rdw', 'rdm', 'rdt', 'rau', 'rad', 'raw', 'ram', 'rag', 'ras', 'rap', 'rse'], cur: null, tab: 'def', box: null,
  // Defuse groups: name, colour, how many steps
  DEF: [['Dud', '#8b9299', 3], ['Slow Burn', '#c07a45', 3], ['Short Fuse', '#ff8a2b', 3], ['Tripwire', '#4aa0e0', 3], ['Live Wire', '#a65cff', 3], ['Steady Hand', '#35c28a', 1], ['Cold Blood', '#6fe0ff', 1], ['Zero Hour', '#ffcf4a', 1]],
  // Arcade ranks: name, colour, points where it starts, points to a step
  ARC: [['Fresh Meat', '#b9877a', 0, 200], ['Scrapper', '#a9b1b8', 1000, 200], ['Menace', '#49b96a', 2000, 200], ['Headhunter', '#3f9bf0', 3000, 300], ['Wrecking Crew', '#a24df0', 4500, 400], ['Nightmare', '#f0344e', 6500, 300], ['Last One Standing', '#ffc93c', 8000, 0]],
  R: ['I', 'II', 'III', 'IV', 'V'], D0: 700, DS: 70, PAY: [0, 100, 150, 200, 300, 400, 600],
  get on() { return !!Opt.rk; }, kind: () => Opt.mode === 'bomb' ? 'def' : 'arc', day: () => Math.floor(Date.now() / 864e5),
  get S() { return Profile.stats; }, n(k) { return Math.floor(cNum(this.S[k], 0, 1e9, 0)); }, add(o) { const s = { ...this.S }; for (const k in o) s[k] = Math.floor(cNum(s[k], 0, 1e9, 0)) + Math.max(0, Math.round(o[k])); store.set('stats', s); },

  /* ----- where you stand ----- */
  get mmr() { return clamp(1000 + this.n('rdu') - this.n('rdd'), 300, 4000); }, get pts() { return Math.max(0, this.n('rau') - this.n('rad')); }, get shields() { return clamp(this.n('rag') - this.n('ras'), 0, 2); },
  get placed() { return this.n('rdw') >= this.WINS; }, get away() { return this.placed && this.day() - this.n('rdt') > this.AWAY; },
  groups() { return this.GL ||= this.DEF.flatMap(([n, c, k], f) => Array.from({ length: k }, (_, s) => ({ n: k > 1 ? `${n} ${this.R[s]}` : n, c, f, s, k }))); },
  dAt(r) { return clamp(Math.floor((r - this.D0) / this.DS), 0, 17); },
  aAt(p) { let r = 0; while (r < 6 && p >= this.ARC[r + 1][2]) r++; const [n, c, at, st] = this.ARC[r], s = st ? Math.min(4, Math.floor((p - at) / st)) : 0; return { r, s, n: st ? `${n} ${this.R[s]}` : n, c, lo: at + s * st, hi: st ? at + (s + 1) * st : 0 }; },
  now(k = this.kind()) { // { name, sub, pic, bar } for the ladder k
    if (k === 'def') { if (!this.placed) { const w = this.n('rdw'); return { none: 1, n: 'Unranked', sub: `${this.WINS - w} more ${w === 9 ? 'win' : 'wins'} for your rank`, pic: this.pic('def', -1), bar: w / this.WINS, c: '#8b9299' }; } if (this.away) return { none: 1, n: 'Rank hidden', sub: 'Win a ranked match to show it again', pic: this.pic('def', -1), bar: 0, c: '#8b9299' }; const i = this.dAt(this.mmr), g = this.groups()[i]; return { i, n: g.n, c: g.c, sub: i < 17 ? `Group ${i + 1} of 18` : 'The highest group', pic: this.pic('def', i), bar: (i + 1) / 18 }; }
    const p = this.pts, a = this.aAt(p); return { i: a.r * 5 + a.s, n: a.n, c: a.c, sub: a.hi ? `${p} points, ${a.hi - p} to go` : `${p} points`, pic: this.pic('arc', a.r, a.s), bar: a.hi ? (p - a.lo) / (a.hi - a.lo) : 1 };
  },

  /* ----- emblems, drawn here ----- */
  pic(k, i, s = 0) {
    const id = k + i + '-' + s, P = this.pics ||= {}; if (P[id]) return P[id]; const mix = (c, q) => '#' + new THREE.Color(c).convertLinearToSRGB().lerp(new THREE.Color(q < 0 ? 0 : 0xffffff), Math.abs(q)).convertSRGBToLinear().getHexString(), svg = (c, b) => P[id] = svgURI(`viewBox="0 0 96 96"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${mix(c, .45)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, -.45)}"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop stop-color="${mix(c, -.55)}"/><stop offset="1" stop-color="${mix(c, -.82)}"/></linearGradient></defs>${b}`), DK = '#120d14';
    if (k === 'def') {
      const g = i < 0 ? { f: -1, c: '#6d7379', s: 0, k: 1 } : this.groups()[i], L = mix(g.c, .62), pips = g.k > 1 ? [0, 1, 2].map(j => `<path fill="${j <= g.s ? L : mix(g.c, -.75)}" d="M${32 + j * 12} 80h8l3 6-3 6h-8l-3-6z" transform="translate(-4)"/>`).join('') : i < 0 ? '' : `<path fill="${L}" d="M48 78l3.200 5.500 6.300 1.300-4.300 4.800.7 6.400-5.900-2.700-5.900 2.700.7-6.400-4.300-4.800 6.300-1.300z"/>`;
      const bomb = `<circle cx="46" cy="46" r="17" fill="${DK}"/><path fill="none" stroke="${L}" stroke-width="3" stroke-linecap="round" d="M36 42a11 11 0 0 1 8-7"/><path fill="${DK}" d="M54 27l8 6-6 8-8-6z"/>`, spark = (x, y, r) => `<path fill="#fff3b0" d="M${x} ${y - r}l${r * .28} ${r * .7} ${r * .72} ${r * .3}-${r * .72} ${r * .3}-${r * .28} ${r * .7}-${r * .28}-${r * .7}-${r * .72}-${r * .3} ${r * .72}-${r * .3}z"/>`, fuse = d => `<path fill="none" stroke="${DK}" stroke-width="7" stroke-linecap="round" d="${d}"/><path fill="none" stroke="${L}" stroke-width="3" stroke-linecap="round" d="${d}"/>`;
      const art = { '-1': `<path fill="${L}" d="M37 36c0-8 5-12 11-12 7 0 12 4 12 11 0 9-8 9-8 16h-8c0-10 7-10 7-15 0-2-1-4-3-4s-3 2-3 4zM44 56h8v8h-8z"/>`, 0: `${bomb}<path fill="none" stroke="${L}" stroke-width="3" stroke-linejoin="round" d="M46 40l-5 8 8 3-5 10"/><path fill="none" stroke="${L}" stroke-width="3" stroke-linecap="round" d="M60 31c4-1 6 2 5 6"/>`, 1: bomb + fuse('M59 31c6-8 13-4 11 3s-3 12 2 16') + spark(72, 53, 8), 2: bomb + fuse('M59 31l4-4') + spark(66, 23, 13), 3: `${bomb}<path fill="none" stroke="${L}" stroke-width="3" d="M14 62h68"/><path fill="${L}" d="M17 53h5v18h-5zM74 53h5v18h-5z"/><circle cx="46" cy="62" r="4.500" fill="#ff5a4a"/>`, 4: `${bomb}<path fill="#fff3b0" d="M52 22L33 49h11l-5 22 21-29H48z" stroke="${DK}" stroke-width="2.500" stroke-linejoin="round"/>`, 5: `<path fill="none" stroke="#ff5a4a" stroke-width="4" stroke-linecap="round" d="M20 34h21M55 34h21"/><path fill="${DK}" d="M38 22c4 6 7 11 10 16 3-5 6-10 10-16l5 3c-2 7-6 14-10 20 6 7 9 14 9 24h-7c0-9-3-14-7-19-4 5-7 10-7 19h-7c0-10 3-17 9-24-4-6-8-13-10-20z"/><circle cx="48" cy="44" r="3" fill="${L}"/>`, 6: `<path fill="${DK}" d="M48 18c10 14 18 22 18 33a18 18 0 0 1-36 0c0-11 8-19 18-33z"/><g stroke="${L}" stroke-width="3.500" stroke-linecap="round"><path d="M48 37v26M37 43.500l22 13M59 43.500l-22 13"/><path stroke-width="2.500" d="M44 38l4 3 4-3M44 62l4-3 4 3"/></g>`, 7: `<circle cx="48" cy="46" r="23" fill="${DK}"/><circle cx="48" cy="46" r="18" fill="none" stroke="${L}" stroke-width="3"/><path stroke="#ff4a3c" stroke-width="5" stroke-linecap="round" d="M48 46V31"/><path stroke="${L}" stroke-width="3" stroke-linecap="round" d="M48 46V33M33 46h3M60 46h3M48 58v3"/><circle cx="48" cy="46" r="3.500" fill="${L}"/><path fill="${L}" d="M38 14l4 5h12l4-5 2 9H36z"/>` }[g.f];
      const wings = g.f >= 3 ? [-1, 1].map(q => `<path fill="url(#a)" transform="translate(48 0) scale(${q} 1)" d="M34 26l12-8-3 13 5 3-6 8 4 5-7 6 1 7-7 3z"/>`).join('') : ''; return svg(g.c, `${wings}<path fill="url(#a)" d="M24 8h48l15 27v22L72 76H24L9 57V35z"/><path fill="url(#b)" d="M27 13h42l13 23v19L69 71H27L14 55V36z"/><path fill="${g.c}" opacity=".3" d="M27 13h42l13 23H14z"/>${art}${pips}`);
    }
    const [, c] = this.ARC[i], L = mix(c, .62), X = `fill="${L}"`, art = [
      `<g transform="rotate(-35 48 42)"><path ${X} d="M32 38h32v9H32z"/><circle ${X} cx="30" cy="37" r="7"/><circle ${X} cx="30" cy="48" r="7"/><circle ${X} cx="66" cy="37" r="7"/><circle ${X} cx="66" cy="48" r="7"/></g>`,
      [-45, 45].map(a => `<g transform="rotate(${a} 48 42)"><path ${X} d="M44.500 32h7v32a3.500 3.500 0 0 1-7 0z"/><path ${X} fill-rule="evenodd" d="M43 18v9h10v-9a10 10 0 0 1 0 18H43a10 10 0 0 1 0-18z"/></g>`).join(''),
      `<path ${X} d="M27 18c1 8 5 11 10 12a22 22 0 0 1 22 0c5-1 9-4 10-12 6 9 5 17-1 23 1 14-8 23-20 23s-21-9-20-23c-6-6-7-14-1-23z"/><path fill="${DK}" d="M34 39l11 5c-1 6-10 6-11-5zM62 39l-11 5c1 6 10 6 11-5zM35 52c8 4 18 4 26 0-3 11-23 11-26 0z"/>`,
      `<path ${X} fill-rule="evenodd" d="M48 20a22 22 0 1 0 0 44 22 22 0 0 0 0-44zm0 6a16 16 0 1 1 0 32 16 16 0 0 1 0-32z"/><path ${X} d="M45.500 13h5v14h-5zM45.500 57h5v14h-5zM19 39.500h14v5H19zM63 39.500h14v5H63z"/><path ${X} d="M48 32c-6 0-9 4-9 8 0 3 1 5 3 6v5h12v-5c2-1 3-3 3-6 0-4-3-8-9-8z"/><path fill="${DK}" d="M43 39h4v4h-4zM49 39h4v4h-4z"/>`,
      `<path fill="none" stroke="${L}" stroke-width="4" stroke-dasharray="6 3" d="M66 14L54 34"/><circle ${X} cx="46" cy="47" r="16"/><path fill="${DK}" d="M36 44a11 11 0 0 1 9-8l1 3a8 8 0 0 0-7 6z"/><path ${X} d="M22 40l-7-4 8-1zM20 52l-9 2 8 5zM29 64l-5 8 9-4zM66 56l9 5-9 2z"/>`,
      `<path ${X} d="M24 28l20 9c1 12-18 11-20-9zM72 28l-20 9c-1 12 18 11 20-9z"/><path ${X} d="M24 52l6 3 6-4 6 5 6-5 6 5 6-5 6 4 6-3c-4 12-13 17-24 17s-20-5-24-17z"/><path fill="${DK}" d="M33 34l5 2-1 5zM63 34l-5 2 1 5z"/>`,
      `<circle ${X} cx="48" cy="33" r="7"/><path ${X} d="M39 42h18l4 15-5 1-3-8v18h-4V57h-2v11h-4V50l-3 8-5-1z"/><path ${X} d="M35 24l-3-12 9 6 7-9 7 9 9-6-3 12z"/><path fill="${mix(c, .1)}" d="M22 71l9-5 10 3 8-3 10 3 7-3 8 5-10 4H32z"/>` ][i];
    const wing = n => [-1, 1].map(q => `<path fill="url(#a)" transform="translate(48 ${n * 13}) scale(${q} 1)" d="M27 ${20 + n * 2}l19-${9 - n * 2}-5 13-12 6z"/>`).join(''); return svg(c, `${i > 1 ? wing(0) : ''}${i > 3 ? wing(1) : ''}${i > 4 ? wing(2) : ''}<path fill="url(#a)" d="M48 4l32 9v35c0 19-13 32-32 40-19-8-32-21-32-40V13z"/><path fill="url(#b)" d="M48 10l26 7v31c0 16-10 26-26 33-16-7-26-17-26-33V17z"/><path fill="${c}" opacity=".28" d="M48 10l26 7v18H22V17z"/>${art}${i < 6 ? `<path fill="url(#a)" stroke="${DK}" stroke-width="2" d="M30 75h36l5 8-5 8H30l-5-8z"/>${Array.from({ length: s + 1 }, (_, j) => `<path fill="#fff" d="M${46.500 + (j - s / 2) * 7} 78h3v10h-3z"/>`).join('')}` : ''}`);
  },

  /* ----- playing ----- */
  ok(m) { return m === 'bomb' || this.MODES.includes(m); },
  diff(k) { return k === 'def' ? this.placed ? clamp(Math.floor(this.dAt(this.mmr) / 4.500), 0, 3) : 1 : [0, 1, 1, 2, 2, 3, 3][this.aAt(this.pts).r]; }, // bots get better as you climb
  tier(k) { return k === 'def' ? this.dAt(this.mmr) : Math.round(this.now('arc').i / 30 * 17); }, // both ladders on the same scale, 0 to 17, for finding fair matches
  wire() { const d = this.now('def'), a = this.now('arc'); return [Math.round(this.mmr), d.none ? -1 : d.i, a.i]; },
  of(e) { // what another player's page says about them, checked
    if (e === Game.me) return this.wire(); if (!e.peer) return null; const p = Net.room && Net.room.peers().find(p => p.peer === e.peer), v = p && p.presence && p.presence.rk; if (Array.isArray(v) && [[300, 4000], [-1, 17], [0, 30]].every(([a, b], i) => Number.isInteger(v[i]) && v[i] >= a && v[i] <= b)) e.rkv = v; return e.rkv || null;
  },
  tag(e) { if (!this.cur) return ''; const v = this.of(e), k = this.cur.k; if (!v || k === 'def' && v[1] < 0) return ''; const i = k === 'def' ? v[1] : v[2], n = k === 'def' ? this.groups()[i].n : this.name(i); return `<img class="rktag" alt="${n}" title="${n}" src="${k === 'def' ? this.pic('def', i) : this.pic('arc', Math.floor(i / 5), i % 5)}">`; },
  name(i) { const a = this.ARC[Math.floor(i / 5)]; return a[3] ? `${a[0]} ${this.R[i % 5]}` : a[0]; },
  near(q, o) { return !!(o && o.r) === !!q.r && (!q.r || !Number.isInteger(o.t) || Math.abs(o.t - q.t) <= 3 + (Net.now - q.at) / 5); }, // same kind of match, and close in rank; the gap allowed grows while you wait
  begin() { const rk = Net.on === true ? !!(Net.info && Net.info.rk) : this.going; this.cur = null; if (!rk || !this.ok(Game.kind)) return store.set('rkopen', null); this.cur = { k: Game.kind === 'bomb' ? 'def' : 'arc', first: 1, beat: 0 }; },
  tick(dt) { // notes that a ranked match is going on, in case the page is closed in the middle of it
    const c = this.cur; if (!c || Game.phase === 'over') return; if (c.first) { c.first = 0; const [a, b] = Game.score, top = Math.max(a, b); c.late = c.k === 'def' ? a + b > 1 : top > Modes.cfg.lim * .15; } if ((c.beat -= dt) < 0) { c.beat = 5; store.set('rkopen', c.late ? null : { k: c.k, t: Date.now() }); try { sessionStorage.setItem('hardplastic.rk', '1'); } catch (e) { } }
  },
  shut() { store.set('rkopen', null); try { sessionStorage.removeItem('hardplastic.rk'); } catch (e) { } },
  late() { // on loading the game: a ranked match that was closed before it ended counts as lost. Another open tab may still be playing it, so it has to be old, or have been this tab
    const o = store.get('rkopen', null); let mine = false; try { mine = !!sessionStorage.getItem('hardplastic.rk'); } catch (e) { } if (!o || !['def', 'arc'].includes(o.k) || !mine && Date.now() - o.t < 20000) return; this.shut(); this.quitLoss(o.k); UI.note = 'You closed a ranked match before it ended, so it counts as a loss.';
  },
  quitLoss(k) { const r = this.settle(k, { won: 0, draw: 0, diff: 1, place: 9, mvp: 0, left: 1, solo: 0, opp: this.mmr, own: this.mmr }); Account.later(); return r; },

  /* ----- after a match. m: { won, draw, diff 0..1, place 0.. on the team, mvp, solo: no other people, own and opp: average rating, left } ----- */
  settle(k, m) {
    if (k === 'def') {
      const was = { p: this.placed && !this.away, i: this.dAt(this.mmr), r: this.mmr }, back = this.away, K = this.placed ? back ? 60 : 40 : 80, E = 1 / (1 + Math.pow(10, (m.opp - m.own) / 400)), S = m.won ? 1 : m.draw ? .5 : 0; let d = Math.round(K * (.75 + .5 * m.diff) * (S - E)); if (m.won) { d = Math.max(1, Math.round(d * (m.mvp ? 1.15 : 1))); if (m.solo) d = Math.min(d, Math.max(0, this.D0 + 15 * this.DS - 1 - this.mmr)); } else if (!m.draw) d = Math.min(-1, Math.round(d * (m.mvp ? .85 : 1))); // bots alone can't take you past Live Wire
      d = clamp(d, 300 - this.mmr, 4000 - this.mmr); const o = { rdm: 1, rdw: m.won ? 1 : 0, [d < 0 ? 'rdd' : 'rdu']: Math.abs(d) }; if (m.won) o.rdt = Math.max(0, this.day() - this.n('rdt')); this.add(o); return { k, d, was, up: this.placed && !this.away ? !was.p ? 1 : Math.sign(this.dAt(this.mmr) - was.i) : 0, fresh: !was.p && this.placed && !this.away, back };
    }
    const p = this.pts, a = this.aAt(p), st = store.get('rkstreak', 0), L = [], o = { ram: 1 }; let d = 0, shield = 0;
    if (m.won) { L.push(['Win', 60]); const pl = [20, 10, 0][m.place] || 0; if (pl) L.push([m.place ? 'Second on your team' : 'Best on your team', pl]); if (m.mvp) L.push(['MVP', 10]); const s = Math.min(30, st * 10); if (s) L.push([`${st + 1} wins in a row`, s]); d = L.reduce((q, l) => q + l[1], 0); if (m.solo) { const cut = p >= 6500 ? d : Math.ceil(d / 2); L.push(['Only bots in the match', -cut]); d -= cut; } store.set('rkstreak', st + 1); if ((st + 1) % 3 === 0 && this.shields < 2) { o.rag = 1; shield = 1; } o.raw = 1; }
    else if (m.draw) { d = 10; L.push(['Draw', 10]); }
    else { d = a.r ? -(20 + a.r * 8) : 0; L.push(['Loss', d]); if (m.left) { d -= 30; L.push(['Left the match', -30]); } else if (d && !m.place) { const h = Math.round(-d / 2); d += h; L.push(['Best on your team', h]); } if (d < 0 && !m.left && this.shields) { L.push(['Shield used', -d]); d = 0; o.ras = 1; shield = -1; } if (!a.r && !m.left) L[0][0] = 'No loss of points in Fresh Meat'; store.set('rkstreak', 0); }
    d = Math.max(-p, d); o[d < 0 ? 'rad' : 'rau'] = Math.abs(d); const b = this.aAt(p + d), peak = this.n('rap'); let pay = 0; if (b.r > peak) { for (let i = peak + 1; i <= b.r; i++) pay += this.PAY[i]; o.rap = b.r - peak; } this.add(o); if (pay) Bank.earn(pay); return { k, d, L, p, a, b, shield, pay, up: Math.sign(b.r * 5 + b.s - a.r * 5 - a.s) };
  },
  finish() { // called when the match is over, before the end screen is drawn
    const c = this.cur; this.done = null; if (!c) return; this.shut(); const g = Game, me = g.me, [a, b] = g.score, won = a > b, draw = a === b; if (c.late && !won) { this.done = { k: c.k, late: 1 }; return; }
    const val = e => c.k === 'arc' ? Ledger.score(e) : e.k * 2 + e.a - e.d * .5, us = g.ents.filter(e => e.q === 0).sort((x, y) => val(y) - val(x)), all = [...g.ents].sort((x, y) => val(y) - val(x)), avg = q => { const L = g.ents.filter(e => e.q === q).map(e => { const v = e.bot ? null : this.of(e); return v ? v[0] : 800 + (e.skill || 0) * 250; }); return L.reduce((x, y) => x + y, 0) / (L.length || 1); };
    this.done = this.settle(c.k, { won, draw, diff: Math.min(1, Math.abs(a - b) / (c.k === 'def' ? this.LEN : Modes.cfg.lim)), place: us.indexOf(me), mvp: (won ? us[0] : all[0]) === me, solo: !g.ents.some(e => e.peer && e !== me), own: avg(0), opp: avg(1) });
  },
  result() {
    const r = this.done; if (!r) return ''; if (r.late) return '<div class="rkres"><div><b>No change to your rank</b><p>You joined this match after it started, so losing it costs nothing.</p></div></div>'; const s = this.now(r.k), sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
    const head = r.fresh ? r.back ? 'Your rank is back' : 'You got your rank!' : r.up > 0 ? 'You ranked up!' : r.up < 0 ? 'You dropped a rank' : s.n; let from = r.k === 'arc' && !r.up && s.bar < 1 ? clamp((r.p - r.a.lo) / ((r.a.hi - r.a.lo) || 1), 0, 1) : 0; if (r.k === 'def' && !this.placed) from = Math.max(0, s.bar - .1);
    return `<div class="rkres${r.up > 0 ? ' up' : ''}" style="--c:${s.c}"><img alt="" src="${s.pic}"><div><b>${head}</b>${head === s.n ? '' : `<strong>${s.n}</strong>`}<div class="rkbar"><i style="--a:${from};--b:${s.bar}"></i></div><p>${s.sub}</p>${r.k === 'arc' ? `<ul>${r.L.map(([t, v]) => `<li>${t}<span>${sg(v)}</span></li>`).join('')}<li class="t">Total<span>${sg(r.d)}</span></li></ul>${r.shield > 0 ? '<p class="g">Three wins in a row: you earned a shield. It covers your next loss.</p>' : ''}${r.pay ? `<p class="g">New rank reward: ${r.pay} Scrap.</p>` : ''}` : ''}</div></div>`;
  },

  /* ----- seasons: every two months, Arcade only ----- */
  season() { const d = new Date(); return (d.getUTCFullYear() - 2026) * 6 + Math.floor(d.getUTCMonth() / 2) + 1; }, ends() { const d = new Date(); return Math.ceil((Date.UTC(d.getUTCFullYear(), Math.floor(d.getUTCMonth() / 2) * 2 + 2, 1) - d) / 864e5); },
  drop(p) { const a = this.aAt(p); return a.r > 4 ? 3000 : a.r === 4 ? 2000 + a.s * 200 : a.r === 3 ? 1000 + a.s * 200 : a.r === 2 ? 600 : a.r === 1 ? 400 : p; },
  turn() { // a new season: drop part of the way, once, and only when the account has loaded
    const n = this.season(), was = this.n('rse'); if (was >= n || Bank.state === 'load' || Bank.write && !Account.ready || this.cur) return; const p = this.pts, to = was ? this.drop(p) : p; this.add({ rse: n - was, rad: p - to }); store.set('rkstreak', 0); if (to < p) UI.note = `A new Arcade season started. You begin in ${this.aAt(to).n}.`; Account.later();
  },

  /* ----- screens ----- */
  chip(k = this.kind()) { const s = this.now(k); return `<img alt="" src="${s.pic}"><span><b>${s.n}</b><small>${s.sub}</small></span>`; },
  open(k = this.kind()) { this.tab = k; this.draw(); this.box.hidden = false; this.box.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); const n = this.box.querySelector('.me'); if (n) n.scrollIntoView({ block: 'nearest' }); },
  close() { this.box.hidden = true; }, draw() {
    const k = this.tab, s = this.now(k), D = k === 'def', w = this.n(D ? 'rdw' : 'raw'), m = this.n(D ? 'rdm' : 'ram'), sh = this.shields;
    const rows = D ? this.DEF.map(([n, c, q], f) => { const at = this.groups().findIndex(g => g.f === f), me = !s.none && this.groups()[s.i].f === f; return [n, c, this.pic('def', at + (me ? s.i - at : q - 1)), q > 1 ? 'I to III' : '', me]; }) : this.ARC.map(([n, c, at, st], r) => { const me = Math.floor(s.i / 5) === r; return [n, c, this.pic('arc', r, me ? s.i % 5 : st ? 4 : 0), `${at} points${this.PAY[r] ? `, ${this.PAY[r]} Scrap` : ''}`, me]; });
    const how = D ? [`Win ${this.WINS} ranked matches to get your first rank.`, 'Beating a stronger team moves you up more. Losing to a weaker one costs more.', 'Winning or losing by a lot of rounds counts for more than a close match.', 'Matches with only bots can take you up to Live Wire III.', `Your exact rating stays hidden. After ${this.AWAY} days without a ranked win, so does your rank, until you win again.`, `Always 3v3 on The Depot, first to ${this.LEN} rounds.`] : ['Wins give points, with extra for being the best on your team, for MVP, and for winning several in a row.', 'Losses cost points, more the higher you are. Fresh Meat never loses any.', 'Three wins in a row earn a shield, which covers one loss. You can hold two.', 'Matches with only bots give half the points, and none from Nightmare up.', `Seasons last two months. ${this.ends()} days are left, then everyone above Fresh Meat drops part of the way.`];
    this.box.innerHTML = `<div class="paper"><header><h2>Ranks</h2><div class="seg" role="group" aria-label="Which ranks"><button data-rk="def" aria-pressed="${D}">Defuse</button><button data-rk="arc" aria-pressed="${!D}">Arcade</button></div><button class="pri" data-rk="x">Close</button></header><div class="rkb"><div class="rkme" style="--c:${s.c}"><img alt="" src="${s.pic}"><h3>${s.n}</h3><div class="rkbar"><i style="--a:${s.bar};--b:${s.bar}"></i></div><p>${s.sub}</p><p>${m ? `${w} won of ${m} ranked` : 'No ranked matches yet'}${D ? '' : `. ${sh ? sh === 1 ? '1 shield' : '2 shields' : 'No shields'}`}</p></div><ol>${rows.reverse().map(([n, c, p, t, me]) => `<li class="${me ? 'me' : ''}" style="--c:${c}"><img alt="" src="${p}"><b>${n}</b><span>${me ? 'You are here' : t}</span></li>`).join('')}</ol><div class="rkhow"><h3>How it works</h3><ul>${how.map(t => `<li>${t}</li>`).join('')}<li>Leaving a ranked match early counts as a loss.</li></ul></div></div></div>`;
  },
  set(v) { Opt.rk = v ? 1 : 0; if (v && !this.ok(Opt.mode)) Opt.mode = 'tdm'; Game.applyOpt(); },
  init() {
    this.box = document.createElement('section'); this.box.id = 'ranks'; this.box.className = 'scr over'; this.box.hidden = true; this.box.setAttribute('aria-label', 'Ranks'); document.body.append(this.box); this.box.addEventListener('click', e => { const b = e.target.closest('[data-rk]'); if (!b) return; Snd.click(); if (b.dataset.rk === 'x') return this.close(); this.tab = b.dataset.rk; this.draw(); this.box.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !this.box.hidden) { e.stopImmediatePropagation(); this.close(); } }, true); if (Opt.rk && !this.ok(Opt.mode)) Opt.rk = 0;
    const r = document.createElement('button'); r.id = 'prank'; $('pstats').before(r); r.onclick = () => { Snd.click(); this.open(); };
    $('quit').addEventListener('click', () => { const c = this.cur; if (!c || Game.state !== 'play' || Game.phase === 'over' || c.late) return; this.shut(); this.cur = null; const x = this.quitLoss(c.k); UI.note = c.k === 'arc' ? `You left a ranked match: ${x.d ? `${Math.abs(x.d)} points lost` : 'it counts as a loss'}.` : 'You left a ranked match, so it counts as a loss.'; }, true); this.late();
  },
};
{
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  w(Account, 'zero', go => { const o = go(); for (const k of Ranked.KEYS) o[k] = 0; return o; });
  w(UI, 'init', go => { go(); Ranked.init(); });
  // ranked matches always use the same rules, whatever the options say; the options are put back afterwards
  w(Game, 'start', (go, ...a) => { if (!Ranked.on || Range.going || !Ranked.ok(Opt.mode)) { Ranked.going = false; return go(...a); } const o = { map: Opt.map, size: Opt.size, len: Opt.len, diff: Opt.diff }; Object.assign(Opt, { map: 'depot', size: Ranked.SIZE, len: Ranked.LEN, diff: Ranked.diff(Ranked.kind()) }); Ranked.going = true; try { return go(...a); } finally { Ranked.going = false; Object.assign(Opt, o); } });
  w(UI, 'onMatch', go => { go(); Ranked.begin(); if (Ranked.cur) { const s = Ranked.now(Ranked.cur.k); UI.toast(`Ranked match. ${s.none ? s.sub : `Your rank: ${s.n}`}`); } });
  w(Game, 'sim', (go, dt) => { go(dt); if (Ranked.cur) Ranked.tick(dt); });
  w(Game, 'leave', (go, ...a) => { if (Ranked.cur) { Ranked.shut(); Ranked.cur = null; } return go(...a); });
  w(UI, 'onOver', go => { Ranked.finish(); go(); if (Ranked.done) { $('eboard').insertAdjacentHTML('afterbegin', Ranked.result()); $('eboard').scrollTop = 0; if (Ranked.done.up > 0) setTimeout(() => Snd.jingle(true), 900); } });
  w(UI, 'pause', (go, on) => { go(on); if (on && Ranked.cur) $('quit').textContent = Ranked.cur.late ? 'Leave match' : 'Leave (counts as a loss)'; });
  // finding matches
  w(Net, 'key', go => { const k = go(); return Ranked.on && Ranked.ok(k.m) ? { m: k.m, s: Ranked.SIZE, r: 1, t: Ranked.tier(k.m === 'bomb' ? 'def' : 'arc') } : k; });
  w(Net, 'title', (go, k) => (k.r ? 'Ranked ' : '') + go(k)); w(Net, 'find', go => { go(); Ranked.box.hidden = true; });
  // the lobby and the mode screen
  w(Lobby, 'draw', go => { Ranked.turn(); go(); });
  w(ModeMenu, 'facts', go => Ranked.on ? Opt.mode === 'bomb' ? [`First to ${Ranked.LEN} rounds`, '3v3', 'Fair matches by rank'] : [`First to ${ModeMenu.mode.lim}`, `${ModeMenu.mode.t / 60} minutes`, '3v3', 'Fair matches by rank'] : go());
  w(ModeMenu, 'draw', go => {
    go(); const b = Modes.pick, on = Ranked.on; b.querySelector('header').insertAdjacentHTML('beforeend', `<div class="rksw" role="group" aria-label="Casual or ranked"><button data-rkm="0" aria-pressed="${!on}">Casual</button><button data-rkm="1" aria-pressed="${on}">Ranked</button></div>`); if (!on) return;
    for (const x of b.querySelectorAll('[data-md]')) if (!Ranked.ok(x.dataset.md)) x.remove(); b.querySelector('.mmmap').innerHTML = `<button class="rkcard" data-rkm="open">${Ranked.chip()}<i>All ranks</i></button><p>Ranked is always 3v3 on The Depot. If too few people are searching, bots fill the empty places.</p>`;
  });
  w(ModeMenu, 'press', (go, b) => { const v = b.dataset.rkm; if (!v) return go(b); Snd.click(); if (v === 'open') return Ranked.open(); Ranked.set(v === '1'); ModeMenu.draw(); Modes.pick.querySelector(`[data-rkm="${v}"]`).focus({ preventScroll: true }); });
  w(ModeMenu, 'card', go => {
    go(); const on = Ranked.on, c = $('modeopen'); let i = c.querySelector('.rkem'); if (!i) { i = document.createElement('img'); i.className = 'rkem'; i.alt = ''; c.append(i); } i.hidden = !on; c.querySelector('i').textContent = on ? 'Ranked' : 'Game mode'; c.classList.toggle('rk', on); $('play').textContent = on ? 'Ranked with bots' : 'Play with bots'; if (on) { const s = Ranked.now(); i.src = s.pic; c.querySelector('small').textContent = s.none ? s.sub : s.n; } Net.ui();
  });
  w(UI, 'setup', go => { go(); if (!Ranked.on) return; for (const f of $('setup').querySelectorAll('.fs')) if (f.querySelector('[data-k=len],[data-k=size],[data-k=diff]')) f.remove(); $('setup').insertAdjacentHTML('afterbegin', `<button type="button" id="rkopen" class="rkcard">${Ranked.chip()}<i>All ranks</i></button>`); $('rkopen').onclick = () => { Snd.click(); Ranked.open(); }; });
  w(Profile, 'draw', go => { go(); if (UI.screen === 'profile') $('prank').innerHTML = ['def', 'arc'].map(k => `<div><em>${k === 'def' ? 'Defuse' : 'Arcade'}</em>${Ranked.chip(k)}</div>`).join(''); });
  w(Ledger, 'row', (go, e, ...a) => go(e, ...a).replace('</b>', '</b>' + Ranked.tag(e)));
}
