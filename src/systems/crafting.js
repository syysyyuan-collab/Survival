import {BALANCE} from "../data/balance.js";
import {addItem,countItem,removeItem} from "./inventory.js";
export const RECIPES={tool:{id:"tool",name:"基礎工具",minutes:15,materials:{metal:2,cloth:1},description:"可用於探索與後續製作的基礎工具。"}};
export function canBuildWorkbench(state){return !!(!state.elevator?.workbench&&countItem(state,"blueprint_workbench")>=1&&countItem(state,"metal")>=BALANCE.workbench.metal&&countItem(state,"cloth")>=BALANCE.workbench.cloth);}
export function buildWorkbench(state){
if(state.elevator?.workbench)return {ok:false,message:"工作檯已經建造完成。"};
if(countItem(state,"blueprint_workbench")<1)return {ok:false,message:"尚未取得工作檯圖紙。"};
if(countItem(state,"metal")<BALANCE.workbench.metal||countItem(state,"cloth")<BALANCE.workbench.cloth)return {ok:false,message:"材料不足，需要金屬材料 × "+BALANCE.workbench.metal+"、布料 × "+BALANCE.workbench.cloth+"。"};
removeItem(state,"blueprint_workbench",1);removeItem(state,"metal",BALANCE.workbench.metal);removeItem(state,"cloth",BALANCE.workbench.cloth);
state.elevator=state.elevator||{storage:[],storageCapacity:30,workbench:false};state.elevator.workbench=true;
return {ok:true,message:"工作檯已在電梯基地建造完成。"};
}
export function canCraft(state,itemId){const recipe=RECIPES[itemId];if(!recipe||!state.elevator?.workbench)return false;return Object.entries(recipe.materials).every(([id,q])=>countItem(state,id)>=q);}
export function craftItem(state,itemId){
const recipe=RECIPES[itemId];if(!recipe)return {ok:false,message:"沒有這項配方。"};
if(!state.elevator?.workbench)return {ok:false,message:"必須先建造工作檯。"};
if(!Object.entries(recipe.materials).every(([id,q])=>countItem(state,id)>=q))return {ok:false,message:"製作材料不足。"};
const oldBag=state.bag.map(x=>({...x})),oldCounter=state.itemCounter;
for(const [id,q] of Object.entries(recipe.materials))removeItem(state,id,q);
if(!addItem(state,itemId,1,"工作檯製作")){state.bag=oldBag;state.itemCounter=oldCounter;return {ok:false,message:"背包空間不足，無法放入製作品。"};}
return {ok:true,message:"製作完成："+recipe.name+" × 1。",minutes:recipe.minutes,itemId,quantity:1};
}