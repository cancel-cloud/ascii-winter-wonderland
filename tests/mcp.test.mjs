import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { once } from 'node:events';
import { request } from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const token = 'local-test-token-at-least-thirty-two-characters';
async function start(dir, enabled = true) {
 const p=spawn(process.execPath,['dist-server/server.js'],{env:{...process.env,PORT:'0',DATA_DIR:dir,WINTER_MCP_ENABLED:String(enabled),WINTER_MCP_TOKEN:token},stdio:['ignore','pipe','pipe']});
 let errors='';p.stderr.on('data',d=>errors+=d);
 const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{p.kill();reject(Error(errors||'startup timeout'))},5000);p.stdout.on('data',d=>{const m=/listening on (\d+)/.exec(String(d));if(m){clearTimeout(timer);resolve(+m[1])}});p.once('exit',()=>{clearTimeout(timer);reject(Error(errors))})});
 return {url:`http://127.0.0.1:${port}`,async stop(){const done=once(p,'exit');p.kill();await done}};
}
async function rpc(s,method,params={},headers={}) {
 const res=await fetch(s.url+'/mcp',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/json, text/event-stream',...headers},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
 return {status:res.status,data:await res.json()};
}
const call=(s,name,args={})=>rpc(s,'tools/call',{name,arguments:args});
test('MCP is opt-in; local attraction transport remains available without exposing MCP',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-mcp-off-'));let s;
 try{s=await start(dir,false);assert.equal((await rpc(s,'tools/list')).status,404);assert.equal((await fetch(s.url+'/api/events')).status,200);assert.equal((await fetch(s.url+'/api/control-token')).status,404);assert.equal((await fetch(s.url+'/api/control-info')).status,200);assert.equal((await (await fetch(s.url+'/api/control-info')).json()).enabled,false)}finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});
test('MCP authenticates, validates origins/hosts, initializes and discovers tools without disclosing token',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-mcp-auth-'));let s;
 try{s=await start(dir);assert.equal((await rpc(s,'tools/list',{}, {Authorization:'Bearer wrong'})).status,401);assert.equal((await rpc(s,'tools/list',{}, {Origin:'https://evil.example'})).status,403);const badHost=await new Promise((resolve,reject)=>{const req=request(s.url+'/mcp',{method:'POST',headers:{Host:'evil.example',Authorization:`Bearer ${token}`}},res=>{res.resume();resolve(res.statusCode)});req.on('error',reject);req.end();});assert.equal(badHost,403);
 const init=await rpc(s,'initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}});assert.equal(init.data.result.protocolVersion,'2025-11-25');
 const tools=await rpc(s,'tools/list');assert(tools.data.result.tools.some(t=>t.name==='skate_on_lake'));assert(!JSON.stringify(tools).includes(token));assert.equal((await fetch(s.url+'/mcp',{headers:{Authorization:`Bearer ${token}`}})).status,405);
 const note=await fetch(s.url+'/mcp',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})});assert.equal(note.status,202);
 }finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});
test('MCP percentages persist, merge with concurrent settings writes and survive restart; invalid calls are atomic',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-mcp-save-'));let s;
 try{s=await start(dir);const changed=await call(s,'set_winter_settings',{snowPercent:150,brightnessPercent:65,christmasLightsPercent:200,houseLightsPercent:0,moon:'dark',timeOfDay:'21:30',scene:'overlook'});assert(!changed.data.result.isError);
 const doc=await (await fetch(s.url+'/api/settings')).json();assert.equal(doc.settings.snow,1.5);assert.equal(doc.settings.houseLights,0);assert.equal(doc.settings.moon,'dark');assert.equal(doc.settings.clock,'21.5');
 for(const a of [{snowPercent:201},{moon:'banana'},{moon:['lit']},{scene:['overlook']},{timeOfDay:'25:00'},{snowPercent:30,brightnessPercent:-1},{secret:true}]){assert.equal((await call(s,'set_winter_settings',a)).data.result.isError,true)}
 assert.deepEqual(await (await fetch(s.url+'/api/settings')).json(),doc);
 await Promise.all([call(s,'set_winter_settings',{snowPercent:30}),call(s,'set_winter_settings',{christmasLightsPercent:100})]);await s.stop();s=await start(dir);const after=await (await fetch(s.url+'/api/settings')).json();assert.equal(after.settings.snow,.3);assert.equal(after.settings.christmasLights,1);assert.equal(after.settings.houseLights,0);assert.equal(after.settings.moon,'dark');
 }finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});
test('events are bounded, scene-aware, cancellable, temporary and independent from saved preferences',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-mcp-events-'));let s;
 try{s=await start(dir);assert.equal((await call(s,'skate_on_lake')).data.result.isError,true);await call(s,'set_winter_settings',{scene:'overlook'});const doc=await (await fetch(s.url+'/api/settings')).json();
 assert((await call(s,'skate_on_lake',{durationSeconds:30,count:2})).data.result.structuredContent.event.id);assert.equal((await call(s,'santa_flyby',{passes:3})).data.result.isError,true);assert.equal((await call(s,'sky_banner',{text:'hello\nworld'})).data.result.isError,true);
 await call(s,'santa_flyby',{passes:2});await call(s,'sky_banner',{text:'WINTER 2026/27'});const events=await (await fetch(s.url+'/api/events')).json();assert.equal(events.events.length,3);assert(events.events.every(e=>e.expiresAt>e.startsAt));assert.deepEqual(await (await fetch(s.url+'/api/settings')).json(),doc);
 for(let i=0;i<30;i++)await call(s,'sky_banner',{text:'bounded'});assert((await (await fetch(s.url+'/api/events')).json()).events.length<=8);
 await call(s,'clear_winter_events');assert.equal((await (await fetch(s.url+'/api/events')).json()).events.length,0);await call(s,'santa_flyby');await s.stop();s=await start(dir);assert.equal((await (await fetch(s.url+'/api/events')).json()).events.length,0);
 }finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});

