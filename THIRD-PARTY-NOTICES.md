# Third-party notices

Squirm bundles the components below. Everything else in this repository is
first-party, licensed under [AGPL-3.0-or-later](./LICENSE). All game art (the
critters) and audio are procedural — there are no bundled media assets.

The list is derived from the production bundle's source maps (`dist/**/*.js.map`),
not from the dependency tree: the engine declares optional peers (a Firebase /
libp2p signalling stack) that this game never imports and never ships.

| Component | Licence | Source |
|-----------|---------|--------|
| `@ben-gy/game-engine` | AGPL-3.0-or-later | https://github.com/ben-gy/gh-game-engine |
| `trystero` | MIT | https://github.com/dmotz/trystero |
| `@noble/secp256k1` | MIT | https://github.com/paulmillr/noble-secp256k1 |

`trystero` (and its transitive `@noble/secp256k1`) provide the peer-to-peer
WebRTC signalling used by the optional multiplayer rooms. They are MIT-licensed:

```
The MIT License (MIT)

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN
AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

Anonymous, cookie-less page-view counts are collected via Cloudflare Web
Analytics (a `<script>` beacon, no bundled code). The optional feedback widget is
loaded from `feedback.benrichardson.dev` (also not bundled).
