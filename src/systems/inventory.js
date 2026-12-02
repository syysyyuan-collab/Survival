import {ITEMS} from "../data/items.js";
export function usedSlots(state,bag=state.bag){if(state.player.pet&&state.player.infiniteBag)return 0;return bag.reduce((n,x)=>n+(ITEMS[x.itemId]?.gridSize||1)*Math.ceil(x.quantity/(ITEMS[x.itemId]?.maxStack||1)),0);}
export function addItem(state,itemId,quantity=1,origin="探索"){
const def=ITEMS[itemId];if(!def||quantity<=0)return false;const next=state.bag.map(x=>({...x}));let left=quantity;
for(const x of next){if(x.itemId===itemId&&x.quantity<def.maxStack){const take=Math.min(left,def.maxStack-x.quantity);x.quantity+=take;left-=take;if(!left)break;}}
while(left>0){const take=Math.min(left,def.maxStack);next.push({instanceId:"it-"+(++state.itemCounter),itemId,quantity:take,condition:"intact",durability:def.durability||0,contamination:"none",origin,createdDay:state.day});left-=take;}
if(!(state.player.pet&&state.player.infiniteBag)&&usedSlots(state,next)>state.inventoryCapacity)return false;state.bag=next;return true;
}
export function removeItem(state,itemId,quantity=1){if(quantity<=0)return false;const total=state.bag.filter(x=>x.itemId===itemId).reduce((n,x)=>n+x.quantity,0);if(total<quantity)return false;let left=quantity;for(const x of state.bag){if(x.itemId!==itemId)continue;const take=Math.min(left,x.quantity);x.quantity-=take;left-=take;if(!left)break;}state.bag=state.bag.filter(x=>x.quantity>0);return true;}
export function countItem(state,itemId){return state.bag.filter(x=>x.itemId===itemId).reduce((n,x)=>n+x.quantity,0);}