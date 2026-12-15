# Memory Match

A flip-the-cards memory game for kids, made with Expo (React Native).
Easy (6 pairs) and Hard (10 pairs) levels, a move counter and a celebration when you win.
1 to 4 players take turns (find a pair and you go again). Players can type their names;
names are remembered for quick select and each name gets statistics (games, wins, pairs,
best solo score). All of this is saved only on the device, never sent anywhere.
No ads, no purchases, no tracking.

**Play it:** https://umairnk.github.io/memory-match/
On iPhone, open it in Safari, tap Share, then "Add to Home Screen".

## Changing the game
The whole game is in `App.js`. After a change, rebuild the website:

```
npm install
npx expo export --platform web
rm -rf docs && cp -r dist docs && touch docs/.nojekyll
```
Then commit and push. GitHub Pages serves the `docs` folder.
