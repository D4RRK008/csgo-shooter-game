# Hard Plastic

An 18+ round-based shooter that runs in the browser, with low-poly characters, bomb defusal and deathmatch. **It has graphic blood and dismemberment (which can be turned down in Settings) and is for adults only.**

## Run it

There is nothing to install or build. Serve the folder and open it in a browser:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000. The first load needs an internet connection, because Three.js and the fonts come from public CDNs.

## What's in it

- Bomb defusal and deathmatch against bots, from easy to brutal
- Nine weapons with aim down sights, reload and inspect animations
- Item packs with characters, weapon skins, banners and sprays. Packs cost Scrap, which is earned by playing and can't be bought
- A Weapons menu, a Locker and a player profile
- Touch controls for phones

## What needs claude.ai

Accounts, friends, parties, online matches and online chat use services that claude.ai gives to the page. Hosted anywhere else, the game still plays against bots and saves progress in the browser, but those online features are switched off.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Aim and fire |
| Right click | Aim down sights, scope, or lob a grenade |
| Space / C / Shift | Jump / crouch / walk |
| R / F | Reload / inspect |
| E | Plant, defuse or pick up |
| B | Buy menu |
| 1 to 4, Q | Switch weapon |
| T | Spray |

The full list is in Settings.

## Where things are

- `index.html`: the page and the order the scripts load in
- `css/game.css`: all styling
- `js/game.js`: match rules, movement, shooting and bots
- `js/weapons.js`, `js/models.js`: weapon stats and shapes
- `js/packs.js`, `js/fx.js`, `js/finishes.js`: pack items, odds and weapon skins
- `js/body.js`, `js/avatar.js`: characters
- `js/net.js`, `js/party.js`, `js/friends.js`, `js/account.js`: online features