test('single-user token display is opt-in with MCP, uncached and origin restricted',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-mcp-display-token-'));let s;
 try{s=await start(dir);const response=await fetch(s.url+'/api/control-token');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(response.headers.get('access-control-allow-origin'),null);assert.equal((await response.json()).token,token);
 assert.equal((await fetch(s.url+'/api/control-token',{headers:{Origin:'https://evil.example'}})).status,403);
 assert.equal((await fetch(s.url+'/api/control-token',{method:'POST'})).status,405);
 assert.equal((await rpc(s,'tools/list',{}, {Authorization:'Bearer wrong'})).status,401);
 }finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});

test('one-shot local agent client discovers and calls HTTP MCP without persistent registration',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-agent-client-'));let s;
 try{s=await start(dir);const tokenFile=join(dir,'agent-token');await writeFile(tokenFile,token,{mode:0o600});
 const run=async(name,args={})=>{const result=await promisify(execFile)(process.execPath,['scripts/call-local-mcp.mjs',name,JSON.stringify(args)],{env:{...process.env,WINTER_MCP_URL:s.url+'/mcp',WINTER_MCP_TOKEN_FILE:tokenFile}});assert(!result.stdout.includes(token));return JSON.parse(result.stdout)};
 const list=await run('list');assert.equal(list.tools.length,8);
 const saved=await run('set_winter_settings',{christmasLightsPercent:30});assert.equal(saved.settings.christmasLightsPercent,30);
 assert.equal((await run('get_winter_state')).settings.christmasLightsPercent,30);
 await assert.rejects(run('set_winter_settings',{snowPercent:201}));assert.equal((await run('get_winter_state')).settings.snowPercent,100);
 }finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});

test('local attractions work without MCP; validate requests and protect cross-origin mutations',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-local-actions-'));let s;
 try{s=await start(dir,false);
 for(const attraction of ['train','gift','villagers','yeti','fireworks']){
  const response=await fetch(s.url+'/api/attractions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({attraction,grand:attraction==='fireworks',variant:2})});assert.equal(response.status,200);assert.equal((await response.json()).event.kind,attraction);
 }
 assert.equal((await fetch(s.url+'/api/attractions',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://evil.example'},body:JSON.stringify({attraction:'train'})})).status,403);
 for(const body of [{attraction:'train',variant:5},{attraction:'fireworks',grand:'yes'},null,{attraction:'unknown'}])assert.equal((await fetch(s.url+'/api/attractions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).status,400);
 assert.equal((await fetch(s.url+'/api/control-token')).status,404);
 const events=await (await fetch(s.url+'/api/events')).json();assert(events.events.some(e=>e.kind==='fireworks'&&e.grand&&e.variant===2));
 }finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});
test('MCP saves attraction schedules atomically and triggers the five new attractions',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-mcp-attractions-'));let s;
 try{s=await start(dir);assert(!(await call(s,'set_winter_settings',{trainMinutes:10,trainEnabled:false,villagersMinutes:15,yetiEnabled:false,giftsEnabled:false,fireworksEnabled:false,scheduleTimezone:'America/New_York'})).data.result.isError);
 const doc=await (await fetch(s.url+'/api/settings')).json();assert.equal(doc.settings.trainMinutes,10);assert.equal(doc.settings.trainEnabled,false);
 for(const args of [{trainMinutes:.5},{yetiMinutes:241},{scheduleTimezone:'not-a-zone'},{trainEnabled:1}])assert((await call(s,'set_winter_settings',args)).data.result.isError);
 assert.deepEqual(await (await fetch(s.url+'/api/settings')).json(),doc);
 for(const attraction of ['train','gift','villagers','yeti','fireworks'])assert(!(await call(s,'trigger_winter_attraction',{attraction})).data.result.isError);
 await s.stop();s=await start(dir);assert.deepEqual(await (await fetch(s.url+'/api/settings')).json(),doc);
 }finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});

test('saved skater count accepts twenty-five, survives restart, and controls default visits',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-crowd-'));let s;
 try{s=await start(dir);assert(!(await call(s,'set_winter_settings',{scene:'overlook',skaterCount:25})).data.result.isError);assert((await call(s,'set_winter_settings',{skaterCount:26})).data.result.isError);assert((await call(s,'skate_on_lake',{count:26})).data.result.isError);await s.stop();s=await start(dir);const visit=await call(s,'skate_on_lake');assert.equal(visit.data.result.structuredContent.event.count,25);}finally{await s?.stop();await rm(dir,{recursive:true,force:true})}
});
