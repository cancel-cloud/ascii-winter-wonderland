export const buildersLeaveSeconds=24;
export const snowmanAloneSeconds=(intervalMinutes:number)=>intervalMinutes*60*.8;
export const snowmanCollapseSeconds=5;
export const snowmanVisitSeconds=(intervalMinutes:number)=>buildersLeaveSeconds+snowmanAloneSeconds(intervalMinutes)+snowmanCollapseSeconds;

export function formatSnowmanTime(seconds:number){const minutes=Math.floor(seconds/60),remaining=Math.round(seconds%60);return minutes?`${minutes} min${remaining?` ${remaining} s`:""}`:`${remaining} s`;}
