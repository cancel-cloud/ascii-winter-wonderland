import { readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Settings } from './src/settings.js';
import type { WinterEvent } from './src/event-types.js';
import { snowmanVisitSeconds } from './src/snowman-timing.js';
import { FIREWORKS_DURATION, GRAND_FIREWORKS_DURATION } from './src/fireworks-animation.js';
import { scheduledAttractions, type Attraction, type ScheduleState } from './src/attraction-schedule.js';
export async function createAttractions(directory:string, settings:()=>Settings){
 const path=join(directory,'schedule.json');let receipts:ScheduleState={};
 try{const saved=JSON.parse(await readFile(path,'utf8'));if(saved&&typeof saved==='object'&&!Array.isArray(saved)&&Object.values(saved).every(v=>typeof v==='string'))receipts=saved;}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw Error('Could not read attraction schedule receipts.');}
 let events:WinterEvent[]=[],lastViewer=0,writes=Promise.resolve();
 const active=()=>{events=events.filter(e=>e.expiresAt>Date.now());return events};
 function publish(kind:WinterEvent['kind'],durationSeconds:number,extra:Partial<WinterEvent>={}){
  const startsAt=Date.now()+600,event:WinterEvent={...extra,id:randomUUID(),kind,durationSeconds,startsAt,expiresAt:startsAt+durationSeconds*1000};
  // Keep the 15-minute parcel and New Year greeting when short effects are being queued.
  const live=active(),protectedEvents=live.filter(e=>e.kind==='gift'||e.kind==='newyear'),short=live.filter(e=>e.kind!=='gift'&&e.kind!=='newyear');
  events=[...protectedEvents.slice(-2),...short.slice(-(7-Math.min(2,protectedEvents.length))),event].slice(-8);return event;
 }
 function trigger(kind:Attraction,grand=false,variant?:number,greeting=true){
  if(kind==='santa')return publish('santa',34,{passes:2});
  if(kind==='gift')return publish('gift',923); // 14 s approach/drop + 9 s descent + 900 s on the snow.
  if(kind==='train')return publish('train',48);
  if(kind==='villagers')return publish('villagers',snowmanVisitSeconds(settings().villagersMinutes));
  if(kind==='yeti')return publish('yeti',16);
  if(grand&&greeting)publish('newyear',GRAND_FIREWORKS_DURATION);
  return publish('fireworks',grand?GRAND_FIREWORKS_DURATION:FIREWORKS_DURATION,{grand,variant});
 }
 const timer=setInterval(()=>{
  const previous=JSON.stringify(receipts),now=Date.now();
  for(const item of scheduledAttractions(settings(),now,now-lastViewer<15_000,receipts)){
   if(item.kind==='newyear'){
    const id='newyear-greeting';if(!active().some(e=>e.id===id)){const startsAt=now-(item.elapsed??0)*1000;events=[...active().filter(e=>e.id!==id).slice(-7),{id,kind:'newyear',startsAt,expiresAt:startsAt+1800_000,durationSeconds:1800}];}
   }else trigger(item.kind,!!item.grand,undefined,false);
  }
  if(JSON.stringify(receipts)!==previous){const bytes=JSON.stringify(receipts);writes=writes.then(async()=>{const temp=path+'.tmp';await writeFile(temp,bytes,{mode:0o600});await rename(temp,path);}).catch(error=>console.error('Could not save schedule receipt:',error.message));}
 },1000);timer.unref();
 return {publish,trigger,events:active,view(){lastViewer=Date.now();return active();},clear(){events=[];},close(){clearInterval(timer);return writes;}};
}
