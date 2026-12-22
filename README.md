# Brain Rush
Phone puzzle game: twelve games, 40 levels each, versus computer, same phone, and online rooms (up to 6).

- `Play on phones.bat` starts the game and room server on port 7780. Phones on the same Wi-Fi open the address it prints.
- `js/logic.js` puzzle rules, `js/games.js` the twelve game screens, `js/app.js` menus and matches, `js/net.js` rooms and the computer player.
- `js/banks.js` is generated: `node tools/make-banks.js <word packages folder>`, then `node tools/fair-ropes.js`.
- `node tools/test.js` checks 2,880 puzzles.
- Online rooms on the public site connect phones directly (PeerJS). Add `?p2p` to a local address to test that way.
- Optional: host `server/server.js` and set `BR.SERVER` in `js/net.js` to use your own room server instead.
