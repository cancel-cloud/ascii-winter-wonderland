import { EventCompletion } from './event-completion';
import { drawSkaters } from './skaters-animation';
import { drawSnowmanVisit } from './snowman-collapse';
import { drawNewYearBanner } from './newyear-banner';
import { snowmanVisitSeconds } from './snowman-timing';
import { drawVillagers } from './villagers-animation';
import { drawYeti } from './yeti-animation';
import { drawFireworks } from './fireworks-animation';
import { attractionSpot, yetiLocalX, mirrorCharacter } from './attraction-stage';
import type { AttractionStage } from './attraction-stage';
import { drawGift } from './gifts';
import { drawTrain } from './train';
import { drawSleigh } from './sleigh';
import type { WinterEvent } from './event-types';
type Ink=(x:number,y:number,c:string,color:string,alpha?:number,scale?:number)=>void;
export class WinterEffects {
 private effects=new Map<string,{event:WinterEvent;age:number}>();
 private offset=0;
 private completed=new EventCompletion();
 enabled=false;
 async start(changed:()=>void,settingsChanged:()=>void){
  let revision=-1,polling=false;
  try{const response=await fetch('/api/control-info',{signal:AbortSignal.timeout(4000)});if(!response.ok)return;this.enabled=true;}catch{return;}
  if(!this.enabled)return;
  const poll=async()=>{if(document.hidden||polling)return;polling=true;try{const response=await fetch('/api/events',{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!response.ok)return;const data:{serverNow:number;settingsRevision:number;events:WinterEvent[]}=await response.json();this.offset=data.serverNow-Date.now();if(data.settingsRevision!==revision){revision=data.settingsRevision;settingsChanged();}const previous=[...this.effects.keys()].join();const live=new Set(data.events.map(e=>e.id));for(const id of this.effects.keys())if(!live.has(id)&&!id.startsWith('review-')){this.completed.finish(id,this.effects.get(id)!.event.expiresAt);this.effects.delete(id);};for(const event of data.events)if(!this.effects.has(event.id)&&!this.completed.has(event.id,data.serverNow))this.effects.set(event.id,{event,age:Math.max(0,(data.serverNow-event.startsAt)/1000)});if(previous!==[...this.effects.keys()].join())changed();}catch{/* Keep current effects until their bounded expiry; retry on next poll. */}finally{polling=false;}};
  await poll();setInterval(()=>void poll(),800);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void poll()});
  void import('./connection').then(m=>m.showConnectionHint());
 }
 advance(dt:number){let expired=false;for(const [id,e]of this.effects){if(e.event.expiresAt<=Date.now()+this.offset||!id.startsWith('review-')&&e.age>=e.event.durationSeconds){this.completed.finish(id,e.event.expiresAt);this.effects.delete(id);expired=true;}else if(e.event.startsAt<=Date.now()+this.offset)e.age+=dt;}return expired;}
 preview(kind:WinterEvent['kind'],age=0,placement=0,buildersMinutes=8,seed?:string,count=1){for(const id of this.effects.keys())if(id.startsWith('review-'))this.effects.delete(id);const startsAt=Date.now()+this.offset;this.effects.set(`review-${kind}`,{event:{id:`review-${kind}`,kind,placement,text:seed,count,startsAt,expiresAt:startsAt+3600_000,durationSeconds:kind==='villagers'?snowmanVisitSeconds(buildersMinutes):kind==='skater'?60:16},age});}
 seek(kind:string,age:number){for(const item of this.effects.values())if(item.event.kind===kind)item.age=age;}
 stats(){return [...this.effects.values()].map(({event,age})=>({id:event.id,kind:event.kind,age,expiresAt:event.expiresAt}));}
 draw(cols:number,rows:number,scene:string,ink:Ink,sky:Ink,water:(x:number,y:number)=>boolean,stage:AttractionStage){
  for(const {event:e,age}of this.effects.values()){
   if(e.startsAt>Date.now()+this.offset||e.expiresAt<=Date.now()+this.offset)continue;
   if(e.kind==='train'){drawTrain(cols,rows,scene,age,ink);
   }else if(e.kind==='gift'){if(stage.gift)drawGift(cols,rows,scene,age,ink,sky,true,stage.gift);
   }else if(e.kind==='villagers'&&stage.villagers){const p=attractionSpot('villagers',e,stage)!;drawSnowmanVisit(age,e.durationSeconds,(x,y,c,color,a=1,s=1)=>{const xx=p.x+x*p.scale,yy=p.y+y*p.scale;if(!stage.occluded(xx,yy,p))ink(xx,yy,c,color,a,s*p.scale);});
   }else if(e.kind==='yeti'&&stage.yeti){const p=attractionSpot('yeti',e,stage)!;drawYeti(age,(x,y,c,color,a=1,s=1)=>{const xx=p.x+yetiLocalX(x,age,p)*p.scale,yy=p.y+y*p.scale;if(!stage.occluded(xx,yy,p))ink(xx,yy,p.flipX?mirrorCharacter(c):c,color,a,s*p.scale);});
   }else if(e.kind==='fireworks'){drawFireworks(cols,rows,age,!!e.grand,ink,sky,stage.launches,e.variant);
   }else if(e.kind==='santa'){
    const p=(age%17)/14;if(p>1||age>=17*(e.passes??1))continue;
    drawSleigh(cols,rows,p,age,sky);
   }else if(e.kind==='skater'&&scene==='overlook'){drawSkaters(cols,rows,age,e.durationSeconds,e.count??1,e.text??e.id,ink,water);
   }else if(e.kind==='portrait'&&e.portrait){
    const p=Math.min(1,age/e.durationSeconds),w=Math.max(...e.portrait.lines.map(s=>s.length)),x=-w+(cols+w)*p,y=rows*.02+Math.sin(age*.18)*.7;
    e.portrait.lines.forEach((line,j)=>{for(let k=0;k<line.length;k++)if(line[k]!==' ')sky(x+k,y+j,line[k],e.portrait!.colors[j][k],.95)});
   }else if(e.kind==='banner'){
    const text=`<<< ${e.text} >>>`,scale=1.4,w=text.length*scale,x=-w+(cols+w)*Math.min(1,age/e.durationSeconds),y=rows*.12+Math.sin(age*.3);
    for(let k=0;k<text.length;k++){sky(x+k*scale,y,text[k],k%3?'#ffe08a':'#84e2cf',.95,scale);if(k%2===0)sky(x+k*scale,y+1.4,'~','#8cb7d8',.5);}
   }
  }
  // Keep the greeting above fireworks during its entrance and centered hold.
  const greeting=[...this.effects.values()].filter(({event:e})=>e.kind==='newyear'&&e.startsAt<=Date.now()+this.offset&&e.expiresAt>Date.now()+this.offset).sort((a,b)=>b.event.startsAt-a.event.startsAt)[0];
  if(greeting)drawNewYearBanner(cols,rows,greeting.age,ink,greeting.event.durationSeconds);
 }
}
