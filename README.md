# Defuse

An 18+ round-based shooter that runs in the browser, with low-poly characters, bomb defusal and deathmatch. **It has graphic blood and dismemberment (which can be turned down in Settings) and is for adults only.**

## Run it

There is nothing to install or build. Serve the folder and open it in a browser:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000. The first load needs an internet connection, because Three.js and the fonts come from public CDNs.

## What's in it

- Bomb defusal, team deathmatch, Frontline, Domination, Hardpoint, Kill confirmed, Gun game and One shot one kill against bots, from easy to brutal
- Ten weapons with aim down sights, reload and inspect animations
- Ranked play with two separate ladders, one for Defuse and one for Arcade, from Bronze to Legend, and a Top 100 leaderboard. Outside claude.ai the leaderboard needs the newest `firestore.rules` to be published
- Lucky draws with one character, one weapon, one knife and five calling cards. There are no repeats, each pull costs more, and the eighth always finishes the set, and a shop with skin bundles and single items. Both cost Scrap, which is earned by playing and can't be bought
- A Weapons menu, a Locker and a player profile
- Touch controls for phones
- A New Year lobby (a rooftop party with fireworks) and loading screen. To put them away, remove `class="newyear"` from `<body>` in `index.html`. The Christmas lobby is still in `js/xmas.js`: load it in place of `js/newyear.js`, with `class="xmas"`

## Accounts

On claude.ai, players use their claude.ai sign-in. Anywhere else, the game has its own sign-up and log-in with an email and password, kept by [Firebase](https://firebase.google.com). Until you set it up, everyone plays as a guest and progress is saved in the browser.

To switch it on:

1. In the [Firebase console](https://console.firebase.google.com), create a project.
2. Open **Authentication**, press **Get started**, and turn on **Email/Password**.
3. Open **Firestore Database** and create a database in production mode. In its **Rules** tab, replace everything with the contents of `firestore.rules` and press **Publish**. Without these rules, saving won't work.
4. In **Project settings**, under **Your apps**, add a web app. Copy its `apiKey`, `authDomain`, `projectId` and `appId` into `js/cloud-config.js`. These values are meant to be public. Never add a service account key.
5. In **Authentication**, under **Settings**, then **Authorized domains**, add the address you host the game on, such as `yourname.github.io`.

To give your own account every item, sign up in the game and copy your User UID from **Authentication**, then **Users**. In Firestore, at the top level (not inside `data`), start a collection called `owners` and add an empty document with that UID as its ID.

The same owner account can sort every skin inside the game: open **Draws**, then **All skins**. Take out keeps it for players who already have it, Delete removes it for everyone, and both can be undone. New skins are only in the owner's Locker until they are added. This needs the newest `firestore.rules` to be published.

Each player can only read and change their own save. Progress is counted in the player's browser, so a determined player could still cheat on their own account.

## Online matches and friends

On claude.ai these work by themselves. Anywhere else they use Firebase's Realtime Database, and players need to be logged in:

1. Set up accounts as described above.
2. In the Firebase console, open **Realtime Database** and press **Create Database**. Pick a location and start in locked mode.
3. In its **Rules** tab, replace everything with the contents of `database.rules.json` and press **Publish**.
4. Copy the address shown at the top of its **Data** tab into `databaseURL` in `js/cloud-config.js`. Leave out `databaseURL` to keep online play off.

Firebase's free plan allows 100 connections at once and 10 GB of downloads a month. Each open tab that is logged in counts as one connection. Everyone who is logged in shares one lobby and can see the names of the others who are online.

One player's browser runs each match, so a determined player could cheat.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Aim and fire |
| Right click | Aim down sights, scope, or lob a grenade |
| Space / C / Shift | Jump / crouch / walk (tactical sprint in Arcade modes; on a phone, push the stick all the way up) |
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
- `js/packs.js`, `js/fx.js`, `js/finishes.js`: draws and their prices and chances, every item and weapon skins
- `js/shop.js`: the shop, what is in each bundle, and prices
- `js/body.js`, `js/avatar.js`: characters
- `js/account.js`: saving progress to an account
- `js/cloud.js`, `js/cloud-config.js`, `firestore.rules`: sign-up and log-in outside claude.ai
- `js/ranked.js`: both ranked ladders, their ranks, points and emblems
- `js/review.js`: the owner's list of every item, to add, take out or delete (Draws, then All skins). Give a prize `wait: 1` to send it there first
- `js/cloud-room.js`, `database.rules.json`: online rooms outside claude.ai
- `js/newyear.js`: the New Year lobby
- `js/xmas.js`: the Christmas lobby (not loaded now)
- `js/net.js`, `js/party.js`, `js/friends.js`: online matches and friends
