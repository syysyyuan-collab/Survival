import {art} from "./data/art.js";
import {BALANCE} from "./data/balance.js";
import {ITEMS} from "./data/items.js";
import {getAvailableFloors,findFloor,drawNextFloor} from "./data/floors.js";
import {random01} from "./core/rng.js";
import {advanceTime} from "./core/time.js";
import {performAction} from "./core/actions.js";
import {saveGame,loadGame,validateImport} from "./core/save.js";
import {addItem,removeItem,countItem,usedSlots} from "./systems/inventory.js";
import {searchZone} from "./systems/exploration.js";

const app=document.getElementById("app");
let state=null,screen="home",busy=false;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const freshState=()=>({
schemaVersion:2,gameVersion:"0.2.1",day:1,minuteOfDay:480,baseStopsRemaining:3,bonusStops:[],
player:{hp:100,stamina:100,mental:100,satiety:100,hydration:100,fatigue:0,energy:100,level:1,xp:0,attributes:{str:10,con:10,agi:10,spi:10,int:10,end:10,luk:10},freePoints:0,autoFood:false,autoWater:false,supplyThreshold:30,pet:false,infiniteBag:false,charmEquipped:false,dead:false},
bag:[],inventoryCapacity:10,itemCounter:0,chestStage:0,eyeAwakened:false,elevatorArea:4,completedExplorations:0,
activeFloor:null,lastFloorId:null,nextFloorId:null,exploration:null,storyFlags:{midnightStoreCleared:false,abuContract:false},settings:{difficulty:"normal"},
log:["單曉在冰冷的電梯地板上醒來。"],rngSeed:(Date.now()>>>0)||123456789,productionMinutes:0,actionSeq:0,recentActionIds:[]
});
const totalBonus=()=>state.bonusStops.filter(x=>x.expiresDay>=state.day).length;
const availableStops=()=>state.baseStopsRemaining+totalBonus();
const clock=()=>String(Math.floor(state.minuteOfDay/60)).padStart(2,"0")+":"+String(state.minuteOfDay%60).padStart(2,"0");
const log=msg=>{state.log.unshift(msg);state.log=state.log.slice(0,30);};
const image=key=>art[key]?'<img src="'+art[key]+'" alt="'+esc(key)+'">':'';
const button=(label,action,cls="",disabled=false,extra="")=>'<button class="'+cls+'" data-action="'+action+'" '+(disabled?"disabled":"")+' '+extra+'>'+label+'</button>';
function statusPanel(){
const p=state.player,stats=[["生命","hp","#e85a65"],["體力","stamina","#e5b65d"],["精神","mental","#a98bd8"],["飽食","satiety","#d49c68"],["飲水","hydration","#59b9e3"]];
return '<section class="panel"><div class="row"><small>DAY '+state.day+' · '+clock()+' · Lv.'+p.level+'</small><span class="pill">'+(state.exploration?"樓層探索":"電梯安全區")+'</span></div><div class="stats">'+stats.map(([n,k,c])=>'<div>'+n+'<br><b class="meter">'+Math.ceil(p[k])+'</b><div class="bar"><i style="width:'+Math.max(0,p[k])+'%;--bar:'+c+'"></i></div></div>').join("")+'</div><div class="row"><small>疲勞 '+Math.floor(p.fatigue)+'</small><small>今日探索 '+availableStops()+' 次（基本 '+state.baseStopsRemaining+' + 額外 '+totalBonus()+'）</small></div></section>';
}
function nav(){return '<div class="nav">'+button("基地","base")+button("探索","floors")+button("背包","bag")+button("角色","character")+'</div>';}
function logPanel(){return '<section class="panel log"><b>系統紀錄</b>'+state.log.slice(0,6).map(x=>'<div>› '+esc(x)+'</div>').join("")+'</section>';}
async function persist(){try{await saveGame(state);return true;}catch(e){console.error(e);log("存檔失敗：請匯出 JSON 備份。");return false;}}
async function action(name,fn){
if(busy||!state||state.player.dead)return;busy=true;
try{performAction(state,name,fn);if(state.player.dead)screen="dead";await persist();}
catch(e){console.error(e);log("行動發生錯誤："+e.message);}
busy=false;render();
}
function startNew(){state=freshState();screen="intro";render();}
async function continueGame(){
const loaded=await loadGame();if(!loaded.state){alert("目前找不到可讀取的存檔。");return;}
state=loaded.state;if(loaded.migrated){await persist();alert("已將 V0.1 舊存檔遷移至 V0.2.1，原始存檔仍保留。");}
screen=state.player.dead?"dead":state.exploration?.active?(state.exploration.enemyHp>0?"combat":"explore"):"base";render();
}
function awardBonusStop(source){
const today=state.bonusStops.filter(x=>x.day===state.day).length;
if(today>=BALANCE.extraStops.dailyCap)return false;
state.bonusStops.push({id:"bonus-"+state.day+"-"+(state.actionSeq+1)+"-"+today,day:state.day,expiresDay:state.day,source});
log("隨機事件：獲得額外探索次數 +1（"+source+"）。");return true;
}
function consumeStop(){
if(state.baseStopsRemaining>0){state.baseStopsRemaining--;return true;}
const i=state.bonusStops.findIndex(x=>x.expiresDay>=state.day);if(i>=0){state.bonusStops.splice(i,1);return true;}return false;
}
function beginFloor(id){
if(!consumeStop()){log("今日探索次數不足。");return;}
const floor=findFloor(id);state.activeFloor=floor.id;state.lastFloorId=floor.id;state.nextFloorId=null;
state.exploration={active:true,floorId:floor.id,remainingMinutes:floor.timeLimit,searched:[],timeExpired:false,encounterResolved:false,enemyHp:0};
screen="explore";log("電梯門開啟，抵達："+floor.name+"。探索限時 "+floor.timeLimit+" 分鐘。");
}
function returnToElevator(){
if(!state.exploration)return;
advanceTime(state,3,"normal");state.exploration.active=false;state.completedExplorations++;
if(state.exploration.floorId==="FL008")state.storyFlags.midnightStoreCleared=true;
if(random01(state)<BALANCE.extraStops.chanceOnReturn)awardBonusStop("探索返程獎勵");
state.activeFloor=null;state.exploration=null;screen="base";log("已安全返回電梯。");
}
function search(zoneId,mode){
const floor=findFloor(state.exploration.floorId),zone=floor.zones.find(z=>z.id===zoneId);if(!zone)return;
const staminaCost=mode==="quick"?3:mode==="careful"?5:8;
if(state.player.stamina<staminaCost){log("體力不足，無法進行這種搜索。");return;}
const result=searchZone(state,zone,mode);if(!result.ok){log(result.message);return;}
if(zone.encounter&&!state.exploration.encounterResolved){state.exploration.encounterResolved=true;state.exploration.enemyHp=30;screen="combat";log("詭異守衛出現！請選擇戰鬥或撤退。");}
if(state.exploration.remainingMinutes<=0){state.exploration.timeExpired=true;log("探索時間已用盡，必須返回電梯。");}
}
function awaken(){state.eyeAwakened=true;screen="base";log("SSS 級專屬天賦：全知之眼已覺醒。");}
function openChest(){
if(state.chestStage===0){
const backup=state.bag.map(x=>({...x})),counter=state.itemCounter;
const ok=addItem(state,"water",2,"新手寶箱")&&addItem(state,"food",2,"新手寶箱")&&addItem(state,"bandage",1,"新手寶箱")&&addItem(state,"tool",1,"新手寶箱")&&addItem(state,"sword",1,"新手寶箱");
if(ok){state.chestStage=1;log("取得新手物資。全知之眼提示：寶箱存在隱藏夾層。");}
else{state.bag=backup;state.itemCounter=counter;log("背包空間不足，普通物資未領取。");}
}else if(state.chestStage===1){
const backup=state.bag.map(x=>({...x})),counter=state.itemCounter;
const ok=addItem(state,"bracelet",1,"寶箱隱藏夾層")&&addItem(state,"core",1,"寶箱隱藏夾層")&&addItem(state,"charm",1,"寶箱隱藏夾層");
if(ok){state.chestStage=2;state.player.charmEquipped=true;log("取得萬象手環、空間核心與保命護符。");}
else{state.bag=backup;state.itemCounter=counter;log("背包空間不足，隱藏獎勵未領取。");}
}
}
function useItem(id){
const d=ITEMS[id];if(!d?.usable||!removeItem(state,id,1)){log("物品不足或無法使用。");return;}
if(d.usable==="eat")state.player.satiety=Math.min(100,state.player.satiety+30);
if(d.usable==="drink")state.player.hydration=Math.min(100,state.player.hydration+35);
if(d.usable==="heal")state.player.hp=Math.min(100,state.player.hp+25);
log("使用："+d.name+"。");
}
function rest(minutes,kind){
advanceTime(state,minutes,kind);
if(kind==="sleep"){state.player.stamina=Math.min(100,state.player.stamina+minutes/3);state.player.mental=Math.min(100,state.player.mental+minutes/12);state.player.fatigue=Math.max(0,state.player.fatigue-minutes/3);}
else{state.player.stamina=Math.min(100,state.player.stamina+minutes/5);state.player.mental=Math.min(100,state.player.mental+minutes/20);state.player.fatigue=Math.max(0,state.player.fatigue-minutes/10);}
log(kind==="sleep"?"睡眠完成。":"休息完成。");
}
function contractAbu(){
if(state.player.pet||!removeItem(state,"bow",1)){log("尚未取得蝴蝶結，無法完成契約。");return;}
state.player.pet=true;state.player.infiniteBag=true;state.storyFlags.abuContract=true;state.player.freePoints+=3;log("阿布契約完成！已解鎖無限背包。");
}
function fight(kind){
const e=state.exploration?.enemyHp||0;if(e<=0)return;
if(kind==="retreat"){advanceTime(state,2,"combat");state.exploration.enemyHp=0;screen="explore";log("成功脫離戰鬥。");return;}
const cost=kind==="skill"?15:2;if(state.player.stamina<cost){log("體力不足，無法執行攻擊。");return;}
const dmg=kind==="guard"?2:kind==="skill"?18:state.player.pet?9:7;
if(kind==="skill")state.player.energy=Math.max(0,state.player.energy-15);
state.player.stamina-=2;state.exploration.enemyHp=Math.max(0,e-dmg);advanceTime(state,1,"combat");
if(state.exploration.enemyHp>0){state.player.hp=Math.max(0,state.player.hp-8);log("造成 "+dmg+" 點傷害，敵人反擊。");}
else{state.player.xp+=25;addItem(state,"coin",8,"戰鬥獎勵");log("戰鬥勝利，獲得經驗與生存幣。");screen="explore";}
}
function render(){
if(!state){
app.innerHTML='<div class="wrap"><div class="eyebrow">PROJECT ELEVATOR · V0.2.1</div><h1>全民電梯求生<br>開局全知之眼</h1><div class="hero">'+image("intro")+'</div><p>全球成年人消失。醒來時，你已身處一座陌生電梯。</p><div class="grid"><button class="gold wide" data-action="new">開始單曉主線</button><button data-action="continue">繼續遊戲／遷移 V0.1 存檔</button><button data-action="import">匯入 JSON 存檔</button></div><input id="import-file" type="file" accept=".json,application/json" hidden><div class="footer">V0.2.1 核心開發版 · IndexedDB 本機存檔 · 離線不推進時間</div></div>';return;
}
let h='<div class="wrap"><div class="eyebrow">PROJECT ELEVATOR · V0.2.1 CORE</div><h1>全民電梯求生：開局全知之眼</h1>'+statusPanel();
if(screen==="intro"){
h+='<div class="hero">'+image("intro")+'</div><p>我叫單曉。前一秒還在現實世界，下一秒，全球成年人便被捲入這場求生遊戲。</p><div class="notice">全球求生系統：每日基本三次停靠。探索、製作與生存都將消耗遊戲時間。</div><div class="grid">'+button("覺醒全知之眼","awaken","gold wide")+'</div>';
}else if(screen==="base"){
h+='<div class="hero">'+image("elevator")+'</div><section class="panel"><div class="row"><h2>電梯基地</h2><span class="pill">'+state.elevatorArea+' m²</span></div><p class="muted">新手保護期 · 基地內不會遭到玩家攻擊</p><div class="grid">'+button(state.chestStage<2?"查看新手寶箱":"寶箱已取空","chest","gold",state.chestStage>=2)+button("選擇下一樓層","floors")+button("休息 30 分鐘","rest30")+button("睡眠 8 小時","sleep")+button("使用空間核心","expand","",countItem(state,"core")<1)+button("生存設定","settings")+button("手動存檔","save")+button("匯出存檔","export")+'</div></section>';
}else if(screen==="chest"){
h+='<section class="panel"><h2>'+(state.chestStage===0?"新手寶箱":state.chestStage===1?"隱藏夾層":"寶箱已取空")+'</h2>'+image(state.chestStage===1?"hidden":"chest")+'<p>普通物資與隱藏獎勵分兩階段領取。</p><div class="grid">'+button(state.chestStage===0?"領取普通物資":state.chestStage===1?"領取隱藏獎勵":"已領取","openChest","gold wide",state.chestStage>=2)+button("返回電梯","base")+'</div></section>';
}else if(screen==="floors"){
const f=state.nextFloorId?findFloor(state.nextFloorId):drawNextFloor(state,()=>random01(state));
state.nextFloorId=f.id;
h+='<section class="panel"><h2>系統樓層抽選</h2><p class="muted">系統依主線進度隨機生成一般樓層；固定劇情樓層符合條件時優先觸發。</p><div class="floor-card"><div class="row"><b>'+f.id+'｜'+f.name+'</b><span class="pill">難度 '+f.difficulty+'</span></div><small>探索上限 '+f.timeLimit+' 分鐘 · '+(f.story?"固定劇情樓層":"進度隨機樓層")+'</small></div><div class="grid">'+button("開門探索","floor","gold wide",availableStops()<=0,'data-floor="'+f.id+'"')+button("跳過普通樓層","skipFloor","",f.mandatory||availableStops()<=0)+button("返回基地","base")+'</div></section>';
}else if(screen==="explore"){
const floor=findFloor(state.exploration.floorId);
h+='<section class="panel"><div class="row"><h2>'+floor.name+'</h2><span class="pill">剩餘 '+state.exploration.remainingMinutes+' 分鐘</span></div><p class="muted">每個區域可選擇快速、仔細或全面搜索。不同方式會影響耗時與物資收益。</p>';
floor.zones.forEach(z=>{const done=state.exploration.searched.includes(z.id);h+='<div class="floor-card"><b>'+z.name+'</b>'+(done?'<span class="pill">已搜索</span>':'')+'<div class="loot-modes">'+button("快速 5 分","search","",done||state.exploration.remainingMinutes<5,'data-zone="'+z.id+'" data-mode="quick"')+button("仔細 10 分","search","",done||state.exploration.remainingMinutes<10,'data-zone="'+z.id+'" data-mode="careful"')+button("全面 15 分","search","",done||state.exploration.remainingMinutes<15,'data-zone="'+z.id+'" data-mode="thorough"')+'</div></div>';});
if(countItem(state,"bow")>0&&!state.player.pet)h+='<div class="notice">發現一隻兔娃娃，似乎正在尋找牠的蝴蝶結。'+button("歸還蝴蝶結・契約阿布","abu","gold wide")+'</div>';
h+='<div class="grid">'+button("返回電梯","return","gold wide",!!state.exploration.enemyHp)+'</div></section>';
}else if(screen==="combat"){
h+='<section class="panel"><h2>詭異守衛</h2><p>敵人生命：'+state.exploration.enemyHp+'</p><div class="grid">'+button("普通攻擊","attack")+button("萬象手環技能","skill","gold",state.player.energy<15)+button("防禦","guard")+button("撤退","fightRetreat","danger")+'</div></section>';
}else if(screen==="bag"){
h+='<section class="panel"><div class="row"><h2>背包</h2><span class="pill">'+(state.player.infiniteBag?"∞":usedSlots(state)+" / "+state.inventoryCapacity+" 格")+'</span></div>';
if(!state.bag.length)h+='<div class="empty">背包目前沒有物品</div>';
state.bag.forEach(st=>{const d=ITEMS[st.itemId];if(!d)return;h+='<div class="floor-card item"><span class="icon">'+d.icon+'</span><div class="grow"><b>'+d.name+'</b><br><small>數量 '+st.quantity+' · '+st.condition+'</small></div>'+(d.usable?button("使用","useItem","",false,'data-item="'+st.itemId+'"'):"")+'</div>';});
h+='<div class="grid">'+button("返回基地","base")+'</div></section>';
}else if(screen==="character"){
const p=state.player;h+='<section class="panel"><h2>單曉｜自由工作者</h2><p>Lv.'+p.level+' · XP '+p.xp+'<br>全知之眼：'+(state.eyeAwakened?"SSS 級已覺醒":"尚未覺醒")+'<br>阿布契約：'+(p.pet?"已完成":"未完成")+'<br>特殊能量：'+Math.floor(p.energy)+'</p><h2>七項屬性</h2><p>'+Object.entries(p.attributes).map(([k,v])=>k.toUpperCase()+" "+v).join("　｜　")+'</p><p>可分配屬性點：'+p.freePoints+'</p>'+button("返回基地","base")+'</section>';
}else if(screen==="settings"){
h+='<section class="panel"><h2>生存設定</h2><label class="field"><input type="checkbox" data-setting="autoFood" '+(state.player.autoFood?"checked":"")+'> 自動進食</label><label class="field"><input type="checkbox" data-setting="autoWater" '+(state.player.autoWater?"checked":"")+'> 自動飲水</label><label class="field">補給門檻 <input type="number" min="10" max="80" value="'+state.player.supplyThreshold+'" data-setting="supplyThreshold"></label><div class="grid">'+button("匯出存檔","export")+button("返回基地","base")+'</div></section>';
}else if(screen==="dead"){
h+='<section class="panel"><h2>求生失敗</h2><p>生命值歸零。可匯出存檔留存紀錄，或回首頁開始新遊戲。</p><div class="grid">'+button("匯出存檔","export","gold")+button("回首頁","home")+'</div></section>';
}
if(screen!=="intro"&&screen!=="dead")h+=nav();
h+=logPanel()+'<div class="footer">V0.2.1 開發分支 · IndexedDB 本機存檔 · 離線不推進時間</div></div>';
app.innerHTML=h;
}
app.addEventListener("click",async e=>{
const b=e.target.closest("button[data-action]");if(!b)return;const a=b.dataset.action;
if(a==="new"){startNew();return;}if(a==="continue"){await continueGame();return;}if(a==="import"){document.getElementById("import-file").click();return;}
if(a==="home"){state=null;screen="home";render();return;}if(a==="save"){await persist();alert("存檔成功。");return;}
if(a==="export"){if(!state)return;const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="elevator-v0.2.1-save.json";link.click();URL.revokeObjectURL(url);return;}
if(a==="base"){screen="base";render();return;}if(a==="floors"){if(!state.nextFloorId)state.nextFloorId=drawNextFloor(state,()=>random01(state)).id;screen="floors";await persist();render();return;}if(a==="bag"){screen="bag";render();return;}if(a==="character"){screen="character";render();return;}if(a==="settings"){screen="settings";render();return;}if(a==="chest"){screen="chest";render();return;}
if(a==="awaken"){await action("awaken",awaken);return;}if(a==="openChest"){await action("open-chest",openChest);return;}
if(a==="drawFloor"){await action("draw-floor",()=>{const f=drawNextFloor(state,()=>random01(state));beginFloor(f.id);});return;}
if(a==="skipFloor"){await action("skip-floor",()=>{const f=findFloor(state.nextFloorId);if(f.mandatory){log("特殊劇情樓層不可跳過。");return;}if(consumeStop()){state.completedExplorations++;state.lastFloorId=f.id;state.nextFloorId=null;screen="base";log("已跳過普通樓層："+f.name+"，消耗一次探索次數。");}});return;}
if(a==="floor"){await action("start-floor",()=>beginFloor(b.dataset.floor));return;}
if(a==="search"){await action("search-"+b.dataset.zone+"-"+b.dataset.mode,()=>search(b.dataset.zone,b.dataset.mode));return;}
if(a==="return"){await action("return-elevator",returnToElevator);return;}
if(a==="rest30"){await action("rest-30",()=>rest(30,"rest"));return;}if(a==="sleep"){await action("sleep-8h",()=>rest(480,"sleep"));return;}
if(a==="abu"){await action("abu-contract",contractAbu);return;}if(a==="useItem"){await action("use-"+b.dataset.item,()=>useItem(b.dataset.item));return;}
if(a==="expand"){await action("expand-elevator",()=>{if(removeItem(state,"core",1)){state.elevatorArea+=4;log("空間核心啟動，電梯可用面積擴張。");}});return;}
if(["attack","skill","guard"].includes(a)){await action("combat-"+a,()=>fight(a));return;}if(a==="fightRetreat"){await action("combat-retreat",()=>fight("retreat"));return;}
});
app.addEventListener("change",async e=>{
const el=e.target;if(el.dataset.setting){if(el.dataset.setting==="supplyThreshold")state.player.supplyThreshold=Math.max(10,Math.min(80,Number(el.value)||30));else state.player[el.dataset.setting]=el.checked;await persist();render();}
if(el.id==="import-file"&&el.files?.[0]){try{const data=JSON.parse(await el.files[0].text());if(!validateImport(data))throw new Error("格式或版本不符");state=data;screen=state.player.dead?"dead":state.exploration?.active?(state.exploration.enemyHp>0?"combat":"explore"):"base";await persist();render();alert("存檔匯入成功。");}catch(err){alert("匯入失敗："+err.message);}}
});
render();
