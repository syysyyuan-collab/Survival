export function canPerformCombatAction(player,kind){
 if(kind==="skill")return (player.energy??0)>=15&&(player.stamina??0)>=2;
 return (player.stamina??0)>=2;
}
export function combatFailureMessage(player,kind){
 if(kind==="skill"&&(player.energy??0)<15)return "特殊能量不足，無法使用技能。";
 if((player.stamina??0)<2)return "體力不足，無法執行攻擊。";
 return "";
}
