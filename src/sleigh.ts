export type SkyInk=(x:number,y:number,c:string,color:string,alpha?:number,scale?:number)=>void;
export const sleighWidth=50;
/** Left-facing antlered reindeer lead the sleigh right-to-left. */
export function drawSleigh(cols:number,rows:number,progress:number,time:number,ink:SkyInk,alpha=.95){
 const x=cols+2-progress*(cols+sleighWidth+4),y=Math.max(1,rows*.093-8.5)+Math.sin(time*.6)*.35;
 const write=(ox:number,oy:number,line:string,color:string)=>{for(let k=0;k<line.length;k++)if(line[k]!==' ')ink(x+ox+k,y+oy,line[k],color,alpha);};
 for(let deer=0;deer<2;deer++){
  const dx=deer*14,stretch=Math.floor(time*2.5+deer)%2;
  const art=[' \\|/','  Y',' <o)___','  /    \\_',' /|    |\\',stretch?' / >  / >':'  /\\   /\\'];
  art.forEach((s,j)=>write(dx,j,s,j<2?'#f4dfb6':'#dcb88b'));
  if(deer===0)write(dx+1,2,'<','#ff938c');
 }
 write(9,3,'-----','#b7a98f');write(23,3,'---------','#b7a98f');
 const santa=['       _*','      /__\\','      (o )','   ___/V |__',' _/   [____] )',' \\__________/','   `------\''];
 santa.forEach((s,j)=>write(32,j,s,j===0||j===6?'#f4e4c4':j===2?'#f3d9ae':j===1||j===3?'#ff8b89':'#d8b27d'));
}
