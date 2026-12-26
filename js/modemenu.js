/* Choosing what to play: a full screen with a picture for every mode, tabs for Arcade and Defuse, and the maps underneath. The pictures
   were taken in the game itself. In the lobby, a card shows what is picked and opens this screen. */
const ModeMenu = {
  art: k => `img/modes/${k}.webp`, tm: 0,
  get mode() { return MODES[Opt.mode] || MODES.tdm; }, get map() { const m = Maps.find(Opt.map); return m ? m.name : 'The Depot'; },
  icon: k => `<svg viewBox="0 0 42 42" aria-hidden="true"><path fill-rule="evenodd" d="${Modes.ICON[k]}"/></svg>`,
  facts() { const v = this.mode; return Opt.mode === 'bomb' ? [`First to ${Opt.len} rounds`, 'No respawns', 'Buy your weapons'] : [Opt.mode === 'gun' ? 'First to finish' : `First to ${v.lim}`, `${v.t / 60} minutes`, 'Respawns', Modes.gives(Opt.mode) ? 'Weapons are given' : 'Uses your loadout']; },
  maps() { return [['depot', 'The Depot'], ['lodge', 'Snowed-in Lodge'], ...Maps.list.map(m => [m.id, m.name, m])]; },
  draw() {
    const box = Modes.pick, old = box.querySelector('.mmrow'), at = old ? old.scrollLeft : -1, old2 = box.querySelector('.mmmaps'), at2 = old2 ? old2.scrollLeft : 0, bomb = Opt.mode === 'bomb', v = this.mode;
    box.innerHTML = `<div class="mm"><header><button id="mmback" aria-label="Back to the lobby"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l2.500 2.500L12 12l5.500 5.500L15 20l-8-8z"/></svg></button><h2>Game modes</h2><div class="mmtabs" role="group" aria-label="Kind of match"><button data-mtab="arc" aria-pressed="${!bomb}">Arcade</button><button data-mtab="comp" aria-pressed="${bomb}">Defuse</button></div></header>
      <div class="mmrow${bomb ? ' one' : ''}" role="group" aria-label="Modes">${Object.keys(MODES).filter(k => (k === 'bomb') === bomb).map(k => `<button data-md="${k}" aria-pressed="${Opt.mode === k}"><img alt="" src="${this.art(k)}" draggable="false"><span>${this.icon(k)}<b>${MODES[k].n}</b></span></button>`).join('')}</div>
      <footer><div class="mminfo" aria-live="polite"><h3>${v.n}</h3><p>${v.d}</p><ul>${this.facts().map(f => `<li>${f}</li>`).join('')}</ul></div><div class="mmmap"><div class="mmmaps" role="group" aria-label="Map">${this.maps().map(([id, n, m]) => `<button data-mmap="${id}" aria-pressed="${Opt.map === id}" ${bomb && m && m.dm ? 'disabled' : ''}>${m ? '<canvas width="88" height="72"></canvas>' : `<img alt="" src="${this.art(id)}" draggable="false">`}<b>${esc(n)}</b></button>`).join('')}<button id="mmadd"><i aria-hidden="true">+</i><b>Add a map</b></button></div><p>${Opt.map === 'depot' ? 'Online matches use this map.' : 'For matches with bots. Online matches use The Depot.'}</p></div><button id="mddone">Confirm</button></footer></div>`;
    const row = box.querySelector('.mmrow'), on = row.querySelector('[aria-pressed=true]'); row.scrollLeft = at >= 0 ? at : on ? on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 : 0; box.querySelector('.mmmaps').scrollLeft = at2;
    const cv = box.querySelectorAll('canvas'); Maps.list.forEach((m, i) => { try { m.pic ||= MapKit.radar(MapKit.compile(MapKit.decode(m.code)), 1); cv[i].getContext('2d').drawImage(m.pic, 0, 0, 88, 72); } catch (e) { /* a map that can't be drawn still has its name */ } });
  },
  press(b) {
    const d = b.dataset, stay = q => { this.draw(); const n = Modes.pick.querySelector(q); n && n.focus({ preventScroll: true }); }; Snd.click();
    if (b.id === 'mmback' || b.id === 'mddone') return Modes.close(); if (b.id === 'mmadd') return Maps.open(true); if (d.mtab) { Modes.play(d.mtab === 'arc'); Modes.pick.innerHTML = ''; return stay(`[data-mtab=${d.mtab}]`); }
    if (d.md) { Opt.mode = d.md; Game.applyOpt(); return stay(`[data-md=${d.md}]`); } if (d.mmap) { Opt.map = d.mmap; store.set('opt', Opt); stay(`[data-mmap="${d.mmap}"]`); }
  },
  card() { const c = $('modeopen'); c.querySelector('img').src = this.art(Opt.mode); c.querySelector('b').textContent = this.mode.n; c.querySelector('small').textContent = `${this.map}, ${Opt.size}v${Opt.size}`; },
  init() {
    const r = document.createElement('div'); r.id = 'mrow'; $('msum').before(r); r.innerHTML = '<button id="modeopen" aria-haspopup="dialog"><img alt="" draggable="false"><span><i>Game mode</i><b></b><small></small></span></button>'; r.append($('msum')); $('modeopen').onclick = () => { Snd.click(); Modes.open(); };
  },
};
{
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  Modes.list = () => ModeMenu.draw(); w(UI, 'init', go => { ModeMenu.init(); go(); });
  w(Modes, 'close', go => { go(); $('modeopen').focus({ preventScroll: true }); });
  w(Lobby, 'sum', go => { go(); const open = $('menu').classList.contains('set'); $('msum').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h9v3H3zM16 5h5v3h-5zM12 3h4v7h-4zM3 16h4v3H3zM11 16h10v3H11zM7 14h4v7H7z"/></svg><b>${open ? 'Done' : 'Options'}</b>`; ModeMenu.card(); });
  w(Maps, 'close', go => { go(); if (!Modes.pick.hidden) ModeMenu.draw(); });
}
