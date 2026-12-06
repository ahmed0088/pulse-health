# Pulse - Whoop coach (v0.9.0)
Phone-first PWA on GitHub Pages. Reads `whoop.json` (synced from Whoop), keeps logs locally, gives advice and warnings, pushes alerts via ntfy.
Install on iPhone: Safari > Share > Add to Home Screen.
Roadmap: daily Whoop sync into `whoop.json`, 14-day history, Firebase sync, weekly review, Arabic UI.

## Snap meal (v0.9.0)
Photo of a meal -> small proxy in `server/` (free Render service, key kept in an env var) -> Gemini vision -> calories, protein, carbs, fat and a keep/adjust/cut verdict for the lean bulk. First photo after idle can take about a minute (free tier sleeps).
