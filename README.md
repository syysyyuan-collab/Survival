# 全民電梯求生：開局全知之眼

## V0.2.1 Core Development

This branch is the staged V0.2.1 core-engine implementation. The main branch remains the V0.1 baseline until this branch passes acceptance testing and is explicitly promoted.

### Implemented in this milestone
- Mobile-first PWA shell with the existing art assets preserved.
- IndexedDB save/load, JSON export/import, and V0.1 localStorage migration without deleting legacy saves.
- Central game-time engine, midnight reset, survival drain, fatigue/energy progression, and no offline progression.
- Three base daily exploration stops plus separately tracked same-day bonus stops.
- Configurable random extra-stop chance and daily cap.
- Progress-based random floor selection, fixed story-floor priority, and ordinary-floor skip cost.
- Data-driven item definitions and item instances, multi-cell inventory, item-weight-based carry time, and infinite bag after Abu contract.
- Initial eight floor definitions, three search modes, and central balance database.
- Shared lethal-damage handling for the one-use survival charm.
- Automated Node regression test suite and GitHub Actions workflow.

### Development defaults
- Difficulty: Normal.
- Mode: Story.
- Floor generation: Progress.
- Balance: Adaptive.
- Extra exploration stop: 8% chance on successful return, maximum +2 per game day; configurable in src/data/balance.js.

### Status
This is a development branch. It has not been merged into main or deployed to the production URL. Verify the branch test results and perform browser/mobile acceptance testing before promotion.
