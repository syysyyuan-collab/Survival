import {BALANCE} from "../data/balance.js";
export function bonusStopCount(state){return (state.bonusStops||[]).filter(x=>x.expiresDay>=state.day).length;}
export function availableStopCount(state){return (state.baseStopsRemaining||0)+bonusStopCount(state);}
export function grantBonusStop(state,source){
 state.extraStopsEarnedToday=state.extraStopsEarnedToday||0;
 if(state.extraStopsEarnedToday>=BALANCE.extraStops.dailyCap)return false;
 const todayCount=state.extraStopsEarnedToday;
 state.bonusStops.push({id:"bonus-"+state.day+"-"+(state.actionSeq+1)+"-"+todayCount,day:state.day,expiresDay:state.day,source});
 state.extraStopsEarnedToday++;
 return true;
}
export function consumeStop(state){
 if(state.baseStopsRemaining>0){state.baseStopsRemaining--;return true;}
 const i=(state.bonusStops||[]).findIndex(x=>x.expiresDay>=state.day);
 if(i>=0){state.bonusStops.splice(i,1);return true;}
 return false;
}