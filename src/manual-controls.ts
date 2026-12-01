import type { Settings } from './settings';
import { callLocalTool, tokenControls } from './local-tools';
export async function manualControls(get:()=>Settings){
 let mcp=false;try{const response=await fetch('/api/control-info',{signal:AbortSignal.timeout(4000)});mcp=response.ok&&(await response.json()).enabled;}catch{}
 const section=document.querySelector<HTMLDetailsElement>('#event-controls')!,dialog=document.querySelector<HTMLDialogElement>('#settings')!,status=document.querySelector<HTMLElement>('#event-status')!,banner=document.querySelector<HTMLInputElement>('#sky-message')!;
 section.hidden=false;
 const names:Record<string,string>={skate:'Skater on the lake',santa:'Santa flyby',santa2:'Two Santa flybys',portrait:'Flying portrait',banner:'Sky banner',clear:'Temporary effects cleared',moon:'Moon updated',houses:'House lights toggled',train:'Alpine train departing',gift:'Santa is delivering a gift',villagers:'Snowman builders arriving',yeti:'Yeti sighting',fireworks:'Fireworks celebration',grand:'Grand fireworks celebration'};
 let busy=false;
 async function trigger(action:string){
  if(busy)return;busy=true;status.textContent='Sending…';
  try{
   const settings=get();
   const live=mcp&&(action==='moon'||action==='houses')?(await callLocalTool('get_winter_state')).settings:null;
   const calls:Record<string,[string,Record<string,unknown>]>={skate:['skate_on_lake',{durationSeconds:90,count:settings.skaterCount}],santa:['santa_flyby',{passes:1}],santa2:['santa_flyby',{passes:2}],portrait:['fly_ascii_portrait',{durationSeconds:25}],banner:['sky_banner',{text:banner.value,durationSeconds:25}],clear:['clear_winter_events',{}],moon:['set_winter_settings',{moon:(live?.moon??settings.moon)==='lit'?'dark':(live?.moon??settings.moon)==='dark'?'off':'lit'}],houses:['set_winter_settings',{houseLightsPercent:(live?.houseLightsPercent??settings.houseLights*100)>0?0:100}]};
   if((['train','gift','villagers','yeti','fireworks','grand'].includes(action)||!mcp&&action==='clear')){const response=await fetch('/api/attractions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({attraction:action==='grand'?'fireworks':action,grand:action==='grand',...((action==='fireworks'||action==='grand')&&document.querySelector<HTMLSelectElement>('#firework-variant')!.value!==''?{variant:Number(document.querySelector<HTMLSelectElement>('#firework-variant')!.value)}:{})})});if(!response.ok)throw Error('Could not start attraction.');}
   else if(!mcp&&(action==='houses'||action==='moon')){const doc=await (await fetch('/api/settings')).json(),patch=action==='houses'?{houseLights:doc.settings.houseLights>0?0:1}:{moon:doc.settings.moon==='lit'?'dark':doc.settings.moon==='dark'?'off':'lit'};const response=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json','If-Match':`"${doc.revision}"`},body:JSON.stringify(patch)});if(!response.ok)throw Error('Settings changed; try again.');}
   else await callLocalTool(...calls[action]);status.textContent=names[action]+(action==='skate'?` · ${get().skaterCount} skaters · 90 seconds`:'');
  }catch(error){status.textContent=(error as Error).message;if(!dialog.open){dialog.showModal();document.body.classList.add('controls');section.open=true;section.scrollIntoView({block:'nearest'});}}
  finally{busy=false;}
 }
 for(const button of section.querySelectorAll<HTMLButtonElement>('[data-winter-action]'))button.onclick=()=>void trigger(button.dataset.winterAction!);
 if(!mcp){document.querySelector<HTMLElement>('#mcp-menu')!.hidden=true;for(const button of section.querySelectorAll<HTMLButtonElement>('[data-winter-action]'))if(['skate','santa','santa2','portrait','banner'].includes(button.dataset.winterAction!))button.hidden=true;}
 const hideToken=tokenControls(document.querySelector<HTMLElement>('#menu-token')!);dialog.addEventListener('close',hideToken);
 addEventListener('keydown',event=>{
  const target=event.target as HTMLElement;
  if(dialog.open||event.repeat||event.ctrlKey||event.metaKey||event.altKey||target.isContentEditable||target.closest('input,textarea,select'))return;
  const keys:Record<string,string>={k:'skate',j:event.shiftKey?'santa2':'santa',p:'portrait',b:'banner',x:'clear',m:'moon'};
  const action=keys[event.key.toLowerCase()];if(action){event.preventDefault();void trigger(action);}
 });
}
