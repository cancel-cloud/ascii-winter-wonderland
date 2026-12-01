import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, validatePatch, normalizeSettings } from '../dist-server/src/settings.js';
import { scheduledAttractions } from '../dist-server/src/attraction-schedule.js';
import { createAttractions } from '../dist-server/attractions.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
test('new schedule fields migrate without changing old preferences and reject invalid writes',()=>{
 const s=normalizeSettings({snow:.35,brightness:70});assert.equal(s.trainMinutes,15);assert.equal(s.snow,.35);
 for(const input of [{trainMinutes:0},{yetiMinutes:1.5},{fireworksEnabled:'yes'},{scheduleTimezone:'nonsense'}])assert.throws(()=>validatePatch(input));
 assert.equal(validatePatch({scheduleTimezone:'America/New_York'}).scheduleTimezone,'America/New_York');
});
test('intervals do not fire on startup, duplicate polls, disabled schedules or absent viewers',()=>{
 const settings={...defaults,trainMinutes:1,villagersEnabled:false,yetiEnabled:false,fireworksEnabled:false},state={},now=Date.parse('2026-12-01T12:00:10Z');
 assert.deepEqual(scheduledAttractions(settings,now,true,state),[]);
 assert.equal(scheduledAttractions(settings,now+60000,true,state)[0].kind,'train');
 assert.deepEqual(scheduledAttractions(settings,now+61000,true,state),[]);
 assert.deepEqual(scheduledAttractions(settings,now+120000,false,state),[]);
 assert.deepEqual(scheduledAttractions({...settings,trainEnabled:false},now+180000,true,state),[]);
});
test('midnight follows saved timezone, requires viewer, emits once; New Year greeting has fixed 00:30 deadline',()=>{
 const settings={...defaults,scheduleTimezone:'Europe/Berlin'},state={};
 let out=scheduledAttractions(settings,Date.parse('2026-12-01T23:00:02Z'),false,state);assert(!out.some(e=>e.kind==='fireworks'));
 out=scheduledAttractions(settings,Date.parse('2026-12-01T23:00:03Z'),true,state);assert(out.some(e=>e.kind==='fireworks'&&!e.grand&&e.duration===15));
 assert(!scheduledAttractions(settings,Date.parse('2026-12-01T23:00:04Z'),true,state).some(e=>e.kind==='fireworks'));
 out=scheduledAttractions(settings,Date.parse('2026-12-31T23:00:01Z'),true,state);assert(out.some(e=>e.kind==='fireworks'&&e.grand&&e.duration===900));assert(out.some(e=>e.kind==='newyear'&&e.elapsed===1));
 const afterRestart={...state};out=scheduledAttractions(settings,Date.parse('2026-12-31T23:20:00Z'),true,afterRestart);assert(!out.some(e=>e.kind==='fireworks'));assert(out.some(e=>e.kind==='newyear'&&e.elapsed===1200));
 assert(!scheduledAttractions(settings,Date.parse('2026-12-31T23:30:00Z'),true,state).some(e=>e.kind==='newyear'));
});
test('gift lifetime includes flight and descent before fifteen minutes on the ground',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-attractions-'));let a;
 try{a=await createAttractions(dir,()=>defaults);const gift=a.trigger('gift');assert.equal(gift.expiresAt-gift.startsAt,923000);for(let i=0;i<20;i++)a.trigger('train');assert(a.events().some(e=>e.id===gift.id));assert(a.events().length<=8);a.clear();assert.equal(a.events().length,0);}finally{await a?.close();await rm(dir,{recursive:true,force:true});}
});

test('manual grand celebration has fifteen-minute fireworks and a fixed greeting of the same lifetime',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-grand-'));let a;
 try{a=await createAttractions(dir,()=>defaults);const nightly=a.trigger('fireworks');assert.equal(nightly.durationSeconds,15);a.clear();const grand=a.trigger('fireworks',true);assert.equal(grand.durationSeconds,900);const greeting=a.events().find(e=>e.kind==='newyear');assert(greeting);assert.equal(greeting.durationSeconds,900);assert(Math.abs(greeting.expiresAt-grand.expiresAt)<100);a.clear();assert.equal(a.events().length,0);}finally{await a?.close();await rm(dir,{recursive:true,force:true});}
});

test('a finished snowman stays alone for eighty percent of the saved builder interval',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'winter-snowman-duration-'));let a;
 try{let s={...defaults,villagersMinutes:8};a=await createAttractions(dir,()=>s);assert.equal(a.trigger('villagers').durationSeconds,24+384+5);s={...s,villagersMinutes:15};assert.equal(a.trigger('villagers').durationSeconds,24+720+5);s={...s,villagersMinutes:1};assert.equal(a.trigger('villagers').durationSeconds,24+48+5);}finally{await a?.close();await rm(dir,{recursive:true,force:true});}
});
