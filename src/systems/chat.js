import {random01,randomInt} from "../core/rng.js";
const NPCS=[{name:"孤獨旅人",tag:"探索派"},{name:"深夜觀測者",tag:"情報派"},{name:"電梯守護者",tag:"老玩家"},{name:"未來者",tag:"分析派"},{name:"小菜",tag:"新手"},{name:"阿布粉",tag:"寵物派"},{name:"黑糖拿鐵",tag:"生活派"},{name:"匿名玩家",tag:"路人"}];
const ENDINGS=["我會繼續蹲直播。","這條情報先記下來！","我剛剛把這段分享給朋友了。","這次的選擇很關鍵。","希望下一次探索也能平安回來。","聊天室有人猜到接下來會發生什麼嗎？","我覺得這個細節值得注意。","先別急，觀察一下再決定。","這段我一定要收藏。","今天的直播越來越精彩了。","我在安全區替你加油！","這種資訊以後可能派得上用場。"];
const TEXT={
start:["終於開台了！先確認一下身上的物資吧。","這座電梯看起來不太對勁……祝你平安。","新人先別急著開門，先看清楚系統規則。","今天的直播我蹲到了，希望能活著回來。"],
loot:["這次翻到什麼了？快清點背包！","有收穫就好，別貪心，注意剩餘時間。","剛剛那區看起來很危險，能拿到物資不容易。","圖紙！如果真的找到工作檯圖紙就賺大了。","這些材料可以留著，後面製作會用到。"],
encounter:["等等！倉庫裡有東西在動！","先看敵人的動作，不要一股腦衝上去。","這不是普通怪物，精神值也要顧好。","撤退不是丟臉，活下來才有下一次探索。","手環技能還能用嗎？注意能量消耗！"],
combat:["小心牠要反擊了！","先防禦觀察，別把體力一次耗光。","這隻怪物的動作好詭異……","主播的血量還撐得住嗎？"],
victory:["漂亮！這波打得很穩。","終於解決了，快看看掉落物。","詭幣到手了！這種貨幣應該有特殊用途。","如果掉了詭異核心，記得留著升級。"],
shop:["商店補給先買水和食物比較實際。","記得留一些生存幣，後面還會有急用。","這個價格還能接受，至少比空手探索好。"],
craft:["工作檯終於架起來了！接下來能做更多工具。","材料不要一次用光，留點備用。","自己做工具比每次都去商店買划算。"],
upgrade:["結晶強化真的有差，這次要升哪個能力？","力量和體質都重要，但探索流也可以投資幸運。","升級後記得看看屬性變化。"],
storage:["先把不常用的東西收進電梯，背包空間很重要。","倉庫整理得不錯，這樣探索才不會塞滿。"],
return:["安全回到電梯了，先整理物資再出發。","今天探索次數還有剩嗎？別忘了基地補給。"]
};
function pick(state,pool){const recent=new Set((state.chat.history||[]).slice(0,12).map(x=>x.text));let candidates=pool.filter(x=>!recent.has(x));if(!candidates.length)candidates=pool;return candidates[Math.floor(random01(state)*candidates.length)];}
export function postChat(state,event="loot",detail=""){
 if(state.settings?.commentsEnabled===false||state.settings?.liveEnabled===false)return [];
 state.chat=state.chat||{history:[],viewerCount:128};state.chat.history=state.chat.history||[];
 const pool=TEXT[event]||TEXT.loot,count=1+Math.floor(random01(state)*2),added=[];
 for(let i=0;i<count;i++){const npc=NPCS[Math.floor(random01(state)*NPCS.length)];let text=pick(state,pool)+" "+pick(state,ENDINGS);if(detail&&i===0)text+="（"+detail+"）";const message={id:"chat-"+(state.actionSeq||0)+"-"+(state.chat.history.length+i)+"-"+Math.floor(random01(state)*100000),name:npc.name,tag:npc.tag,text,minute:state.minuteOfDay||0};state.chat.history.unshift(message);added.push(message);}
 state.chat.history=state.chat.history.slice(0,30);state.chat.viewerCount=Math.max(48,(state.chat.viewerCount||128)+randomInt(state,-35,90));return added;
}
