export type StagePoint={x:number;y:number;scale:number;id?:string;name?:string;flipX?:boolean;emerge?:number};
export type AttractionStage={gift?:StagePoint;villagers?:StagePoint;yeti?:StagePoint;villagerSpots:StagePoint[];yetiSpots:StagePoint[];launches:{x:number;y:number}[];occluded:(x:number,y:number,point?:StagePoint)=>boolean};
/** The event ID makes all displays choose the same stable location for a visit. */
export function attractionSpot(kind:'villagers'|'yeti',event:{id:string;placement?:number},stage:AttractionStage){
 const spots=kind==='villagers'?stage.villagerSpots:stage.yetiSpots;if(!spots.length)return stage[kind];
 let seed=2166136261;for(const c of event.id)seed=Math.imul(seed^c.charCodeAt(0),16777619);
 return spots[event.placement===undefined?(seed>>>0)%spots.length:Math.max(0,event.placement)%spots.length];
}
export function yetiLocalX(x:number,age:number,point:StagePoint){
 const reveal=age<2.5?0:age<7?(age-2.5)/4.5:age<10?1:Math.max(0,(16-age)/6);
 return (point.flipX?-1:1)*(x+(point.emerge??0)*reveal);
}
export function mirrorCharacter(c:string){return ({'/':'\\','\\':'/','(' : ')',')':'(','[':']',']':'[','<':'>','>':'<'} as Record<string,string>)[c]??c;}
