export const BALANCE={
version:"0.3.0",difficulty:"normal",dayMinutes:1440,baseDailyStops:10,
extraStops:{chanceOnReturn:0.08,dailyCap:2,expires:"same-day"},
search:{quick:{minutes:5,lootMultiplier:0.8,hiddenMultiplier:0.5},careful:{minutes:10,lootMultiplier:1.2,hiddenMultiplier:1},thorough:{minutes:15,lootMultiplier:1.5,hiddenMultiplier:1.5}},
floor:{defaultTimeLimit:60},
survivalDrainPerHour:{sleep:{satiety:0.7,hydration:1},rest:{satiety:1,hydration:1.5},normal:{satiety:2,hydration:3},craft:{satiety:3,hydration:4},explore:{satiety:4,hydration:5},combat:{satiety:6,hydration:8}},
inventory:{normalSlots:10,storageSlots:30,infiniteAfterPet:true},
carry:{minutesPerWeight:1},
xp:{base:100,exponent:1.5,freePointsPerLevel:3,softCap:100},
workbench:{metal:6,cloth:4},
ghostUpgrade:{ghostCoins:10},
crystalUpgrade:{crystals:1}
};