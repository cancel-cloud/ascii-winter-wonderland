import './style.css';
import { normalizeSettings, type Settings } from './settings';
import { Preferences, localPreferences } from './preferences';
import { controls } from './controls';
import { manualControls } from './manual-controls';
import { HouseLighting } from './house-lights';
import { drawSleigh } from './sleigh';
import { skaterRoutePoint,skaterRoutes,fitSkaterToLake,type SkaterRoute } from './skaters-animation';
import { drawYeti } from './yeti-animation';
import { drawVillagers, villagersAnimationBounds } from './villagers-animation';
import { yetiLocalX } from './attraction-stage';
import type { AttractionStage, StagePoint } from './attraction-stage';
import { railY, railStart, railEnd } from './train';
import { WinterEffects } from './events';
const effects = new WinterEffects();
let reviewSkaterRoute:SkaterRoute|'mixed'|undefined;
let skaterGuideKey='',skaterGuidePoints:{x:number;y:number}[]=[];

type Fir = {x:number;y:number;h:number;featured?:boolean};
type RGB = [number, number, number];
type Cell = { c: string; color: string };
type Bulb = { x: number; y: number; c: string; color: string; fixed?: boolean; featured?: boolean };
type Cabin = { x: number; y: number; w: number; h: number; roof: number; chimney: number; windows: [number, number][]; market?: boolean };
let settings: Settings = localPreferences();
const houseLighting = new HouseLighting(settings.houseLights);
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const ctx = canvas.getContext('2d', { alpha: false })!;
const base = document.createElement('canvas');
const bctx = base.getContext('2d')!;
let cols=340, rows=115, cw=1, ch=1, font=1, grid: (Cell|undefined)[] = [], skyline: number[] = [], cabins: Cabin[] = [];
let firs: Fir[] = [];
let attractionStage:AttractionStage={villagerSpots:[],yetiSpots:[],launches:[],occluded:()=>false};
let decorations: Bulb[] = [], lanterns: [number, number, number][] = [];
let rng: ()=>number, sim=0, last=0, lastDraw=0, paletteMinute='', paused=false, dirty=true, forceDraw=true;
let width=1920, height=1080;
const lightAtlas = new Map<string, HTMLCanvasElement>();
function random(seed: string) { let a=2166136261; for(const c of seed) a=Math.imul(a^c.charCodeAt(0),16777619); return ()=>{ a+=0x6D2B79F5; let t=Math.imul(a^a>>>15,1|a); t^=t+Math.imul(t^t>>>7,61|t); return ((t^t>>>14)>>>0)/4294967296; }; }
const hash=(x:number,y:number)=>{ const v=Math.sin(x*127.1+y*311.7)*43758.5453; return v-Math.floor(v); };
const mix=(a:RGB,b:RGB,t:number):RGB=>a.map((v,i)=>Math.round(v+(b[i]-v)*Math.min(1,Math.max(0,t)))) as RGB;
const rgb=(c:RGB)=>`rgb(${c.join(',')})`;
const blend=(a:RGB,b:RGB,t:number)=>rgb(mix(a,b,t));
const smooth=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t);};
const pick=(s:string)=>s[Math.floor(rng()*s.length)];
let pal: {sky:RGB; horizon:RGB; snow:RGB; shade:RGB; far:RGB; rock:RGB; pine:RGB; water:RGB; day:number; dusk:number};
const frames: {h:number;sky:RGB;horizon:RGB;snow:RGB;shade:RGB;far:RGB;rock:RGB;pine:RGB;water:RGB}[] = [
{h:0,sky:[8,15,32],horizon:[34,49,75],snow:[205,222,235],shade:[69,99,130],far:[52,68,94],rock:[39,56,81],pine:[33,63,69],water:[49,81,108]},
{h:5,sky:[13,23,44],horizon:[65,69,97],snow:[164,183,210],shade:[66,85,122],far:[65,71,106],rock:[45,58,86],pine:[35,65,74],water:[61,85,121]},
{h:7,sky:[69,82,112],horizon:[221,167,146],snow:[236,216,209],shade:[116,131,157],far:[139,133,157],rock:[93,105,134],pine:[55,86,88],water:[126,151,172]},
{h:10,sky:[83,126,160],horizon:[175,203,216],snow:[229,239,239],shade:[126,164,184],far:[143,177,194],rock:[91,126,151],pine:[49,90,89],water:[94,155,184]},
{h:15,sky:[73,115,152],horizon:[187,202,211],snow:[224,231,230],shade:[117,151,177],far:[134,159,183],rock:[83,115,146],pine:[45,82,83],water:[86,141,173]},
{h:17,sky:[53,53,91],horizon:[205,130,126],snow:[219,194,210],shade:[103,111,150],far:[112,105,147],rock:[70,77,116],pine:[41,67,80],water:[92,110,151]},
{h:18.5,sky:[18,28,61],horizon:[73,78,125],snow:[172,190,223],shade:[65,87,135],far:[64,73,119],rock:[41,56,96],pine:[32,59,76],water:[50,81,127]},
{h:21,sky:[8,15,32],horizon:[34,49,75],snow:[205,222,235],shade:[69,99,130],far:[52,68,94],rock:[39,56,81],pine:[33,63,69],water:[49,81,108]},
{h:24,sky:[8,15,32],horizon:[34,49,75],snow:[205,222,235],shade:[69,99,130],far:[52,68,94],rock:[39,56,81],pine:[33,63,69],water:[49,81,108]}
];
function hour(){const d=new Date();return settings.clock==='local'?d.getHours()+d.getMinutes()/60+d.getSeconds()/3600:+settings.clock;}
function palette(){ const h=hour(); const i=frames.findIndex((f,j)=>j<frames.length-1 && h>=f.h && h<frames[j+1].h); const a=frames[Math.max(0,i)], b=frames[Math.min(frames.length-1,Math.max(0,i)+1)], t=(h-a.h)/(b.h-a.h); pal={sky:mix(a.sky,b.sky,t),horizon:mix(a.horizon,b.horizon,t),snow:mix(a.snow,b.snow,t),shade:mix(a.shade,b.shade,t),far:mix(a.far,b.far,t),rock:mix(a.rock,b.rock,t),pine:mix(a.pine,b.pine,t),water:mix(a.water,b.water,t),day:smooth(6,9,h)*(1-smooth(16,19,h)),dusk:Math.max(1-Math.abs(h-7)/2,1-Math.abs(h-17)/2,0)}; }
function put(x:number,y:number,c:string,color:string){x=Math.round(x);y=Math.round(y);if(x>=0&&x<cols&&y>=0&&y<rows&&c!==' ')grid[y*cols+x]={c,color};}
function text(x:number,y:number,s:string,color:string){for(let i=0;i<s.length;i++)put(x+i,y,s[i],color);}
const X=(n:number)=>n*cols, Y=(n:number)=>n*rows;
function river(y:number){ const t=(y/rows-.57)/.43; return { center:cols*(.515+.10*Math.sin(t*4.8-.3)+.07*t), half:cols*(.006+.102*Math.max(0,t)**1.9) }; }
function terrain(x:number){return rows*(.641+.026*Math.sin(x/cols*14)+.015*Math.sin(x/cols*31));}
function mountain(peaks:[number,number,number][],bottom:number,layer:number){
 const tops:number[]=[];
 for(let x=0;x<cols;x++){
 let top=rows;let peakX=0; let peakY=0;
 for(const [px,py,spread] of peaks){ const y=Y(py)+Math.abs(x-X(px))*rows/cols/spread; if(y<top){top=y;peakX=X(px);peakY=Y(py);} }
 top+=Math.sin(x*.067+layer*3)*rows*.008+Math.sin(x*.21+layer)*.8+Math.sin(x*.77)*.35;
 tops[x]=top;skyline[x]=Math.min(skyline[x]??rows,top);
 for(let y=Math.ceil(top);y<Y(bottom);y++){
 const depth=(y-top)/(Y(bottom)-top);const ridge=peakX+(y-peakY)*1.4;
 const lit=x<ridge; const streak=Math.sin(x*.20+y*.43+layer)+Math.sin(x*.47-y*.29);
 let col: string; let c:string;
 if(layer===0){ col=blend(pal.far,pal.horizon,.22+depth*.25);c=pick('..,:/\\'); }
 else {
 // Ribs radiate down from each summit, rather than becoming uniform noise.
 const slope=(x-peakX)/Math.max(3,y-peakY);
 const ribs=Math.sin(slope*7+Math.sin(slope*3)*1.4)+Math.sin(slope*16)*.3;
 const snow=depth<.12 || (lit&&ribs>-.55) || ribs>1.04;
 col=snow?blend(pal.snow,pal.far,layer===1?.48:.16+depth*.16):blend(pal.rock,pal.far,layer===1?.55:.08);
 c=snow?(hash(x,y)<.3?pick('_.:'):x<peakX?'/':'\\'):pick(':;./\\');
 if(depth>.79){col=blend(pal.rock,pal.far,.4);c=pick('.,:;/\\');}
 if(hash(x,y)<.04)c=' ';
 }
 put(x,y,c,col);
 }
 }
 return tops;
}
function firSpan(r:number,h:number){const step=Math.max(2,Math.round(h/7));return Math.max(0,Math.floor(r*.48*(1-.24*((r%step)/step))));}
function tree(x:number,y:number,h:number,depth:number,featured=false){
 x=Math.round(x);y=Math.round(y);h=Math.max(3,Math.round(h));firs.push({x,y,h,featured});
 const top=y-h,step=Math.max(2,Math.round(h/7)),foliage=h-2;
 const green=featured?blend([25,123,82],pal.pine,.24):blend(pal.pine,[12,29,37],.22+depth*.36),inner=featured?blend([71,158,112],pal.shade,.15):blend(pal.pine,pal.shade,.10);
 const snow=blend(pal.snow,pal.shade,.10+depth*.10),wood=blend([94,80,65],pal.shade,.40);
 if(h<=6){
   for(let r=0;r<h;r++){
     const half=Math.floor(r*.55);
     for(let dx=-half;dx<=half;dx++){
       const xx=x+dx,yy=top+r;if(xx<0||xx>=cols||yy<0||yy>=rows)continue;
       grid[yy*cols+xx]=undefined;
       put(xx,yy,r===0?'^':half===0?'|':dx===-half?'/':dx===half?'\\':r%2===0?'_':'.',r%2===0?snow:inner);
     }
   }
   put(x,y,'|',wood);return;
 }
 const asym=.93+hash(x,y)*.12;
 const span=(r:number)=>firSpan(r,h);
 // An opaque, connected silhouette stops mountain lines showing through the fir.
 for(let r=0;r<foliage;r++){
   const half=span(r),left=Math.round(half*asym),right=Math.round(half*(2-asym));
   for(let dx=-left;dx<=right;dx++){
     const xx=x+dx,yy=top+r;if(xx<0||xx>=cols||yy<0||yy>=rows)continue;
     grid[yy*cols+xx]=undefined;
     const edge=dx===-left||dx===right;
     put(xx,yy,r===0?'^':edge?(dx<0?'/':'\\'):hash(xx,yy)>.78?';':featured?':':'.',edge?inner:green);
   }
   if(r>h*.44)put(x,top+r,'|',wood);
 }
 // Snow rests on individual drooping boughs, with dark foliage between them.
 for(let r=step;r<foliage;r+=step){
   const half=span(r);if(half<1)continue;
   for(let dx=-Math.round(half*asym);dx<=Math.round(half*(2-asym));dx++){
     if(dx===0&&h>7)continue;
     const tip=Math.abs(dx)/Math.max(1,half),yy=top+r+Math.round(tip*.7);
     put(x+dx,yy,tip>.78?(dx<0?'/':'\\'):'_',snow);
   }
 }
 put(x,top,'^',snow);put(x,y-2,'|',wood);put(x,y-1,'|',wood);put(x,y,'|',wood);
}
function cabin(x:number,y:number,w:number,h:number,pitch=.28){
 const roof=Math.round(w*pitch), start=y-h; const windows:[number,number][]=[];
 const dark=blend([64,49,47],pal.rock,.35), wood=blend([133,98,78],pal.shade,.25);
 for(let r=0;r<roof;r++){
 const half=Math.round(w/2*r/roof);
 for(let dx=-half;dx<=half;dx++)put(x+w/2+dx,start-roof+r,pick('_/\\^~'),blend(pal.snow,pal.shade,r/roof*.22));
 put(x+w/2-half,start-roof+r,'/',rgb(pal.snow)); put(x+w/2+half,start-roof+r,'\\',rgb(pal.snow));
 }
 text(x-1,start,'_'.repeat(w+3),rgb(pal.snow));
 for(let yy=start+1;yy<=y;yy++)for(let xx=x;xx<=x+w;xx++)put(xx,yy,yy===y?'_':xx===x||xx===x+w?'|':pick('=-:='),(xx>x+w*.67)?dark:wood);
 const winH=Math.max(2,Math.round(h*.35));
 for(const wx of [x+Math.round(w*.18),x+Math.round(w*.68)]){
 for(let yy=y-h+2;yy<y-h+2+winH;yy++){
 text(wx,yy,'[]',rgb(pal.shade)); windows.push([wx,yy],[wx+1,yy]);
 }
 }
 text(x+Math.round(w*.44),y-2,'| |',dark); text(x+Math.round(w*.44),y-1,'|.|',dark);
 const cx=x+Math.round(w*.75);for(let yy=start-roof+1;yy<start-roof+5;yy++)text(cx,yy,'H',wood);
 text(cx-1,start-roof,'___',rgb(pal.snow));
 cabins.push({x,y,w,h,roof,chimney:cx,windows});
}
function paintAlpine(){
 // Undulating snowfields and a receding, winding ribbon of ice.
 for(let x=0;x<cols;x++)for(let y=Math.round(terrain(x));y<rows;y++){
 const r=river(y), d=Math.abs(x-r.center);const water=y>Y(.64)&&d<r.half;
 const wave=Math.sin(x*.035+y*.26)+Math.sin(y*.16-x*.018);
 let c=water?pick('~_-=~_'):pick('.,`\'_-.:');
 let color=water?blend(pal.water,pal.snow,(Math.sin(y*.7+x*.07)*.5+.5)*.30):blend(pal.shade,pal.snow,.47+wave*.13+hash(x,y)*.14);
 if(!water&&hash(x,y)>.85)c=' ';
 if(!water&&Math.sin(y*.17+x*.009)>.65&&hash(x,y)>.5){c='_';color=blend(pal.snow,pal.shade,.15);}
 if(water&&hash(x,y)>.64)c='-';
 if(water&&Math.abs(x-r.center)<r.half*.45&&hash(x,y)>.8){c='_';color=blend(pal.water,pal.snow,.65);}
 if(water&&Math.abs(d-r.half)<1.5){c=pick('_~.');color=rgb(pal.snow);}
 if(!water&&Math.abs(d-r.half)<2.8&&y>Y(.68)){c='_';color=blend(pal.snow,pal.shade,.12);}
 put(x,y,c,color);
 }
 rng=random(settings.seed+':alpine-layout');
 // Forests recede in three bands, with deliberately open village clearings.
 for(let band=0;band<3;band++){
 const count=band===0?115:band===1?76:42;
 for(let i=0;i<count;i++){
 const x=rng()*cols,y=Y(.60+band*.066)+rng()*Y(.055);
 const nx=x/cols;if(band>0 && nx>.32 && nx<.73)continue;
 tree(Math.round(x),Math.round(y),Math.round(Y(.035+band*.025+rng()*.028)),.15+band*.2);
 }
 }
 // Village buildings are arranged by depth, tucked below the pass.
 cabin(Math.round(X(.405)),Math.round(Y(.664)),Math.round(X(.045)),Math.round(Y(.049)));
 cabin(Math.round(X(.481)),Math.round(Y(.654)),Math.round(X(.038)),Math.round(Y(.046)));
 cabin(Math.round(X(.56)),Math.round(Y(.675)),Math.round(X(.049)),Math.round(Y(.054)));
 cabin(Math.round(X(.342)),Math.round(Y(.714)),Math.round(X(.062)),Math.round(Y(.067)));
 cabin(Math.round(X(.65)),Math.round(Y(.736)),Math.round(X(.067)),Math.round(Y(.073)));
 // A narrow village steeple.
 const sx=Math.round(X(.542)),sy=Math.round(Y(.639));
 for(let y=sy-9;y<sy+2;y++)text(sx-1,y,y<sy-5?' /\\ ': '|::|',y<sy-5?rgb(pal.snow):blend(pal.rock,pal.snow,.3));
 put(sx,sy-11,'+',rgb(pal.snow));text(sx-2,sy+2,'/___\\',rgb(pal.snow));
 // Footpaths, fence rails and snowbanks at the near cabins.
 for(let y=Math.round(Y(.72));y<Y(.93);y++){
 const x=X(.36)+(y-Y(.72))*.42+Math.sin(y*.14)*3;
 text(x,y,pick('..::')+' .',blend(pal.snow,pal.shade,.1));
 }
 for(let i=0;i<13;i++){const x=Math.round(X(.16)+i*X(.012)),y=Math.round(Y(.83)+Math.sin(i*.18)*2);text(x,y-1,'_',rgb(pal.snow));text(x,y,'|--',blend(pal.rock,pal.snow,.4));put(x,y+1,'|',rgb(pal.rock));}
 // An arched timber footbridge joins the two banks.
 const by=Math.round(Y(.815)),br=river(by),bw=Math.round(br.half*2+8),bx=Math.round(br.center-bw/2);
 for(let i=0;i<bw;i++){const arch=Math.round(Math.sin(i/bw*Math.PI)*2);put(bx+i,by-arch,'_',rgb(pal.snow));put(bx+i,by+2-arch,'=',blend([146,111,84],pal.shade,.3));if(i%4===0)text(bx+i,by+1-arch,'|',rgb(pal.snow));}
 // Foreground firs make a theatrical, asymmetric frame.
 for(const [x,y,h] of [[.035,.92,.27],[.105,.97,.24],[.185,.88,.17],[.255,1.03,.21],[.80,.99,.23],[.88,.91,.22],[.965,1.03,.35],[.73,1.09,.18]])tree(Math.round(X(x)),Math.round(Y(y)),Math.round(Y(h)),.8);
 // A few boulders and tufts emerging from the snow.
 for(let i=0;i<55;i++){const x=rng()*cols,y=Y(.80)+rng()*Y(.2);const r=river(y);if(Math.abs(x-r.center)<r.half+3)continue;text(x,y,pick('.,')+pick('/\\_')+pick('.,'),blend(pal.shade,pal.snow,.45));}
}

