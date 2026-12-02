export const FLOORS=[
{id:"FL001",name:"廢棄超市",unlockAt:0,difficulty:"F",timeLimit:60,story:false,zones:[
{id:"food",name:"食品區",loot:[["food",3,5],["coin",1,3]]},{id:"drink",name:"飲料區",loot:[["water",3,5],["food",1,2]]},
{id:"daily",name:"日用品區",loot:[["cloth",2,4],["bandage",1,2]]},{id:"staff",name:"員工休息室",hidden:[["bow",1,1]],loot:[["food",1,2],["cloth",1,2]]},
{id:"warehouse",name:"倉庫",encounter:true,loot:[["metal",1,3],["tool",1,1]]}]},
{id:"FL002",name:"五金材料倉庫",unlockAt:1,difficulty:"E",timeLimit:60,zones:[{id:"tools",name:"工具貨架",loot:[["tool",1,1],["metal",2,5]],blueprintChance:0.08},{id:"metal",name:"金屬材料區",loot:[["metal",3,7]]},{id:"parts",name:"零件庫",loot:[["metal",2,5],["coin",2,5]],blueprintChance:0.12}]},
{id:"FL003",name:"廢棄服飾店",unlockAt:2,difficulty:"E",timeLimit:60,zones:[{id:"clothes",name:"成衣區",loot:[["cloth",3,7]]},{id:"shoes",name:"鞋襪區",loot:[["cloth",2,4]]},{id:"stock",name:"庫存室",hidden:[["bow",1,1]],loot:[["cloth",4,8],["coin",1,3]]}]},
{id:"FL004",name:"家具賣場",unlockAt:3,difficulty:"D",timeLimit:60,zones:[{id:"display",name:"展示區",loot:[["cloth",1,3],["metal",1,3]]},{id:"storage",name:"收納區",loot:[["metal",2,4],["tool",1,1]]},{id:"back",name:"後場倉庫",loot:[["metal",2,5],["coin",2,5]],blueprintChance:0.1}]},
{id:"FL005",name:"廢棄醫院",unlockAt:4,difficulty:"D",timeLimit:60,zones:[{id:"clinic",name:"診療室",loot:[["bandage",2,4]]},{id:"pharmacy",name:"藥局",loot:[["bandage",2,5],["water",1,2]]},{id:"ward",name:"病房",loot:[["cloth",1,3],["bandage",1,2]]}]},
{id:"FL006",name:"廢棄農場",unlockAt:5,difficulty:"C",timeLimit:60,zones:[{id:"field",name:"田地",loot:[["food",2,4],["cloth",1,2]]},{id:"barn",name:"倉棚",loot:[["tool",1,1],["metal",1,3]]},{id:"silo",name:"儲藏間",loot:[["food",2,5],["water",1,2]]}]},
{id:"FL007",name:"廢棄工廠",unlockAt:6,difficulty:"C",timeLimit:60,zones:[{id:"line",name:"生產線",loot:[["metal",3,6],["tool",1,1]],blueprintChance:0.08},{id:"power",name:"能源室",loot:[["crystal",1,2],["metal",1,3]]},{id:"office",name:"辦公區",loot:[["coin",3,8],["cloth",1,2]]}]},
{id:"FL008",name:"午夜便利商店",unlockAt:7,difficulty:"特殊",timeLimit:60,story:true,mandatory:true,zones:[{id:"counter",name:"櫃檯",loot:[["food",1,3],["coin",2,5]]},{id:"shelf",name:"貨架",loot:[["water",1,3],["food",1,3]]},{id:"backroom",name:"後方倉庫",encounter:true,loot:[["crystal",1,2],["bandage",1,2]]}]}
];
export function getAvailableFloors(state){const p=state.completedExplorations||0;if(p>=7&&!state.storyFlags.midnightStoreCleared)return [FLOORS[7]];const pool=FLOORS.filter(f=>!f.story&&f.unlockAt<=p);return pool.length?pool:[FLOORS[0]];}
export function findFloor(id){return FLOORS.find(f=>f.id===id)||FLOORS[0];}
export function drawNextFloor(state,random){const progress=state.completedExplorations||0;if(progress>=7&&!state.storyFlags.midnightStoreCleared)return FLOORS[7];let pool=getAvailableFloors(state).filter(x=>x.id!==state.lastFloorId);if(!pool.length)pool=getAvailableFloors(state);return pool[Math.floor(random()*pool.length)]||FLOORS[0];}