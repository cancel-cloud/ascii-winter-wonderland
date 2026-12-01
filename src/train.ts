import type { SkyInk } from './sleigh';
export const railY=(x:number,rows:number,cols:number,scene:string)=>rows*(scene==='overlook'?.406:.465)+Math.sin(x/cols*5.2)*rows*.009;
export const railStart=.24,railEnd=.78;
/** Distant illuminated carriages follow the mountain shelf, clipped by tunnel mouths. */
export function drawTrain(cols:number,rows:number,scene:string,age:number,ink:SkyInk){
 const progress=age/48,unit=Math.max(.65,cols/440),front=cols*(railStart-.12+progress*(railEnd-railStart+.45));
 const write=(x:number,dy:number,line:string,color:string,a=1)=>{for(let k=0;k<line.length;k++){const gx=x+k*unit;if(gx>cols*railStart+1&&gx<cols*railEnd-1&&line[k]!==' ')ink(gx,railY(gx,rows,cols,scene)+dy*unit,line[k],color,a,unit);}};
 for(let c=4;c>=0;c--){const x=front-c*10*unit;write(x,-2,c===0?'___/==>':'________','#b6c8dd',.88);write(x,-1,c===0?'[#][#]>':'|# # # |','#ffe4aa',.95);write(x,0,'o------o','#819ab6',.8);}
 for(let k=0;k<12;k++){const x=front+2*unit-k*.8*unit;if(x>cols*railStart&&x<cols*railEnd)ink(x,railY(x,rows,cols,scene)-3*unit-Math.sin(k*.2)*unit-k*.16,'~','#bbc9d7',.25*(1-k/12),unit);}
}
