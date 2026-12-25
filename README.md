# Icon Fit

See how a phone crops your app icon, then save it in the sizes you need. Your image stays on your device.

**[Open Icon Fit](https://vyvanse.beer/icon-fit/)**, or save the [HTML file](https://github.com/dexedrne/icon-fit/releases/latest/download/icon-fit.html) to use it offline.

<img src="docs/preview.png" width="460" alt="The same icon previewed in a square, rounded square and circle">

Pick a PNG, JPG or WebP up to 12 MB, set the scale and background, and download

- 180 px for an Apple touch icon
- 192 and 512 px for a web app manifest

Every download is a square PNG. Transparent parts get your background color. The masks are only previews, so check the icon on your phone before you ship it.

## Change it

Everything is in [index.html](index.html). Try your version by hand: a rectangular image at 65% should stay centered in all three previews, and an unreadable file should leave your last good preview in place.

Tests for the export buttons: `node --test`.

More tools for mobile web games: [dexedrne.github.io/tools](https://dexedrne.github.io/tools/#mobile)

MIT, see [LICENSE](LICENSE).
