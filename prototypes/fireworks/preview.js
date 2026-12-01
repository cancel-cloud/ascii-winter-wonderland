import {drawNewYearBanner} from './newyear-banner.js';
import {drawFireworks,FIREWORKS_DURATION,GRAND_FIREWORKS_DURATION,fireworkVariants} from './fireworks-animation.js';
const canvas = document.querySelector('#scene');
const ctx = canvas.getContext('2d');
const status = document.querySelector('#status');
const guide = document.querySelector('#guide');
const COLS = 180, ROWS = 61;
let current=null,last={grand:false}, clockText='';
const seek=document.querySelector('#seek'), elapsed=document.querySelector('#elapsed');
const points=[{x:.29,y:.68},{x:.40,y:.58},{x:.53,y:.55},{x:.66,y:.58},{x:.76,y:.63}];
function seeded(n){const x=Math.sin(n*127.1+34.8)*43758.5453;return x-Math.floor(x)}
function draw(x,y,char,color,alpha=1,scale=1){if(alpha<=0||x<0||x>=COLS||y<0||y>=ROWS)return;ctx.globalAlpha=Math.max(0,Math.min(1,alpha));ctx.fillStyle=color;ctx.font=`${scale>1?'bold ':''}${canvas.height/ROWS*.99*scale}px "Courier New",monospace`;ctx.fillText(char,(x+.5)*canvas.width/COLS,(y+.5)*canvas.height/ROWS)}
function write(x,y,s,color,alpha=1){for(let i=0;i<s.length;i++)if(s[i]!==' ')draw(x+i,y,s[i],color,alpha)}
function terrain(){
 for(let x=0;x<COLS;x++){
   const far=29.5-6*Math.exp(-(((x-43)/24)**2))-8*Math.exp(-(((x-133)/26)**2))-3*Math.exp(-(((x-86)/18)**2));
   for(let y=Math.ceil(far);y<39;y++)if(seeded(x*101+y*31)>.66)draw(x,y,['/','\\','^','`'][Math.floor(seeded(x*41+y*19)*4)],'#7e9abe',.17+seeded(x+y)*.12);
   if(seeded(x*48)>.3)draw(x,far,'^','#b7c9dc',.36);
 }
 const houses=[[45,39],[53,37],[61,36],[72,34],[81,34],[90,33],[101,34],[111,35],[121,36],[132,39]];
 for(const [x,y] of houses){write(x,y-2,'  /\\  ','#b5c8da',.76);write(x,y-1,' /__\\ ','#99b3ce',.65);write(x,y,' |##| ','#e5bf7c',.85);write(x,y+1,'_|__|_','#7893b3',.48)}
 write(63,38,'   /\\   ','#d9e3ed',.85);write(63,39,'  /__\\  ','#a2bbd1',.7);write(63,40,'  |##|   ','#ffe0a6',.8);
 for(let x=0;x<COLS;x++){const y=46+Math.sin(x*.038)*3; if(seeded(x*12)>.17)draw(x,y,'_','#97b4ca',.35); if(x>92&&x<155&&seeded(x*76)>.6)draw(x,y+4+seeded(x)*4,'_','#9eb9d1',.22)}
}
function background(t){ctx.globalAlpha=1;ctx.fillStyle='#111c38';ctx.fillRect(0,0,canvas.width,canvas.height);
 for(let i=0;i<165;i++){const x=seeded(i*2.7)*COLS,y=seeded(i*9.3)*29;draw(x,y,i%17?' .'.trim():'+',i%7?'#d8e5f4':'#e5d4bd',.25+.4*(.5+.5*Math.sin(t*.8+i)));}
 if(guide.checked)terrain();
}
function formatTime(seconds){const n=Math.max(0,Math.floor(seconds));return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
function startShow(grand,variant){const duration=grand?GRAND_FIREWORKS_DURATION:FIREWORKS_DURATION;current={grand,variant,duration,start:performance.now()/1000,offset:0};last={grand,variant};seek.max=String(duration);seek.value='0';seek.disabled=false;elapsed.textContent=`00:00 / ${formatTime(duration)}`;status.textContent=grand?'New Year grand celebration in progress':variant===undefined?'Nightly celebration in progress':`${fireworkVariants[variant]} in progress`;document.querySelector('#skip5').disabled=!grand;document.querySelector('#skipEnd').disabled=!grand;clockText='';}
function seekTo(seconds){if(!current)return;current.offset=Math.max(0,Math.min(current.duration,seconds));current.start=performance.now()/1000;clockText='';}
function renderShow(now){if(!current)return;const age=Math.min(current.duration,current.offset+now-current.start),grand=current.grand;
 const sky=(x,y,ch,color,alpha=1,scale=1)=>{const far=29.5-6*Math.exp(-(((x-43)/24)**2))-8*Math.exp(-(((x-133)/26)**2))-3*Math.exp(-(((x-86)/18)**2));if(!guide.checked||y<far-1)draw(x,y,ch,color,alpha,scale)};
 drawFireworks(COLS,ROWS,age,grand,draw,sky,points,current.variant);
 if(grand&&age<current.duration)drawNewYearBanner(COLS,ROWS,age,draw,current.duration);
 const label=`${formatTime(age)} / ${formatTime(current.duration)}`;
 if(label!==clockText){clockText=label;elapsed.textContent=label;seek.value=String(age);status.textContent=age>=current.duration?'Show finished':grand?'New Year grand celebration in progress':current.variant===undefined?'Nightly celebration in progress':`${fireworkVariants[current.variant]} in progress`;}
}
function frame(ms){const width=Math.max(2,Math.round(canvas.clientWidth*devicePixelRatio)),height=Math.max(2,Math.round(canvas.clientHeight*devicePixelRatio));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;ctx.textAlign='center';ctx.textBaseline='middle'}const t=ms/1000;background(t);renderShow(t);ctx.globalAlpha=1;requestAnimationFrame(frame)}
document.querySelectorAll('[data-show]').forEach(button=>button.addEventListener('click',()=>startShow(false,Number(button.dataset.show))));
document.querySelector('#celebrate').addEventListener('click',()=>startShow(false));
document.querySelector('#grand').addEventListener('click',()=>startShow(true));
document.querySelector('#replay').addEventListener('click',()=>startShow(last.grand,last.variant));
document.querySelector('#clear').addEventListener('click',()=>{current=null;seek.disabled=true;seek.value='0';elapsed.textContent='00:00 / 00:00';document.querySelector('#skip5').disabled=true;document.querySelector('#skipEnd').disabled=true;status.textContent='Sky cleared';});
seek.addEventListener('input',()=>seekTo(Number(seek.value)));
document.querySelector('#skip5').addEventListener('click',()=>seekTo(300));
document.querySelector('#skipEnd').addEventListener('click',()=>seekTo(880));
requestAnimationFrame(frame);
// Optional review link: start the grand show at a chosen point without waiting fifteen minutes.
const previewParams=new URLSearchParams(location.search);
if(previewParams.has('grand')){startShow(true);const at=Number(previewParams.get('at')??0);if(Number.isFinite(at))seekTo(at);}
