# Clockwork Cadence

A single-screen 2D mechanical puzzle game foundation built with HTML, CSS, vanilla JavaScript, and the HTML5 Canvas API. Gameplay systems are intentionally out of scope for this phase.

## Run locally

Serve the project root over HTTP so the browser can load JavaScript modules:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`.

The canvas uses a fixed logical resolution of 1000 × 600 and scales proportionally to fit the available screen width.

## Foundation modules

- `js/config.js` contains the canvas, palette, timing, and state configuration.
- `js/game.js` manages validated game-state transitions and active play time.
- `js/renderer.js` draws the pocket-watch environment and current state.
- `js/mechanical-components.js` provides reusable decorative rings, gears, screws, rods, and engraved marks.
- `js/input.js` tracks pointer, click, and keyboard input and supports cleanup.
- `js/main.js` connects the modules with a capped-delta, fixed-step animation loop.

Press **Enter** to move from the menu into the empty play state. Press **Escape** to pause or resume. These controls only exercise the state foundation; puzzle gameplay is not implemented yet.

The watch housing and metal detailing frame a clear central playfield reserved for future gameplay. All gear and linkage shapes are currently decorative.

The small rim gears rotate at configured rates using the main fixed-step update. Their motion freezes while paused and resumes without starting another animation loop.
