import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attractionSpot,yetiLocalX,mirrorCharacter} from '../dist-server/src/attraction-stage.js';
test('visits vary locations but stay fixed for their lifetime and agree across displays',()=>{
 const spots=Array.from({length:5},(_,i)=>({x:i*10,y:100,scale:1})),stage={villagerSpots:spots,yetiSpots:spots};
 const choices=new Set();for(let i=0;i<30;i++){const event={id:`visit-${i}`};const first=attractionSpot('villagers',event,stage);assert.deepEqual(attractionSpot('villagers',{...event},stage),first);choices.add(first.x);}
 assert.equal(choices.size,5);for(let i=0;i<5;i++)assert.equal(attractionSpot('villagers',{id:'review',placement:i},stage),spots[i]);
});
test('the right-hand Yeti walks inward and returns behind its tree with mirrored glyphs',()=>{
 const point={x:330,y:114,scale:.95,flipX:true,emerge:20};assert.equal(yetiLocalX(5,0,point),-5);assert.equal(yetiLocalX(5,8,point),-25);assert.equal(yetiLocalX(5,16,point),-5);assert.equal(mirrorCharacter('/'),'\\');assert.equal(mirrorCharacter('O'),'O');
});
