import {ITEMS} from "../data/items.js";
function slotsFor(bag){return (bag||[]).reduce((n,x)=>n+(ITEMS[x.itemId]?.gridSize||1)*Math.ceil(x.quantity/(ITEMS[x.itemId]?.maxStack||1)),0);}
export function usedSlotsFor(bag){return slotsFor(bag);}
export function usedSlots(state,bag=state.bag){if(state.player.pet&&state.player.infiniteBag)return 0;return slotsFor(bag);}
function addToCollection(state,collection,itemId,quantity,origin,capacity,infinite=false){
const def=ITEMS[itemId];if(!def||quantity<=0)return null;const next=(collection||[]).map(x=>({...x}));let left=quantity;
for(const x of next){if(x.itemId===itemId&&x.quantity<def.maxStack){const take=Math.min(left,def.maxStack-x.quantity);x.quantity+=take;left-=take;if(!left)break;}}
while(left>0){const take=Math.min(left,def.maxStack);next.push({instanceId:"it-"+(++state.itemCounter),itemId,quantity:take,condition:"intact",durability:def.durability||0,contamination:"none",origin,createdDay:state.day});left-=take;}
if(!infinite&&slotsFor(next)>capacity)return null;return next;
}
function removeFromCollection(collection,itemId,quantity){let left=quantity;const next=(collection||[]).map(x=>({...x}));const total=next.filter(x=>x.itemId===itemId).reduce((n,x)=>n+x.quantity,0);if(total<quantity)return null;for(const x of next){if(x.itemId!==itemId)continue;const take=Math.min(left,x.quantity);x.quantity-=take;left-=take;if(!left)break;}return next.filter(x=>x.quantity>0);}
export function addItem(state,itemId,quantity=1,origin="探索"){const next=addToCollection(state,state.bag,itemId,quantity,origin,state.inventoryCapacity||10,!!(state.player.pet&&state.player.infiniteBag));if(!next)return false;state.bag=next;return true;}
export function removeItem(state,itemId,quantity=1){const next=removeFromCollection(state.bag,itemId,quantity);if(!next)return false;state.bag=next;return true;}
export function countItem(state,itemId){return countInCollection(state.bag,itemId);}
export function countInCollection(collection,itemId){return (collection||[]).filter(x=>x.itemId===itemId).reduce((n,x)=>n+x.quantity,0);}
export function moveToStorage(state,itemId,quantity=null){
state.elevator=state.elevator||{storage:[],storageCapacity:30,workbench:false};state.elevator.storage=state.elevator.storage||[];
const total=countItem(state,itemId),amount=quantity==null?total:Math.min(total,quantity);if(amount<=0)return {ok:false,reason:"背包沒有這項物品。"};
const next=addToCollection(state,state.elevator.storage,itemId,amount,"電梯倉庫",state.elevator.storageCapacity||30,false);if(!next)return {ok:false,reason:"電梯倉庫空間不足。"};
if(!removeItem(state,itemId,amount))return {ok:false,reason:"物品移動失敗。"};state.elevator.storage=next;return {ok:true,quantity:amount};
}
export function moveFromStorage(state,itemId,quantity=null){
state.elevator=state.elevator||{storage:[],storageCapacity:30,workbench:false};state.elevator.storage=state.elevator.storage||[];
const total=countInCollection(state.elevator.storage,itemId),amount=quantity==null?total:Math.min(total,quantity);if(amount<=0)return {ok:false,reason:"倉庫沒有這項物品。"};
if(!addItem(state,itemId,amount,"電梯倉庫取回"))return {ok:false,reason:"背包空間不足，無法取回。"};
const next=removeFromCollection(state.elevator.storage,itemId,amount);if(!next)return {ok:false,reason:"倉庫物品資料異常。"};state.elevator.storage=next;return {ok:true,quantity:amount};
}
export function dropItem(state,itemId,quantity=1){return removeItem(state,itemId,quantity);}