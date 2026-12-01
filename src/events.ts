import type { WinterEvent } from './event-types';
type Ink=(x:number,y:number,c:string,color:string,alpha?:number)=>void;
export class WinterEffects {
 private effects=new Map<string,{event:WinterEvent;age:number}>();
 private offset=0;
 enabled=false;
 async start(changed:()=>void,settingsChanged:()=>void){
  let revision=-1;
  try{const response=await fetch('/api/control-info',{signal:AbortSignal.timeout(4000)});if(!response.ok)return;this.enabled=(await response.json()).enabled===true;}catch{return;}
  if(!this.enabled)return;
  const poll=async()=>{if(document.hidden)return;try{const response=await fetch('/api/events',{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!response.ok)return;const data:{serverNow:number;settingsRevision:number;events:WinterEvent[]}=await response.json();this.offset=data.serverNow-Date.now();if(data.settingsRevision!==revision){revision=data.settingsRevision;settingsChanged();}const previous=[...this.effects.keys()].join();const live=new Set(data.events.map(e=>e.id));for(const id of this.effects.keys())if(!live.has(id))this.effects.delete(id);for(const event of data.events)if(!this.effects.has(event.id))this.effects.set(event.id,{event,age:Math.max(0,(data.serverNow-event.startsAt)/1000)});if(previous!==[...this.effects.keys()].join())changed();}catch{/* Keep current effects until their bounded expiry; retry on next poll. */}};
  await poll();setInterval(()=>void poll(),800);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void poll()});
  void import('./connection').then(m=>m.showConnectionHint());
 }
 advance(dt:number){let expired=false;for(const [id,e]of this.effects){if(e.event.expiresAt<=Date.now()+this.offset){this.effects.delete(id);expired=true;}else if(e.event.startsAt<=Date.now()+this.offset)e.age+=dt;}return expired;}
 stats(){return [...this.effects.values()].map(({event,age})=>({id:event.id,kind:event.kind,age,expiresAt:event.expiresAt}));}
 draw(cols:number,rows:number,scene:string,ink:Ink,sky:Ink,water:(x:number,y:number)=>boolean){
  for(const {event:e,age}of this.effects.values()){
   if(e.startsAt>Date.now()+this.offset||e.expiresAt<=Date.now()+this.offset)continue;
   if(e.kind==='santa'){
    const p=(age%17)/14;if(p>1||age>=17*(e.passes??1))continue;
    const art=[' \\Y/      \\Y/           _^_','  o__      o__          (o )',' /|  \\----/|  \\--------[___]',' / >      / >           \\___'];
    const x=-32+p*(cols+34),y=rows*.08+Math.sin(age*.5)*.8;
    art.forEach((s,j)=>{for(let k=0;k<s.length;k++)if(s[k]!==' ')sky(x+k,y+j,s[k],k>20?'#ff8b89':'#f6dfb4',.95)});
   }else if(e.kind==='skater'&&scene==='overlook'){
    for(let i=0;i<(e.count??1);i++){
     const phase=age*.22+i*1.9,x=cols*(.64+Math.sin(phase)*.125),y=rows*(.77+Math.cos(phase*.83+i)*.043),beat=Math.floor(age*2+i)%2;
     const art=beat?['  o  ','_/|\\ ',' / > ','_/  -']:['  o  ',' /|_/',' < \\ ','-  \\_'];
     for(let j=0;j<art.length;j++)for(let k=0;k<art[j].length;k++)if(art[j][k]!==' '&&water((x+k-2)/cols,(y+j)/rows))ink(x+k-2,y+j,art[j][k],j===1?(i%2?'#7bd9ec':'#ff9199'):'#e2effa',.95);
     for(let k=0;k<7;k++){const tx=x-3-k*Math.cos(phase),ty=y+4+k*.12;if(water(tx/cols,ty/rows))ink(tx,ty,k%2?'_':'.','#99c3df',.20*(1-k/7));}
    }
   }else if(e.kind==='portrait'&&e.portrait){
    const p=Math.min(1,age/e.durationSeconds),w=Math.max(...e.portrait.lines.map(s=>s.length)),x=-w+(cols+w)*p,y=rows*.02+Math.sin(age*.18)*.7;
    e.portrait.lines.forEach((line,j)=>{for(let k=0;k<line.length;k++)if(line[k]!==' ')sky(x+k,y+j,line[k],e.portrait!.colors[j][k],.95)});
   }else if(e.kind==='banner'){
    const text=`<<< ${e.text} >>>`,x=-text.length+(cols+text.length)*Math.min(1,age/e.durationSeconds),y=rows*.12+Math.sin(age*.3);
    for(let k=0;k<text.length;k++){sky(x+k,y,text[k],k%3?'#ffe08a':'#84e2cf',.95);if(k%2===0)sky(x+k,y+1,'~','#8cb7d8',.5);}
   }
  }
 }
}
