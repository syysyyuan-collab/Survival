import {BALANCE} from "../data/balance.js";
export function advanceTime(state,minutes,activity="normal"){
const rate=BALANCE.survivalDrainPerHour[activity]||BALANCE.survivalDrainPerHour.normal;
for(let i=0;i<Math.max(0,Math.floor(minutes));i++){
state.minuteOfDay++;state.player.satiety=Math.max(0,state.player.satiety-rate.satiety/60);state.player.hydration=Math.max(0,state.player.hydration-rate.hydration/60);
state.productionMinutes=(state.productionMinutes||0)+1;\nstate.player.energy=Math.min(100,(state.player.energy??100)+0.1);\nif(activity==="explore"||activity==="combat"||activity==="craft")state.player.fatigue=Math.min(100,(state.player.fatigue||0)+1/15);
if(state.player.autoFood&&state.player.satiety<=state.player.supplyThreshold&&consume(state,"food"))state.player.satiety=Math.min(100,state.player.satiety+30);
if(state.player.autoWater&&state.player.hydration<=state.player.supplyThreshold&&consume(state,"water"))state.player.hydration=Math.min(100,state.player.hydration+35);
shortageDamage(state);
if(state.minuteOfDay>=BALANCE.dayMinutes){state.minuteOfDay=0;state.day++;state.baseStopsRemaining=BALANCE.baseDailyStops;state.bonusStops=(state.bonusStops||[]).filter(x=>x.expiresDay>=state.day);state.log.unshift("新的一天開始：基本探索次數重置為 3 次。");}
if(state.exploration?.active){state.exploration.remainingMinutes=Math.max(0,state.exploration.remainingMinutes-1);if(state.exploration.remainingMinutes===0)state.exploration.timeExpired=true;}
}
state.log=state.log.slice(0,30);
}
function consume(s,id){const x=s.bag.find(v=>v.itemId===id&&v.quantity>0);if(!x)return false;x.quantity--;s.bag=s.bag.filter(v=>v.quantity>0);return true;}
function shortageDamage(s){const f=s.player.satiety,w=s.player.hydration;let d=0;if(f<=20)d+=f===0?4/60:f<=10?2/60:1/60;if(w<=20)d+=w===0?6/60:w<=10?4/60:2/60;if(!d)return;s.player.hp=Math.max(0,s.player.hp-d);if(s.player.hp===0&&s.player.charmEquipped&&consume(s,"charm")){s.player.charmEquipped=false;s.player.hp=20;s.log.unshift("保命護符自動觸發，符牌碎裂。");}else if(s.player.hp===0)s.player.dead=true;}