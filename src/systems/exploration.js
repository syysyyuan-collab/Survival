import {BALANCE} from "../data/balance.js";
import {randomInt} from "../core/rng.js";
import {addItem,countItem} from "./inventory.js";
import {ITEMS} from "../data/items.js";
import {advanceTime} from "../core/time.js";

function award(state,entry,amount,origin,loot,lost){
 const itemId=entry.itemId;
 if(itemId==="coin"){
  state.currencies=state.currencies||{survival:0,ghost:0};
  state.currencies.survival=(state.currencies.survival||0)+amount;
  loot.push({itemId:"survival",name:"生存幣",icon:"🪙",quantity:amount,rarity:entry.rarity||"普通"});
  return 0;
 }
 if(addItem(state,itemId,amount,origin)){
  const d=ITEMS[itemId];
  loot.push({itemId,name:d?.name||itemId,icon:d?.icon||"📦",quantity:amount,rarity:entry.rarity||d?.rarity||"普通"});
  return (d?.weight||0)*amount;
 }
 const def=ITEMS[itemId],cache=state.exploration.floorCache||(state.exploration.floorCache=[]);
 const existing=cache.find(x=>x.itemId===itemId&&x.rarity===(entry.rarity||def?.rarity||"普通"));
 if(existing)existing.quantity+=amount;
 else cache.push({itemId,name:def?.name||itemId,icon:def?.icon||"📦",quantity:amount,rarity:entry.rarity||def?.rarity||"普通"});
 state.log.unshift("背包空間不足，物資暫存在原樓層："+(def?.name||itemId)+" × "+amount+"。");
 return 0;
}
function legacyStock(state,zone){
 if(Array.isArray(zone.stock))return zone.stock;
 const stock=[];
 for(const entry of zone.loot||[]){
  const [itemId,min,max]=entry;
  const d=ITEMS[itemId];
  stock.push({itemId,quantity:randomInt(state,min,max),rarity:d?.rarity||"普通",hidden:false});
 }
 for(const entry of zone.hidden||[]){
  const [itemId,min,max]=entry,d=ITEMS[itemId];
  stock.push({itemId,quantity:randomInt(state,min,max),rarity:d?.rarity||"普通",hidden:true});
 }
 zone.stock=stock;
 return stock;
}
export function searchZone(state,zone,mode){
 const cfg=BALANCE.search[mode];
 if(!cfg||!state.exploration?.active)return {ok:false,message:"目前沒有進行中的探索。"};
 if(state.exploration.timeExpired||state.exploration.remainingMinutes<cfg.minutes)return {ok:false,message:"剩餘探索時間不足，請返回電梯。"};
 if(state.exploration.searched.includes(zone.id))return {ok:false,message:"這個區域已經搜索過。"};
 if((state.player.stamina||0)<cfg.staminaCost)return {ok:false,message:"體力不足，無法進行這種搜索。"};
 state.currencies=state.currencies||{survival:0,ghost:0};
 const stock=legacyStock(state,zone);
 const visible=stock.filter(x=>!x.hidden);
 const hidden=mode==="thorough"?stock.filter(x=>x.hidden):[];
 const scopeCount=visible.length?Math.max(1,Math.ceil(visible.length*cfg.scope)):0;
 const selected=[...visible.slice(0,scopeCount),...hidden];
 const loot=[],lost=[];
 let carryWeight=0;
 for(const entry of selected){
  const amount=Math.max(1,Math.round(entry.quantity*cfg.quantityMultiplier));
  carryWeight+=award(state,entry,amount,state.exploration.floorId+":"+zone.id,loot,lost);
 }
 state.exploration.searched.push(zone.id);
 state.player.stamina=Math.max(0,state.player.stamina-cfg.staminaCost);
 const carryMinutes=Math.ceil(carryWeight*BALANCE.carry.minutesPerWeight);
 const totalMinutes=cfg.minutes+carryMinutes;
 advanceTime(state,totalMinutes,"explore");
 state.player.xp=(state.player.xp||0)+10;
 state.exploration.floorCache=state.exploration.floorCache||[];
 state.lastLootReport=loot;state.lastLootLost=lost;
 state.lastLootAt={day:state.day,minute:state.minuteOfDay,zone:zone.name};
 state.exploration.lastLootReport=loot;
 const message=loot.length?"本次獲得："+loot.map(x=>x.name+" × "+x.quantity+"（"+x.rarity+"）").join("、")+(lost.length?"；未能帶走："+lost.map(x=>x.name+" × "+x.quantity).join("、"):""):"本次沒有找到可帶走的物資。";
 state.log.unshift("完成"+zone.name+"搜索。"+message+" 搜索 "+cfg.minutes+" 分鐘，搬運 "+carryMinutes+" 分鐘。");
 return {ok:true,message:"搜索完成。",loot,lost,floorCache:state.exploration.floorCache,carryMinutes,totalMinutes,scope:cfg.scope};
}
