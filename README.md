# Brain Rush
Phone puzzle game: twenty games, 40 levels each (180 in Juice Sort), versus computer, same phone, and online rooms (up to 6).

- `Play on phones.bat` starts the game and room server on port 7780. Phones on the same Wi-Fi open the address it prints.
- `js/logic.js` puzzle rules, `js/games.js` `js/games2.js` and `js/stackview.js` the game screens, `js/app.js` menus and matches, `js/net.js` rooms and the computer player.
- `js/stack.js` Jelly Stack rules and its computer rival, `js/logic2.js` rules for the logic, detective, crowd, globe, juice and laser games.
- `js/juice.js` holds Juice Sort from level 61 on, one level a line, and the solver its hints use. Level 60 and below are still dealt by `js/logic2.js`.
- `js/world.js` holds the Globe Chase facts, one country a line. The last part of a line is its 2026 clue; update those each year.
- `js/hints.js` works out the next step for the Hint button (solo levels; a hint adds 10 seconds, or takes 5 from timed games).
- `music/` holds the two background songs, played in turn; the list is `SONGS` in `js/app.js`.
- `js/banks.js` is generated: `node tools/make-banks.js <word packages folder>`, then `node tools/fair-ropes.js`.
- `node tools/test.js` (add 1, 2 or 3 to run one section) checks about 4,600 puzzles.
- Online rooms on the public site connect phones directly (PeerJS). Add `?p2p` to a local address to test that way.
- Optional: host `server/server.js` and set `BR.SERVER` in `js/net.js` to use your own room server instead.
