import assert from "node:assert/strict";
import {BALANCE} from "../src/data/balance.js";
import {FLOORS} from "../src/data/floors.js";
import {generateFloorInstance} from "../src/systems/floor-instance.js";
import {searchZone} from "../src/systems/exploration.js";
import {addItem,countItem,moveToFloor,moveFromFloor,upgradeStorage,canUpgradeStorage,usedSlotsFor} from "../src/systems/inventory.js";
import {advanceTime,applyDamage} from "../src/core/time.js";
import {equipItem,unequipItem,equipmentBonus} from "../src/systems/equipment.js";

function state(){
 return {schemaVersion:4,gameVersion:"5.0.0",day:1,minuteOfDay:480,baseStopsRemaining:3,dailyStopLimit:3,bonusStops:[],extraStopsEarnedToday:0,productionMinutes:0,currencies:{survival:30,ghost:0},elevator:{storage:[],storageCapacity:30,storageLevel:0,floorItems:[],workbench:false},player:{hp:100,maxHp:100,stamina:100,maxStamina:100,mental:100,maxMental:100,satiety:100,hydration:100,energy:100,maxEnergy:100,fatigue:0,attributes:{str:10,con:10,agi:10,spi:10,int:10,end:10,luk:10},autoFood:false,autoWater:false,supplyThreshold:30,pet:false,infiniteBag:false,charmEquipped:false,equipment:{weapon:[null],armor:[null],accessories:[null,null],special:[null,null,null]},dead:false},bag:[],inventoryCapacity:10,itemCounter:0,log:[],rngSeed:123456789,completedExplorations:0,storyFlags:{midnightStoreCleared:false},exploration:null,floorHistory:[],floorInstanceSeq:0};
}

const s=state();
assert.equal(BALANCE.baseDailyStops,3);
assert.deepEqual(BALANCE.search.quick.minutes,5);
assert.deepEqual(BALANCE.search.careful.minutes,10);
assert.deepEqual(BALANCE.search.thorough.minutes,15);
assert.equal(s.minuteOfDay,480);

const floor=FLOORS.find(x=>x.id==="FL007");
const instance=generateFloorInstance(s,floor);
assert.equal(instance.risk,4);
assert.ok(instance.instanceId.startsWith("FL007-D1-"));
assert.ok(instance.zones.every(z=>Array.isArray(z.stock)));
const saved=JSON.parse(JSON.stringify(instance));
assert.deepEqual(saved.zones.map(z=>z.stock),instance.zones.map(z=>z.stock));

const searchState=state();
searchState.exploration={active:true,floorId:"FL001",remainingMinutes:60,searched:[],timeExpired:false};
const generated=generateFloorInstance(searchState,FLOORS[0]);
searchState.exploration.zones=generated.zones;
const zone=searchState.exploration.zones[0];
const result=searchZone(searchState,zone,"quick");
assert.equal(result.ok,true);
assert.ok(result.totalMinutes>=5);
assert.ok(searchState.exploration.searched.includes(zone.id));
assert.equal(searchState.minuteOfDay,480+result.totalMinutes);

const storage=state();
addItem(storage,"metal",5);
addItem(storage,"cloth",2);
assert.equal(canUpgradeStorage(storage),true);
const upgrade=upgradeStorage(storage);
assert.equal(upgrade.ok,true);
assert.equal(storage.elevator.storageCapacity,40);
assert.equal(storage.elevator.storageLevel,1);
assert.equal(countItem(storage,"metal"),0);
assert.equal(countItem(storage,"cloth"),0);

const floorPlacement=state();
addItem(floorPlacement,"water",3);
assert.equal(moveToFloor(floorPlacement,"water",2).ok,true);
assert.equal(countItem(floorPlacement,"water"),1);
assert.equal(usedSlotsFor(floorPlacement.elevator.floorItems),1);
assert.equal(moveFromFloor(floorPlacement,"water",1).ok,true);
assert.equal(countItem(floorPlacement,"water"),2);

const overflow=state();
overflow.inventoryCapacity=1;
addItem(overflow,"water",1);
overflow.exploration={active:true,floorId:"FL001",remainingMinutes:60,searched:[],timeExpired:false,floorCache:[]};
const overflowResult=searchZone(overflow,{id:"overflow-zone",name:"滿載測試區",stock:[{itemId:"metal",quantity:2,rarity:"普通",hidden:false}]},"thorough");
assert.equal(overflowResult.ok,true);
assert.equal(countItem(overflow,"metal"),0);
assert.equal(overflow.exploration.floorCache[0].itemId,"metal");
assert.equal(overflow.exploration.floorCache[0].quantity,2);

const mental=state();
mental.player.mental=0.01;
advanceTime(mental,60,"combat");
assert.equal(mental.player.mentalCollapsed,true);
assert.ok(mental.player.statusEffects.some(x=>x.id==="mental-collapse"));
const recovered=state();
recovered.player.mental=30.1;
recovered.player.mentalCollapsed=true;
recovered.player.statusEffects=[{id:"mental-collapse",name:"精神崩潰"}];
advanceTime(recovered,1,"normal");
assert.equal(recovered.player.mentalCollapsed,false);
assert.equal(recovered.player.statusEffects.length,0);

const gear=state();
assert.equal(gear.player.equipment.weapon.length,1);
assert.equal(gear.player.equipment.armor.length,1);
assert.equal(gear.player.equipment.accessories.length,2);
assert.equal(gear.player.equipment.special.length,3);
addItem(gear,"sword",1);
assert.equal(equipItem(gear,"sword").ok,true);
assert.equal(gear.player.equipment.weapon[0],"sword");
assert.equal(countItem(gear,"sword"),0);
assert.equal(equipmentBonus(gear,"attack"),4);
assert.equal(unequipItem(gear,"weapon",0).ok,true);
assert.equal(countItem(gear,"sword"),1);

const requirement=state();
addItem(requirement,"ring",1);
assert.equal(equipItem(requirement,"ring").ok,false);

const armored=state();
addItem(armored,"armor",1);
assert.equal(equipItem(armored,"armor").ok,true);
applyDamage(armored,10);
assert.equal(armored.player.hp,93);

const protectedState=state();
addItem(protectedState,"charm",1);
assert.equal(equipItem(protectedState,"charm").ok,true);
applyDamage(protectedState,200);
assert.equal(protectedState.player.hp,20);
assert.equal(protectedState.player.charmEquipped,false);
assert.equal(protectedState.player.equipment.special.includes("charm"),false);

const midnight=state();
midnight.minuteOfDay=1439;
midnight.baseStopsRemaining=0;
advanceTime(midnight,1,"normal");
assert.equal(midnight.day,2);
assert.equal(midnight.baseStopsRemaining,3);
assert.equal(midnight.dailyStopLimit,3);

console.log("V5.0.0 tests passed: 3 daily stops, fixed start time, five rarity-ready floor stock snapshots, exploration search modes, elevator storage upgrades, floor placement and midnight reset.");
