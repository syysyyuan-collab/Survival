import assert from "node:assert/strict";
import {advanceTime} from "../src/core/time.js";
import {addItem,usedSlots,countItem} from "../src/systems/inventory.js";
import {getAvailableFloors,findFloor,drawNextFloor} from "../src/data/floors.js";
import {searchZone} from "../src/systems/exploration.js";
import {BALANCE} from "../src/data/balance.js";

function state(){
 return {
  day:1,minuteOfDay:480,baseStopsRemaining:3,bonusStops:[],productionMinutes:0,
  player:{hp:100,stamina:100,mental:100,satiety:100,hydration:100,energy:100,fatigue:0,autoFood:false,autoWater:false,supplyThreshold:30,pet:false,infiniteBag:false,charmEquipped:false,dead:false},
  bag:[],inventoryCapacity:10,itemCounter:0,log:[],rngSeed:123456789,
  completedExplorations:0,storyFlags:{midnightStoreCleared:false},exploration:null
 };
}

const s1=state();
advanceTime(s1,60,"explore");
assert.equal(s1.minuteOfDay,540,"game clock advances by action minutes");
assert.equal(Math.round(s1.player.satiety),96,"exploration satiety drain follows configured hourly rate");
assert.equal(Math.round(s1.player.hydration),95,"exploration hydration drain follows configured hourly rate");
assert.equal(s1.productionMinutes,60,"base production clock follows game time");

const s2=state();
s2.minuteOfDay=1439;s2.baseStopsRemaining=0;s2.bonusStops=[{id:"b1",day:1,expiresDay:1}];
advanceTime(s2,1,"normal");
assert.equal(s2.day,2,"midnight advances game day");
assert.equal(s2.baseStopsRemaining,3,"base stops reset to three");
assert.equal(s2.bonusStops.length,0,"same-day bonus stops expire at day reset");

const s3=state();s3.inventoryCapacity=2;
assert.equal(addItem(s3,"sword",1),true,"one two-cell weapon fits a two-cell bag");
assert.equal(usedSlots(s3),2,"multi-cell item consumes two slots");
assert.equal(addItem(s3,"tool",1),false,"bag rejects another two-cell item when full");
assert.equal(countItem(s3,"sword"),1,"failed add does not mutate existing inventory");
s3.player.pet=true;s3.player.infiniteBag=true;
assert.equal(addItem(s3,"tool",4),true,"infinite bag accepts items beyond normal capacity");

const s4=state();
assert.equal(getAvailableFloors(s4)[0].id,"FL001","story start begins with abandoned supermarket");
s4.completedExplorations=7;
assert.equal(getAvailableFloors(s4)[0].id,"FL008","fixed midnight store story floor is prioritized at progression gate");
assert.equal(findFloor("FL001").zones.length,5,"first floor has five search zones");
const s4b=state();s4b.completedExplorations=1;s4b.lastFloorId="FL001";
assert.equal(drawNextFloor(s4b,()=>0).id,"FL002","random floor draw avoids immediately repeating the previous floor when alternatives exist");

const s5=state();
s5.exploration={active:true,floorId:"FL001",remainingMinutes:60,searched:[],timeExpired:false};
const result=searchZone(s5,{id:"test-zone",name:"測試區",loot:[]},"quick");
assert.equal(result.ok,true,"search action succeeds with sufficient time");
assert.equal(s5.exploration.remainingMinutes,55,"search consumes configured five minutes");
assert.equal(s5.minuteOfDay,485,"search time is reflected in world clock");
assert.equal(s5.exploration.searched.includes("test-zone"),true,"searched zone is recorded");
const s6=state();s6.rngSeed=1;s6.exploration={active:true,floorId:"FL001",remainingMinutes:60,searched:[],timeExpired:false};
searchZone(s6,{id:"carry-test",name:"搬運測試區",loot:[["water",2,2]]},"quick");
assert.equal(s6.exploration.remainingMinutes,54,"carrying collected loot adds weight-based time cost");
assert.equal(BALANCE.baseDailyStops,3,"base daily exploration allowance remains three");

console.log("V0.2.1 core tests passed: time, midnight reset, inventory, floor progression, exploration, and carry time.");
