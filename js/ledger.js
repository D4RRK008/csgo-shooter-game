/* The scoreboard of the Arcade modes: two bars that fill toward the score limit with the clock between them, blue for your team and red
   for the other, and a full board with everyone's score. On phones, tapping the bars opens it. Bomb defusal keeps its row of squares. */
const Ledger = {
  US: '#58b0ff', THEM: '#ff5a4d', PTS: { dom: 200, hp: 10, kc: 50 }, c: ['', ''], was: null,
  get on() { return Game.state === 'play' ? Game.mode === 'tdm' : Opt.mode !== 'bomb'; },
  tint(e) { return Game.mode === 'tdm' ? (e.q ? this.THEM : this.US) : SIDE[e.team].c; },
  score(e) { return e.k * 100 + e.a * 25 + (e.o || 0) * (this.PTS[Modes.k] || 0); },
  rank(L) { const g = Modes.k === 'gun'; return [...L].sort((a, b) => (g ? (b.gs || 0) - (a.gs || 0) : 0) || this.score(b) - this.score(a) || b.k - a.k || a.d - b.d); },
  word(over) { const [a, b] = Game.score; return over ? (a > b ? 'Victory' : a < b ? 'Defeat' : 'Draw') : a > b ? 'Winning' : a < b ? 'Losing' : 'Tied'; },
  badge(q) { return Tiles.BADGE[Game.sq[q]]; },
  bars() {
    if (this.was !== this.on) { this.was = this.on; document.body.classList.toggle('cod', this.on); } if (!this.on) return false;
    const play = Game.state === 'play', lim = play ? Modes.cfg.lim : 40; [0, 1].forEach(q => { const n = play ? Game.score[q] : [24, 18][q], k = Math.min(1, n / lim), s = `${k}|${play ? Game.sq[q] : q}`; if (this.c[q] === s) return; this.c[q] = s; const el = $('s' + q); el.lastChild.style.transform = `scaleX(${k})`; el.children[2].style.backgroundImage = `url('${play ? this.badge(q) : Tiles.BADGE[q ? 'atk' : 'def']}')`; }); return true;
  },
  row(e, i, best, live) {
    const p = Tiles.look(e), b = p.banner && BANNERS[p.banner], f = p.pfp && PFPS[p.pfp], h = Modes.head();
    return `<tr class="${e === Game.me ? 'me' : ''} ${live && !e.alive ? 'dead' : ''}"><td>${i + 1}</td><th scope="row"${b ? ` style="background-image:linear-gradient(90deg,rgba(12,15,20,.86),rgba(12,15,20,.3)),url('${b}')"` : ''}><div><img alt="" src="${f || this.badge(e.q)}"><b>${esc(e.name)}</b>${e === best ? '<em>MVP</em>' : ''}</div></th><td>${this.score(e)}</td><td>${e.k}<s>/</s>${e.d}<s>/</s>${e.a}</td>${h ? `<td>${Modes.cell(e)}</td>` : ''}</tr>`;
  },
  table(live) {
    const h = Modes.head(), [a, b] = Game.score, t = Math.max(0, Math.ceil(Game.clock)), best = live ? null : this.rank(a === b ? Game.ents : Game.ents.filter(e => e.q === (a > b ? 0 : 1)))[0];
    return `<div class="cb"><header><svg viewBox="0 0 42 42" aria-hidden="true"><path fill-rule="evenodd" d="${Modes.ICON[Modes.k]}"/></svg><h3>${Modes.cfg.n}</h3><strong class="${a > b ? 'up' : a < b ? 'dn' : ''}">${this.word(!live)}</strong><span>First to ${Modes.cfg.lim}${live ? `, ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} left` : ''}</span></header><div class="cbt">${[0, 1].map(q => `<section class="q${q}"><h4><img alt="" src="${this.badge(q)}">${q ? 'Enemy team' : 'Your team'}<b>${Game.score[q]}</b></h4><table><tr><th scope="col" aria-label="Place">#</th><th scope="col">Player</th><th scope="col">Score</th><th scope="col">K / D / A</th>${h ? `<th scope="col">${h}</th>` : ''}</tr>${this.rank(Game.ents.filter(e => e.q === q)).map((e, i) => this.row(e, i, best, live)).join('')}</table></section>`).join('')}</div></div>`;
  },
};
{
  for (const q of [0, 1]) $('s' + q).insertAdjacentHTML('beforeend', '<i aria-hidden="true"></i><u aria-hidden="true"></u>');
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  w(Tiles, 'draw', go => { if (!Ledger.bars()) go(); }); w(Tiles, 'sample', go => { go(); if (Game.state !== 'play') Ledger.bars(); });
  w(UI, 'tables', (go, live) => Game.mode === 'tdm' ? Ledger.table(live) : go(live));
  addEventListener('pointerdown', e => { // the bars sit under the layer that follows your thumbs, so the touch is caught first
    if (!TOUCH || !Ledger.on || Game.state !== 'play' || UI.screen || HudEdit.on || e.target.id !== 'touch') return; const r = $('mid').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top - 8 || e.clientY > r.bottom + 6) return; e.stopImmediatePropagation(); UI.board($('board').hidden);
  }, { capture: true });
}