/** A separate, closer composition: the village square opens around a decorated fir. */
function paintChristmas(){
 for(let x=0;x<cols;x++)for(let y=Math.round(Y(.61)+Math.sin(x/cols*13)*Y(.015));y<rows;y++){
   const wave=Math.sin(y*.17+x*.012)+Math.sin(y*.08-x*.025);
   const pond=((x-X(.77))/X(.12))**2+((y-Y(.95))/Y(.055))**2;
   const ice=pond<1;
   const c=ice?pick('_--~'):hash(x,y)>.73?pick('___.'):pick('.,`:-');
   put(x,y,c,ice?blend(pal.water,pal.snow,.18+hash(x,y)*.3):blend(pal.shade,pal.snow,.57+wave*.1));
   if(pond>1&&pond<1.16)put(x,y,'_',rgb(pal.snow));
 }
 rng=random(settings.seed+':christmas-layout');
 for(let i=0;i<140;i++){
   const x=rng()*cols,y=Y(.625)+rng()*Y(.055);
   tree(Math.round(x),Math.round(y),Math.round(Y(.045+rng()*.045)),.2);
 }
 cabin(Math.round(X(.105)),Math.round(Y(.69)),Math.round(X(.10)),Math.round(Y(.078)));
 cabin(Math.round(X(.25)),Math.round(Y(.68)),Math.round(X(.10)),Math.round(Y(.084)));
 cabin(Math.round(X(.60)),Math.round(Y(.665)),Math.round(X(.078)),Math.round(Y(.065)));
 cabin(Math.round(X(.72)),Math.round(Y(.70)),Math.round(X(.12)),Math.round(Y(.095)));
 // The old chapel rises beside the village green.
 const tx=Math.round(X(.29)),ty=Math.round(Y(.62)),th=Math.round(Y(.14)),tw=Math.max(3,Math.round(X(.013)));
 for(let y=ty-th;y<=ty;y++)for(let x=tx-tw;x<=tx+tw;x++)put(x,y,x===tx-tw||x===tx+tw?'|':pick(':.='),blend([133,113,105],pal.rock,.50));
 for(let r=0;r<tw+3;r++){
   const half=Math.round(tw*r/(tw+3));for(let dx=-half;dx<=half;dx++)put(tx+dx,ty-th-tw-3+r,dx<0?'/':'\\',rgb(pal.snow));
 }
 text(tx-1,ty-th+3,'[+]',rgb(pal.shade));cabins.at(-1)!.windows.push([tx,ty-th+3]);put(tx,ty-th-tw-5,'+',rgb(pal.snow));
 // The paths wrap around the tree, leaving an open, snowy square.
 for(let y=Math.round(Y(.69));y<rows;y++){
   const t=(y/rows-.69)/.31,x=X(.43-.09*Math.sin(t*2.4));
   text(x,y,' .  . ',blend(pal.snow,pal.shade,.1));
   if(y%3===0){put(x-2,y,':',rgb(pal.shade));put(x-1,y+1,'.',rgb(pal.shade));}
 }
 cabin(Math.round(X(.105)),Math.round(Y(.815)),Math.round(X(.13)),Math.round(Y(.10)));
 cabin(Math.round(X(.825)),Math.round(Y(.80)),Math.round(X(.10)),Math.round(Y(.092)));
 marketStall(.28,.846,.11);marketStall(.65,.85,.12);
 for(const [x,y]of [[.255,.80],[.39,.96],[.64,.94],[.875,.85]])lantern(x,y);
 garland(.235,.673,.405,.70,.025);
 garland(.625,.70,.86,.665,.029);
 // The Christmas fir is the focal point, with a sweeping spiral of warm lights.
 const cx=Math.round(X(.51)),cy=Math.round(Y(.90)),h=Math.round(Y(.43));
 tree(cx,cy,h,.25,true);
 for(let r=5;r<h-1;r+=6){
   const half=Math.max(1,firSpan(r,h)-1);
   for(let dx=-half;dx<=half;dx++){
     const yy=cy-h+r+Math.sin((dx+half)/(half*2)*Math.PI)*1.8;
     if(dx%2===0)decorations.push({x:cx+dx,y:yy,c:hash(dx,r)>.72?'o':'*',color:hash(dx,r)>.86?'#ff5478':hash(dx,r)>.70?'#54e2a0':hash(dx,r)>.58?'#75c9ff':'#ffc34a',featured:true});
   }
 }
 for(let i=0;i<40;i++){
   const r=6+hash(i,75)*(h-8),dx=(hash(i,76)*2-1)*Math.max(1,firSpan(Math.round(r),h)-1);
   if(hash(i,77)>.45)decorations.push({x:cx+dx,y:cy-h+r,c:'o',color:i%4===0?'#ff5478':i%4===1?'#54e2a0':i%4===2?'#75c9ff':'#ffc34a',featured:true});
 }
 const star=['   .   ',' .\\|/. ',' --*-- '," '/|\\' ",'   \'   '];
 star.forEach((line,j)=>{for(let k=0;k<line.length;k++)if(line[k]!==' ')decorations.push({x:cx-3+k,y:cy-h-4+j,c:line[k],color:'#ffe08a',fixed:true,featured:true});});
 for(const [x,y,w,h,color]of [[.47,.92,.02,.025,'#b17482'],[.535,.925,.025,.035,'#b5a074'],[.49,.94,.027,.023,'#78978c'],[.56,.92,.019,.024,'#b17482']] as const){
   const gx=Math.round(X(x)),gy=Math.round(Y(y)),gw=Math.max(3,Math.round(X(w))),gh=Math.max(2,Math.round(Y(h)));
   text(gx,gy-gh,'_'.repeat(gw),color);
   for(let r=0;r<gh;r++)text(gx,gy-r,'|'+':'.repeat(gw-2)+'|',color);
   for(let r=0;r<gh;r++)put(gx+Math.floor(gw/2),gy-r,'|','#d9c3a0');
   text(gx+Math.floor(gw/2)-1,gy-gh-1,'><','#d9c3a0');
 }
 // Framing trees and snowbanks keep the square intimate.
 for(const [x,y,h]of [[.015,.98,.32],[.08,1.06,.30],[.92,1.02,.29],[.99,.94,.32]])tree(Math.round(X(x)),Math.round(Y(y)),Math.round(Y(h)),.8);
}


