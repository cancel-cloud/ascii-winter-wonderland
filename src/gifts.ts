import { drawSleigh, type SkyInk } from './sleigh';
export const giftFlight=14,giftLanding=23,giftLifetime=900;
/** Every element, including the ribbon and sparkle halo, is individually colored type. */
export function drawGift(cols:number,rows:number,scene:string,age:number,ink:SkyInk,sky:SkyInk,showSleigh=true,landing?:{x:number;y:number;scale:number}){
 const scale=landing?.scale??Math.max(.65,cols/440),x=landing?.x??cols*(scene==='overlook'?.365:scene==='christmas'?.56:.35),ground=landing?.y??rows*.87;
 if(age<giftFlight&&showSleigh)drawSleigh(cols,rows,age/giftFlight,age,sky);
 const dropAge=giftFlight*(cols+42-x)/(cols+54);
 if(age<dropAge||age>giftLanding+giftLifetime)return;
 const fall=Math.min(1,(age-dropAge)/(giftLanding-dropAge)),startY=rows*.10,y=startY+(ground-startY)*fall*fall;
 const line=(dy:number,text:string,color:string)=>{for(let i=0;i<text.length;i++)if(text[i]!==' ')ink(x+(i-3)*scale,y+dy*scale,text[i],color,1,scale);};
 line(-3,' _/\\_ ','#ffdf89');line(-2,'[==|==]','#ff8b9b');line(-1,'[  |  ]','#f35b7f');line(0,'[__|__]','#ffe3a2');
 if(fall===1){const sparkle=(age-giftLanding)%7.5;if(sparkle<1.6)for(let k=0;k<7;k++){const phase=k*2.399,r=(2+sparkle*1.7)*scale;ink(x+Math.cos(phase)*r*1.5,y-2*scale+Math.sin(phase)*r,k%2?'+':'*',k%2?'#ffe9a7':'#9ae6e0',Math.sin(sparkle/1.6*Math.PI)*.8,scale);}}
}
