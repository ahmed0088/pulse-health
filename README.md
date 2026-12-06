# Pulse - Whoop coach (v0.10.0)
Phone-first PWA on GitHub Pages. Reads `whoop.json` (synced from Whoop), keeps logs locally, gives advice and warnings, pushes alerts via ntfy.
Install on iPhone: Safari > Share > Add to Home Screen.
Roadmap: daily Whoop sync into `whoop.json`, 14-day history, Firebase sync, weekly review, Arabic UI.

## Snap meal (v0.9.0)
Photo of a meal -> small proxy in `server/` (free Render service, key kept in an env var) -> Gemini vision -> calories, protein, carbs, fat and a keep/adjust/cut verdict for the lean bulk. First photo after idle can take about a minute (free tier sleeps).

## Food system (v0.10.0)
Meals from Snap meal are saved with a small thumbnail, verdict and coach comment. Daily food score (protein 50, calories 30, water 20), protein streak, meal gallery, and an insight linking protein to next-day recovery. Thumbnails are kept 21 days and sync with the rest of your data to your private cloud save.
