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

## Install it

On the [live page](https://claudejatin1.github.io/horse-riding/), choose **Install app** or **Add to Home screen** in the browser menu. On an iPhone use Share, then *Add to Home Screen*. The game gets its own icon, opens full screen and works offline. Riding together still needs a connection.

`manifest.webmanifest`, `icons/` and `sw.js` make this work. `sw.js` fetches new files whenever there is a connection, so it needs no change when the game is updated.

## Animals

Choose **Select Animal** to ride a horse (8 breeds), zebra, camel, elephant, tiger, lion, giraffe, bull or stag. Each has its own body, coats, call, speed, stamina and jump. Other riders see the animal you picked. In the gate race every animal has the same speed.

## Riding together

Up to 6 people ride together, each on their own device. One chooses **Ride Together** and creates a ride, the others scan its QR code or type the 5-character code. The host picks the game (gate race, horseshoe hunt or free ride), the place, season and weather, and starts it.

- Players need the hosted page and internet to meet. Public MQTT brokers introduce the devices, with every message encrypted by a key made from the ride code. After that the devices link directly with WebRTC.
- If a router blocks direct links (common on guest Wi-Fi), the ride goes through those brokers instead, at a lower update rate.
- `source/src/11-link.js` holds the connection and comes from [Thunderwake](https://github.com/claudejatin1/thor). `source/src/12-net.js` holds the rooms, matches and other riders. `source/test/net.mjs` plays three browsers together.

`index.html` is the whole game. To change it, edit the files in `source/src` (`source/vendor` holds the bundled QR code library), run `node build.mjs` inside `source`, and copy `source/dist/horse-riding-game.html` over `index.html`.
