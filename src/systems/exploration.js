import {BALANCE} from "../data/balance.js";
import {random01,randomInt} from "../core/rng.js";
import {addItem} from "./inventory.js";
import {ITEMS} from "../data/items.js";
import {advanceTime} from "../core/time.js";
export function searchZone(state,zone,mode){
 const cfg=BALANCE.search[mode];
 if(!cfg||!state.exploration?.active)return {ok:false,message:"目前沒有進行中的探索。"};
 if(state.exploration.timeExpired||state.exploration.remainingMinutes<cfg.minutes)return {ok:false,message:"剩餘探索時間不足，請返回電梯。"};
 if(state.exploration.searched.includes(zone.id))return {ok:false,message:"這個區域已經搜索過。"};
 let carryWeight=0;
 for(const entry of zone.loot||[]){
  if(random01(state)<Math.min(1,0.72*cfg.lootMultiplier)){
   const amount=Math.max(1,Math.round(randomInt(state,entry[1],entry[2])*cfg.lootMultiplier));
   if(addItem(state,entry[0],amount,state.exploration.floorId+":"+zone.id))carryWeight+=(ITEMS[entry[0]]?.weight||0)*amount;
   else state.log.unshift("背包空間不足，部分物資未能帶走。");
  }
 }
 if(zone.hidden&&random01(state)<Math.min(0.95,0.18*cfg.hiddenMultiplier)){
  const h=zone.hidden[Math.floor(random01(state)*zone.hidden.length)];
  if(addItem(state,h[0],h[1],"隱藏物品:"+zone.id)){
   carryWeight+=(ITEMS[h[0]]?.weight||0)*h[1];
   state.log.unshift("全知之眼提示：發現隱藏物品。");
  }
 }
 state.exploration.searched.push(zone.id);
 state.player.stamina=Math.max(0,state.player.stamina-(mode==="quick"?3:mode==="careful"?5:8));
 const carryMinutes=Math.ceil(carryWeight*BALANCE.carry.minutesPerWeight);
 const totalMinutes=cfg.minutes+carryMinutes;
 advanceTime(state,totalMinutes,"explore");
 state.player.xp=(state.player.xp||0)+10;
 state.log.unshift("完成"+zone.name+"搜索，搜索 "+cfg.minutes+" 分鐘，搬運 "+carryMinutes+" 分鐘。");
 return {ok:true,message:"搜索完成。"};
}
