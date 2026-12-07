# Pulse - Whoop coach (v0.18.0)
Phone-first PWA on GitHub Pages. Reads `whoop.json` (synced from Whoop), keeps logs locally, gives advice and warnings, local phone alerts with generic text (no health numbers).
Install on iPhone: Safari > Share > Add to Home Screen.
Roadmap: daily Whoop sync into `whoop.json`, 14-day history, Firebase sync, weekly review, Arabic UI.

## Snap meal (v0.9.0)
Photo of a meal -> small proxy in `server/` (free Render service, key kept in an env var) -> Gemini vision -> calories, protein, carbs, fat and a keep/adjust/cut verdict for the lean bulk. First photo after idle can take about a minute (free tier sleeps).

## Food system (v0.10.0)
Meals from Snap meal are saved with a small thumbnail, verdict and coach comment. Daily food score (protein 50, calories 30, water 20), protein streak, meal gallery, and an insight linking protein to next-day recovery. Thumbnails are kept 21 days and sync with the rest of your data to your private cloud save.

## Progress photos (v0.11.0)
Private body-photo timeline. Photos are stored only in your own Firebase account (Firestore, `users/{uid}/history/pf_*` and `pt_*`), readable only when you are signed in. They are never in this repo, never public, never sent to any AI, and only resized (never edited). The body check-in compares weight, protein, training and recovery between photos using numbers only.

## Coach (v0.12.0)
Chat tab with an AI coach (Gemini through the Render proxy, key stays on the server). It answers in Egyptian Arabic, short, using your current recovery, sleep, HRV, food, water and training. Chat history is saved with your other data. No body photos are ever sent to it.

## Private Whoop data (v0.13.0)
When you are signed in, Pulse reads your Whoop numbers from your private Firebase account (`users/<sync uid>/history/whoop_latest`, written by the sync job). The public `whoop.json` is only a fallback. Once the private path is proven, the public file is reduced to a stub with no health numbers.

## Train: how-to and gym equipment (v0.15.0)
Every exercise has a How to panel: muscles worked, three form steps, and an anatomy highlight. When a video exists in `clips/<exercise-name>.mp4` and is listed in `clips/index.json` (`{"bench-press":"clips/bench-press.mp4"}`), the clip plays instead. Gym equipment is set once and the plan only picks exercises that need that equipment.

## Design system (v0.16.0)
Six themes (Me tab, saved on the device), rounded tabular numerals, glow rings, and light haptic taps on iPhone (Safari 17.4+).

## Snap your gym and V-taper (v0.17.0)
Train tab: photograph your gym (1 to 4 photos). They go through the Render proxy `/gym` endpoint to free Gemini, which returns the equipment list; you confirm and it replaces the checklist. Gemini free tier may use the images (warned once). Standing physique goals: lean bulk plus V-taper (lats, lateral delts, upper chest, lean waist); the plan adds lateral raises on pull day and the coach sees the goal.

## Weekly report (v0.18.0)
Insights tab: last 7 days summary from local logs and Whoop history.
