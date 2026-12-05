import {ITEMS} from "../data/items.js";
const DB="elevator-survival-v02",STORE="save";
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function saveGame(state,slot="main"){
 const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(structuredClone(state),slot);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});db.close();
 try{localStorage.setItem(slot==="main"?"elevator-v02-last-backup":"elevator-v5-backup-"+slot,JSON.stringify(state));}catch{}
 return true;
}
function valid(s){return !!(s&&(s.schemaVersion===2||s.schemaVersion===3||s.schemaVersion===4)&&s.player&&Array.isArray(s.bag)&&Array.isArray(s.log)&&Number.isFinite(s.minuteOfDay));}
export function validateImport(s){return valid(s);}
export async function loadGame(slot="main"){
 try{const db=await openDB();const saved=await new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readonly").objectStore(STORE).get(slot);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});db.close();if(valid(saved))return {state:saved,migrated:false};}catch(e){console.warn("IndexedDB read failed",e);}
 try{const key=slot==="main"?"elevator-v02-last-backup":"elevator-v5-backup-"+slot;const backup=JSON.parse(localStorage.getItem(key)||"null");if(valid(backup))return {state:backup,migrated:false,restoredFromBackup:true};}catch(e){console.warn("Local backup read failed",e);}
 if(slot!=="main")return {state:null,migrated:false};
 try{const backup=JSON.parse(localStorage.getItem("elevator-v02-last-backup")||"null");if(valid(backup))return {state:backup,migrated:false,restoredFromBackup:true};}catch(e){console.warn("Local backup read failed",e);}
 for(const key of ["elevator-v01-auto","elevator-v01-manual"]){
  try{
   const old=JSON.parse(localStorage.getItem(key)||"null");if(!old||old.version!==1||!old.bag)continue;
   const bag=[];let id=0;
   for(const [itemId,q] of Object.entries(old.bag)){if(!ITEMS[itemId]||!Number.isFinite(q)||q<=0)continue;let left=Math.floor(q);while(left>0){const take=Math.min(left,ITEMS[itemId].maxStack);bag.push({instanceId:"migrated-"+(++id),itemId,quantity:take,condition:"intact",durability:ITEMS[itemId].durability||0,contamination:"none",origin:"V0.1存檔遷移",createdDay:old.day||1});left-=take;}}
   return {migrated:true,state:{schemaVersion:2,gameVersion:"0.2.1",day:old.day||1,minuteOfDay:old.t||480,baseStopsRemaining:Number.isFinite(old.stops)?old.stops:3,bonusStops:[],extraStopsEarnedToday:0,player:{hp:old.hp??100,stamina:old.sta??100,mental:old.san??100,satiety:old.food??100,hydration:old.water??100,fatigue:old.fatigue??0,energy:old.energy??100,level:old.level??1,xp:old.xp??0,attributes:{str:10,con:10,agi:10,spi:10,int:10,end:10,luk:10},freePoints:0,autoFood:!!old.autoFood,autoWater:!!old.autoWater,supplyThreshold:old.threshold??30,pet:!!old.pet,infiniteBag:!!old.pet,charmEquipped:!!old.charm,dead:!!old.dead},bag,inventoryCapacity:10,itemCounter:id,chestStage:old.chest||0,eyeAwakened:!!old.eye,elevatorArea:old.area||4,completedExplorations:old.completed||0,activeFloor:null,exploration:null,storyFlags:{midnightStoreCleared:false,abuContract:!!old.pet},settings:{difficulty:old.difficulty||"normal"},log:["V0.1 舊存檔已遷移；原始存檔仍保留。",...(old.log||[])].slice(0,30),rngSeed:(Date.now()>>>0)||123456789,productionMinutes:0,actionSeq:0,recentActionIds:[]}};
  }catch(e){console.warn("Legacy migration failed",e);}
 }
 return {state:null,migrated:false};
}
