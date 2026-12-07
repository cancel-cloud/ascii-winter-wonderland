import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

test('manual MCP actions work over plain HTTP without crypto.randomUUID',async()=>{
 const source=await readFile(new URL('../src/local-tools.ts',import.meta.url),'utf8');
 const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
 const exports={},requests=[];
 const fetch=async(url,options)=>{
  if(url==='/api/control-token')return {ok:true,json:async()=>({token:'test-only-token'})};
  assert.equal(url,'/mcp');
  const request=JSON.parse(options.body);requests.push(request);
  assert.equal(options.headers.Authorization,'Bearer test-only-token');
  return {ok:true,json:async()=>({jsonrpc:'2.0',id:request.id,result:{structuredContent:{started:request.params.name}}})};
 };
 // A LAN HTTP browser exposes crypto, but not its secure-context randomUUID method.
 runInNewContext(outputText,{exports,fetch,crypto:{},AbortSignal});
 const results=await Promise.all([
  exports.callLocalTool('fly_ascii_portrait',{durationSeconds:25}),
  exports.callLocalTool('santa_flyby',{passes:1})
 ]);
 assert.deepEqual(results.map(r=>r.started),['fly_ascii_portrait','santa_flyby']);
 assert.equal(new Set(requests.map(r=>r.id)).size,2);
 for(const request of requests){
  assert(['string','number'].includes(typeof request.id));
  assert.equal(request.method,'tools/call');assert.equal(request.jsonrpc,'2.0');
 }
 assert.deepEqual(requests[0].params.arguments,{durationSeconds:25});
});
