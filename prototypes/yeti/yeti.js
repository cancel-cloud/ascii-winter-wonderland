/* Standalone study: all visible scene and character marks are text glyphs. */
const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d');
const COLS=120,ROWS=54,cw=canvas.width/COLS,ch=canvas.height/ROWS;
ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${cw/0.6}px monospace`;
let started=null,guide=true;
const status=document.querySelector('#status');
const glyph=(x,y,ch,color,alpha=1)=>{ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillText(ch,(x+.5)*cw,(y+.5)*chh);};
const chh=ch;
function text(x,y,s,color){for(let i=0;i<s.length;i++)if(s[i]!==' ')glyph(x+i,y,s[i],color)}
function hash(x,y){let v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)}
function bg(){ctx.globalAlpha=1;ctx.fillStyle='#101d3c';ctx.fillRect(0,0,canvas.width,canvas.height);
 for(let y=1;y<ROWS-2;y++)for(let x=1;x<COLS-1;x++){const h=hash(x,y);if(y<27&&h>.985)glyph(x,y,h>.997?'*':'.','#afc7f0',.45);}
 if(guide){for(let x=0;x<COLS;x++){const ridge=Math.floor(24-Math.max(0,1-Math.abs(x-53)/37)*12+Math.sin(x*.17)*1.5);for(let y=ridge;y<34;y++){const h=hash(x,y);if(h>.42)glyph(x,y,h>.82?'/':h>.65?'\\':'.','#687da2',.31);}const snow=Math.floor(34+Math.sin(x*.035)*2);for(let y=snow;y<ROWS;y++)if(hash(x+2,y)>.48)glyph(x,y,hash(y,x)>.65?'_':'.','#92a9c8',.22);}}
}
const treeX=46,treeY=41,treeHeight=25;
function treeHalf(y){const r=y-(treeY-treeHeight);if(r<0||r>=treeHeight-2)return -1;return Math.floor(r*.38*(1-.14*((r%5)/5)));}
function tree(){for(let y=treeY-treeHeight;y<treeY-1;y++){const half=treeHalf(y);for(let x=treeX-half;x<=treeX+half;x++){let edge=x===treeX-half||x===treeX+half;let c=y===treeY-treeHeight?'^':edge?(x<treeX?'/':'\\'):hash(x,y)>.72?';':'.';glyph(x,y,c,edge?'#829eb4':'#315a65',edge?.95:.85);if((y-(treeY-treeHeight))%5===3&&x!==treeX&&hash(x,y)>.25)glyph(x,y,'_','#b3cada',.85);}}text(treeX-1,treeY-1,'|||','#746b69');text(treeX-1,treeY,'|||','#746b69');}
const frames=[
 ['     .---.     ','   .:/^^^\\:.   ','  /:: O O ::\\  ',' /::  ___  ::\\ ','|::: \\_/ :::|','|:::::::::::::|','|::/::::::\\::|','|:/::::::::\\:|',' \\::::::::::/ ','  |:::||:::|  ','  |:::||:::|  ','  /___/\\___\\ '],
 ['     .---.     ','   .:/^^^\\:.   ','  /:: O O ::\\  ',' /::  ___  ::\\ ','|::: \\_/ :::|','|:::::::::::::|','|::/::::::\\::|','|:/::::::::\\:|',' \\::::::::::/ ','  |:::||:::|  ','   \\::| |::/   ','   /___|  \\__\\ ']
];
function yeti(x,y,t,wave){const f=frames[Math.floor(t*4)%2];for(let j=0;j<f.length;j++)for(let i=0;i<f[j].length;i++){const c=f[j][i];if(c===' ')continue;const gx=Math.round(x+i),gy=Math.round(y+j),half=treeHalf(gy);if(half>=0&&gx>=treeX-half&&gx<=treeX+half)continue;const col=c==='O'?'#ffcf91':(c===':'?'#aec9dc':c==='.'?'#dae9f3':'#eef7fa');glyph(gx,gy,c,col,c===':'?.83:1);}
 if(wave){const raised=Math.sin(t*5)>0;const arm=raised?['    o ','   /  ','  /   ']:['  \\  ','   \\_','    o '];for(let j=0;j<arm.length;j++)text(Math.round(x+12),Math.round(y+3+j),arm[j],j===2?'#e7f3fa':'#d0e5f1');}}
function animate(now){bg();let phase='Waiting for a sighting';if(started!==null){const t=Math.max(0,(now-started)/1000);if(t>16){started=null;phase='The yeti has returned to the woods';}else{let x;if(t<2.5){x=40+t*1.6;phase='Peeking out';}else if(t<7){x=44+(t-2.5)*2.1;phase='Stepping into view';}else if(t<10){x=53.45;phase='A little wave';}else{x=53.45-(t-10)*2.25;phase='Heading back';}const y=29+Math.sin(t*7)*((t>2.5&&t<7||t>10)? .26: .06);yeti(x,y,t,t>7&&t<10);}}
 tree();status.textContent=phase;requestAnimationFrame(animate)}
document.querySelector('#play').addEventListener('click',()=>started=performance.now());document.querySelector('#reset').addEventListener('click',()=>{started=null;status.textContent='Hidden'});document.querySelector('#guide').addEventListener('change',e=>guide=e.target.checked);requestAnimationFrame(animate);
