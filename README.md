# 全民電梯求生：開局全知之眼

## V5.0.0 Integration Branch

This branch integrates the V5 design into the existing V0.3.0 base. It is a separate development branch; the original V0.3.0 test branch and deployed site are not overwritten.

### V5.0.0 core changes in this integration pass

- New games begin on Day 1 at 08:00.
- Three basic exploration stops per day; reset at 00:00 and do not accumulate.
- Random bonus exploration stops remain configurable (current test balance: 8% on return, maximum two per day).
- Main story floor FL008 remains fixed to progression; ordinary floors are selected from the unlocked pool.
- Floor loot is generated before entry and stored in the active floor instance.
- Leaving a floor closes that instance; the same instance cannot be re-entered through normal floor selection.
- Five item rarity tiers: 普通、優良、稀有、史詩、傳說.
- Floor danger affects item appearance probabilities; search mode affects search scope and quantity.
- Elevator storage starts at 30 slots and can be upgraded.
- Items can be moved into the storage locker or placed on the elevator floor.
- Existing V0.3.0 saves migrate to schema version 4 and are clamped to the V5 daily stop limit while preserving existing inventory and progress where possible.
- Three independent manual save slots are available in the elevator; automatic save remains separate.
- Exploration livestream is forced on; it can be turned off while in the elevator, and comments can be toggled.
- Mental value drains by activity; reaching zero triggers mental collapse, reducing outgoing damage and increasing incoming damage until mental recovery.
- Equipment slots: weapon 1, armor 1, accessories 2, special equipment 3; attribute requirements and equipment bonuses are applied.

### Current configurable test balance

- Storage upgrade: +10 slots per upgrade; first upgrade costs 5 metal + 2 cloth and 30 in-game minutes. Cost increases with each upgrade.
- Elevator floor placement currently has no configured area cap; floor-area limits remain a later balancing task.
- Search times: quick 5 minutes, careful 10 minutes, thorough 15 minutes.
- Existing survival and combat balance values are retained unless specifically changed by V5.

### Validation

Run:

```sh
npm test
```

### Not yet fully integrated

Full clothing condition system, furniture placement/rotation, machine power pause/resume, daily missions, global disaster event scheduling, free-mode occupation events, and the full NPC/monster content expansion remain follow-up V5 work.
