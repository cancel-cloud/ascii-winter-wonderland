import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawFireworks,FIREWORKS_DURATION,GRAND_FIREWORKS_DURATION,fireworkLaunchTimes} from '../dist-server/src/fireworks-animation.js';
test('nightly and grand shows keep launching or blooming, with no stale empty interval before expiry',()=>{
 assert.equal(FIREWORKS_DURATION,15);assert.equal(GRAND_FIREWORKS_DURATION,900);
 for(const grand of [false,true])for(const selected of [undefined,0,1,2,3,4]){
  const duration=grand?GRAND_FIREWORKS_DURATION:FIREWORKS_DURATION;
  for(let age=0;age<duration;age+=.5){let glyphs=0,sky=0;const ink=()=>glyphs++;drawFireworks(340,115,age,grand,ink,()=>{glyphs++;sky++;},undefined,selected);assert(glyphs>0,`empty at ${age}, grand=${grand}, variant=${selected}`);if(age>=1.5)assert(sky>0,`empty sky at ${age}`);assert(glyphs<3000,'unbounded active particle work');}
  for(const age of [duration-.001,duration]){let glyphs=0;const ink=()=>glyphs++;drawFireworks(340,115,age,grand,ink,ink,undefined,selected);assert.equal(glyphs>0,age<duration,'final bloom fades through the deadline, then ends');}
 }
});

test('New Year launch cadence has no quiet gaps; the approved nightly choreography is retained',()=>{
 const grand=fireworkLaunchTimes(true);for(let i=1;i<grand.length;i++)assert(grand[i]-grand[i-1]<=.9,'a launch should follow within 0.9 seconds');
 assert.deepEqual([...fireworkLaunchTimes(false)],[0,.65,1.3,3.8,4.5,5.2,6.8,7.5,8.35]);
});
