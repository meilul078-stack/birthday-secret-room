const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z-b.z)*.35);
export function openness(hand){const palm=Math.max(.035,distance(hand[0],hand[9]));let sum=0;for(const [tip,pip]of [[8,6],[12,10],[16,14],[20,18]]){const ratio=distance(hand[tip],hand[0])/palm;const extended=distance(hand[tip],hand[0])-distance(hand[pip],hand[0]);sum+=clamp((ratio-1.05)/.7,0,1)*.7+clamp(extended/palm/.35,0,1)*.3}return sum/4}
export class GestureController{
 constructor(onSwitch){this.onSwitch=onSwitch;this.reset()}
 reset(){this.armed=false;this.closedAt=0;this.openAt=0;this.lastSwitch=-Infinity;this.absentAt=0}
 update(hands,now){if(!hands.length){if(!this.absentAt)this.absentAt=now;if(now-this.absentAt>300){this.armed=false;this.closedAt=0;this.openAt=0}return null}this.absentAt=0;const values=hands.map(openness);const allOpen=values.every(v=>v>.62);const anyClosed=values.some(v=>v<.23);if(allOpen){if(!this.openAt)this.openAt=now;if(now-this.openAt>160)this.armed=true;this.closedAt=0}else{this.openAt=0}if(anyClosed&&this.armed){if(!this.closedAt)this.closedAt=now;if(now-this.closedAt>=140&&now-this.lastSwitch>900){this.onSwitch();this.lastSwitch=now;this.armed=false;this.closedAt=0}}else if(!anyClosed){this.closedAt=0}
 const avg=values.reduce((a,b)=>a+b,0)/values.length;
 const scale=hands.length>1?clamp(.55+distance(hands[0][9],hands[1][9])*1.8,.55,1.7):null;
 return {scale,spread:clamp((avg-.3)/.7,0,1)*.8,openness:avg,count:hands.length};
 }
}
