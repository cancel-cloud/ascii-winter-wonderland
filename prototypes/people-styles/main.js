const canvases=[document.querySelector('#close'),document.querySelector('#landscape')],play=document.querySelector('#play'),selector=document.querySelector('#style');let running=true,seconds=0,last=0;
const cols=340,rows=115,colors=[['#edb481','#a3c6d6','#d88679'],['#b9dbe5','#bd97bb','#f4c27d'],['#efcc91','#a5d6c9','#f29796']];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function ink(ctx,cw,ch,x,y,c,color,alpha=1,scale=1){ctx.fillStyle=color;ctx.globalAlpha=clamp(alpha,0,1);ctx.font=`bold ${cw/.60*scale}px "Courier New",monospace`;ctx.fillText(c,(x+.5)*cw,(y+.5)*ch)}
function text(ctx,cw,ch,x,y,s,color,a=1,scale=1){for(let i=0;i<s.length;i++)if(s[i]!==' ')ink(ctx,cw,ch,x+i,y,s[i],color,a,scale)}
function person(ctx,cw,ch,cx,ground,type,t,unit=1){
 // The complete cycle is glide, push, glide, push, gentle turn, coast.
 const cycle=t%9,phase=cycle/9,stroke=Math.sin(t*3.1+type*.5),push=Math.max(0,Math.sin(t*3.1+type*.5)),turn=phase>.66&&phase<.83,lean=(turn?-.5:push*.65),x=cx+lean*unit,hat=colors[type][0],coat=colors[type][1],accent=colors[type][2];
 const g=(dx,dy,c,col,alpha=1)=>ink(ctx,cw,ch,x+dx*unit,ground+dy*unit,c,col,alpha,unit);
 const row=(dx,dy,s,col)=>{for(let i=0;i<s.length;i++)if(s[i]!==' ')g(dx+i,dy,s[i],col)};
 if(type===0){
  row(-1,-5,' _ ',hat);row(-1,-4,'( )',hat);row(-1,-3,'===',accent);row(-1,-2,'###',coat);
  g(-2,-3,stroke>.1?'\\':'/',coat);g(2,-2,stroke<-.1?'/':'\\',coat);
  g(-1,-1,push>.45?'/':'|','#d8e6e9');g(push>.4?1:0,-1,push>.4?'/':'|','#d8e6e9');g(-1,0,'_', '#eef8fb');g(1,0,'_', '#eef8fb');
  g(stroke>0?3:2,-3,stroke>0?'~':'-',accent,.85);
 }else if(type===1){
  row(-1,-5,'._.',hat);row(-1,-4,'(_)',hat);row(-1,-3,':::',coat);row(-1,-2,'###',coat);
  g(-2,-3,stroke>.1?'\\':'/',accent);g(2,-3,stroke<-.1?'/':'\\',accent);g(2,-2,stroke>.2?'~':'.',accent);
  g(-1,-1,push>.45?'/':'|','#cce3ea');g(1,-1,push>.45?'\\':'|','#cce3ea');g(-1,0,'_', '#eef8fb');g(push>.45?1:0,0,'_', '#eef8fb');
 }else{
  g(0,-5,'o',hat);g(0,-4,'|',hat);g(0,-3,'#',coat);g(0,-2,'#',coat);
  g(-1,-3,stroke>.1?'\\':'/',coat);g(1,-3,stroke<-.1?'/':'-',coat);g(stroke>0?2:1,-4,'~',accent);
  g(-1,-1,push>.45?'/':'|','#cce3ea');g(push>.45?1:0,-1,push>.45?'/':'|','#cce3ea');g(-1,0,'_', '#eef8fb');g(push>.45?1:0,0,'_', '#eef8fb');
 }
}
function prep(canvas){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.round(r.width*d),h=Math.round(r.height*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}const ctx=canvas.getContext('2d');ctx.globalAlpha=1;ctx.fillStyle='#101d35';ctx.fillRect(0,0,w,h);ctx.textAlign='center';ctx.textBaseline='middle';return ctx}
function close(){const c=canvases[0],ctx=prep(c),cw=c.width/96,ch=c.height/22,selected=selector.value;
 for(let x=0;x<96;x+=2)ink(ctx,cw,ch,x,19,x%6?'_':'.','#8baac1',.3);
 for(let i=0;i<3;i++){const x=16+i*32,active=selected==='all'||+selected===i,t=seconds+i*.2;person(ctx,cw,ch,x+Math.sin(t*.38)*2,18,i,t,2.1);if(!active){ctx.globalAlpha=.6;ctx.fillStyle='#101d35';ctx.fillRect(i*c.width/3,0,c.width/3,c.height)}}ctx.globalAlpha=1;
}
function background(ctx,cw,ch){for(let i=0;i<185;i++){const x=(i*127+13)%cols,y=(i*37+7)%45;ink(ctx,cw,ch,x,y,i%17?'.':'+','#b8d2e7',.3)}
 for(let x=0;x<cols;x++){const top=45-Math.max(0,1-Math.abs(x-72)/85)*24-Math.max(0,1-Math.abs(x-245)/100)*18;for(let y=Math.ceil(top);y<62;y+=2)if((x*13+y*7)%7<3)ink(ctx,cw,ch,x,y,(x+y)%3?'/':'\\','#7f9abb',.22);}
 for(let i=0;i<15;i++){const x=90+i*11,y=66-Math.sin(i*.22)*4;for(const [j,line] of ['  /\\  ',' /__\\ ',' |##| ','_|__|_'].entries())text(ctx,cw,ch,x,y+j,line,j===2?'#e7c181':'#9cb4c8',.7)}
 for(let x=30;x<310;x++)for(let y=72;y<109;y++){const q=((x-cols*.64)/(cols*.235))**2+((y-rows*.765)/(rows*.142))**2;if(q<1&&((x*17+y*23)%11<4))ink(ctx,cw,ch,x,y,(x+y)%3?'_':'.','#8ab0c9',.25);if(Math.abs(q-1)<.045&&x%2===0)ink(ctx,cw,ch,x,y,'_','#b9d0dc',.6)}
}
function landscape(){const c=canvases[1],ctx=prep(c),cw=c.width/cols,ch=c.height/rows; background(ctx,cw,ch);const selected=selector.value;for(let i=0;i<3;i++){if(selected!=='all'&&+selected!==i)continue;const phase=seconds*.20+i*1.7,x=cols*(.64+.115*Math.sin(phase)),y=rows*(.77+.025*Math.cos(phase));person(ctx,cw,ch,x,y,i,seconds+i*.2,1);text(ctx,cw,ch,x-1,y+3,String.fromCharCode(65+i),'#e9c591',.9)}ctx.globalAlpha=1}
function frame(now){if(running)seconds+=last?Math.min(.1,(now-last)/1000):0;last=now;close();landscape();requestAnimationFrame(frame)}
play.onclick=()=>{running=!running;play.textContent=running?'Pause':'Resume'};document.querySelector('#restart').onclick=()=>{seconds=0;running=true;play.textContent='Pause'};selector.onchange=()=>{};requestAnimationFrame(frame);
