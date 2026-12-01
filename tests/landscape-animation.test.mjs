import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HouseLighting} from '../dist-server/src/house-lights.js';
import {drawSleigh} from '../dist-server/src/sleigh.js';
test('houses fade independently, reach their target and reverse without a flash',()=>{
 const light=new HouseLighting(1);light.setTarget(0,10,24);
 const partial=light.snapshot(24,11.3);assert(Math.min(...partial)<.5);assert(Math.max(...partial)>.95);
 assert(light.snapshot(24,15).every(v=>v===0));
 light.setTarget(1,16,24);const on=light.snapshot(24,17.4);assert(Math.min(...on)<.05);assert(Math.max(...on)>.5);
 light.setTarget(0,17.4,24);assert.deepEqual(light.snapshot(24,17.4),on);
 assert(light.snapshot(24,22).every(v=>v===0));assert(!light.animating(22));
});
test('reindeer lead Santa in the actual direction of travel',()=>{
 const sample=p=>{const cells=[];drawSleigh(340,115,p,2,(x,y,c,color)=>cells.push({x,y,c,color}));return cells;};
 const a=sample(.25),b=sample(.75);assert(Math.min(...b.map(c=>c.x))<Math.min(...a.map(c=>c.x)));
 const nose=a.filter(c=>c.c==='<');const santa=a.filter(c=>c.color==='#ff8b89');assert.equal(new Set(nose.map(c=>c.x)).size,2);assert(Math.max(...nose.map(c=>c.x))<Math.min(...santa.map(c=>c.x)));assert(a.some(c=>c.c==='Y'));
});
