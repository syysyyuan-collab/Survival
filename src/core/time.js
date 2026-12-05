import {BALANCE} from "../data/balance.js";
import {ITEMS} from "../data/items.js";
export function advanceTime(state,minutes,activity="normal"){
 const rate=BALANCE.survivalDrainPerHour[activity]||BALANCE.survivalDrainPerHour.normal;
 for(let i=0;i<Math.max(0,Math.floor(minutes))&&!state.player.dead;i++){
  state.minuteOfDay++;state.player.satiety=Math.max(0,state.player.satiety-rate.satiety/60);state.player.hydration=Math.max(0,state.player.hydration-rate.hydration/60);
  const energyBonus=Object.values(state.player.equipment||{}).flat().reduce((n,id)=>n+(ITEMS[id]?.bonuses?.energyMax||0),0);
  state.player.energy=Math.min((state.player.maxEnergy||100)+energyBonus,(state.player.energy??100)+0.1);
  const mentalRate=BALANCE.mentalDrainPerHour?.[activity]??0.1;
  state.player.mental=Math.max(0,Math.min(state.player.maxMental||100,(state.player.mental??100)-mentalRate/60));
  if(state.player.mental<=0&&!state.player.mentalCollapsed){state.player.mentalCollapsed=true;state.player.statusEffects=state.player.statusEffects||[];if(!state.player.statusEffects.some(x=>x.id==="mental-collapse"))state.player.statusEffects.push({id:"mental-collapse",name:"精神崩潰"});state.log.unshift("精神值歸零：單曉陷入精神崩潰，戰鬥能力大幅下降。");}
  if(state.player.mentalCollapsed&&state.player.mental>=BALANCE.mentalCollapse.recoveryThreshold){state.player.mentalCollapsed=false;state.player.statusEffects=(state.player.statusEffects||[]).filter(x=>x.id!=="mental-collapse");state.log.unshift("精神狀態逐漸穩定，已解除精神崩潰。");}
  if(activity==="explore"||activity==="combat"||activity==="craft")state.player.fatigue=Math.min(100,(state.player.fatigue||0)+1/15);
  state.productionMinutes=(state.productionMinutes||0)+1;
  if(state.player.autoFood&&state.player.satiety<=state.player.supplyThreshold&&consume(state,"food"))state.player.satiety=Math.min(100,state.player.satiety+30);
  if(state.player.autoWater&&state.player.hydration<=state.player.supplyThreshold&&consume(state,"water"))state.player.hydration=Math.min(100,state.player.hydration+35);
  if(state.player.satiety<=20)applyDamage(state,state.player.satiety===0?4/60:state.player.satiety<=10?2/60:1/60);
  if(state.player.hydration<=20)applyDamage(state,state.player.hydration===0?6/60:state.player.hydration<=10?4/60:2/60);
  if(state.minuteOfDay>=BALANCE.dayMinutes){state.minuteOfDay=0;state.day++;state.baseStopsRemaining=BALANCE.baseDailyStops;state.dailyStopLimit=BALANCE.baseDailyStops;state.bonusStops=(state.bonusStops||[]).filter(x=>x.expiresDay>=state.day);state.extraStopsEarnedToday=0;state.log.unshift("新的一天開始：基本探索次數重置為 "+BALANCE.baseDailyStops+" 次。");}
  if(state.exploration?.active){state.exploration.remainingMinutes=Math.max(0,state.exploration.remainingMinutes-1);if(state.exploration.remainingMinutes===0)state.exploration.timeExpired=true;}
 }
 state.log=state.log.slice(0,30);
}
export function applyDamage(state,amount){
 if(amount<=0||state.player.dead)return;
 const armor=(state.player.equipment?.armor||[]).reduce((n,id)=>n+(ITEMS[id]?.bonuses?.defense||0),0);
 const reduction=Math.max(0,Math.floor(((state.player.attributes?.end||10)-10)/3)+armor);
 state.player.hp=Math.max(0,state.player.hp-Math.max(1,amount-reduction));
 if(state.player.hp===0){
  const special=state.player.equipment?.special||[],charmIndex=special.indexOf("charm");
  if(state.player.charmEquipped&&charmIndex>=0){special[charmIndex]=null;state.player.charmEquipped=false;state.player.hp=20;state.log.unshift("保命護符自動觸發，符牌碎裂，生命恢復至 20。");}
  else if(state.player.charmEquipped&&consume(state,"charm")){state.player.charmEquipped=false;state.player.hp=20;state.log.unshift("保命護符自動觸發，符牌碎裂，生命恢復至 20。");}
  else state.player.dead=true;
 }
}
function consume(state,itemId){const stack=state.bag.find(x=>x.itemId===itemId&&x.quantity>0);if(!stack)return false;stack.quantity--;state.bag=state.bag.filter(x=>x.quantity>0);return true;}
