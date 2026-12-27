# MINT

My page: ranks, setup, settings, links, and what I'm playing right now.

**https://tonyahihi03.github.io/tris/**

![The opening: she fires and the screen cracks](docs/opening.jpg)

Press Start and she shoots out your screen. The page is behind it.

| | |
|---|---|
| ![Home](docs/home.jpg) | ![The PC](docs/pc.jpg) |
| ![The range](docs/range.jpg) | |

## What's in it

- **The opening.** An original character, drawn and animated in code. No video, no image files. The glass is real geometry, about two hundred pieces that each carry their bit of the last frame.
- **Ranks.** Every mark under a rank is one rank in that game's ladder, so you can tell how high it is without knowing the game.
- **The PC, drawn to count.** 240 dabs a second for the monitor next to whatever your own screen does, 8,960 dots for the graphics card's 8,960 cores, 28 hairs for the processor's 28 threads.
- **Settings.** 0.367 at 800 DPI means one full turn takes 44.5 cm. The mouse pad is 49 cm, so that's drawn across a photo of it, to scale.
- **The range.** Five targets on my real sensitivity: `0.07° × 0.367` for each step of the mouse, corrected for your DPI. When you finish, you can send a friend a link with your time and the same five targets. There's no server, it's all in the link.
- **Two looks.** Christmas from 1 December to 6 January, a purple sea for the rest of the year. "Let it snow" and "Dive in" put a whole world behind the page that you scroll down through.
- Live Discord status through [Lanyard](https://github.com/Phineas/lanyard), a song player, and an avatar you can slash.

Keys `1` to `6` jump between sections.

## Changing things

Everything you'd normally change is in [`js/config.js`](js/config.js): the song, the season, my Discord ID, my best time in the range. Text and links are in `index.html`. Colours are two lines at the top of `css/site.css`, and the drawings follow them.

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
| `js/brush.js` | the dry brush that the drawings are made with |
| `js/opening.js` | the opening |
| `js/figures.js` | the drawings in The PC and Settings |
| `js/range.js` | the range, loaded when you get near it |
| `js/frost.js` | snow on the name, and the hat |
| `js/winter.js`, `js/sea.js` | the two worlds, loaded when you ask for them |

## Credits

"in the sea" is by Kensuke Ushio, from *Chainsaw Man – The Movie: Reze Arc*. The fonts are Shippori Mincho B1, Be Vietnam Pro and Ma Shan Zheng, all under the SIL Open Font License (see `assets/fonts`). Smooth scrolling is [Lenis](https://github.com/darkroomengineering/lenis). Game emblems and product photos belong to their owners.
