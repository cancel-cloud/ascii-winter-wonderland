import { mkdir, writeFile, access } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dir=resolve(root,'.local/mcp');
await mkdir(dir,{recursive:true,mode:0o700});
async function create(name,content){try{await access(resolve(dir,name));}catch{await writeFile(resolve(dir,name),content,{flag:'wx',mode:0o600});}}
await create('token',randomBytes(36).toString('base64url')+'\n');
const lines=['    .-""""-.    ','   /  _  _  \\   ','  |  (o)(o)  |  ','  |    __    |  ',"   \\  '--'  /   ","    '-.__.-'    "];
await create('portrait.json',JSON.stringify({lines,colors:lines.map(line=>[...line].map(()=>'#beddd2'))}));
console.log('Local MCP files ready. Existing token and portrait preserved. No production changes.');
