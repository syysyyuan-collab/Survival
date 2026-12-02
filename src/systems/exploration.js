import {BALANCE} from "../data/balance.js";
import {random01,randomInt} from "../core/rng.js";
import {addItem,countItem} from "./inventory.js";
import {ITEMS} from "../data/items.js";
import {advanceTime} from "../core/time.js";
function award(state,itemId,amount,origin,loot,lost){
if(itemId==="coin"){state.currencies=state.currencies||{survival:0,ghost:0};state.currencies.survival=(state.currencies.survival||0)+amount;loot.push({itemId:"survival",name:"生存幣",icon:"🪙",quantity:amount});return;}
if(addItem(state,itemId,amount,origin)){const d=ITEMS[itemId];loot.push({itemId,name:d?.name||itemId,icon:d?.icon||"📦",quantity:amount});}
else{lost.push({itemId,name:ITEMS[itemId]?.name||itemId,quantity:amount});state.log.unshift("背包空間不足，未能帶走："+(ITEMS[itemId]?.name||itemId)+" × "+amount+"。");}
}
export function searchZone(state,zone,mode){
const cfg=BALANCE.search[mode];
if(!cfg||!state.exploration?.active)return {ok:false,message:"目前沒有進行中的探索。"};
if(state.exploration.timeExpired||state.exploration.remainingMinutes<cfg.minutes)return {ok:false,message:"剩餘探索時間不足，請返回電梯。"};
if(state.exploration.searched.includes(zone.id))return {ok:false,message:"這個區域已經搜索過。"};
state.currencies=state.currencies||{survival:0,ghost:0};const loot=[],lost=[];let carryWeight=0;
for(const entry of zone.loot||[]){
const luckBonus=Math.max(0,(state.player.attributes?.luk||10)-10)*0.005;
if(random01(state)<Math.min(0.95,0.72*cfg.lootMultiplier+luckBonus)){
const amount=Math.max(1,Math.round(randomInt(state,entry[1],entry[2])*cfg.lootMultiplier));
const before=loot.length;award(state,entry[0],amount,state.exploration.floorId+":"+zone.id,loot,lost);
if(loot.length>before&&entry[0]!=="coin")carryWeight+=(ITEMS[entry[0]]?.weight||0)*amount;
}}
if(zone.hidden&&random01(state)<Math.min(0.95,0.18*cfg.hiddenMultiplier)){
const h=zone.hidden[Math.floor(random01(state)*zone.hidden.length)];const before=loot.length;award(state,h[0],h[1],"隱藏物品:"+zone.id,loot,lost);if(loot.length>before)carryWeight+=(ITEMS[h[0]]?.weight||0)*h[1];
}
if(zone.blueprintChance&&!countItem(state,"blueprint_workbench")&&!state.elevator?.workbench&&random01(state)<Math.min(0.5,zone.blueprintChance*cfg.lootMultiplier)){
award(state,"blueprint_workbench",1,"探索發現：工作檯圖紙",loot,lost);
}
state.exploration.searched.push(zone.id);state.player.stamina=Math.max(0,state.player.stamina-(mode==="quick"?3:mode==="careful"?5:8));
const carryMinutes=Math.ceil(carryWeight*BALANCE.carry.minutesPerWeight),totalMinutes=cfg.minutes+carryMinutes;
advanceTime(state,totalMinutes,"explore");state.player.xp=(state.player.xp||0)+10;
state.lastLootReport=loot;state.lastLootLost=lost;state.lastLootAt={day:state.day,minute:state.minuteOfDay,zone:zone.name};
state.exploration.lastLootReport=loot;
const message=loot.length?"本次獲得："+loot.map(x=>x.name+" × "+x.quantity).join("、")+(lost.length?"；未能帶走："+lost.map(x=>x.name+" × "+x.quantity).join("、"):""):"本次沒有找到可帶走的物資。";
state.log.unshift("完成"+zone.name+"搜索。"+message+" 搜索 "+cfg.minutes+" 分鐘，搬運 "+carryMinutes+" 分鐘。");
return {ok:true,message:"搜索完成。",loot,lost,carryMinutes,totalMinutes};
}