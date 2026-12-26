/* Calling cards that only come out of the draws (packs.js). The pictures are img/card-<name>.webp, made from the game's own characters and weapons. */
for (const [id, pic, n, r, s] of [
  ['ccthorn', 'thorn', 'Thorn and Bloom', 'Epic', ''],
  ['cccourt', 'court', 'Night Court', 'Epic', ''],
  ['cccrescent', 'crescent', 'Crescent Moon', 'Rare', ''],
  ['ccstorm', 'storm', 'Rose Storm', 'Rare', ''],
  ['ccbleed', 'bleed', 'Bleeding Moon', 'Rare', ''],
  ['ccmagma', 'magma', 'Magma Rising', 'Epic', ''],
  ['ccknock', 'knock', 'Knockout', 'Epic', ''],
  ['ccsplit', 'split', 'Split the Earth', 'Rare', ''],
  ['ccflow', 'flow', 'Lava Flow', 'Rare', ''],
  ['ccflames', 'flames', 'Up in Flames', 'Rare', ''],
  ['ccsilent', 'silent', 'Silent Night', 'Epic', 'x'],
  ['ccelf', 'elf', 'Elf on Duty', 'Rare', 'x'],
  ['cccold', 'cold', 'Cold Snap', 'Rare', 'x'],
  ['cclane', 'lane', 'Candy Cane Lane', 'Rare', 'x'],
]) { CARDS[id] = `img/card-${pic}.webp`; PRIZES.push({ id, n, r, o: 0, k: 'card', d: 'Calling card, shown to players you kill online', ...(s ? { s } : {}) }); }
