import {art} from "./data/art.js";
import {BALANCE} from "./data/balance.js";
import {ITEMS} from "./data/items.js";
import {getAvailableFloors,findFloor,drawNextFloor} from "./data/floors.js";
import {random01} from "./core/rng.js";
import {advanceTime,applyDamage} from "./core/time.js";
import {performAction} from "./core/actions.js";
import {saveGame,loadGame,validateImport} from "./core/save.js";
import {addItem,removeItem,countItem,usedSlots,usedSlotsFor,countInCollection,moveToStorage,moveFromStorage,moveToFloor,moveFromFloor,upgradeStorage,canUpgradeStorage,storageUpgradeCost,dropItem} from "./systems/inventory.js";
import {searchZone} from "./systems/exploration.js";
import {bonusStopCount,availableStopCount,grantBonusStop,consumeStop as consumeStopState} from "./systems/stops.js";
import {canPerformCombatAction,combatFailureMessage} from "./systems/combat.js";
import {buildWorkbench as buildWorkbenchState,craftItem as craftItemState,canBuildWorkbench,canCraft} from "./systems/crafting.js";
import {postChat} from "./systems/chat.js";
import {generateFloorInstance} from "./systems/floor-instance.js";
import {equipItem as equipItemState,unequipItem as unequipItemState,equipmentBonus,getEquippedItems,normalizeEquipment} from "./systems/equipment.js";
const app=document.getElementById("app");let state=null,screen="home",busy=false;
const SHOP={water:8,food:10,bandage:25,cloth:12,metal:18,tool:60,sword:80,crystal:90};
const STAT_INFO={str:["力量","提高普通攻擊傷害"],con:["體質","提高生命上限"],agi:["敏捷","提高體力上限"],spi:["精神","提高精神上限"],int:["智力","提高特殊能量上限"],end:["耐性","降低受到的傷害"],luk:["幸運","提高探索取得物資的機率"]};
const esc=s=>String(s??"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const freshState=()=>({schemaVersion:4,gameVersion:"5.0.0",day:1,minuteOfDay:480,baseStopsRemaining:3,dailyStopLimit:3,bonusStops:[],player:{hp:100,maxHp:100,stamina:100,maxStamina:100,mental:100,maxMental:100,mentalCollapsed:false,statusEffects:[],satiety:100,hydration:100,fatigue:0,energy:100,maxEnergy:100,level:1,xp:0,attributes:{str:10,con:10,agi:10,spi:10,int:10,end:10,luk:10},freePoints:0,autoFood:false,autoWater:false,supplyThreshold:30,pet:false,infiniteBag:false,charmEquipped:false,equipment:{weapon:[null],armor:[null],accessories:[null,null],special:[null,null,null]},dead:false,ghostPowerLevel:0,mentalCollapsed:false},bag:[],inventoryCapacity:10,itemCounter:0,chestStage:0,eyeAwakened:false,elevatorArea:4,completedExplorations:0,activeFloor:null,lastFloorId:null,nextFloorId:null,extraStopsEarnedToday:0,exploration:null,floorHistory:[],floorInstanceSeq:0,elevator:{storage:[],storageCapacity:30,storageLevel:0,floorItems:[],workbench:false},currencies:{survival:30,ghost:0},storyFlags:{midnightStoreCleared:false,abuContract:false},settings:{difficulty:"normal",storyMode:"story",liveEnabled:true,commentsEnabled:true},log:["單曉在冰冷的電梯地板上醒來。"],rngSeed:(Date.now()>>>0)||123456789,productionMinutes:0,actionSeq:0,recentActionIds:[],lastLootReport:[],lastLootLost:[],lastLootAt:null,chat:{history:[],viewerCount:128}});

const totalBonus=()=>bonusStopCount(state),availableStops=()=>availableStopCount(state);
const clock=()=>String(Math.floor(state.minuteOfDay/60)).padStart(2,"0")+":"+String(state.minuteOfDay%60).padStart(2,"0");
const log=msg=>{state.log.unshift(msg);state.log=state.log.slice(0,30);};
const image=key=>art[key]?'<img src="'+art[key]+'" alt="'+esc(key)+'">':"";
const button=(label,action,cls="",disabled=false,extra="")=>'<button class="'+cls+'" data-action="'+action+'" '+(disabled?"disabled":"")+' '+extra+'>'+label+'</button>';
function upgradeState(s){
const old=s.gameVersion||"0.2.1";
s.player=s.player||{};s.player.attributes=s.player.attributes||{str:10,con:10,agi:10,spi:10,int:10,end:10,luk:10};
for(const k of ["str","con","agi","spi","int","end","luk"])s.player.attributes[k]=s.player.attributes[k]??10;
for(const [k,v] of Object.entries({maxHp:100,maxStamina:100,maxMental:100,maxEnergy:100,hp:100,stamina:100,mental:100,energy:100,ghostPowerLevel:0,mentalCollapsed:false,statusEffects:[]}))s.player[k]=s.player[k]??v;
normalizeEquipment(s.player);
if(s.player.charmEquipped&&!s.player.equipment.special.includes("charm")){
 if(countItem(s,"charm")>0){removeItem(s,"charm",1);s.player.equipment.special[0]="charm";}
 else s.player.charmEquipped=false;
}
s.player.charmEquipped=s.player.equipment.special.includes("charm");
s.currencies=s.currencies||{survival:0,ghost:0};s.currencies.survival=s.currencies.survival||0;s.currencies.ghost=s.currencies.ghost||0;
const oldCoins=countItem(s,"coin");if(oldCoins){removeItem(s,"coin",oldCoins);s.currencies.survival+=oldCoins;}
s.elevator=s.elevator||{storage:[],storageCapacity:30,workbench:false};
s.elevator.storage=s.elevator.storage||[];s.elevator.storageCapacity=Math.max(30,Number(s.elevator.storageCapacity)||30);
s.elevator.storageLevel=s.elevator.storageLevel??Math.max(0,Math.floor((s.elevator.storageCapacity-30)/10));
s.elevator.floorItems=s.elevator.floorItems||[];s.elevator.workbench=!!s.elevator.workbench;
s.chat=s.chat||{history:[],viewerCount:128};s.chat.history=s.chat.history||[];s.chat.viewerCount=s.chat.viewerCount||128;
s.lastLootReport=s.lastLootReport||[];s.lastLootLost=s.lastLootLost||[];s.lastLootAt=s.lastLootAt||null;
s.bonusStops=s.bonusStops||[];s.extraStopsEarnedToday=s.extraStopsEarnedToday||0;s.inventoryCapacity=s.inventoryCapacity||10;
s.floorHistory=s.floorHistory||[];s.floorInstanceSeq=s.floorInstanceSeq||0;
s.storyFlags=s.storyFlags||{midnightStoreCleared:false,abuContract:false};
s.settings={difficulty:"normal",storyMode:"story",liveEnabled:true,commentsEnabled:true,...(s.settings||{})};
if(old!=="5.0.0"){
s.baseStopsRemaining=Math.max(0,Math.min(3,Number.isFinite(s.baseStopsRemaining)?s.baseStopsRemaining:3));
s.dailyStopLimit=3;s.gameVersion="5.0.0";
s.log.unshift("版本升級至 V5.0.0：每日基本探索次數調整為 3 次，新增樓層物資預生成、五階稀有度與電梯地面擺放。");
}
if(s.exploration?.active){
s.exploration.searched=s.exploration.searched||[];
if(!Array.isArray(s.exploration.zones)){
const instance=generateFloorInstance(s,findFloor(s.exploration.floorId));
s.exploration.instanceId=instance.instanceId;s.exploration.zones=instance.zones;s.exploration.floorRisk=instance.risk;s.floorHistory.push(instance);
}
}
s.schemaVersion=4;return s;
}

function statusPanel(){
const p=state.player,stats=[["生命","hp","maxHp","#e85a65"],["體力","stamina","maxStamina","#e5b65d"],["精神","mental","maxMental","#a98bd8"],["飽食","satiety",null,"#d49c68"],["飲水","hydration",null,"#59b9e3"]];
return '<section class="panel"><div class="row"><small>DAY '+state.day+' · '+clock()+' · Lv.'+p.level+'</small><span class="pill">'+(state.exploration?"樓層探索":"電梯安全區")+'</span></div>'+(p.mentalCollapsed?'<div class="notice">精神崩潰：攻擊傷害降低 30%，受到的傷害增加 30%。請休息恢復精神。</div>':'')+'<div class="stats">'+stats.map(([n,k,m,c])=>'<div>'+n+'<br><b class="meter">'+Math.ceil(p[k])+'/'+(m?p[m]:100)+'</b><div class="bar"><i style="width:'+Math.max(0,Math.min(100,p[k]/(m?p[m]:100)*100))+'%;--bar:'+c+'"></i></div></div>').join("")+'</div><div class="currency-row"><span>🪙 生存幣 <b>'+state.currencies.survival+'</b></span><span>🟣 詭幣 <b>'+state.currencies.ghost+'</b></span><span>🔷 結晶 <b>'+countItem(state,"crystal")+'</b></span></div><div class="row"><small>疲勞 '+Math.floor(p.fatigue)+'</small><small>今日探索剩餘 '+availableStops()+' 次（基本 '+state.baseStopsRemaining+' + 額外 '+totalBonus()+'）</small></div></section>';
}
function nav(){
if(state.exploration?.active){
const back=state.exploration.enemyHp>0?"combat":"explore",label=state.exploration.enemyHp>0?"返回戰鬥":"當前樓層";
return '<div class="nav">'+button(label,back)+button("背包","bag")+button("直播","stream")+'</div>';
}
return '<div class="nav">'+button("基地","base")+button("探索","floors")+button("背包","bag")+button("倉庫","storage")+button("工作檯","workbench")+button("商店","shop")+button("角色","character")+button("直播","stream")+'</div>';
}
function logPanel(){return '<section class="panel log"><b>系統紀錄</b>'+state.log.slice(0,6).map(x=>'<div>› '+esc(x)+'</div>').join("")+'</section>';}
function chatPanel(limit=5){
const list=(state.chat?.history||[]).slice(0,limit);
return '<section class="panel chat-panel"><div class="row"><b>模擬線上平台 · NPC 聊天室</b><span class="pill">在線 '+state.chat.viewerCount+'</span></div>'+(list.length?list.map(m=>'<div class="chat-message"><b>'+esc(m.name)+'</b><span class="chat-tag">'+esc(m.tag)+'</span><p>'+esc(m.text)+'</p></div>').join(""):'<div class="empty">聊天室等待第一位觀眾留言……</div>')+button("查看全部留言","stream")+'</section>';
}
function lootPanel(){
if(!state.lastLootAt)return "";const rows=(state.lastLootReport||[]).map(x=>'<div class="loot-row"><span>'+esc(x.icon||"📦")+' '+esc(x.name)+' <small>· '+esc(x.rarity||"普通")+'</small></span><b>× '+x.quantity+'</b></div>').join("");
const lost=(state.lastLootLost||[]).map(x=>'<div class="loot-lost">未能帶走：'+esc(x.name)+' × '+x.quantity+'（'+esc(x.rarity||"普通")+'）</div>').join("");
const cache=(state.exploration?.floorCache||[]).map((x,i)=>'<div class="loot-row"><span>暫存：'+esc(x.name)+' × '+x.quantity+' <small>· '+esc(x.rarity)+'</small></span>'+button("拾取","pickupFloorLoot","",false,'data-index="'+i+'"')+'</div>').join("");
return '<section class="panel loot-panel"><div class="row"><b>本次獲得物品紀錄</b><small>'+esc(state.lastLootAt.zone||"探索事件")+'</small></div>'+(rows||'<div class="empty">本次沒有找到可帶走的物資</div>')+lost+(cache?'<h3>原樓層暫存物資</h3><p class="muted">背包滿載時，物資會暫存在目前樓層；離開樓層前可整理背包再拾取。</p>'+cache:'')+'</section>';
}
async function persist(){try{await saveGame(state);return true;}catch(e){console.error(e);log("存檔失敗：請匯出 JSON 備份。");return false;}}
async function action(name,fn){if(busy||!state||state.player.dead)return;busy=true;try{const ok=performAction(state,name,fn);if(ok===false){busy=false;return;}if(state.player.dead)screen="dead";await persist();}catch(e){console.error(e);log("行動發生錯誤："+e.message);}busy=false;render();}
function startNew(){state=freshState();screen="intro";postChat(state,"start");render();}
async function continueGame(){const loaded=await loadGame();if(!loaded.state){alert("目前找不到可讀取的存檔。");return;}const old=loaded.state.gameVersion;state=upgradeState(loaded.state);if(old!=="5.0.0"||loaded.migrated||loaded.restoredFromBackup){await persist();alert("存檔已升級至 V5.0.0。每日基本探索次數調整為 3 次，原有物品與進度已盡可能保留。");}screen=state.player.dead?"dead":state.exploration?.active?(state.exploration.enemyHp>0?"combat":"explore"):"base";render();}
function awardBonusStop(source){if(grantBonusStop(state,source))log("隨機事件：獲得額外探索次數 +1（"+source+"）。");}
function consumeStop(){return consumeStopState(state);}
function beginFloor(id){
if(!consumeStop()){log("今日探索次數不足。");return;}
const floor=findFloor(id),instance=generateFloorInstance(state,floor);
state.floorHistory.push(instance);state.activeFloor=floor.id;state.lastFloorId=floor.id;state.nextFloorId=null;
state.settings.liveEnabled=true;
state.exploration={active:true,floorId:floor.id,instanceId:instance.instanceId,floorRisk:instance.risk,zones:instance.zones,floorCache:[],remainingMinutes:floor.timeLimit,searched:[],timeExpired:false,encounterResolved:false,enemyHp:0,enemyMaxHp:0,enemyName:"",enemyDescription:"",enemyCanRetreat:true,streamLive:true};
screen="explore";log("電梯門開啟，抵達："+floor.name+"。樓層物資已預先生成並鎖定，探索限時 "+floor.timeLimit+" 分鐘。");
}
function returnToElevator(){
if(!state.exploration)return;
if(state.exploration.enemyHp>0){log("敵人仍在附近，必須先處理遭遇才能返回。");return;}
const closedId=state.exploration.instanceId;
advanceTime(state,3,"normal");
const record=state.floorHistory.find(x=>x.instanceId===closedId);if(record){record.status="closed";record.closedDay=state.day;record.closedMinute=state.minuteOfDay;record.floorCache=state.exploration.floorCache||[];}
state.exploration.active=false;state.completedExplorations++;
if(state.exploration.floorId==="FL008")state.storyFlags.midnightStoreCleared=true;
if(random01(state)<BALANCE.extraStops.chanceOnReturn)awardBonusStop("探索返程獎勵");
state.activeFloor=null;state.exploration=null;screen="base";
if(state.exploration.floorCache?.length)log("仍有 "+state.exploration.floorCache.length+" 種物資留在原樓層，離開後將無法取回。");
log("已安全返回電梯。此樓層實例已封存，除非使用特殊道具，不能返回原樓層。");postChat(state,"return");
}
function lootSummary(){return (state.lastLootReport||[]).map(x=>x.name+" × "+x.quantity).join("、")||"沒有找到物資";}
function search(zoneId,mode){
const floor=findFloor(state.exploration.floorId),zone=(state.exploration.zones||[]).find(z=>z.id===zoneId);if(!zone)return;
const cfg=BALANCE.search[mode];if(!cfg)return;
if(state.player.stamina<cfg.staminaCost){log("體力不足，無法進行這種搜索。");return;}
const result=searchZone(state,zone,mode);if(!result.ok){log(result.message);return;}
if(zone.encounter&&!state.exploration.encounterResolved){
state.exploration.encounterResolved=true;state.exploration.enemyHp=30;state.exploration.enemyMaxHp=30;state.exploration.enemyName="詭異守衛";
state.exploration.enemyDescription="倉庫深處傳來金屬拖行聲，一名制服破損的守衛從黑霧中緩緩走出。";
state.exploration.enemyCanRetreat=!zone.noRetreat;screen="combat";log(zone.noRetreat?"特殊戰鬥開始！此戰無法撤退。":"詭異守衛出現！請選擇戰鬥或撤退。");
}
if(state.exploration.remainingMinutes<=0)state.exploration.timeExpired=true;
postChat(state,zone.encounter?"encounter":"loot",lootSummary());
}
function awaken(){state.eyeAwakened=true;screen="base";log("SSS 級專屬天賦：全知之眼已覺醒。");}
function setLootReport(rows,lost,zone){state.lastLootReport=rows||[];state.lastLootLost=lost||[];state.lastLootAt={day:state.day,minute:state.minuteOfDay,zone:zone||"事件獎勵"};}
function chestGrant(entries,origin){const oldBag=state.bag.map(x=>({...x})),oldCounter=state.itemCounter,rows=[];for(const [id,q] of entries){if(!addItem(state,id,q,origin)){state.bag=oldBag;state.itemCounter=oldCounter;return false;}const d=ITEMS[id];rows.push({itemId:id,name:d.name,icon:d.icon,quantity:q});}setLootReport(rows,[],origin);return true;}
function openChest(){if(state.chestStage===0){if(chestGrant([["water",2],["food",2],["bandage",1],["tool",1],["sword",1]],"新手寶箱")){state.chestStage=1;log("新手寶箱普通物資已領取。");}else log("背包空間不足，普通物資未領取。");}else if(state.chestStage===1){if(chestGrant([["bracelet",1],["core",1],["charm",1]],"寶箱隱藏夾層")){state.chestStage=2;state.player.charmEquipped=false;log("取得萬象手環、空間核心與保命護符。保命護符必須裝備後才會生效。");}else log("背包空間不足，隱藏獎勵未領取。");}}
function useItem(id){const d=ITEMS[id];if(!d?.usable||!removeItem(state,id,1)){log("物品不足或無法使用。");return;}if(d.usable==="eat")state.player.satiety=Math.min(100,state.player.satiety+30);if(d.usable==="drink")state.player.hydration=Math.min(100,state.player.hydration+35);if(d.usable==="heal")state.player.hp=Math.min(state.player.maxHp,state.player.hp+25);log("使用："+d.name+"。");}
function rest(minutes,kind){
advanceTime(state,minutes,kind);
if(kind==="sleep"){state.player.stamina=Math.min(state.player.maxStamina,state.player.stamina+minutes/3);state.player.mental=Math.min(state.player.maxMental,state.player.mental+minutes/12);state.player.fatigue=Math.max(0,state.player.fatigue-minutes/3);state.player.hp=Math.min(state.player.maxHp,state.player.hp+minutes/60*3);}
else{state.player.stamina=Math.min(state.player.maxStamina,state.player.stamina+minutes/5);state.player.mental=Math.min(state.player.maxMental,state.player.mental+minutes/20);state.player.fatigue=Math.max(0,state.player.fatigue-minutes/10);state.player.hp=Math.min(state.player.maxHp,state.player.hp+minutes/60);}
if(state.player.mentalCollapsed&&state.player.mental>=BALANCE.mentalCollapse.recoveryThreshold){state.player.mentalCollapsed=false;state.player.statusEffects=(state.player.statusEffects||[]).filter(x=>x.id!=="mental-collapse");log("精神狀態恢復，已解除精神崩潰。");}
log(kind==="sleep"?"睡眠完成，生命值少量恢復。":"休息完成，生命值少量恢復。");
}
function contractAbu(){if(state.player.pet||!removeItem(state,"bow",1)){log("尚未取得蝴蝶結，無法完成契約。");return;}state.player.pet=true;state.player.infiniteBag=true;state.storyFlags.abuContract=true;state.player.freePoints+=3;log("阿布契約完成！已解鎖無限背包。");}
function fight(kind){
const e=state.exploration?.enemyHp||0;if(e<=0)return;
if(kind==="retreat"){
if(state.exploration.enemyCanRetreat===false){log("這場特殊戰鬥無法撤退。");return;}
const agi=state.player.attributes?.agi||10,risk=state.exploration.floorRisk||1;
const chance=Math.max(0.1,Math.min(0.9,0.45+(agi-10)*0.02-(risk-1)*0.04));
advanceTime(state,2,"combat");
if(random01(state)<chance){state.exploration.enemyHp=0;screen="explore";log("撤退成功，已脫離戰鬥。");postChat(state,"return");}
else{applyDamage(state,8);log("撤退失敗！敵人趁機反擊，受到傷害。");postChat(state,"combat");}
return;
}
if(!canPerformCombatAction(state.player,kind)){log(combatFailureMessage(state.player,kind));return;}
const strength=Math.max(0,Math.floor(((state.player.attributes.str||10)-10)/2)),baseDamage=kind==="guard"?2:kind==="skill"?18+strength+state.player.ghostPowerLevel*2:7+strength+state.player.ghostPowerLevel,dmg=Math.max(1,Math.floor(baseDamage*(state.player.mentalCollapsed?BALANCE.mentalCollapse.attackMultiplier:1)+equipmentBonus(state,"attack")));
if(kind==="skill")state.player.energy=Math.max(0,state.player.energy-15);state.player.stamina=Math.max(0,state.player.stamina-2);state.exploration.enemyHp=Math.max(0,e-dmg);advanceTime(state,1,"combat");
if(state.exploration.enemyHp>0){applyDamage(state,(kind==="guard"?3:8)*(state.player.mentalCollapsed?BALANCE.mentalCollapse.incomingDamageMultiplier:1));log("造成 "+dmg+" 點傷害，敵人反擊。");postChat(state,"combat");}
else{state.player.xp+=25;state.currencies.survival+=8;state.currencies.ghost+=5;const rows=[{itemId:"survival",name:"生存幣",icon:"🪙",quantity:8},{itemId:"ghost",name:"詭幣",icon:"🟣",quantity:5}],lost=[];if(random01(state)<0.45){if(addItem(state,"ghostCore",1,"詭異守衛掉落"))rows.push({itemId:"ghostCore",name:ITEMS.ghostCore.name,icon:ITEMS.ghostCore.icon,quantity:1});else lost.push({name:ITEMS.ghostCore.name,quantity:1});}setLootReport(rows,lost,"詭異守衛戰利品");log("戰鬥勝利！"+rows.map(x=>x.name+" × "+x.quantity).join("、")+(lost.length?"；詭異核心因背包空間不足而掉落。":""));state.exploration.enemyHp=0;screen="explore";postChat(state,"victory",lootSummary());}
}
function upgradeStat(stat){const info=STAT_INFO[stat];if(!info)return;if(countItem(state,"crystal")<1){log("特殊能源結晶不足，需要 1 顆。");return;}removeItem(state,"crystal",1);state.player.attributes[stat]=(state.player.attributes[stat]||10)+1;if(stat==="con"){state.player.maxHp+=5;state.player.hp=Math.min(state.player.maxHp,state.player.hp+5);}if(stat==="agi"){state.player.maxStamina+=5;state.player.stamina=Math.min(state.player.maxStamina,state.player.stamina+5);}if(stat==="spi"){state.player.maxMental+=5;state.player.mental=Math.min(state.player.maxMental,state.player.mental+5);}if(stat==="int"){state.player.maxEnergy+=5;state.player.energy=Math.min(state.player.maxEnergy,state.player.energy+5);}log("消耗特殊能源結晶 × 1，"+info[0]+"提升至 "+state.player.attributes[stat]+"。");postChat(state,"upgrade",info[0]+"提升");}
function upgradeGhost(){if(countItem(state,"ghostCore")<1){log("尚未持有詭異核心或詭異道具，無法進行詭異共鳴。");return;}if(state.currencies.ghost<BALANCE.ghostUpgrade.ghostCoins){log("詭幣不足，需要 "+BALANCE.ghostUpgrade.ghostCoins+" 枚。");return;}state.currencies.ghost-=BALANCE.ghostUpgrade.ghostCoins;state.player.ghostPowerLevel++;log("詭異共鳴升級成功！詭異力量 Lv."+state.player.ghostPowerLevel+"，攻擊獲得額外加成。");postChat(state,"upgrade","詭異力量升級");}
function buyGhostCore(){if(state.currencies.ghost<20){log("詭幣不足，購買詭異核心需要 20 枚。");return;}if(!addItem(state,"ghostCore",1,"詭異交易")){log("背包空間不足，無法收下詭異核心。");return;}state.currencies.ghost-=20;setLootReport([{itemId:"ghostCore",name:ITEMS.ghostCore.name,icon:ITEMS.ghostCore.icon,quantity:1}],[],"詭異交易");log("詭異交易完成：取得詭異核心 × 1，花費詭幣 20。");postChat(state,"shop","取得詭異核心");}
function buildWorkbench(){if(state.player.stamina<=0){log("體力歸零，無法進行高消耗建造。");return;}const r=buildWorkbenchState(state);log(r.message);if(r.ok)postChat(state,"craft","電梯工作檯建造完成");}
function craftTool(){if(state.player.stamina<=0){log("體力歸零，無法進行高消耗製作。");return;}const r=craftItemState(state,"tool");if(!r.ok){log(r.message);return;}advanceTime(state,r.minutes,"craft");log(r.message+" 消耗時間 "+r.minutes+" 分鐘。");setLootReport([{itemId:"tool",name:ITEMS.tool.name,icon:ITEMS.tool.icon,quantity:1}],[],"工作檯製作");postChat(state,"craft","製作出基礎工具");}
function buyItem(id){const price=SHOP[id],d=ITEMS[id];if(!price||!d)return;if(state.currencies.survival<price){log("生存幣不足，購買 "+d.name+" 需要 "+price+" 枚。");return;}if(!addItem(state,id,1,"電梯小商店")){log("背包空間不足，無法購買。");return;}state.currencies.survival-=price;setLootReport([{itemId:id,name:d.name,icon:d.icon,quantity:1}],[],"商店購買");log("商店購買："+d.name+" × 1，花費生存幣 "+price+"。");postChat(state,"shop",d.name);}
function sellItem(id){if(!SHOP[id]||!countItem(state,id)){log("這項物品不能出售或數量不足。");return;}const price=Math.max(1,Math.floor(SHOP[id]*0.4));if(!removeItem(state,id,1))return;state.currencies.survival+=price;log("出售 "+ITEMS[id].name+" × 1，獲得生存幣 "+price+"。");postChat(state,"shop","出售 "+ITEMS[id].name);}
function storeItem(id){const r=moveToStorage(state,id);if(!r.ok){log(r.reason);return;}log("已將 "+ITEMS[id].name+" × "+r.quantity+" 放入電梯儲物櫃。");postChat(state,"storage",ITEMS[id].name);}
function retrieveItem(id){const r=moveFromStorage(state,id);if(!r.ok){log(r.reason);return;}log("已從電梯儲物櫃取回 "+ITEMS[id].name+" × "+r.quantity+"。");postChat(state,"storage","取回 "+ITEMS[id].name);}
function placeItem(id){const r=moveToFloor(state,id);if(!r.ok){log(r.reason);return;}log("已將 "+ITEMS[id].name+" × "+r.quantity+" 放置在電梯地面。");}
function pickupFloorItem(id){const r=moveFromFloor(state,id);if(!r.ok){log(r.reason);return;}log("已從電梯地面拾取 "+ITEMS[id].name+" × "+r.quantity+"。");}
function equipItem(id){const r=equipItemState(state,id);log(r.message);if(r.ok)postChat(state,"upgrade","裝備 "+ITEMS[id].name);}
function unequipItem(slot,index){const r=unequipItemState(state,slot,index);log(r.message);}
function pickupFloorLoot(index){const cache=state.exploration?.floorCache||[],entry=cache[index];if(!entry){log("這項暫存物資已不存在。");return;}if(!addItem(state,entry.itemId,entry.quantity,"原樓層暫存物資")){log("背包空間不足，請先整理背包再拾取。");return;}cache.splice(index,1);log("已從原樓層取回 "+entry.name+" × "+entry.quantity+"。");}
function upgradeElevatorStorage(){if(state.player.stamina<=0){log("體力歸零，無法進行高消耗建造。");return;}const r=upgradeStorage(state);if(!r.ok){log(r.message);return;}advanceTime(state,r.minutes,"craft");log(r.message+" 消耗金屬材料 × "+r.metal+"、布料 × "+r.cloth+"，花費 "+r.minutes+" 分鐘。");postChat(state,"craft","電梯儲物櫃擴充至 "+r.newCapacity+" 格");}
async function saveManualSlot(slot){if(state.exploration?.active||state.player.dead){log("只能在電梯內且非戰鬥狀態手動存檔。");render();return;}log("正在儲存至獨立存檔欄位："+slot+"。");try{await saveGame(state,slot);log("已儲存至獨立存檔欄位："+slot+"。");await persist();}catch{log("手動存檔失敗，請稍後再試。");}render();}
async function loadManualSlot(slot){if(state.exploration?.active||state.player.dead){log("只能在電梯內且非戰鬥狀態讀取存檔。");render();return;}const loaded=await loadGame(slot);if(!loaded.state){alert("這個存檔欄位目前沒有資料。");return;}state=upgradeState(loaded.state);screen="base";await persist();render();alert("已載入 "+slot+" 存檔。");}
function discardItem(id){if(!confirm("確定要丟棄 1 個「"+ITEMS[id].name+"」嗎？丟棄後無法復原。"))return;if(dropItem(state,id,1))log("已丟棄 "+ITEMS[id].name+" × 1。");}
function renderEquipment(){
 const groups=getEquippedItems(state),names={weapon:"武器",armor:"防具",accessories:"飾品",special:"特殊裝備"};
 return groups.map(group=>'<div class="floor-card"><b>'+group.label+'</b><div class="item-actions">'+group.items.map((id,index)=>id?'<div class="shop-row"><span>'+((ITEMS[id]?.icon)||"📦")+' '+(ITEMS[id]?.name||id)+' <small>· '+(ITEMS[id]?.rarity||"普通")+'</small></span>'+button("卸下","unequipItem","",false,'data-slot="'+group.slot+'" data-index="'+index+'"')+'</div>':'<div class="empty">'+group.label+'欄位 '+(index+1)+'｜尚未裝備</div>').join("")+'</div></div>').join("");
}
function renderItems(collection,mode){
if(!collection?.length)return '<div class="empty">目前沒有物品</div>';
return collection.map(st=>{
const d=ITEMS[st.itemId];if(!d)return "";let actions="";
if(mode==="bag"){
actions=button("存入儲物櫃","storeItem","",false,'data-item="'+st.itemId+'"')+button("放置地面","placeItem","",false,'data-item="'+st.itemId+'"')+button("丟棄 1","dropItem","danger",false,'data-item="'+st.itemId+'"')+(d.equipSlot?button("裝備","equipItem","",false,'data-item="'+st.itemId+'"'):"")+(d.usable?button("使用","useItem","",false,'data-item="'+st.itemId+'"'):"");
}else if(mode==="floor")actions=button("拾取回背包","pickupFloorItem","",false,'data-item="'+st.itemId+'"');
else actions=button("取回背包","retrieveItem","",false,'data-item="'+st.itemId+'"');
return '<div class="item-card"><div class="item-main"><span class="item-icon">'+d.icon+'</span><div class="grow"><b>'+d.name+'</b><small>稀有度：'+(d.rarity||"普通")+' · 數量 '+st.quantity+' · '+(st.condition||"完好")+'</small></div></div><div class="item-actions">'+actions+'</div></div>';
}).join("");
}
function render(){
if(!state){app.innerHTML='<div class="wrap"><div class="eyebrow">PROJECT ELEVATOR · V5.0.0</div><h1>全民電梯求生<br>開局全知之眼</h1><div class="hero">'+image("intro")+'</div><p>全球成年人消失。醒來時，你已身處一座陌生電梯。</p><div class="grid"><button class="gold wide" data-action="new">開始單曉主線</button><button data-action="continue">繼續遊戲／升級舊存檔</button><button data-action="import">匯入 JSON 存檔</button></div><input id="import-file" type="file" accept=".json,application/json" hidden><div class="footer">V5.0.0 整合測試版 · 每日 3 次基本探索 · IndexedDB 本機存檔</div></div>';return;}
let h='<div class="wrap"><div class="eyebrow">PROJECT ELEVATOR · V5.0.0 INTEGRATION</div><h1>全民電梯求生：開局全知之眼</h1>'+statusPanel();
if(screen==="intro"){h+='<div class="hero">'+image("intro")+'</div><p>我叫單曉。前一秒還在現實世界，下一秒，全球成年人便被捲入這場求生遊戲。</p><div class="notice">全球求生系統：每日基本三次探索，00:00 重置且不累積。探索、製作與生存都將消耗遊戲時間。</div><div class="grid">'+button("覺醒全知之眼","awaken","gold wide")+'</div>'+chatPanel(3);}
else if(screen==="base"){h+='<div class="hero">'+image("elevator")+'</div><section class="panel"><div class="row"><h2>電梯基地</h2><span class="pill">'+state.elevatorArea+' m²</span></div><p class="muted">安全區 · 可以收納物資、製作工具、補給與強化能力</p><div class="base-overview"><span>📦 倉庫 '+usedSlotsFor(state.elevator.storage)+' / '+state.elevator.storageCapacity+' 格</span><span>🔧 工作檯 '+(state.elevator.workbench?"已建造":"未建造")+'</span></div><div class="grid">'+button(state.chestStage<2?"查看新手寶箱":"寶箱已取空","chest","gold",state.chestStage>=2)+button("選擇下一樓層","floors")+button("電梯倉庫","storage")+button("工作檯與製作","workbench")+button("小商店","shop")+button("詭異交易／共鳴","ghost")+button("休息 30 分鐘","rest30")+button("睡眠 8 小時","sleep")+button("生存設定","settings")+button("存檔管理","saves")+button("匯出存檔","export")+'</div></section>'+chatPanel(3);}
else if(screen==="chest"){h+='<section class="panel"><h2>'+(state.chestStage===0?"新手寶箱":state.chestStage===1?"隱藏夾層":"寶箱已取空")+'</h2>'+image(state.chestStage===1?"hidden":"chest")+'<p>普通物資與隱藏獎勵分兩階段領取。</p><div class="grid">'+button(state.chestStage===0?"領取普通物資":state.chestStage===1?"領取隱藏獎勵":"已領取","openChest","gold wide",state.chestStage>=2)+button("返回電梯","base")+'</div></section>'+lootPanel();}
else if(screen==="floors"){const f=state.nextFloorId?findFloor(state.nextFloorId):drawNextFloor(state,()=>random01(state));state.nextFloorId=f.id;h+='<section class="panel"><h2>系統樓層抽選</h2><p class="muted">每日基本探索次數 3 次。主線劇情樓層依固定進度觸發，普通樓層依進度隨機生成；樓層物資在進入前已生成並存檔。</p><div class="floor-card"><div class="row"><b>'+f.id+'｜'+f.name+'</b><span class="pill">難度 '+f.difficulty+'</span></div><small>探索上限 '+f.timeLimit+' 分鐘 · '+(f.story?"固定劇情樓層":"進度隨機樓層")+'</small></div><div class="grid">'+button("開門探索","floor","gold wide",availableStops()<=0,'data-floor="'+f.id+'"')+button("跳過普通樓層","skipFloor","",f.mandatory||availableStops()<=0)+button("返回基地","base")+'</div></section>';}
else if(screen==="explore"){const floor=findFloor(state.exploration.floorId);h+='<section class="panel"><div class="row"><h2>'+floor.name+'</h2><span class="pill">剩餘 '+state.exploration.remainingMinutes+' 分鐘</span></div><p class="muted">每個區域可選擇快速、仔細或全面搜索。搜索完成會列出每一項獲得物資與數量。</p>';(state.exploration.zones||floor.zones).forEach(z=>{const done=state.exploration.searched.includes(z.id);h+='<div class="floor-card"><b>'+z.name+'</b>'+(done?'<span class="pill">已搜索</span>':'')+(z.blueprintChance?'<small class="blueprint-hint">可能發現工作檯圖紙</small>':'')+'<div class="loot-modes">'+button("快速 5 分","search","",done||state.exploration.remainingMinutes<5,'data-zone="'+z.id+'" data-mode="quick"')+button("仔細 10 分","search","",done||state.exploration.remainingMinutes<10,'data-zone="'+z.id+'" data-mode="careful"')+button("全面 15 分","search","",done||state.exploration.remainingMinutes<15,'data-zone="'+z.id+'" data-mode="thorough"')+'</div></div>';});if(countItem(state,"bow")>0&&!state.player.pet)h+='<div class="notice">發現一隻兔娃娃，似乎正在尋找牠的蝴蝶結。'+button("歸還蝴蝶結・契約阿布","abu","gold wide")+'</div>';h+='<div class="grid">'+button("返回電梯","return","gold wide",!!state.exploration.enemyHp)+'</div></section>'+lootPanel();}
else if(screen==="combat"){const hp=state.exploration.enemyHp||0,mhp=state.exploration.enemyMaxHp||30;h+='<section class="panel combat-panel"><div class="row"><h2>遭遇詭異：'+esc(state.exploration.enemyName||"未知個體")+'</h2><span class="pill danger-pill">危險</span></div><div class="combat-art"><img src="./assets/enemy-guard.webp" alt="詭異守衛"></div><p>'+esc(state.exploration.enemyDescription||"敵對個體正在逼近。")+'</p><div class="row"><b>敵人生命</b><b>'+hp+' / '+mhp+'</b></div><div class="bar enemy-bar"><i style="width:'+Math.max(0,hp/mhp*100)+'%"></i></div><p class="muted">普通攻擊消耗體力；手環技能消耗特殊能量。詭幣可用於詭異交易與共鳴升級。</p><div class="grid">'+button("普通攻擊","attack")+button("萬象手環技能","skill","gold",state.player.energy<15)+button("防禦","guard")+button("撤退","fightRetreat","danger",state.exploration.enemyCanRetreat===false)+'</div></section>'+lootPanel()+chatPanel(4);}
else if(screen==="bag"){h+='<section class="panel"><div class="row"><h2>背包</h2><span class="pill">'+(state.player.infiniteBag?"∞":usedSlots(state)+" / "+state.inventoryCapacity+" 格")+'</span></div><p class="muted">物品可以使用、裝備、放入電梯儲物櫃、放置地面，或丟棄不需要的東西。</p>'+renderItems(state.bag,"bag")+'<div class="grid">'+button("前往電梯倉庫","storage")+button("返回基地","base")+'</div></section>';}
else if(screen==="saves"){h+='<section class="panel"><h2>獨立存檔欄位</h2><p class="muted">僅能在電梯內、非戰鬥狀態手動存檔。自動存檔仍會保留目前進度。</p>';["slot1","slot2","slot3"].forEach((slot,i)=>{h+='<div class="floor-card"><div class="row"><b>存檔欄位 '+(i+1)+'</b><span class="pill">獨立存檔</span></div><div class="grid">'+button("儲存目前進度","saveSlot","gold",false,'data-slot="'+slot+'"')+button("載入此欄位","loadSlot","",false,'data-slot="'+slot+'"')+'</div></div>';});h+=button("返回基地","base")+'</section>';}
else if(screen==="storage"){const upgradeCost=storageUpgradeCost(state);
h+='<section class="panel"><div class="row"><h2>電梯儲物系統</h2><span class="pill">'+usedSlotsFor(state.elevator.storage)+' / '+state.elevator.storageCapacity+' 格</span></div><p class="muted">初始容量 30 格；儲物櫃與背包分開管理，升級後容量增加。</p><div class="floor-card"><b>儲物櫃升級｜第 '+((state.elevator.storageLevel||0)+1)+' 次</b><p>容量增加 '+upgradeCost.capacity+' 格，升級後 '+(state.elevator.storageCapacity+upgradeCost.capacity)+' 格</p><p>需求：金屬材料 × '+upgradeCost.metal+'、布料 × '+upgradeCost.cloth+' · '+upgradeCost.minutes+' 分鐘</p><small>升級材料與容量增幅目前採可調整的測試平衡值。</small>'+button("升級儲物櫃","upgradeStorage","gold wide",!canUpgradeStorage(state))+'</div><h3>背包物品｜存入儲物櫃或放置地面</h3>'+renderItems(state.bag,"bag")+'<h3>儲物櫃內容</h3>'+renderItems(state.elevator.storage,"storage")+'<h3>電梯地面擺放物品</h3><p class="muted">地面擺放不占用儲物櫃格數；地面實際可用面積限制尚待後續平衡。</p>'+renderItems(state.elevator.floorItems,"floor")+'</section>';}
else if(screen==="workbench"){h+='<section class="panel"><h2>電梯工作檯</h2>';if(!state.elevator.workbench){h+='<div class="notice">工作檯圖紙需要在探索時隨機尋獲。找到圖紙後，準備金屬材料與布料即可在電梯內建造。</div><div class="floor-card"><b>工作檯建造需求</b><p>📐 工作檯圖紙 × 1</p><p>🔩 金屬材料 × '+BALANCE.workbench.metal+'</p><p>🧵 布料 × '+BALANCE.workbench.cloth+'</p><p>目前持有：圖紙 '+countItem(state,"blueprint_workbench")+"｜金屬 "+countItem(state,"metal")+"｜布料 "+countItem(state,"cloth")+'</p>'+button("建造工作檯","buildWorkbench","gold wide",!canBuildWorkbench(state))+'</div>';}else{h+='<div class="notice">工作檯已建造。可以消耗材料製作工具。</div><div class="floor-card"><div class="row"><b>基礎工具</b><span class="pill">製作時間 15 分鐘</span></div><p>🔩 金屬材料 × 2</p><p>🧵 布料 × 1</p><p class="muted">製作完成後，基礎工具會放入背包。</p>'+button("製作基礎工具","craftTool","gold wide",!canCraft(state,"tool"))+'</div>';}h+='</section>';}
else if(screen==="shop"){h+='<section class="panel"><div class="row"><h2>電梯小商店</h2><span class="pill">🪙 '+state.currencies.survival+' 生存幣</span></div><p class="muted">使用生存幣購買日常補給、材料與工具。詭幣不在一般商店流通。</p>';Object.entries(SHOP).forEach(([id,price])=>{const d=ITEMS[id];h+='<div class="shop-row"><span class="item-icon">'+d.icon+'</span><div class="grow"><b>'+d.name+'</b><small>售價 '+price+' 生存幣 · 回收 '+Math.max(1,Math.floor(price*0.4))+' 生存幣</small></div>'+button("購買","buyItem","",state.currencies.survival<price,'data-item="'+id+'"')+'</div>';});h+='<h3>出售不需要的物資</h3><p class="muted">每次出售 1 個，售價為商店售價的 40%。</p>'+state.bag.filter(x=>SHOP[x.itemId]).map(x=>'<div class="shop-row"><span>'+ITEMS[x.itemId].icon+' '+ITEMS[x.itemId].name+' × '+x.quantity+'</span>'+button("出售 1","sellItem","",false,'data-item="'+x.itemId+'"')+'</div>').join("")+'</section>';}
else if(screen==="ghost"){h+='<section class="panel"><h2>詭異交易與共鳴升級</h2><div class="notice">詭幣只用於詭異相關交易。持有詭異核心等詭異道具後，可以使用詭幣強化詭異力量。</div><p>🟣 詭幣：'+state.currencies.ghost+'</p><p>🟣 詭異核心：'+countItem(state,"ghostCore")+'</p><div class="floor-card"><b>詭異核心交易</b><p>購買詭異核心 × 1，需要詭幣 20 枚。</p>'+button("購買詭異核心","buyGhostCore","",state.currencies.ghost<20)+'</div><div class="floor-card"><b>詭異共鳴升級</b><p>目前詭異力量：Lv.'+state.player.ghostPowerLevel+'</p><p>升級需求：持有詭異核心 × 1（不消耗）＋ 詭幣 × '+BALANCE.ghostUpgrade.ghostCoins+'</p>'+button("共鳴升級","upgradeGhost","gold wide",countItem(state,"ghostCore")<1||state.currencies.ghost<BALANCE.ghostUpgrade.ghostCoins)+'</div></section>';}
else if(screen==="character"){const p=state.player;h+='<section class="panel"><h2>單曉｜自由工作者</h2><p>Lv.'+p.level+' · XP '+p.xp+'<br>全知之眼：'+(state.eyeAwakened?"SSS 級已覺醒":"尚未覺醒")+'<br>阿布契約：'+(p.pet?"已完成":"未完成")+'<br>詭異力量：Lv.'+p.ghostPowerLevel+'</p><h3>裝備欄位</h3>'+renderEquipment()+'<div class="currency-row"><span>🔷 特殊能源結晶 <b>'+countItem(state,"crystal")+'</b></span></div><h3>七項能力強化</h3><p class="muted">每次強化消耗特殊能源結晶 × 1，能力提升後會影響角色數值或探索戰鬥表現。</p>';Object.entries(STAT_INFO).forEach(([key,info])=>{h+='<div class="stat-upgrade"><div class="grow"><b>'+info[0]+' Lv.'+p.attributes[key]+'</b><small>'+info[1]+'</small></div>'+button("結晶強化","upgradeStat","",countItem(state,"crystal")<1,'data-stat="'+key+'"')+'</div>';});h+='<p>生命上限 '+p.maxHp+' · 體力上限 '+p.maxStamina+' · 精神上限 '+p.maxMental+' · 能量上限 '+(p.maxEnergy+equipmentBonus(state,"energyMax"))+'</p></section>';}
else if(screen==="stream"){h+='<section class="panel"><div class="row"><h2>模擬線上平台</h2><span class="pill">在線觀眾 '+state.chat.viewerCount+'</span></div><p class="muted">NPC 觀眾會依探索、戰鬥、交易、製作和強化事件發表不同留言。</p>'+chatPanel(30)+'</section>';}
else if(screen==="settings"){h+='<section class="panel"><h2>生存設定</h2><label class="field"><input type="checkbox" data-setting="autoFood" '+(state.player.autoFood?"checked":"")+'> 自動進食</label><label class="field"><input type="checkbox" data-setting="autoWater" '+(state.player.autoWater?"checked":"")+'> 自動飲水</label><label class="field">補給門檻 <input type="number" min="10" max="80" value="'+state.player.supplyThreshold+'" data-setting="supplyThreshold"></label><label class="field"><input type="checkbox" data-setting="liveEnabled" '+(state.settings.liveEnabled?"checked":"")+(state.exploration?.active?" disabled":"")+'> 電梯內開啟直播（進入樓層後強制開啟）</label><label class="field"><input type="checkbox" data-setting="commentsEnabled" '+(state.settings.commentsEnabled?"checked":"")+'> 顯示觀眾留言</label><div class="grid">'+button("匯出存檔","export")+button("返回基地","base")+'</div></section>';}
else if(screen==="dead"){h+='<section class="panel"><h2>求生失敗</h2><p>生命值歸零。可匯出存檔留存紀錄，或回首頁開始新遊戲。</p><div class="grid">'+button("匯出存檔","export","gold")+button("回首頁","home")+'</div></section>';}
if(screen!=="intro"&&screen!=="dead")h+=nav();h+=logPanel()+'<div class="footer">V5.0.0 整合測試版 · 每日 3 次基本探索 · IndexedDB 本機存檔</div></div>';app.innerHTML=h;
}
app.addEventListener("click",async e=>{
const b=e.target.closest("button[data-action]");if(!b)return;const a=b.dataset.action,id=b.dataset.item;
if(a==="new"){startNew();return;}if(a==="continue"){await continueGame();return;}if(a==="import"){document.getElementById("import-file").click();return;}
if(a==="home"){state=null;screen="home";render();return;}if(a==="save"){await persist();alert("存檔成功。");return;}
if(a==="export"){if(!state)return;const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="elevator-v5.0.0-save.json";link.click();URL.revokeObjectURL(url);return;}
if(["base","floors","bag","storage","workbench","shop","ghost","character","stream","settings","chest","saves","explore","combat"].includes(a)){if(state.exploration?.active&&["base","floors","storage","workbench","shop","ghost","settings","chest","saves"].includes(a)){screen=state.exploration.enemyHp>0?"combat":"explore";render();return;}if(a==="floors"&&!state.nextFloorId)state.nextFloorId=drawNextFloor(state,()=>random01(state)).id;screen=a;await persist();render();return;}
if(a==="awaken"){await action("awaken",awaken);return;}if(a==="openChest"){await action("open-chest",openChest);return;}
if(a==="skipFloor"){await action("skip-floor",()=>{const f=findFloor(state.nextFloorId);if(f.mandatory){log("特殊劇情樓層不可跳過。");return;}if(consumeStop()){state.completedExplorations++;state.lastFloorId=f.id;state.nextFloorId=null;screen="base";log("已跳過普通樓層："+f.name+"，消耗一次探索次數。");}});return;}
if(a==="floor"){await action("start-floor",()=>beginFloor(b.dataset.floor));return;}if(a==="search"){await action("search-"+b.dataset.zone+"-"+b.dataset.mode,()=>search(b.dataset.zone,b.dataset.mode));return;}
if(a==="return"){await action("return-elevator",returnToElevator);return;}if(a==="rest30"){await action("rest-30",()=>rest(30,"rest"));return;}if(a==="sleep"){await action("sleep-8h",()=>rest(480,"sleep"));return;}
if(a==="abu"){await action("abu-contract",contractAbu);return;}if(a==="useItem"){await action("use-"+id,()=>useItem(id));return;}
if(a==="expand"){await action("expand-elevator",()=>{if(removeItem(state,"core",1)){state.elevatorArea+=4;log("空間核心啟動，電梯可用面積擴張。");}});return;}
if(["attack","skill","guard"].includes(a)){await action("combat-"+a,()=>fight(a));return;}if(a==="fightRetreat"){await action("combat-retreat",()=>fight("retreat"));return;}
if(a==="equipItem"){await action("equip-"+id,()=>equipItem(id));return;}if(a==="unequipItem"){const slot=b.dataset.slot,index=Number(b.dataset.index);await action("unequip-"+slot+"-"+index,()=>unequipItem(slot,index));return;}if(a==="storeItem"){await action("store-"+id,()=>storeItem(id));return;}if(a==="retrieveItem"){await action("retrieve-"+id,()=>retrieveItem(id));return;}if(a==="placeItem"){await action("place-"+id,()=>placeItem(id));return;}if(a==="pickupFloorItem"){await action("pickup-floor-"+id,()=>pickupFloorItem(id));return;}if(a==="pickupFloorLoot"){const index=Number(b.dataset.index);await action("pickup-floor-loot-"+index,()=>pickupFloorLoot(index));return;}if(a==="upgradeStorage"){await action("upgrade-storage",upgradeElevatorStorage);return;}if(a==="saveSlot"){const slot=b.dataset.slot;await saveManualSlot(slot);return;}if(a==="loadSlot"){await loadManualSlot(b.dataset.slot);return;}if(a==="dropItem"){await action("drop-"+id,()=>discardItem(id));return;}
if(a==="buildWorkbench"){await action("build-workbench",buildWorkbench);return;}if(a==="craftTool"){await action("craft-tool",craftTool);return;}
if(a==="buyItem"){await action("buy-"+id,()=>buyItem(id));return;}if(a==="sellItem"){await action("sell-"+id,()=>sellItem(id));return;}
if(a==="upgradeGhost"){await action("upgrade-ghost",upgradeGhost);return;}if(a==="buyGhostCore"){await action("buy-ghost-core",buyGhostCore);return;}
if(a==="upgradeStat"){const stat=b.dataset.stat;await action("upgrade-stat-"+stat,()=>upgradeStat(stat));return;}
});
app.addEventListener("change",async e=>{
const el=e.target;if(el.dataset.setting){if(el.dataset.setting==="supplyThreshold")state.player.supplyThreshold=Math.max(10,Math.min(80,Number(el.value)||30));else if(el.dataset.setting==="liveEnabled"&&!state.exploration?.active)state.settings.liveEnabled=el.checked;else if(el.dataset.setting==="commentsEnabled")state.settings.commentsEnabled=el.checked;else if(el.dataset.setting!=="liveEnabled")state.player[el.dataset.setting]=el.checked;await persist();render();}
if(el.id==="import-file"&&el.files?.[0]){try{const data=JSON.parse(await el.files[0].text());if(!validateImport(data))throw new Error("格式或版本不符");state=upgradeState(data);screen=state.player.dead?"dead":state.exploration?.active?(state.exploration.enemyHp>0?"combat":"explore"):"base";await persist();render();alert("存檔匯入並升級成功。");}catch(err){alert("匯入失敗："+err.message);}}
});
render();