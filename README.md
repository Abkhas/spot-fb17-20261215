# Twin Canal Festival

[![license: MIT](https://img.shields.io/badge/license-MIT-1f6f73)](https://github.com/Abkhas/spot-fb17-20261215/blob/main/LICENSE)
[![game: static files](https://img.shields.io/badge/game-static%20files-c98a2b)](https://github.com/Abkhas/spot-fb17-20261215/tree/main/game)
[![differences: 795 proved](https://img.shields.io/badge/differences-795%20proved-c53d32)](https://github.com/Abkhas/spot-fb17-20261215/blob/main/tools/validate.mjs)

An original spot-the-difference game set in a painted canal festival: 11 sets, 33 scenes and 795 differences, every one a data record the validator proves is inside its panel, clickable and rendered differently in the copy.

- **game/** static files, no build step: `game/index.html` plays in desktop Chrome with no network request. All art is painted in code on canvas; nothing is an image file.
- **screenshots/** four real renders of the game at 30-50% progress: the cover, tool play, the atlas and the finale.
- **tools/validate.mjs** checks every difference record against the same data the game draws, and only prints its stamp with the number it proved: `node tools/validate.mjs`.
- **main.ts** hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

Play it locally:

```bash
node serve.ts          # http://localhost:8080
```

Controls: click either panel to find a difference; arrows move the pin and Enter pins; `H` hint, `L` lens, `1/2/3` stake, `O` lock fork, `P` pause, `M` sound.

Homepage: https://make.fun · topic: `makefun`

Licensed under the MIT license.
