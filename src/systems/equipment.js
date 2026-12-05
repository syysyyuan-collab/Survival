import {ITEMS} from "../data/items.js";
import {addItem,removeItem} from "./inventory.js";

export const EQUIPMENT_SLOTS={weapon:1,armor:1,accessories:2,special:3};
export function normalizeEquipment(player){
 player.equipment=player.equipment||{};
 for(const [slot,count] of Object.entries(EQUIPMENT_SLOTS)){
  const current=Array.isArray(player.equipment[slot])?player.equipment[slot]:[];
  player.equipment[slot]=Array.from({length:count},(_,i)=>current[i]||null);
 }
 player.charmEquipped=player.equipment.special.includes("charm")||!!player.charmEquipped;
 return player.equipment;
}
function slotKey(equipSlot){return equipSlot==="accessory"?"accessories":equipSlot;}
export function equipItem(state,itemId){
 const def=ITEMS[itemId];
 if(!def?.equipSlot)return {ok:false,message:"這項物品不能裝備。"};
 const equipment=normalizeEquipment(state.player),key=slotKey(def.equipSlot),slots=equipment[key];
 if(!slots)return {ok:false,message:"找不到對應裝備欄位。"};
 if(Object.entries(def.requirements||{}).some(([k,v])=>(state.player.attributes?.[k]||0)<v)){
  const missing=Object.entries(def.requirements||{}).filter(([k,v])=>(state.player.attributes?.[k]||0)<v).map(([k,v])=>k.toUpperCase()+" "+v).join("、");
  return {ok:false,message:"屬性未達裝備要求："+missing+"。"};
 }
 if(slots.includes(itemId))return {ok:false,message:"這件裝備已經穿戴。"};
 const index=slots.findIndex(x=>!x);
 if(index<0)return {ok:false,message:"此類裝備欄位已滿，請先卸下其他裝備。"};
 if(!removeItem(state,itemId,1))return {ok:false,message:"背包中沒有這件裝備。"};
 slots[index]=itemId;
 if(itemId==="charm")state.player.charmEquipped=true;
 return {ok:true,message:"已裝備："+def.name+"。",slot:key,index};
}
export function unequipItem(state,slot,index=0){
 const equipment=normalizeEquipment(state.player),slots=equipment[slot];
 if(!slots||!slots[index])return {ok:false,message:"這個裝備欄位目前是空的。"};
 const itemId=slots[index],def=ITEMS[itemId];
 if(!addItem(state,itemId,1,"裝備卸下"))return {ok:false,message:"背包空間不足，無法卸下裝備。"};
 slots[index]=null;
 if(itemId==="charm")state.player.charmEquipped=false;
 return {ok:true,message:"已卸下："+(def?.name||itemId)+"。"};
}
export function equipmentBonus(state,key){
 const equipment=normalizeEquipment(state.player);
 return Object.values(equipment).flat().reduce((sum,id)=>sum+(ITEMS[id]?.bonuses?.[key]||0),0);
}
export function getEquippedItems(state){
 const equipment=normalizeEquipment(state.player),labels={weapon:"武器",armor:"防具",accessories:"飾品",special:"特殊裝備"};
 return Object.entries(equipment).map(([slot,items])=>({slot,label:labels[slot],items}));
}