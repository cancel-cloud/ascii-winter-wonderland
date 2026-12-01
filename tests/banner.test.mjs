import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawNewYearBanner,newYearEntranceSeconds} from '../dist-server/src/newyear-banner.js';
test('the large New Year sky message flies in once, then holds and exits right before expiry',()=>{
 const frame=age=>{const out=[];drawNewYearBanner(340,115,age,(x,y,c,color,alpha,scale)=>out.push({x,y,c,color,alpha,scale}));return out;};
 const first=frame(0),middle=frame(newYearEntranceSeconds/2),landed=frame(newYearEntranceSeconds);
 assert(first.every(p=>p.x<0));assert(middle[0].x>first[0].x&&middle[0].x<landed[0].x);assert.deepEqual(frame(300),landed);const exiting=frame(895);assert(exiting[0].x>landed[0].x);assert.deepEqual(frame(900),[]);const late=[];drawNewYearBanner(340,115,1799.9,(x)=>late.push(x),1800);assert(late[0]>340-15);assert(landed[0].scale>1.4);assert(landed.every(p=>p.y<115*.2));
});
