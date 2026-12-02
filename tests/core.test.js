import assert from "node:assert/strict";
import {advanceTime,applyDamage} from "../src/core/time.js";
import {addItem,usedSlots,countItem} from "../src/systems/inventory.js";
import {getAvailableFloors,findFloor,drawNextFloor} from "../src/data/floors.js";
import {searchZone} from "../src/systems/exploration.js";
import {BALANCE} from "../src/data/balance.js";
import {bonusStopCount,availableStopCount,grantBonusStop,consumeStop} from "../src/systems/stops.js";
import {canPerformCombatAction,combatFailureMessage} from "../src/systems/combat.js";

function state(){
 return {
  day:1,minuteOfDay:480,baseStopsRemaining:3,bonusStops:[],extraStopsEarnedToday:0,productionMinutes:0,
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
assert.equal(s2.extraStopsEarnedToday,0,"daily bonus-stop earn cap resets at midnight");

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
const sStops=state();assert.equal(grantBonusStop(sStops,"test"),true);assert.equal(grantBonusStop(sStops,"test"),true);sStops.baseStopsRemaining=0;assert.equal(consumeStop(sStops),true);assert.equal(bonusStopCount(sStops),1);assert.equal(grantBonusStop(sStops,"test"),false,"daily extra-stop cap counts earned stops even after one is spent");assert.equal(availableStopCount(sStops),1);
const s7=state();
for(const [id,q] of [["water",2],["food",2],["bandage",1],["tool",1],["sword",1],["bracelet",1],["core",1],["charm",1]])assert.equal(addItem(s7,id,q,"新手寶箱"),true,"starter chest reward fits in initial bag: "+id);
assert.equal(usedSlots(s7),10,"all normal and hidden chest rewards fit exactly in ten cells");
const s8=state();addItem(s8,"charm",1,"測試");s8.player.charmEquipped=true;applyDamage(s8,200);
assert.equal(s8.player.hp,20,"equipped one-use charm prevents lethal damage");assert.equal(s8.player.dead,false,"charm prevents death");assert.equal(countItem(s8,"charm"),0,"charm is consumed on activation");

const combatPlayer={stamina:100,energy:100};
assert.equal(canPerformCombatAction(combatPlayer,"skill"),true,"skill requires sufficient energy and stamina");
assert.equal(canPerformCombatAction({stamina:1,energy:100},"skill"),false,"skill is blocked when stamina is insufficient");
assert.equal(combatFailureMessage({stamina:1,energy:100},"skill"),"體力不足，無法執行攻擊。");
assert.equal(canPerformCombatAction({stamina:100,energy:14},"skill"),false,"skill is blocked when special energy is insufficient");
assert.equal(combatFailureMessage({stamina:100,energy:14},"skill"),"特殊能量不足，無法使用技能。");
assert.equal(canPerformCombatAction({stamina:1,energy:100},"attack"),false,"normal attack is blocked when stamina is insufficient");
assert.equal(canPerformCombatAction({stamina:2,energy:0},"guard"),true,"guard uses stamina rather than special energy");

console.log("V0.2.1 core tests passed: time, midnight reset, inventory, floor progression, exploration, carry time, starter chest capacity, and charm activation.");
