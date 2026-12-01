import {drawVillagers,type VillagerInk} from './villagers-animation.js';
import {snowmanCollapseSeconds} from './snowman-timing.js';
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const snowman:{x:number;y:number;c:string;color:string}[]=[];
drawVillagers(24,(x,y,c,color)=>snowman.push({x,y,c,color}));
/** Solid snow breaks down from the head, through the torso, into a shrinking ground pile. */
export function drawSnowmanVisit(age:number,durationSeconds:number,ink:VillagerInk){
 if(age<0||age>=durationSeconds)return;
 const elapsed=age-(durationSeconds-snowmanCollapseSeconds);
 if(elapsed<0){drawVillagers(age,ink);return;}
 const cells=new Map<string,{x:number;y:number;c:string;color:string}>();
 const put=(x:number,y:number,c:string,color:string)=>{x=Math.round(x);y=Math.round(y);cells.set(`${x}:${y}`,{x,y,c,color});};
 // The head drops first, then the middle gives way, and finally the base compacts.
 for(const cell of snowman){
  const head=cell.y<=-6,middle=cell.y<=-4&&!head;
  const fall=smooth(head?0:middle?1.1:2.1,head?2.5:middle?3.5:4.15,elapsed);
  if(elapsed>=4.15)continue;
  const center=24-2*fall,x=center+(cell.x-24)*(1+fall*.1)+(head?.8:middle?-.6:0)*Math.sin(fall*Math.PI);
  const y=cell.y*(1-fall)+(-.5)*fall;
  put(x,y,fall>.8?'_':cell.c,cell.color);
 }
 // Opaque fragments collect below the falling sections. They sink row by row,
 // without alpha fading or overlapping translucent glyphs that can flash brighter.
 if(elapsed>=2.8){
  const radius=elapsed<4.15?Math.max(1,Math.round(5*smooth(2.8,4.15,elapsed))):Math.max(1,Math.ceil(5*(1-smooth(4.15,5,elapsed))));
  for(let dy=-1;dy<=0;dy++)for(let dx=-radius;dx<=radius;dx++){
   if(dy===-1&&Math.abs(dx)>Math.max(0,radius-2))continue;
   if(elapsed>4.5&&dy===-1)continue;
   if(radius>0)put(22+dx,dy,(dx+dy)%3?'_':'.','#d7e8f4');
  }
 }
 for(const cell of cells.values())ink(cell.x,cell.y,cell.c,cell.color,1);
}
