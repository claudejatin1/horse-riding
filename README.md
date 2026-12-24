# Long Rein

A 3D open-world horse riding game that runs in the browser, built with Three.js.

**Play:** https://claudejatin1.github.io/horse-riding/

| Key | Action |
| --- | --- |
| W / S | Forward / back |
| A / D | Turn |
| Shift | Gallop |
| Space | Jump |
| E | Mount / dismount |
| C | Change camera |
| F | Free camera |
| Esc | Pause |

Touch controls appear on phones.

## Riding together

Open the menu, choose **Ride Together**, and tap **Ride with people on this Wi-Fi**. Everyone on the same network who does this lands in the same world (up to 8 riders). A five-character ride code works too, including for friends elsewhere.

Browsers connect directly to each other over WebRTC, using [Trystero](https://github.com/dmotz/trystero). Public STUN servers and public Nostr relays are used only to introduce them, so an internet connection is needed.

`index.html` is the whole game. To change it, edit the files in `source/src` (`source/vendor` holds the bundled Trystero library), run `node build.mjs` inside `source`, and copy `source/dist/horse-riding-game.html` over `index.html`.
