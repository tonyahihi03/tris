# MINT

My page: ranks, setup, settings, links, and what I'm playing right now.

**https://tonyahihi03.github.io/tris/**

![The opening: she takes aim before the shot](docs/opening.jpg)

Press Start and she shoots out your screen. The page is behind it.

| | |
|---|---|
| ![Home](docs/home.jpg) | ![Ranks](docs/ranks.jpg) |
| ![Settings](docs/settings.jpg) | ![The range](docs/range.jpg) |

## What's in it

- **The opening.** A five second anime clip, one cut for wide screens and one for phones. It's 3D shaded to look drawn, with the hair and scarf moved by a wind simulation. The last frame is then broken into about two hundred pieces of real glass geometry in the browser.
- **Ranks, setup, PC, settings.** She's in the rank panels and stands next to the settings, moving, with a see-through background.
- **The range.** Five baubles on my real sensitivity: `0.07° × 0.367` for each step of the mouse, corrected for your DPI. When you finish, you can send a friend a link with your time and the same five baubles. There's no server, it's all in the link.
- **Two looks.** Christmas from 1 December to 6 January, a purple sea for the rest of the year. "Let it snow" and "Dive in" put a whole world behind the page that you scroll down through. The snowy one goes from the moon, past the clouds and towers, down to a tree you can hang baubles on.
- Live Discord status through [Lanyard](https://github.com/Phineas/lanyard), a song player, and an avatar you can slash.

Keys `1` to `6` jump between sections.

## Changing things

Everything you'd normally change is in [`js/config.js`](js/config.js): the song, the season, my Discord ID, my best time in the range. Text and links are in `index.html`. Colours are at the top of `css/site.css`.

To see a look out of season, add `?season=christmas` or `?season=sea` to the address.

## Running it

There's nothing to build or install.

```sh
python3 -m http.server
```

Then open http://localhost:8000.

## Files

| File | What it does |
|---|---|
| `index.html` | the page itself |
| `css/site.css` | all the styles |
| `js/config.js` | settings, and which look is on |
| `js/site.js` | song, sounds, ink ring, scrolling, section jumps, Discord |
| `js/opening.js` | plays the opening, then breaks the glass |
| `js/range.js` | the range, loaded when you get near it |
| `js/frost.js` | the falling snow |
| `js/winter.js`, `js/sea.js` | the two worlds, loaded when you ask for them |

## Credits

"in the sea" is by Kensuke Ushio, from *Chainsaw Man – The Movie: Reze Arc*. The fonts are Shippori Mincho B1, Be Vietnam Pro and Ma Shan Zheng, all under the SIL Open Font License (see `assets/fonts`). Smooth scrolling is [Lenis](https://github.com/darkroomengineering/lenis). The girl in the opening is built on two of pixiv's free VRoid sample models, AvatarSample_A and AvatarSample_B, with new hair, eyes, colours, scarf, pistol and movement. Game emblems and product photos belong to their owners.
