# Chronicle Aperture (G0576)

An illuminated-manuscript 2D arcade game built with HTML5 Canvas, CSS3, and modular vanilla JavaScript.

- **Play Online (GitHub Pages):** https://mknaveen24ai-source.github.io/Chronicle-/
- **Repository:** https://github.com/mknaveen24ai-source/Chronicle-
- **Category:** Arcade (Iris-Focus Parchment-Seal Mechanism)

---

## Game Concept

Set across gilded medieval manuscript folios, **Chronicle Aperture** puts you in control of an ancient brass-and-vellum shutter iris. Silhouettes glide along gear-driven conveyor tracks toward the central focal ring while candlelight steadily fades and creeping marginalia ink drifts inward from the borders.

Align the aperture's sighting notch with each silhouette's orientation seal and snap the shutter before it escapes—while shielding the open slit from incoming ink and adapting whenever **every 3rd successful capture reverses adjacent conveyor directions**.

---

## Controls

| Action | Keyboard | Mouse / Touch |
| --- | --- | --- |
| Rotate Counterclockwise | `A` / `Left Arrow` | Hold **Rotate Left** button or drag around the ring |
| Rotate Clockwise | `D` / `Right Arrow` | Hold **Rotate Right** button or drag around the ring |
| Activate Aperture & Capture | `Space` | Click **Activate Seal** or click the central aperture |
| Pause / Resume | `Esc` | Click the HUD Pause (`❚❚`) button |
| Instant Restart | `R` | Click Restart on Pause, Game Over, or Victory screens |

---

## Levels & Core Mechanics

1. **Level I — The Illuminated Chamber**
   - Guided tutorial chamber introducing aperture rotation, focal-zone timing, candlelight drain, gradual marginalia ink, and the first conveyor reversals.
   - Target: **6 captures** (triggers conveyor reversals on captures #3 and #6).
2. **Level II — The Last Illumination**
   - High-pressure finale featuring dual upper & lower conveyor rails, faster silhouettes, tighter alignment tolerance, faster candlelight decay, and curving marginalia ink tendrils.
   - Target: **9 captures** (triggers conveyor reversals on captures #9, #12, and #15).
3. **Every 3rd Activation Conveyor Reversal**
   - Every 3rd successful aperture capture reverses adjacent conveyor gears and active silhouette travel directions while unleashing an ink-purging shockwave, indicated on the HUD activation pips, conveyor direction badge, canvas toast, and audio chime.
4. **Win & Lose Conditions**
   - **Victory:** Complete both Folio I and Folio II.
   - **Game Over:** Candlelight reaches `0%`, Marginalia Ink Danger reaches `100%`, or 3 misaligned activations fracture the parchment seal.

---

## Project Structure

```text
chronicle-aperture/
├── index.html
├── package.json
├── README.md
├── .gitignore
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── game.js
│   ├── player.js
│   ├── renderer.js
│   ├── aperture.js
│   ├── silhouette.js
│   ├── conveyor.js
│   ├── ink.js
│   ├── particles.js
│   ├── textures.js
│   ├── audio.js
│   ├── levels.js
│   └── ui.js
├── assets/
│   ├── images/
│   └── audio/
└── tests/
    └── game.test.js
```

---

## Running Locally & Testing

Serve the project over HTTP (required for ES modules):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

Run the automated Node unit and gameplay simulation test suite:

```bash
npm test
```