function overlookFloor(nx:number){return .465+.36*(Math.abs(nx-.53)/.53)**1.8;}
function lakeMetric(nx:number,ny:number){
 const x=(nx-.64)/.235,y=(ny-.765)/.142,angle=Math.atan2(y,x);
 return Math.hypot(x,y)/(1+.065*Math.sin(angle*5+.4)+.035*Math.sin(angle*9));
}
/** Scenery 4: an organically settled lakeshore seen from a high alpine ridge. */
function paintOverlook(){
 for(let x=0;x<cols;x++)for(let y=Math.round(Y(overlookFloor(x/cols)));y<rows;y++){
   const nx=x/cols,ny=y/rows,shore=lakeMetric(nx,ny),water=shore<1;
   if(water){
     // Quiet, dark ice is essential negative space; remove the mountains behind it.
     grid[y*cols+x]=undefined;
     const glint=Math.sin(y*.62+x*.048)*.5+.5;
     if(hash(x,y)>.56)put(x,y,pick('_--~'),blend(pal.water,pal.snow,.06+glint*.20));
     if(Math.abs(Math.sin(x*.075+y*.19))<.065&&hash(x,y)>.55)put(x,y,pick('_/\\'),blend(pal.water,pal.snow,.38));
     if(shore>.975)put(x,y,'_',blend(pal.snow,pal.water,.18));
   }else{
     const wave=Math.sin(y*.12+x*.016)+Math.sin(y*.28-x*.012)*.45;
     put(x,y,shore<1.09?'_':hash(x,y)>.78?'_':pick('.,`:-'),blend(pal.shade,pal.snow,shore<1.09?.8:.44+wave*.09));
   }
 }
 // Paint complete firs back-to-front so overlapping crowns keep a readable silhouette.
 rng=random(settings.seed+':overlook-layout');
 const forest:{x:number;y:number;h:number;depth:number}[]=[];
 for(let i=0;i<145;i++){
   const nx=rng(),base=overlookFloor(nx),ny=base+rng()*.21;
   if(nx>.23&&nx<.82||lakeMetric(nx,ny)<1.10)continue;
   forest.push({x:X(nx),y:Y(ny),h:Y(.025+(ny-.46)*.18+rng()*.04),depth:.45});
 }
 for(let i=0;i<55;i++){
   const nx=.22+rng()*.60,ny=overlookFloor(nx)+rng()*.022;
   forest.push({x:X(nx),y:Y(ny),h:Math.max(3,Y(.023+rng()*.02)),depth:.1});
 }
 forest.sort((a,b)=>a.y-b.y).forEach(f=>tree(f.x,f.y,f.h,f.depth));
 const church={x:.305,y:.708,w:.071,h:.060};
 type Plot={x:number;y:number;w:number;h:number;pitch:number};
 const plots:Plot[]=[];
 const clusters=[[.48,.535,.20,.052],[.295,.662,.075,.11],[.715,.571,.086,.066],[.35,.79,.055,.045],[.37,.823,.055,.033],[.822,.632,.025,.035]];
 // Seeded rejection sampling: varied clusters, varied roof sizes, and breathing room.
 for(let attempt=0;attempt<2200&&plots.length<31;attempt++){
   const cluster=clusters[Math.floor(rng()*clusters.length)],angle=rng()*Math.PI*2,r=Math.sqrt(rng());
   const nx=cluster[0]+Math.cos(angle)*r*cluster[2],ny=cluster[1]+Math.sin(angle)*r*cluster[3];
   const w=.023+(ny-.46)*.070+rng()*.012,h=.019+(ny-.46)*.035+rng()*.012;
   if(nx<.22||nx+w>.81||ny<overlookFloor(nx)+.023||ny>.84)continue;
   if([nx,nx+w*.5,nx+w].some(x=>lakeMetric(x,ny+.009)<1.12))continue;
   if(Math.hypot((nx+w*.5-.48)/.147,(ny-.59)/.125)<1)continue;
   if(nx<.51&&nx+w>.425&&ny>.40&&ny<.68)continue;
   if(nx<church.x+church.w+.018&&nx+w>church.x-.018&&ny>church.y-.13&&ny<church.y+.028)continue;
   if(plots.some(p=>Math.abs(nx+w/2-p.x-p.w/2)<(w+p.w)*.52&&Math.abs(ny-p.y)<(h+p.h)*.56+.007))continue;
   plots.push({x:nx,y:ny,w,h,pitch:.22+rng()*.13});
 }
 const spine=[[.22,.90],[.285,.79],[.285,.71],[.33,.645],[.375,.58],[.46,.552],[.59,.55],[.71,.582],[.79,.638]];
 const lanePoints:{x:number;y:number}[]=[];
 const lane=(x1:number,y1:number,x2:number,y2:number,wide=false)=>{
   const count=Math.max(4,Math.ceil(Math.hypot((x2-x1)*cols,(y2-y1)*rows)));
   for(let k=0;k<=count;k++){
     const t=k/count,x=x1+(x2-x1)*t+Math.sin(t*Math.PI)*.007,y=y1+(y2-y1)*t;
     if(lakeMetric(x,y)<1.045)continue;
     text(X(x),Y(y),wide?'_.._':'..',blend(pal.snow,pal.shade,.18));lanePoints.push({x,y});
   }
 };
 for(let i=1;i<spine.length;i++)lane(...spine[i-1] as [number,number],...spine[i] as [number,number],true);
 const roads=[...lanePoints];
 for(const p of plots){
   const x=p.x+p.w*.5,y=p.y+.008;
   const nearest=roads.reduce((a,b)=>(a.x-x)**2*2+(a.y-y)**2<(b.x-x)**2*2+(b.y-y)**2?a:b);
   lane(x,y,nearest.x,nearest.y);
 }
 plots.sort((a,b)=>a.y-b.y);
 for(const p of plots)cabin(Math.round(X(p.x)),Math.round(Y(p.y)),Math.round(X(p.w)),Math.max(3,Math.round(Y(p.h))),p.pitch);
 // A nave, steep bell tower, lit belfry and cross make the church unmistakable.
 cabin(Math.round(X(church.x)),Math.round(Y(church.y)),Math.round(X(church.w)),Math.round(Y(church.h)),.24);
 const tx=Math.round(X(church.x+.017)),ty=Math.round(Y(church.y-.026)),th=Math.round(Y(.134)),half=2;
 for(let y=ty-th;y<=ty;y++)text(tx-half,y,'|:::|',blend([154,134,118],pal.rock,.40));
 for(let r=0;r<6;r++){
   const w=Math.round(r*half/6);for(let dx=-w;dx<=w;dx++)put(tx+dx,ty-th-6+r,dx<0?'/':'\\',rgb(pal.snow));
 }
 text(tx-1,ty-th+3,'/\\',rgb(pal.shade));text(tx-1,ty-th+4,'|+|',rgb(pal.shade));cabins.at(-1)!.windows.push([tx,ty-th+3],[tx,ty-th+4]);
 text(tx-1,ty-th-8,'-+-',rgb(pal.snow));put(tx,ty-th-7,'|',rgb(pal.snow));
 decorations.push({x:tx,y:ty-th-8,c:'+',color:'#ffe1a0',fixed:true});
 // Five separate open-front kiosks, with clear paths and no crossing light strings.
 for(const [x,y,w,h]of [[.383,.565,.042,.026],[.515,.52,.043,.027],[.57,.585,.042,.027],[.385,.662,.040,.029],[.515,.614,.040,.026]])marketStall(x,y,w,h);
 decoratedFir(.468,.657,.24);
 // Rooftop-to-rooftop strings follow the irregular neighborhood clusters.
 for(let i=0;i<plots.length;i+=3){
   const p=plots[i],choices=plots.filter(q=>q.x>p.x+p.w&&q.x-p.x<.12&&Math.abs(q.y-p.y)<.05);
   if(!choices.length)continue;
   const q=choices[0],x1=p.x+p.w*.8,y1=p.y-p.h,x2=q.x+q.w*.2,y2=q.y-q.h;
   if(lakeMetric((x1+x2)/2,(y1+y2)/2)<1.1)continue;
   garland(x1,y1,x2,y2,.009);
 }
 for(const [x,y]of [[.365,.648],[.55,.627],[.285,.73],[.365,.79],[.74,.615]])lantern(x,y,.026);
 for(const [x,y,h]of [[.26,.59,.055],[.78,.61,.05],[.278,.79,.065]])tree(Math.round(X(x)),Math.round(Y(y)),Math.round(Y(h)),.45);
 // Our near cornice, rail and firs are large; the settlement and lake are far below.
 for(let x=0;x<cols;x++){
   const nx=x/cols,edge=Y(.83+.145*Math.sin(nx*Math.PI)+.007*Math.sin(nx*29));
   for(let y=Math.ceil(edge);y<rows;y++){
     const depth=(y-edge)/Math.max(1,rows-edge),rock=hash(x,y)>.84&&depth>.5;
     put(x,y,rock?pick('/\\:'):pick('___.,'),rock?rgb(pal.rock):blend(pal.snow,pal.shade,.18+depth*.28));
   }
   if(x%2===0)put(x,edge,'_',rgb(pal.snow));
 }
 for(let i=0;i<12;i++){
   const x=X(.055+i*.012),y=Y(.87+.06*Math.sin(i/12*Math.PI));
   text(x,y-1,'_',rgb(pal.snow));text(x,y,'|--',blend([135,110,94],pal.shade,.3));put(x,y+1,'|',rgb(pal.rock));
 }
 for(const [x,y,h]of [[.016,.96,.37],[.115,1.09,.28],[.97,.99,.36],[.89,1.10,.26]])tree(Math.round(X(x)),Math.round(Y(y)),Math.round(Y(h)),.85);
}
function decoratedFir(nx:number,ny:number,nh:number){
 const x=Math.round(X(nx)),y=Math.round(Y(ny)),h=Math.round(Y(nh));
 tree(x,y,h,.25,true);
 const colors=['#ffc34a','#ff5478','#54e2a0','#75c9ff','#ffc34a'];
 let tier=0;
 for(let r=4;r<h-2;r+=Math.max(3,Math.round(h/9)),tier++){
   const half=Math.max(1,firSpan(r,h)-1);
   for(let dx=-half,j=0;dx<=half;dx+=3,j++)decorations.push({x:x+dx,y:y-h+r+Math.sin((dx+half)/(half*2)*Math.PI)*.9,c:j%3===0?'o':'*',color:colors[(j+tier)%colors.length],featured:true});
 }
 for(let i=0;i<10;i++){
   const r=5+hash(i,155)*(h-9),half=Math.max(1,firSpan(Math.round(r),h)-1);
   decorations.push({x:x+(hash(i,156)*2-1)*half*.8,y:y-h+r,c:'+',color:colors[(i+1)%colors.length],featured:true});
 }
 const star=h>=22?['   |   ',' .\\|/. ',' --*-- '," '/|\\' ",'   |   ']:[' | ','-*-',' | '];
 const offset=Math.floor(star[0].length/2);
 star.forEach((row,j)=>{for(let k=0;k<row.length;k++)if(row[k]!==' ')decorations.push({x:x+k-offset,y:y-h-star.length+1+j,c:row[k],color:'#ffe08a',fixed:true,featured:true});});
}
function marketStall(nx:number,ny:number,nw:number,nh=.062){
 const x=Math.round(X(nx)),y=Math.round(Y(ny)),w=Math.round(X(nw)),h=Math.max(3,Math.round(Y(Math.max(.044,nh))));
 const roof=Math.max(2,Math.round(w*.15)),eave=y-h;
 const wood=blend([135,98,75],pal.shade,.20),snow=blend(pal.snow,pal.shade,.12);
 // A low snow-covered canopy, an open dark interior, two posts, and a broad counter.
 for(let r=0;r<roof;r++){
   const half=Math.round((w/2+1)*(r+1)/roof);
   for(let dx=-half;dx<=half;dx++)put(x+w/2+dx,eave-roof+r,dx===-half?'/':dx===half?'\\':'_',snow);
 }
 text(x-1,eave,'_'.repeat(w+3),snow);
 for(let yy=eave+1;yy<y;yy++)for(let xx=x;xx<=x+w;xx++){
   if(xx>=0&&xx<cols&&yy>=0&&yy<rows)grid[yy*cols+xx]=undefined;
   if(xx===x||xx===x+w)put(xx,yy,'|',wood);
 }
 for(let k=0;k<=w;k++)put(x+k,eave+1,'v',k%4<2?'#bc8991':snow);
 text(x,y-1,'='.repeat(w+1),wood);text(x,y,'_'.repeat(w+1),wood);
 for(let k=3;k<w-2;k+=4)put(x+k,y-2,k%2?'^':':',k%3?'#adbc99':'#d4ae79');
 const windows:[number,number][]=[[x+Math.round(w*.25),eave+2],[x+Math.round(w*.75),eave+2]];
 cabins.push({x,y,w,h,roof,chimney:x,windows,market:true});
}
function lantern(nx:number,ny:number,nh=.055){
 const x=Math.round(X(nx)),y=Math.round(Y(ny)),h=Math.round(Y(nh));
 for(let r=0;r<h;r++)put(x,y-r,'|',blend(pal.rock,pal.snow,.35));
 text(x-1,y-h,'[_]',blend(pal.snow,pal.shade,.2));put(x,y-h-1,'^',rgb(pal.snow));
 lanterns.push([x,y-h,h]);
}
function garland(x1:number,y1:number,x2:number,y2:number,sag:number){
 const length=Math.round(X(x2-x1));if(length<1)return;
 for(let i=0;i<=length;i++){
   const t=i/length,x=X(x1)+i,y=Y(y1+(y2-y1)*t+Math.sin(t*Math.PI)*sag);
   put(x,y,'~',blend(pal.pine,pal.snow,.25));
   if(i%(settings.scene==='overlook'?5:3)===0)decorations.push({x,y:y+.3,c:'o',color:i%9===0?'#ff5478':i%9===3?'#54e2a0':'#ffc34a'});
 }
}
function generate(){
 palette();rng=random(settings.seed);grid=new Array(cols*rows);skyline=new Array(cols).fill(rows);cabins=[];decorations=[];lanterns=[];firs=[];
 // The sky itself is a field of colored type, never a painted gradient.
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
 const f=y/rows,roll=rng(),char=pick('..,`'); if(roll<.3+pal.dusk*.35)put(x,y,char,blend(pal.sky,pal.horizon,Math.min(1,f*1.8)*(.40+pal.dusk*.5)));
 }
 if(settings.scene === 'overlook') {
 mountain([[.02,.30,1.4],[.22,.20,1.6],[.43,.28,1.4],[.66,.19,1.6],[.88,.27,1.6]],.51,0);
 mountain([[-.04,.40,1.6],[.15,.32,1.4],[.40,.39,1.5],[.71,.31,1.6],[1,.33,1.5]],.55,1);
 mountain([[-.19,.19,1.20],[1.23,.18,1.25]],.95,2);
 } else if(settings.scene === 'christmas') {
 mountain([[.05,.26,1.4],[.28,.32,1.5],[.55,.23,1.6],[.77,.29,1.5],[.97,.20,1.4]],.64,0);
 mountain([[-.04,.43,1.5],[.16,.35,1.3],[.40,.43,1.4],[.75,.38,1.5],[1,.32,1.3]],.66,1);
 } else {
 mountain([[.02,.32,2.1],[.18,.20,1.4],[.37,.28,1.8],[.56,.17,1.65],[.77,.24,1.65],[.96,.31,1.4]],.64,0);
 mountain([[-.03,.39,1.4],[.20,.29,1.3],[.43,.39,1.8],[.68,.275,1.35],[.9,.35,1.6]],.66,1);
 mountain([[-.04,.50,1.4],[.10,.37,1.45],[.31,.46,1.3],[.84,.40,1.3],[1.03,.33,1.3]],.70,2);
 }
 for(let x=Math.ceil(cols*railStart);x<=cols*railEnd;x++){const y=railY(x,rows,cols,settings.scene);put(x,y+1,x%3?'_':'=',blend(pal.far,pal.snow,.26));if(x%8===0){put(x,y+2,'|',rgb(pal.far));put(x,y+3,'|',rgb(pal.far));}}
 for(const x of [cols*railStart,cols*railEnd]){const y=railY(x,rows,cols,settings.scene);text(x-2,y-2,'/^^\\',rgb(pal.shade));text(x-2,y-1,'|  |',rgb(pal.rock));}
 if(settings.scene === 'overlook') paintOverlook(); else if(settings.scene === 'christmas') paintChristmas(); else paintAlpine();
 attractionStage=placeAttractions();
 bctx.fillStyle=rgb(pal.sky);bctx.fillRect(0,0,width,height); bctx.font=`bold ${font}px "Courier New",monospace`;bctx.textBaseline='middle'; bctx.textAlign='center';
 // Batch by color to avoid one state switch per character.
 const groups=new Map<string,[string,number,number][]>();
 grid.forEach((cell,i)=>{if(!cell)return;let g=groups.get(cell.color);if(!g)groups.set(cell.color,g=[]);g.push([cell.c,(i%cols+.5)*cw,(Math.floor(i/cols)+.5)*ch]);});
 for(const [color,cells] of groups){bctx.fillStyle=color;for(const [c,x,y] of cells)bctx.fillText(c,x,y);}
 dirty=false;
}
/** Resolve open snow from actual seeded geometry, never put visitors on roofs or lake ice. */
function placeAttractions():AttractionStage{
 const inFir=(x:number,y:number,f:Fir)=>{const r=Math.round(y)-(f.y-f.h);return r>=0&&r<f.h-2?Math.abs(x-f.x)<=firSpan(r,f.h)+1:r>=f.h-2&&r<=f.h?Math.abs(x-f.x)<=1.5:false;};
 const dry=(x:number,y:number,shoreMargin=1.12)=>{
  if(settings.scene==='overlook')return y/rows>overlookFloor(x/cols)+.01&&lakeMetric(x/cols,y/rows)>shoreMargin;
  if(y<terrain(x)+3)return false;
  if(settings.scene==='alpine'){const r=river(y);if(Math.abs(x-r.center)<r.half+3)return false;}
  return true;
 };
 const open=(x:number,y:number,w:number,h:number,allowTrees=false,shoreMargin=1.12)=>{
  if(x<2||x+w>cols-2||y>rows-2||y-h<0)return false;
  for(let dx=0;dx<=w;dx+=Math.max(1,w/10))if(!dry(x+dx,y,shoreMargin))return false;
  if(cabins.some(c=>x<c.x+c.w+3&&x+w>c.x-3&&y>c.y-c.h-c.roof-2&&y-h<c.y+3))return false;
  if(!allowTrees)for(let yy=y-h;yy<=y;yy+=1)for(let xx=x;xx<=x+w;xx+=1.5)if(firs.some(f=>inFir(xx,yy,f)))return false;
  return true;
 };
 const find=(w:number,h:number,scale:number,depths=[.96,.91,.85,.79,.73]):StagePoint|undefined=>{
  // Search front to back: foreground figures are readable without enlarging the distant village.
  for(const ny of depths)for(const nx of [.26,.31,.36,.19,.72,.81,.45,.56]){
   const x=cols*nx,y=rows*ny;if(open(x,y,w*scale,h*scale))return {x,y,scale};
  }
  return undefined;
 };
 const original=find(villagersAnimationBounds.right,-villagersAnimationBounds.top,.715*cols/340,[.87,.90,.93,.96,.82,.77]),gift=find(8,5,.9*cols/340);
 const occluded=(x:number,y:number,p?:StagePoint)=>firs.some(f=>f.y>=(p?.y??rows)&&inFir(x,y,f));
 const villagerSpots:StagePoint[]=original?[{...original,id:'original',name:'Original snow patch'}]:[];
 // Marker locations from the user's overlook review; larger figures belong nearer the viewer.
 const areas=[
  {id:'left-forest',name:'Left forest clearing',xs:[.105,.12,.135,.15],ys:[.875,.86,.89],scale:.715},
  {id:'front-center',name:'Front-center snow',xs:[.29,.32,.35,.38],ys:[.95,.965,.98],scale:1.25},
  {id:'right-shore',name:'Right lakeshore',xs:[.875,.89,.905,.915],ys:[.735,.755,.745],scale:.528},
  {id:'near-right',name:'Close foreground · larger figures',xs:[.775,.76,.79,.745],ys:[.98,.97,.96],scale:1.55},
 ];
 for(const area of areas){
  const scale=area.scale*cols/340;let chosen:StagePoint|undefined,best=-1;
  for(const ny of area.ys)for(const nx of area.xs){const p={x:X(nx),y:Math.min(rows-2,Y(ny)),scale,id:area.id,name:area.name};if(!open(p.x,p.y,38*scale,10*scale,true,area.id==='right-shore'?1.025:1.12))continue;
   let total=0,visible=0;drawVillagers(15,(x,y)=>{total++;if(!occluded(p.x+x*scale,p.y+y*scale,p))visible++;});const score=visible/Math.max(1,total);
   if(score>best){best=score;chosen=p;}
  }
  if(chosen&&best>.72)villagerSpots.push(chosen);
 }
 const yetiSpots:StagePoint[]=[];
 const chooseYeti=(side:'left'|'right')=>{
  const scale=(side==='right'?.95:.75)*cols/340;
  const candidates=firs.filter(f=>!f.featured&&f.h>=11*scale&&f.y>rows*(side==='left'?.91:.87)&&f.y<rows&& (side==='left'?f.x/cols>.04&&f.x/cols<.18:f.x/cols>.94&&f.h>rows*.30));
  let selected:StagePoint|undefined,best=-1;
  for(const f of candidates)for(let emerge=0;emerge<=36;emerge+=2){
   const p={x:f.x,y:f.y,scale,flipX:side==='right',emerge,id:side,name:side==='left'?'Left foreground fir':'Right giant foreground fir'};
   if(![-6,0,12,23+emerge].every(dx=>dry(p.x+(p.flipX?-dx:dx)*scale,p.y)))continue;
   let total=0,visible=0,inFrame=true;
   drawYeti(8,(x,y)=>{total++;const xx=p.x+yetiLocalX(x,8,p)*scale,yy=p.y+y*scale;if(xx<1||xx>cols-1||yy<0||yy>rows-1)inFrame=false;if(!occluded(xx,yy,p))visible++;});
   if(!inFrame)continue;
   const score=visible/Math.max(1,total)-emerge*.003-Math.abs(p.y/rows-.95)*.4+(side==='right'?f.h/rows*.1:0);
   if(score>best){best=score;selected=p;}
  }
  if(selected)yetiSpots.push(selected);
 };
 chooseYeti('left');chooseYeti('right');
 const villagers=villagerSpots[0],yeti=yetiSpots[0];
 const launches=cabins.filter(c=>!c.market).filter((_,i)=>i%Math.max(1,Math.floor(cabins.length/5))===0).slice(0,5).map(c=>({x:(c.x+c.w+2)/cols,y:(c.y+2)/rows}));
 return {gift,villagers,yeti,villagerSpots,yetiSpots,launches,occluded};
}
function glyph(x:number,y:number,c:string,color:string,alpha=1,scale=1){const original=ctx.font;if(scale!==1)ctx.font=`bold ${font*scale}px "Courier New",monospace`;ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillText(c,(x+.5)*cw,(y+.5)*ch);if(scale!==1)ctx.font=original;}
/** Each cached glow is made solely from individual ASCII characters. */
function lightStamp(c:string,color:string,gain:number,compact=false,featured=false){
 const level=Math.round(gain*10)/10,key=`${c}:${color}:${level}:${compact}:${featured}`;
 const cached=lightAtlas.get(key);if(cached)return cached;
 const stamp=document.createElement('canvas');stamp.width=Math.ceil(cw*5);stamp.height=Math.ceil(ch*3.5);
 const g=stamp.getContext('2d')!;g.font=`bold ${font}px "Courier New",monospace`;g.textAlign='center';g.textBaseline='middle';
 const ink=(x:number,y:number,char:string,tint:string,alpha:number)=>{g.fillStyle=tint;g.globalAlpha=Math.min(1,alpha);g.fillText(char,stamp.width/2+x*cw,stamp.height/2+y*ch);};
 const radiant=c==='o'||c==='*';
 if(radiant&&!compact){
   for(const sign of [-1,1]){
     ink(sign*1.65,0,'.',color,.20*level);ink(sign*1.05,0,'-',color,.40*level);
     ink(0,sign*.72,sign<0?"'":'.',color,.30*level);
     ink(sign*.9,-.42,'.',color,.23*level);ink(sign*.9,.42,'.',color,.23*level);
   }
 }
 if(radiant&&compact){ink(-.6,0,'.',color,.22*level);ink(.6,0,'.',color,.22*level);}
 if(featured&&radiant){for(const sign of [-1,1]){ink(sign*.8,-.35,'.',color,.20*level);ink(sign*.8,.35,'.',color,.20*level);}}
 const core=c==='o'?(featured?'+':compact?'*':'@'):c;
 if(featured&&radiant)g.font=`bold ${font*1.45}px "Courier New",monospace`;
 else if(radiant&&!compact)g.font=`bold ${font*(1+.13*level)}px "Courier New",monospace`;
 ink(0,0,core,color,1);g.globalCompositeOperation='lighter';
 ink(0,0,core,color,.10*level);ink(0,0,'.','#fff1cf',.08*level);
 if(lightAtlas.size>=96)lightAtlas.delete(lightAtlas.keys().next().value!);
 lightAtlas.set(key,stamp);return stamp;
}
function festiveLight(x:number,y:number,c:string,color:string,t:number,id:number,strength:number,blink=true,compact=settings.scene==='overlook',featured=false){
 const period=featured?3.8+hash(id,71)*2.8:4.8+hash(id,71)*3.2;
 const phase=(t/period+hash(id,72))%1;
 const dip=blink&&hash(id,73)>.18?smooth(.30,.43,phase)*(1-smooth(.57,.75,phase)):0;
 let pulse=(.96+.04*Math.sin(t*.7+id))*(1-.84*dip);
 if(featured&&blink){
   const wave=.5+.5*Math.sin(t/period*Math.PI*2-x*.24-y*.36+id*.17);
   pulse=.32+.68*smooth(.08,.92,wave);
 }
 const gain=1.75+Math.max(0,settings.christmasLights-1)*1.5;
 const stamp=lightStamp(c,color,gain,compact,featured);
 ctx.globalAlpha=Math.min(1,strength)*pulse;
 ctx.drawImage(stamp,(x+.5)*cw-stamp.width/2,(y+.5)*ch-stamp.height/2);
}
function skyGlyph(x:number,y:number,c:string,color:string,alpha=1,scale=1){const ix=Math.round(x);if(y<(skyline[ix]??rows)-1)glyph(x,y,c,color,alpha,scale);}
function overlay(t:number){
 const night=1-pal.day,lightingAt=performance.now()/1000;
 // Pinpoint stars, several with a tiny ASCII diffraction cross.
 for(let i=0;i<185;i++){
 const x=hash(i,4)*cols,y=hash(i,8)*Y(.56),a=(.35+.5*(.5+.5*Math.sin(t*.4+hash(i,12)*60)))*night;
 if(a>.02)skyGlyph(x,y,i%19===0?'+':i%7===0?'*':'.',blend(pal.snow,[210,205,238],.5),a);
 }
 // The full moon reflects sunlight over its entire visible face, with a warm limb and craters.
 const mx=X(.802),my=Y(.14),rad=Y(.047),rx=rad*ch/cw;
 if(night>.04&&settings.moon!=='off'){
   const craters=[[-.32,.18,.25],[.34,-.23,.18],[.12,.48,.16],[-.16,-.42,.12]];
   for(let yy=-Math.ceil(rad*1.5);yy<=Math.ceil(rad*1.5);yy++)for(let xx=-Math.ceil(rx*1.5);xx<=Math.ceil(rx*1.5);xx++){
     const nx=xx/rx,ny=yy/rad,d=nx*nx+ny*ny;
     if(settings.moon==='dark'){if(d<=1)skyGlyph(mx+xx,my+yy,d>.88?'.':':',blend(pal.sky,pal.far,d>.88?.40:.12),night);continue;}
     if(d>1){if(d<2.15&&hash(xx,yy)>.58)skyGlyph(mx+xx,my+yy,'.','#c9d7e4',night*(1-d/2.15)*.22);continue;}
     const z=Math.sqrt(1-d),sunlight=Math.max(.25,z*.84-nx*.18-ny*.22);
     let crater=0;for(const [cx,cy,r]of craters){const distance=Math.hypot(nx-cx,ny-cy)/r;if(distance<1)crater=Math.max(crater,(1-distance)*.30);}
     const light=Math.min(1,.44+sunlight*.56-crater);
     const char=d>.87?'.':crater>.11?':':hash(xx,yy)>.72?'O':'@';
     skyGlyph(mx+xx,my+yy,char,blend([154,177,197],[255,247,218],light),night*(d>.91?.8:1));
     if(sunlight>.60&&crater<.12){const mode=ctx.globalCompositeOperation;ctx.globalCompositeOperation='lighter';skyGlyph(mx+xx,my+yy,char,'#fff1d1',night*.26);ctx.globalCompositeOperation=mode;}
   }
 }
 if(pal.day>.15){const sx=X(.24),sy=Y(.17),radius=Y(.028);for(let y=-radius;y<=radius;y++)for(let x=-radius*1.7;x<=radius*1.7;x++)if((x/(radius*1.7))**2+(y/radius)**2<1)skyGlyph(sx+x,sy+y,hash(x,y)>.5?':':'o','#f2d8ae',pal.day*.7);}
 // A rare auroral curtain: long waves of dim type, never solid shapes.
 const auroraPhase=t%1100,aurora=night*smooth(170,230,auroraPhase)*(1-smooth(350,430,auroraPhase));
 if(aurora>.005){for(let x=Math.round(cols*.04);x<cols*.76;x++){const u=(x/cols-.04)/.72;const yy=Y(.12)+Math.sin(u*7+t*.018)*Y(.025)+Math.sin(u*17-t*.025)*Y(.012);for(let k=0;k<12;k++){if(hash(x,k)<.2)continue;const a=aurora*Math.sin(u*Math.PI)*(1-k/12)*(.12+.20*hash(x,k));skyGlyph(x,yy+k,k>7?':':'|',blend([108,190,164],[148,130,194],u*.8+k/24),a);}}}
 // Clouds drift slowly across the higher sky, keeping the peaks legible.
 for(let c=0;c<5;c++){
 const cx=((hash(c,20)*cols+t*(.13+c*.014))%(cols+90))-45,cy=Y(.10+c*.047);
 for(let i=-35;i<35;i++){const spread=Math.cos(i/35*Math.PI/2);for(let k=0;k<3;k++)if(hash(i+c*91,k)>.38)skyGlyph(cx+i,cy+Math.sin(i*.09+c)*1.1+k,pickCloud(i,k),blend(pal.horizon,pal.snow,.15),spread*.18);}
 }
 // Amber windows breathe independently; small light pools are also type.
 for(const [i,c] of cabins.entries()){
 const warm=(1-pal.day*.72)*houseLighting.level(i,lightingAt); const f=.82+.10*Math.sin(t*1.2+i*7)+.04*Math.sin(t*3.1+i);
 for(const [x,y] of c.windows)glyph(x,y,c.market?'*':'#',blend([183,131,74],[255,228,171],f),warm);
 const amount=settings.christmasLights;
 if(amount>0){for(let k=2;k<c.w;k+=(settings.scene==='overlook'||c.market?5:3)){if(hash(k,i+91)>amount)continue;const tone=hash(k,i+81),color=tone>.86?'#75c9ff':tone>.68?'#ff5478':tone>.50?'#54e2a0':'#ffc34a';festiveLight(c.x+k,c.y-c.h+.5,'o',color,t,1000+i*97+k,(.6+.4*amount)*(1-pal.day*.48),true,settings.scene==='overlook'||!!c.market);}}

 for(let k=0;k<(c.market?6:18);k++){const x=c.x+c.w*.5+(hash(k,i)-.5)*c.w*1.6,y=c.y+1+hash(k,i+9)*3;glyph(x,y,k%3===0?'_':'.','#d6a96a',warm*.25);}
 const wind=Math.sin(t/85)*.65+Math.sin(t/37)*.2;
 if(!c.market)for(let k=0;k<15;k++){
 const age=((t*.6+k/15*12)%12),x=c.chimney+Math.sin(age*.7+i)*.6+age*wind,y=c.y-c.h-c.roof-age*.8;
 skyOrSmoke(x,y,age<4?'~':age<8?':':'.',blend(pal.snow,pal.far,.42),(1-age/12)*.45);
 }
 }
 if(settings.scene==='overlook'){
   // Broken amber reflections beneath shoreline windows and moonlight across dark ice.
   for(const [i,c]of cabins.entries())for(let k=0;k<12;k++){
     const x=c.x+c.w*.5+Math.sin(k*.8+i)*1.5,y=c.y+2+k*1.45;
     if(lakeMetric(x/cols,y/rows)<.96)glyph(x,y,k%3?'_':':','#e7bd81',(1-k/12)*.32*(1-pal.day*.8)*houseLighting.level(i,lightingAt));
   }
   for(let k=0;k<75&&settings.moon==='lit';k++){
     const x=X(.79)+(hash(k,311)-.5)*X(.06),y=Y(.70)+hash(k,312)*Y(.17);
     if(lakeMetric(x/cols,y/rows)<.96)glyph(x,y,k%4?'_':'-','#d6e2e9',night*(.10+hash(k,313)*.20));
   }
 }
 // Decorative lights stay distinct from the everyday glow in cabin windows.
 const festivity=settings.christmasLights;
 if(festivity>0)for(const [i,bulb]of decorations.entries()){
   if(!bulb.fixed && hash(i,100)>festivity)continue;
   const glow=(bulb.fixed?festivity:.6+.4*festivity)*(1-pal.day*.48);
   festiveLight(bulb.x,bulb.y,bulb.c,bulb.color,t,i,glow,!bulb.fixed,settings.scene==='overlook',!!bulb.featured);
 }
 for(const [x,y,h]of lanterns){festiveLight(x,y,'*','#ffdfa6',t,2000+x,1-pal.day*.5,false);for(let k=0;k<12;k++)glyph(x+(hash(k,x)-.5)*7,y+h+hash(k,y)*2,'.','#e4ba79',.3*(1-pal.day*.7));}
 // Snow has three depths; its gusts slowly change direction and strength.
 const gust=Math.sin(t/65)*.8+Math.sin(t/23)*.2,intensity=.65+.35*(.5+.5*Math.sin(t/113));
 const count=Math.round(cols*2.0*settings.snow*intensity);
 for(let i=0;i<count;i++){
 const z=i%3,speed=[.65,1.2,2.3][z],startX=hash(i,41)*cols,startY=hash(i,42)*rows;
 const y=(startY+t*speed)%(rows+6)-3;
 const x=((startX+Math.sin(t/65)*52*speed+Math.sin(t*.15+i)*.6+gust*y*.16)%(cols+4)+cols+4)%(cols+4)-2;
 glyph(x,y,z===2?'*':z===1?'.':"'",rgb(pal.snow),[.22,.42,.72][z]);
 }
 // A meteor every few minutes, with a brief tapered trail.
 const meteor=t%217;if(meteor>180&&meteor<182.7&&night>.3){const p=(meteor-180)/2.7;for(let k=0;k<9;k++)skyGlyph(X(.14+p*.29)-k,Y(.08+p*.17)-k*.32,k===0?'*':'-',rgb(pal.snow),(1-k/9)*Math.sin(p*Math.PI));}
 // A small deer ventures out beside the path, then disappears into the firs.
 const deer=t%310;if(deer>95&&deer<136){const p=(deer-95)/41,x=X(settings.scene==='overlook'?.12+p*.08:.24+p*.13),y=Y(settings.scene==='overlook'?.94:.794);glyph(x,y-1,'Y',rgb(pal.shade),.85);for(const [j,s] of [' /) ', '(oo)', Math.floor(t*2)%2?' /\\ ':' || '].entries())for(let k=0;k<s.length;k++)if(s[k]!==' ')glyph(x+k,y+j,s[k],blend(pal.rock,pal.snow,.3));}
 // A very occasional, quiet seasonal silhouette.
 // Seasonal Santa visits are coordinated by the installation scheduler, shared by connected displays.
 if(reviewSkaterRoute){const key=`${reviewSkaterRoute}:${cols}:${rows}`;if(key!==skaterGuideKey){skaterGuideKey=key;skaterGuidePoints=[];for(const route of reviewSkaterRoute==='mixed'?skaterRoutes:[reviewSkaterRoute])for(let k=0;k<160;k++)skaterGuidePoints.push(fitSkaterToLake(skaterRoutePoint(route,k/160),cols,rows,(x,y)=>lakeMetric(x,y)<.90));}for(const p of skaterGuidePoints)glyph(p.x*cols,p.y*rows,'.','#e6c68b',reviewSkaterRoute==='mixed'?.10:.4);}
 effects.draw(cols,rows,settings.scene,glyph,skyGlyph,(x,y)=>lakeMetric(x,y)<.90,attractionStage);
 ctx.globalAlpha=1;
}
function pickMoon(x:number,y:number){return ['@','O','o',':'][Math.floor(hash(x,y)*4)];}
function pickCloud(x:number,y:number){return ['.','~','-',','][Math.floor(hash(x,y)*4)];}
function skyOrSmoke(x:number,y:number,c:string,color:string,a:number){glyph(x,y,c,color,a);}
function resize(){
 // Fixed 16:9 stage. Browser/device pixels are capped at 4K for predictable TV load.
 const w=innerWidth,h=innerHeight;const ratio=16/9;const cssW=Math.min(w,h*ratio),cssH=cssW/ratio;
 const dpr=Math.min(devicePixelRatio||1,3840/cssW,2160/cssH,2);
 width=Math.round(cssW*dpr);height=Math.round(cssH*dpr);canvas.width=base.width=width;canvas.height=base.height=height;
 lightAtlas.clear();canvas.style.width=`${cssW}px`;canvas.style.height=`${cssH}px`;cols=settings.density;rows=Math.round(cols*9/16*.60);cw=width/cols;ch=height/rows;font=cw/0.60;
 ctx.font=`bold ${font}px "Courier New",monospace`;ctx.textBaseline='middle';ctx.textAlign='center';dirty=true;
}
function tick(now:number){requestAnimationFrame(tick);if(document.hidden){last=now;return;}const dt=Math.min(.1,(now-(last||now))/1000);last=now;if(!paused)sim+=dt*settings.motion;if(effects.advance(paused?0:dt*settings.motion))forceDraw=true;
 const minute=settings.clock==='local'?String(Math.floor(Date.now()/60000)):settings.clock;if(minute!==paletteMinute){paletteMinute=minute;dirty=true;}
 if((paused||settings.motion===0)&&!dirty&&!forceDraw&&!houseLighting.animating(now/1000))return;
 if(now-lastDraw<1000/30&&!dirty&&!forceDraw)return;lastDraw=now-(now-lastDraw)%(1000/30);
 if(dirty)generate();
 ctx.globalAlpha=1;ctx.fillStyle=rgb(pal.sky);ctx.fillRect(0,0,width,height);
 ctx.save();if(settings.shift){ctx.translate(Math.sin(sim/180)*cw*.65,Math.sin(sim/233)*ch*.4);}
 ctx.drawImage(base,0,0);overlay(sim);ctx.restore();forceDraw=false;
 if(settings.brightness<100){ctx.fillStyle=`rgba(0,0,0,${1-settings.brightness/100})`;ctx.fillRect(0,0,width,height);}else if(settings.brightness>100){ctx.fillStyle=`rgba(230,237,255,${(settings.brightness-100)/400})`;ctx.fillRect(0,0,width,height);}
}
function applySettings(next: Settings) {
 const old = settings; settings = normalizeSettings(next); forceDraw = true;
 if(old.houseLights!==settings.houseLights)houseLighting.setTarget(settings.houseLights,performance.now()/1000,cabins.length);
 if(old.motion!==settings.motion&&settings.motion>0)paused=false;
 if(old.density !== settings.density) resize();
 if(old.scene !== settings.scene || old.clock !== settings.clock || old.seed !== settings.seed) dirty = true;
 panel.sync();
}
const preferences = new Preferences(settings, applySettings, state => panel.status(state));
const panel = controls(() => paused?{...settings,motion:0}:settings, patch => { if('motion' in patch){paused=false;forceDraw=true;}preferences.set(patch); }, () => { paused = !paused; forceDraw = true; panel.sync(); }, () => paused);
addEventListener('resize',resize);
resize();requestAnimationFrame(tick);
void preferences.start().then(async () => {
 const review=new URLSearchParams(location.search).get('review');
 if(review==='skaters'){
  applySettings({...settings,scene:'overlook',density:340,motion:1,clock:'21.5'});
  const {skaterReview}=await import('./skater-review');
  skaterReview({play:(age,seed,count)=>{effects.preview('skater',age,0,settings.villagersMinutes,seed,count);forceDraw=true;},seek:age=>{effects.seek('skater',age);forceDraw=true;},pause:value=>{paused=value;forceDraw=true;},age:()=>effects.stats().find(e=>e.kind==='skater')?.age??0,guide:route=>{reviewSkaterRoute=route;forceDraw=true;}});
 }else if(review==='villagers'||review==='yeti'){
  applySettings({...settings,scene:'overlook',density:340,motion:1,clock:'21.5'});
  const {placementReview}=await import('./placement-review');
  placementReview({kind:review,canvas,stage:()=>attractionStage,grid:()=>({cols,rows}),buildersMinutes:()=>settings.villagersMinutes,play:(kind,age,placement)=>{effects.preview(kind,age,placement,settings.villagersMinutes);forceDraw=true;},seek:(kind,age)=>{effects.seek(kind,age);forceDraw=true;},paused:value=>{paused=value;forceDraw=true;},age:kind=>effects.stats().find(e=>e.id===`review-${kind}`)?.age??0,bounds:kind=>kind==='yeti'?{left:-6,right:24,top:-12,bottom:1}:villagersAnimationBounds});
 }else void effects.start(()=>{forceDraw=true;},()=>{void preferences.refresh();});
 void manualControls(()=>settings);if(location.pathname === '/settings' || new URLSearchParams(location.search).has('settings')) panel.open();
});
// Explicit deterministic preview controls for visual QA; never visible in normal operation.
if(new URLSearchParams(location.search).has('preview'))Object.assign(window,{winterPreview:{waterAt:(x:number,y:number)=>settings.scene==='overlook'&&lakeMetric(x,y)<1,setHour:(h:number)=>{settings.clock=String(Math.min(24,Math.max(0,h)));dirty=true;},setTime:(t:number)=>{sim=t;dirty=true;},setEventAge:(kind:string,age:number)=>{effects.seek(kind,age);forceDraw=true;},stats:()=>({cols,rows,width,height,cabins:cabins.length,hour:hour(),sim,lightCache:lightAtlas.size,decorations:decorations.length,events:effects.stats(),houseLighting:houseLighting.snapshot(cabins.length,performance.now()/1000),featuredLights:decorations.filter(b=>b.featured).length,paused,buildings:cabins.map(({x,y,w,h,roof,market})=>({x,y,w,h,roof,market:!!market})),trees:firs.map(f=>({...f})),attractionStage:{gift:attractionStage.gift,villagers:attractionStage.villagers,yeti:attractionStage.yeti,villagerSpots:attractionStage.villagerSpots,yetiSpots:attractionStage.yetiSpots,launches:attractionStage.launches},settings:{...settings}})}});
