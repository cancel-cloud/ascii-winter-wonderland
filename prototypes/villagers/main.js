import {drawVillagers} from './villagers-animation.js';
const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d');
const play=document.querySelector('#play'),reset=document.querySelector('#reset'),guide=document.querySelector('#guide'),caption=document.querySelector('#caption'),clock=document.querySelector('#time');
const COLS=160,ROWS=54,DURATION=24; let time=0,running=false,last=0;
function size(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d)}
function glyph(x,y,c,color='#d9e8f7',alpha=1,scale=1){ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.font=`bold ${canvas.width/COLS/.60*scale}px "Courier New",monospace`;ctx.fillText(c,(x+.5)*canvas.width/COLS,(y+.5)*canvas.height/ROWS)}
function text(x,y,s,color,alpha=1){for(let i=0;i<s.length;i++)if(s[i]!==' ')glyph(x+i,y,s[i],color,alpha)}
function background(){ctx.globalAlpha=1;ctx.fillStyle='#111b34';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${canvas.width/COLS/.60}px "Courier New",monospace`;
 for(let i=0;i<130;i++){const x=(i*67+11)%COLS,y=(i*17+3)%30;glyph(x,y,i%9?'.':'+','#a5c4e6',.18+(i%5)*.045)}
 if(guide.checked){for(let x=0;x<COLS;x++){const peak=25-Math.abs(x-42)*.19,peak2=20-Math.abs(x-117)*.15,y=Math.round(Math.min(peak,peak2));if(y>3&&y<37){glyph(x,y,x<42||x>117?'/':'\\','#6582a9',.35);if(x%2===0)glyph(x,y+1,':','#597396',.18)}}for(const x of [19,28,110,121,133]){text(x,36,'  /\\  ','#a4b9d1',.5);text(x,37,' /__\\ ','#9cb4ce',.5);text(x,38,' |..| ','#e7bc7c',.6)}}
 for(let x=2;x<COLS-2;x++){if(x%3!==0)glyph(x,45+Math.round(Math.sin(x*.045)*.55),x%7?'_':'.','#c6d9e9',.42);if(x%9===0)glyph(x,48+(x%3),'.','#96aeca',.27)}
}
function draw(){background();
 drawVillagers(time,(x,y,c,color,alpha=1)=>glyph(42+x*2,44+y*2,c,color,alpha,2));
 caption.textContent=time===0?'Ready when you are':time<3?'A walk through the snow':time<12?'Rolling the first snowball':time<16?'A friend brings the head':time<18?'Finishing the snowman':'A new friend for the village';clock.textContent=`${time.toFixed(1).padStart(4,'0')} / 24 sec`;ctx.globalAlpha=1;
}
function frame(now){if(running){time=Math.min(DURATION,time+(last?(now-last)/1000:0));if(time>=DURATION){running=false;play.textContent='Play again'}}last=now;draw();requestAnimationFrame(frame)}
play.addEventListener('click',()=>{if(running){running=false;play.textContent='Resume'}else{if(time>=DURATION)time=0;running=true;last=0;play.textContent='Pause'}});reset.addEventListener('click',()=>{running=false;time=0;play.textContent='Play animation';draw()});guide.addEventListener('change',draw);new ResizeObserver(size).observe(canvas);size();requestAnimationFrame(frame);
