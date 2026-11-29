# AGENTS.md — Eclipse Line (by Vega Forge)

**Eclipse Line** is a Solo-Dev V1.0 daily route-drawing chaos puzzle game by **Vega Forge** (`MsFreeLane`), built with zero bundler and zero Base64 bloat.

## Quick Run & Packaging

| Action | Command | Output |
|---|---|---|
| Local dev server | `python3 -m http.server 8080` | `http://localhost:8080` |
| Alternate server | `npm run serve` | `http://localhost:8080` |
| Itch.io bundle | `npm run zip` | `dist/eclipse-line-v1.0.zip` |

## 5 Locked Design & Gameplay Rules (Do Not Break)

| # | Locked Rule | Enforcement |
|---|---|---|
| 1 | **Zero Player Character (PC)** | Player drags from Golden Compass-Rose Origin (`y >= 0.85`) to Crescent Portal (`y <= 0.14`); runner is strictly a spinning cyan compass star (`#00E5FF`). |
| 2 | **Stealth Robber & Collapsed Watch Dock** | Robber and Robber route stay completely hidden during `phase === 'rush'`; bottom controls collapse to minimal `#watchDock` during `phase === 'watching'`. |
| 3 | **Deterministic Wildlife Timeline** | Fixed `1/60s` `simTime` accumulator drives all wildlife from `simTime = 0.0` at identical `0.50x` speed in both `rush` and `watching`. |
| 4 | **Imperfect Human-Weighted Robber AI** | `pickRobberVariant()` is weighted `85%` toward suboptimal human detours (`Panicked West Detour`, `Cautious East Flank`, `Jittery Switchback`) and pins Sigil I & II. |
| 5 | **Bio-Celestial × Scorn Aesthetic** | Dark-ink `#090A10`, `#05070C` contrast moats, `#DFB960` brass, `#00E5FF` cyan, `#FF2A5F` crimson, `#9B5CFF` violet. Zero cartoon borders, zero Base64 bloat. |

## Modular File Map

| File | Responsibility |
|---|---|
| `index.html` | Semantic layout, OpenGraph meta tags, inline SVG compass favicon, 9:16 `.stage-shell`, Speed/Casual modes, `#watchDock`, `#revealPanel`, `#assistModal`, `#helpModal`. |
| `styles.css` | Bio-Celestial × Scorn palette, `100dvh` mobile stage fit, `overscroll-behavior: none`, `-webkit-touch-callout: none`, brass corner brackets, `.no-scrollbar` `#biomeNav`, 28% `.drawing-clean` HUD fade, VEGA FORGE → ECLIPSELINE eclipse-beam intro keyframes, Calm Sky reduced motion. |
| `src/maps.js` | 6 biomes (`starbrook`, `chasm`, `docks`, `sundial`, `market`, `observatory`), `BIOME_LANDMARKS` (24 bespoke society landmarks), lore cards, and `applyMacroWorldScale()`. |
| `src/game.js` | Fixed `1/60s` simulation, `ASPECT = 16/9` hitboxes, 16-ray context steering, `0.22s` Bridge Coyote-Time, `0.095` Portal magnet, `0.92x` hazard hurtboxes, `drawBiomeSignatureFX()`, 3 Daily World Events, obstacle shake + vibration, 116 BPM progressive D-Major checkpoint synth, Assist tools (`B`, `V`, `Tab`/`Space`, 3D Stereo Sonar, 5×5 Glyphs, Calm Sky), Daily Atlas `#N`, `#duel` Ghost, XSS-safe `renderScorecard()`, permanent Shadow-Clown `🤡` tamper lock + `sendSecurityAlert`, and `GW-E101`–`GW-E108` error codes. |
| `assets/vega_forge.jpg` | Vega Forge studio intro banner (loaded via file URL, never Base64). |

## Error Code Registry (`GW-E101` – `GW-E108`)

| Code | Meaning |
|---|---|
| `GW-E101` | 2D canvas context failed to initialize |
| `GW-E102` | Deep-frozen `MAPS` schema / integrity check failed |
| `GW-E103` | Web Audio API unavailable or blocked |
| `GW-E104` | Speech Synthesis unavailable for Blind Clock-Face Briefing (`B`) |
| `GW-E105` | Speech Recognition unavailable for Voice Plotting (`V`) |
| `GW-E106` | `#duel` Ghost URL hash invalid or corrupted |
| `GW-E107` | Anti-tamper Shadow-Clown (`🤡`) triggered (`window.setScore` / save signature / clock / `isTrusted`) |
| `GW-E108` | Optional asset load fallback (`assets/vega_forge.jpg`, maps, or sprites) |
