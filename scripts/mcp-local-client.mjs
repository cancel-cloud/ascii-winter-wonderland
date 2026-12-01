// Local stdio adapter for Codex. The actual MCP server runs over HTTP in Docker.
// Tokens are read from a private file, never passed in process arguments or stdout.
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
const token=(await readFile(new URL('../.local/mcp/token',import.meta.url),'utf8')).trim();
const endpoint=process.env.WINTER_MCP_URL||'http://127.0.0.1:4180/mcp';
const lines=createInterface({input:process.stdin});
lines.on('line',async line=>{
 let message;
 try{
  if(Buffer.byteLength(line)>16_384)throw Error('Request too large');
  message=JSON.parse(line);
  const response=await fetch(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:line,signal:AbortSignal.timeout(10_000)});
  if(response.status===202)return;
  if(!response.ok)throw Error('HTTP '+response.status);
  const result=await response.json();
  if(message.id!==undefined)process.stdout.write(JSON.stringify(result)+'\n');
 }catch{
  if(message?.id!==undefined)process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:message.id,error:{code:-32000,message:'Local winter MCP request failed. Check the local Docker preview and private token file.'}})+'\n');
  else console.error('Local winter MCP notification could not be delivered.');
 }
});
