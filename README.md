# 全民電梯求生：開局全知之眼

## V0.2.1 Core Development

This branch is the staged V0.2.1 core-engine implementation. The main branch remains the V0.1 baseline until this branch passes acceptance testing and is explicitly promoted.

### Implemented in this milestone
- Mobile-first PWA shell and existing art asset preservation.
- IndexedDB save/load with JSON export/import.
- V0.1 localStorage save migration while retaining original save keys.
- Central game-time engine with midnight reset and no offline progression.
- Three base daily exploration stops plus separately tracked same-day bonus stops.
- Configurable random extra-stop chance and daily cap.
- Data-driven item definitions, item instances, multi-cell inventory capacity, and infinite bag after Abu contract.
- Progress-based floor pool, initial eight floor definitions, and three search modes.
- Central balance database and action de-duplication guard.

### Development notes
- Default mode: Normal / Story / Progress / Adaptive.
- Extra exploration stop default: 8% chance on successful return, maximum +2 per game day; configurable in src/data/balance.js.
- This branch is a development build. It has not been merged into main or deployed to the production URL.
- Run from a static HTTPS host or localhost for IndexedDB and service worker support.
