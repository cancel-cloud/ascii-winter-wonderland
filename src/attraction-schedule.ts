import { snowmanVisitSeconds } from './snowman-timing.js';
import { FIREWORKS_DURATION, GRAND_FIREWORKS_DURATION } from './fireworks-animation.js';
import type { Settings } from './settings.js';
export type Attraction = 'train' | 'gift' | 'villagers' | 'yeti' | 'fireworks' | 'newyear' | 'santa';
export type ScheduleState = Record<string, string>;
export type ScheduledAttraction = { kind: Attraction; duration: number; grand?: boolean; elapsed?: number };
/** One shared installation clock: never infer a schedule from animation speed or the displayed hour. */
export function scheduledAttractions(settings: Settings, now: number, viewed: boolean, state: ScheduleState): ScheduledAttraction[] {
 const out: ScheduledAttraction[] = [];
 for (const [kind, enabled, minutes, duration] of [
  ['train',settings.trainEnabled,settings.trainMinutes,48],
  ['villagers',settings.villagersEnabled,settings.villagersMinutes,snowmanVisitSeconds(settings.villagersMinutes)],
  ['yeti',settings.yetiEnabled,settings.yetiMinutes,16],
  ['santa',settings.seasonal,30,34],
 ] as const) {
  const bucket=String(Math.floor(now/(minutes*60_000))),key=`${kind}:${minutes}`;
  if(state[key]===undefined){state[key]=bucket;continue;}
  if(state[key]!==bucket){state[key]=bucket;if(enabled&&viewed)out.push({kind:kind==='santa'&&settings.giftsEnabled?'gift':kind,duration:kind==='santa'&&settings.giftsEnabled?923:duration});}
 }
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:settings.scheduleTimezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));
 const value=(key:string)=>parts.find(p=>p.type===key)?.value??'';
 const date=`${value('year')}-${value('month')}-${value('day')}`,midnight=value('hour')==='00',elapsed=Number(value('minute'))*60+Number(value('second'));
 if(viewed&&settings.fireworksEnabled&&midnight){
  const grand=value('month')==='01'&&value('day')==='01';
  if(elapsed<60&&state.midnight!==date){state.midnight=date;out.push({kind:'fireworks',duration:grand?GRAND_FIREWORKS_DURATION:FIREWORKS_DURATION,grand});}
  // Recreate this bounded greeting after process restart or a late arrival, keeping its original deadline.
  if(grand&&elapsed<1800)out.push({kind:'newyear',duration:1800,elapsed});
 }
 return out;
}
