import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventCompletion} from '../dist-server/src/event-completion.js';
test('a delayed event poll cannot resurrect a locally finished event',()=>{const complete=new EventCompletion();complete.finish('snowman',1000);assert(complete.has('snowman',999));assert(complete.has('snowman',1001));assert(!complete.has('snowman',62000));assert(!complete.has('different',1000));});
