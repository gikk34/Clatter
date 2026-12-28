# Clatter
A party word game: one letter, a ticket of categories, and a clock. Play together on separate phones, pass one phone around, play solo, or try the daily ticket.

- `index.html`: the whole game, built from `src/`
- `net.js`: passes encrypted messages between phones through free public MQTT relays
- `mqtt.min.js`: [MQTT.js](https://github.com/mqttjs/MQTT.js), MIT license, see `mqtt-LICENSE.md`
- `manifest.webmanifest`, `icon-*.png`: let phones add the site to the home screen as an app
- `src/`: categories (`cats.js`), styles and game code
