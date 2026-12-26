/* Ranked. Two ladders with the same ranks that never mix:
   Defuse works like a hidden rating: 19 groups, no rank shown until you have won 10 ranked matches. What you gain or lose depends on how strong
   the other team was and on the round difference. After 30 days away the rank is hidden until your next win.
   Arcade works on points you can see: nine ranks, seven of them in five steps, with streaks, shields, rewards and a partial reset every two months.
   Above both is Top 100: Legends who are among the hundred best players on the shared leaderboard (ranks/<player id>).
   Everything else is stored as counters that only go up (points won, points lost...), so progress from several devices adds up like the other stats. */
const Ranked = {
  MODES: ['tdm', 'dom', 'hp', 'kc'], LEN: 8, SIZE: 3, WINS: 10, AWAY: 30, KEYS: ['rdu', 'rdd', 'rdw', 'rdm', 'rdt', 'rau', 'rad', 'raw', 'ram', 'rag', 'ras', 'rap', 'rse'], cur: null, tab: 'def', box: null,
  RANKS: [['Bronze', '#c98a58'], ['Silver', '#b9c0c6'], ['Gold', '#e8b545'], ['Platinum', '#9fb4c4'], ['Diamond', '#4cc3ee'], ['Master', '#a55cf0'], ['Grandmaster', '#f0394c'], ['Champion', '#8f5cff'], ['Legend', '#ffc65a'], ['Top 100', '#8a4dff']], TOP: 9,
  STEPS: [3, 3, 3, 3, 3, 1, 1, 1, 1], // Defuse: groups in each rank
  ARC: [[0, 200], [1000, 200], [2000, 200], [3000, 300], [4500, 300], [6000, 300], [7500, 300], [9000, 0], [10500, 0]], // Arcade: points where the rank starts, points to a step
  R: ['I', 'II', 'III', 'IV', 'V'], D0: 700, DS: 70, PAY: [0, 100, 150, 200, 300, 400, 500, 600, 800],
  get on() { return !!Opt.rk; }, kind: () => Opt.mode === 'bomb' ? 'def' : 'arc', day: () => Math.floor(Date.now() / 864e5),
  get S() { return Profile.stats; }, n(k) { return Math.floor(cNum(this.S[k], 0, 1e9, 0)); }, add(o) { const s = { ...this.S }; for (const k in o) s[k] = Math.floor(cNum(s[k], 0, 1e9, 0)) + Math.max(0, Math.round(o[k])); store.set('stats', s); },

  /* ----- where you stand ----- */
  get mmr() { return clamp(1000 + this.n('rdu') - this.n('rdd'), 300, 4000); }, get pts() { return Math.max(0, this.n('rau') - this.n('rad')); }, get shields() { return clamp(this.n('rag') - this.n('ras'), 0, 2); },
  get placed() { return this.n('rdw') >= this.WINS; }, get away() { return this.placed && this.day() - this.n('rdt') > this.AWAY; },
  groups() { return this.GL ||= this.STEPS.flatMap((k, f) => Array.from({ length: k }, (_, s) => ({ n: this.RANKS[f][0] + (k > 1 ? ` ${this.R[s]}` : ''), c: this.RANKS[f][1], f, s, k }))); },
  dAt(r) { return clamp(Math.floor((r - this.D0) / this.DS), 0, 18); },
  aAt(p) { let r = 0; while (r < 8 && p >= this.ARC[r + 1][0]) r++; const [n, c] = this.RANKS[r], [at, st] = this.ARC[r], s = st ? Math.min(4, Math.floor((p - at) / st)) : 0; return { r, s, n: st ? `${n} ${this.R[s]}` : n, c, lo: at + s * st, hi: st ? at + (s + 1) * st : r < 8 ? this.ARC[r + 1][0] : 0 }; },
  now(k = this.kind()) { // { i, name, sub, pic, bar } for the ladder k
    const T = this.RANKS[this.TOP], at = this.place(k);
    if (k === 'def') { if (!this.placed) { const w = this.n('rdw'); return { none: 1, n: 'Unranked', sub: `${this.WINS - w} more ${w === 9 ? 'win' : 'wins'} for your rank`, pic: this.pic(-1), bar: w / this.WINS, c: '#8b9299' }; } if (this.away) return { none: 1, n: 'Rank hidden', sub: 'Win a ranked match to show it again', pic: this.pic(-1), bar: 0, c: '#8b9299' }; const i = this.dAt(this.mmr), g = this.groups()[i]; return at ? { i, top: at, n: T[0], c: T[1], sub: `Number ${at} on the leaderboard`, pic: this.pic(this.TOP), bar: 1 } : { i, n: g.n, c: g.c, sub: i < 18 ? `Group ${i + 1} of 19` : 'Only Top 100 is higher', pic: this.pic(g.f), bar: (i + 1) / 19 }; }
    const p = this.pts, a = this.aAt(p), i = a.r * 5 + a.s; return at ? { i, top: at, n: T[0], c: T[1], sub: `${p} points, number ${at}`, pic: this.pic(this.TOP), bar: 1 } : { i, n: a.n, c: a.c, sub: a.hi ? `${p} points, ${a.hi - p} to go` : `${p} points`, pic: this.pic(a.r), bar: a.hi ? (p - a.lo) / (a.hi - a.lo) : 1 };
  },

  /* ----- the leaderboard: one small public record per player, { n: name, d: Defuse rating, a: season and Arcade points, t: day }. Only that player can write it ----- */
  board: { def: null, arc: null, at: 0, err: '', busy: false }, SEAS: 1e6,
  place(k) { const L = this.board[k]; if (!L || (k === 'def' ? this.dAt(this.mmr) < 18 : this.pts < this.ARC[8][0])) return 0; return L.findIndex(p => p.me) + 1; },
  async fetch(force) {
    const B = this.board, db = Review.db; if (!db || B.busy || !force && Date.now() - B.at < 3e5) return; B.busy = true; B.at = Date.now();
    try {
      const get = f => db.collection('ranks').orderBy(f, 'desc').limit(100).get(), [D, A] = await Promise.all([get('d'), get('a')]), row = (d, f) => { const v = d.data() || {}; return { id: d.id, me: d.id === Bank.uid, n: typeof v.n === 'string' && v.n.trim() ? v.n.slice(0, 16) : 'Player', v: Math.floor(cNum(v[f], 0, 1e12, 0)), t: cNum(v.t, 0, 1e6, 0) }; }, se = this.season() * this.SEAS;
      B.def = D.docs.map(d => row(d, 'd')).filter(p => p.v > 0 && p.v <= 4000 && this.day() - p.t <= this.AWAY); B.arc = A.docs.map(d => row(d, 'a')).filter(p => p.v > se && p.v < se + this.SEAS).map(p => ({ ...p, v: p.v - se })); B.err = '';
    } catch (e) { B.err = Cloud.live && e && e.code === 'permission-denied' ? "The leaderboard isn't switched on yet. The game's owner needs to publish the newest rules from firestore.rules in Firebase." : "The leaderboard can't be reached right now."; }
    B.busy = false; if (!this.box.hidden) this.draw(); if (UI.screen === 'menu') Lobby.draw(); else if (UI.screen === 'profile') Profile.draw();
  },
  async post() { // tell the leaderboard where you are now
    if (!Bank.write || !Account.ready || !Review.db) return; const d = this.placed && !this.away ? Math.round(this.mmr) : 0, a = this.season() * this.SEAS + this.pts, sig = [Opt.name, d, a].join(); if (sig === this.sent || !d && !this.pts) return; this.sent = sig;
    try { await Review.db.doc('ranks/' + Bank.uid).set({ n: (Opt.name || 'Player').slice(0, 16), d, a, t: d ? this.n('rdt') : this.day() }); await this.fetch(true); } catch (e) { this.sent = ''; }
  },

  pic: i => `img/rank-${i < 0 ? 'none' : ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'master', 'grandmaster', 'champion', 'legend', 'top'][i]}.webp`,

  /* ----- playing ----- */
  ok(m) { return m === 'bomb' || this.MODES.includes(m); },
  diff(k) { return k === 'def' ? this.placed ? clamp(Math.floor(this.dAt(this.mmr) / 4.750), 0, 3) : 1 : [0, 1, 1, 2, 2, 3, 3, 3, 3][this.aAt(this.pts).r]; }, // bots get better as you climb
  tier(k) { return k === 'def' ? this.dAt(this.mmr) : Math.round(this.now('arc').i / 40 * 18); }, // both ladders on the same scale, 0 to 18, for finding fair matches
  wire() { const d = this.now('def'), a = this.now('arc'); return [Math.round(this.mmr), d.none ? -1 : d.i, a.i, (d.top ? 1 : 0) + (a.top ? 2 : 0)]; },
  of(e) { // what another player's page says about them, checked
    if (e === Game.me) return this.wire(); if (!e.peer) return null; const p = Net.room && Net.room.peers().find(p => p.peer === e.peer), v = p && p.presence && p.presence.rk; if (Array.isArray(v) && [[300, 4000], [-1, 18], [0, 40], [0, 3]].every(([a, b], i) => Number.isInteger(v[i]) && v[i] >= a && v[i] <= b)) e.rkv = v; return e.rkv || null;
  },
  tag(e) { if (!this.cur) return ''; const v = this.of(e), k = this.cur.k; if (!v || k === 'def' && v[1] < 0) return ''; const D = k === 'def', i = D ? v[1] : v[2], top = v[3] & (D ? 1 : 2) && i >= (D ? 18 : 40), n = top ? this.RANKS[this.TOP][0] : D ? this.groups()[i].n : this.name(i); return `<img class="rktag" alt="${n}" title="${n}" src="${this.pic(top ? this.TOP : D ? this.groups()[i].f : Math.floor(i / 5))}">`; },
  name(i) { const r = Math.floor(i / 5); return this.RANKS[r][0] + (this.ARC[r][1] ? ` ${this.R[i % 5]}` : ''); },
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
      const was = { p: this.placed && !this.away, i: this.dAt(this.mmr), r: this.mmr }, back = this.away, K = this.placed ? back ? 60 : 40 : 80, E = 1 / (1 + Math.pow(10, (m.opp - m.own) / 400)), S = m.won ? 1 : m.draw ? .5 : 0; let d = Math.round(K * (.75 + .5 * m.diff) * (S - E)); if (m.won) { d = Math.max(1, Math.round(d * (m.mvp ? 1.15 : 1))); if (m.solo) d = Math.min(d, Math.max(0, this.D0 + 15 * this.DS - 1 - this.mmr)); } else if (!m.draw) d = Math.min(-1, Math.round(d * (m.mvp ? .85 : 1))); // bots alone can't take you past Diamond
      d = clamp(d, 300 - this.mmr, 4000 - this.mmr); const o = { rdm: 1, rdw: m.won ? 1 : 0, [d < 0 ? 'rdd' : 'rdu']: Math.abs(d) }; if (m.won) o.rdt = Math.max(0, this.day() - this.n('rdt')); this.add(o); return { k, d, was, up: this.placed && !this.away ? !was.p ? 1 : Math.sign(this.dAt(this.mmr) - was.i) : 0, fresh: !was.p && this.placed && !this.away, back };
    }
    const p = this.pts, a = this.aAt(p), st = store.get('rkstreak', 0), L = [], o = { ram: 1 }; let d = 0, shield = 0;
    if (m.won) { L.push(['Win', 60]); const pl = [20, 10, 0][m.place] || 0; if (pl) L.push([m.place ? 'Second on your team' : 'Best on your team', pl]); if (m.mvp) L.push(['MVP', 10]); const s = Math.min(30, st * 10); if (s) L.push([`${st + 1} wins in a row`, s]); d = L.reduce((q, l) => q + l[1], 0); if (m.solo) { const cut = p >= this.ARC[5][0] ? d : Math.ceil(d / 2); L.push(['Only bots in the match', -cut]); d -= cut; } store.set('rkstreak', st + 1); if ((st + 1) % 3 === 0 && this.shields < 2) { o.rag = 1; shield = 1; } o.raw = 1; }
    else if (m.draw) { d = 10; L.push(['Draw', 10]); }
    else { d = a.r ? -(20 + a.r * 6) : 0; L.push(['Loss', d]); if (m.left) { d -= 30; L.push(['Left the match', -30]); } else if (d && !m.place) { const h = Math.round(-d / 2); d += h; L.push(['Best on your team', h]); } if (d < 0 && !m.left && this.shields) { L.push(['Shield used', -d]); d = 0; o.ras = 1; shield = -1; } if (!a.r && !m.left) L[0][0] = 'No loss of points in Bronze'; store.set('rkstreak', 0); }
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
  drop(p) { const { r, s } = this.aAt(p); return r > 2 ? this.ARC[r - 2][0] + s * this.ARC[r - 2][1] : r === 2 ? 600 : r === 1 ? 400 : p; },
  turn() { // a new season: drop part of the way, once, and only when the account has loaded
    const n = this.season(), was = this.n('rse'); if (was >= n || Bank.state === 'load' || Bank.write && !Account.ready || this.cur) return; const p = this.pts, to = was ? this.drop(p) : p; this.add({ rse: n - was, rad: p - to }); store.set('rkstreak', 0); if (to < p) UI.note = `A new Arcade season started. You begin in ${this.aAt(to).n}.`; Account.later();
  },

  /* ----- screens ----- */
  chip(k = this.kind()) { const s = this.now(k); return `<img alt="" src="${s.pic}"><span><b>${s.n}</b><small>${s.sub}</small></span>`; },
  open(k = this.kind()) { this.tab = k; this.fetch(); this.draw(); this.box.hidden = false; this.box.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); const n = this.box.querySelector('.me'); if (n) n.scrollIntoView({ block: 'nearest' }); },
  close() { this.box.hidden = true; },
  draw() {
    const k = this.tab, D = k === 'def'; this.box.innerHTML = `<div class="paper"><header><h2>Ranks</h2><div class="seg" role="group" aria-label="What to show">${[['def', 'Defuse'], ['arc', 'Arcade'], ['top', 'Top 100']].map(([v, t]) => `<button data-rk="${v}" aria-pressed="${v === k}">${t}</button>`).join('')}</div><button class="pri" data-rk="x">Close</button></header>${k === 'top' ? this.tops() : this.ladder(D)}</div>`;
  },
  ladder(D) {
    const s = this.now(D ? 'def' : 'arc'), w = this.n(D ? 'rdw' : 'raw'), m = this.n(D ? 'rdm' : 'ram'), sh = this.shields, at = s.top ? this.TOP : s.none ? -1 : D ? this.groups()[s.i].f : Math.floor(s.i / 5);
    const rows = this.RANKS.map(([n, c], r) => [n, c, r === this.TOP ? 'The 100 best Legends' : D ? this.STEPS[r] > 1 ? 'I to III' : '' : `${this.ARC[r][0]} points${this.PAY[r] ? `, ${this.PAY[r]} Scrap` : ''}`, r]);
    const how = D ? [`Win ${this.WINS} ranked matches to get your first rank.`, 'Beating a stronger team moves you up more. Losing to a weaker one costs more.', 'Winning or losing by a lot of rounds counts for more than a close match.', 'Matches with only bots can take you up to Diamond III.', `Your exact rating stays hidden. After ${this.AWAY} days without a ranked win, so does your rank, until you win again.`, `Always 3v3 on The Depot, first to ${this.LEN} rounds.`] : ['Wins give points, with extra for being the best on your team, for MVP, and for winning several in a row.', 'Losses cost points, more the higher you are. Bronze never loses any.', 'Three wins in a row earn a shield, which covers one loss. You can hold two.', 'Matches with only bots give half the points, and none from Master up.', `Seasons last two months. ${this.ends()} days are left, then everyone above Bronze drops part of the way.`];
    return `<div class="rkb"><div class="rkme" style="--c:${s.c}"><img alt="" src="${s.pic}"><h3>${s.n}</h3><div class="rkbar"><i style="--a:${s.bar};--b:${s.bar}"></i></div><p>${s.sub}</p><p>${m ? `${w} won of ${m} ranked` : 'No ranked matches yet'}${D ? '' : `. ${sh ? sh === 1 ? '1 shield' : '2 shields' : 'No shields'}`}</p></div><ol>${rows.reverse().map(([n, c, t, r]) => `<li class="${r === at ? 'me' : ''}" style="--c:${c}"><img alt="" src="${this.pic(r)}"><b>${n}</b><span>${r === at ? 'You are here' : t}</span></li>`).join('')}</ol><div class="rkhow"><h3>How it works</h3><ul>${how.map(t => `<li>${t}</li>`).join('')}<li>Leaving a ranked match early counts as a loss.</li><li>Top 100 is for Legends who are among the 100 best on the leaderboard.</li></ul></div></div>`;
  },
  tops() {
    const B = this.board, col = (k, t) => { const L = B[k]; return `<div><h3>${t}</h3>${L && L.length ? `<ol>${L.map((p, i) => { const D = k === 'def', q = D ? this.groups()[this.dAt(p.v)] : this.aAt(p.v), leg = (D ? q.f : q.r) === 8; return `<li class="${p.me ? 'me' : ''}" style="--c:${leg ? this.RANKS[this.TOP][1] : q.c}"><em>${i + 1}</em><img alt="" src="${this.pic(leg ? this.TOP : D ? q.f : q.r)}"><b>${esc(p.n)}</b><span>${D ? leg ? 'Top 100' : q.n : `${p.v} points`}</span></li>`; }).join('')}</ol>` : `<p>${B.err || (B.busy ? 'Loading the leaderboard.' : !Review.db ? 'Log in to see the leaderboard.' : k === 'def' ? 'Nobody has a Defuse rank yet. Be the first.' : 'Nobody has Arcade points this season yet. Be the first.')}</p>`}</div>`; }; return `<div class="rkb rkt">${col('def', 'Defuse')}${col('arc', 'Arcade')}</div>`;
  },
  set(v) { Opt.rk = v ? 1 : 0; if (v && !this.ok(Opt.mode)) Opt.mode = 'tdm'; Game.applyOpt(); },
  init() {
    this.box = document.createElement('section'); this.box.id = 'ranks'; this.box.className = 'scr over'; this.box.hidden = true; this.box.setAttribute('aria-label', 'Ranks'); document.body.append(this.box); this.box.addEventListener('click', e => { const b = e.target.closest('[data-rk]'); if (!b) return; Snd.click(); if (b.dataset.rk === 'x') return this.close(); this.tab = b.dataset.rk; if (this.tab === 'top') this.fetch(); this.draw(); this.box.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); });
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
  w(Lobby, 'draw', go => { Ranked.turn(); Ranked.fetch(); go(); });
  w(Account, 'save', async go => { const r = await go(); if (!Account.err) Ranked.post(); return r; });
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
