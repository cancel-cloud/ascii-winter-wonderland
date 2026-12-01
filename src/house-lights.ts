const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const hash=(id:number,salt:number)=>{const n=Math.sin(id*127.1+salt*311.7)*43758.5453;return n-Math.floor(n)};
/** One configuration transition, independently delayed per house. Not festive blinking. */
export class HouseLighting {
 private from:number[]=[];
 private previous:number;
 private target:number;
 private started=-Infinity;
 constructor(initial:number){this.previous=this.target=initial;}
 setTarget(value:number,at:number,count:number){
  if(value===this.target)return;
  const levels=Array.from({length:count},(_,i)=>this.level(i,at));
  this.previous=this.target;this.target=value;this.from=levels;this.started=at;
 }
 level(id:number,at:number){
  const delay=hash(id,this.target>this.previous?19:47)*2.5,duration=1.1+hash(id,91)*.7;
  const p=clamp((at-this.started-delay)/duration),ease=p*p*(3-2*p),source=this.from[id]??this.previous;
  return source+(this.target-source)*ease;
 }
 animating(at:number){return at-this.started<4.4;}
 snapshot(count:number,at:number){return Array.from({length:count},(_,i)=>this.level(i,at));}
}
