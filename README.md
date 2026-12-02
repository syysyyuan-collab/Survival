# 全民電梯求生：開局全知之眼

## V0.3.0 Base Expansion

This development branch extends the V0.2.1 core with elevator base management, item storage, workbench crafting, currencies, upgrades, and an NPC livestream chat.

### Implemented
- Daily base exploration allowance increased to 10, with midnight reset and same-day bonus stops retained.
- Elevator storage: move items between backpack and elevator storage, with a 30-cell storage capacity.
- Item disposal from the backpack with confirmation.
- Workbench blueprint discovery in selected exploration zones; build a workbench with materials and craft basic tools.
- Survival coins for the elevator shop; ghost coins for ghost-related transactions and resonance upgrades when holding a ghost core.
- Special energy crystals consumed to raise one of seven character attributes.
- Detailed loot reports listing each obtained item, quantity, and items lost due to capacity.
- Dedicated encounter UI with enemy artwork, health bar, and combat controls.
- Event-driven NPC livestream chat with varied viewers and contextual comments.
- IndexedDB save upgrade from V0.2.1 while preserving inventory and progress.

### Economy
- Survival coins: ordinary shop purchases and sales.
- Ghost coins: ghost encounters, ghost-related exchange and resonance upgrades.
- Special energy crystals: character attribute upgrades.
- Workbench blueprint: random discovery in selected floors; construction requires 6 metal and 4 cloth.
- Basic tool recipe: 2 metal + 1 cloth; 15 in-game minutes.

### Status
This is a development branch and remains separate from main. Browser acceptance and save migration testing are required before promotion.