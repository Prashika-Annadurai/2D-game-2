# Clockwork Cadence

A single-screen 2D mechanical puzzle game foundation built with HTML, CSS, vanilla JavaScript, and the HTML5 Canvas API. Gameplay systems are intentionally out of scope for this phase.

## Run locally

Serve the project root over HTTP so the browser can load JavaScript modules:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`.

The canvas uses a fixed logical resolution of 1000 × 600 and scales proportionally to fit the available screen width.
