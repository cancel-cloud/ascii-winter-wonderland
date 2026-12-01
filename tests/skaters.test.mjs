import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawSkaters,skaterRoutes,skaterRouteForSeed,skaterRoutePoint} from '../dist-server/src/skaters-animation.js';
function water(nx,ny){const x=(nx-.64)/.235,y=(ny-.765)/.142,a=Math.atan2(y,x);return Math.hypot(x,y)/(1+.065*Math.sin(a*5+.4)+.035*Math.sin(a*9))<.90;}
test('all twenty skating routes close continuously and keep complete skaters on the real lake',()=>{
 for(const route of skaterRoutes){const a=skaterRoutePoint(route,0),b=skaterRoutePoint(route,1);assert(Math.hypot(a.x-b.x,a.y-b.y)<1e-10);
  const seed=`route-${skaterRoutes.indexOf(route)}`;assert(seed);
  for(const cols of [240,340,440])for(const duration of [10,45,120])for(let n=1;n<80;n++){
   const age=duration*n/80,rows=Math.round(cols*9/16*.60);let marks=0;
   drawSkaters(cols,rows,age,duration,25,seed,(x,y)=>{marks++;assert(water(x/cols,y/rows),`${route} left the ice`);},water);assert(marks>0,`${route} clipped every skater`);
  }
 }
});
