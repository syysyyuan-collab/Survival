import {BALANCE} from "../data/balance.js";
import {ITEMS} from "../data/items.js";
import {random01,randomInt} from "../core/rng.js";
const RISK_BY_DIFFICULTY={F:1,E:2,D:3,C:4,B:4,A:5,S:5,"特殊":5};
function itemChance(state,rarity,risk){
 const base=BALANCE.loot.raritySpawnChance[rarity]??BALANCE.loot.raritySpawnChance["普通"];
 const bonus=BALANCE.loot.riskBonus[rarity]??0;
 const luck=Object.values(state.player.equipment||{}).flat().reduce((n,id)=>n+(ITEMS[id]?.bonuses?.luck||0),0);
 return Math.min(0.98,base+Math.max(0,risk-1)*bonus+luck*0.005);
}
function shuffle(state,list){
 const out=[...list];
 for(let i=out.length-1;i>0;i--){const j=randomInt(state,0,i);[out[i],out[j]]=[out[j],out[i]];}
 return out;
}
export function generateFloorInstance(state,floor){
 state.floorInstanceSeq=(state.floorInstanceSeq||0)+1;
 const risk=floor.risk||RISK_BY_DIFFICULTY[floor.difficulty]||1;
 const zones=(floor.zones||[]).map(zone=>{
  const stock=[];
  for(const entry of zone.loot||[]){
   const [itemId,min,max]=entry,def=ITEMS[itemId],rarity=def?.rarity||"普通";
   if(random01(state)<itemChance(state,rarity,risk))stock.push({itemId,quantity:randomInt(state,min,max),rarity,hidden:false});
  }
  for(const entry of zone.hidden||[]){
   const [itemId,min,max]=entry,def=ITEMS[itemId],rarity=def?.rarity||"普通";
   const chance=Math.min(0.9,BALANCE.loot.hiddenBaseChance+Math.max(0,risk-1)*0.04);
   if(random01(state)<chance)stock.push({itemId,quantity:randomInt(state,min,max),rarity,hidden:true});
  }
  if(zone.blueprintChance&&!state.elevator?.workbench&&!state.bag?.some(x=>x.itemId==="blueprint_workbench")&&random01(state)<Math.min(0.8,zone.blueprintChance*(1+(risk-1)*0.15))){
   stock.push({itemId:"blueprint_workbench",quantity:1,rarity:"史詩",hidden:false});
  }
  return {...zone,stock:shuffle(state,stock)};
 });
 const instanceId=floor.id+"-D"+state.day+"-"+state.floorInstanceSeq;
 return {instanceId,floorId:floor.id,floorName:floor.name,difficulty:floor.difficulty,risk,createdDay:state.day,createdMinute:state.minuteOfDay,status:"active",zones};
}