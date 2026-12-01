import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawSnowmanVisit} from '../dist-server/src/snowman-collapse.js';
import {snowmanVisitSeconds} from '../dist-server/src/snowman-timing.js';
test('snowman rests for the selected interval, tumbles down over five seconds, and disappears',()=>{
 const duration=snowmanVisitSeconds(8),frame=age=>{const out=[];drawSnowmanVisit(age,duration,(x,y,c,color,alpha=1)=>out.push({x,y,c,alpha}));return out;};
 const upright=frame(30),start=frame(duration-5),falling=frame(duration-2.5),settled=frame(duration-.2);
 assert(upright.length>0&&start.length>0);const min=points=>Math.min(...points.map(p=>p.y));assert(min(falling)>min(upright));assert(settled.every(p=>p.alpha===1));assert(settled.length<start.length);assert.deepEqual(frame(duration),[]);
 for(const point of falling){assert(point.x>=0&&point.x<=38);assert(point.y>=-10&&point.y<=1);}
});

test('collapsed snow is solid, reaches the ground in top-down stages, and never returns after expiry',()=>{
 const duration=snowmanVisitSeconds(8);for(let age=duration-5;age<duration;age+=.025){let n=0;drawSnowmanVisit(age,duration,(x,y,c,color,alpha=1)=>{n++;assert.equal(alpha,1);});assert(n>0,`premature disappearance at ${age}`);}for(let age=duration;age<duration+1;age+=.01){let n=0;drawSnowmanVisit(age,duration,()=>n++);assert.equal(n,0);}
});
