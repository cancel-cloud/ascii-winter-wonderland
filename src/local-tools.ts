// JSON-RPC IDs only correlate requests; a counter also works on plain LAN HTTP.
let nextRequestId=0;
export async function readLocalToken(): Promise<string> {
 const response=await fetch('/api/control-token',{cache:'no-store',signal:AbortSignal.timeout(4000)});
 if(!response.ok)throw Error('Local controls are unavailable.');
 return (await response.json()).token;
}
export async function callLocalTool(name:string,args:Record<string,unknown>={}) {
 const token=await readLocalToken();
 const response=await fetch('/mcp',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:++nextRequestId,method:'tools/call',params:{name,arguments:args}}),signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error('Could not reach the local winter controls.');
 const result=await response.json();
 if(result.error||result.result?.isError)throw Error(result.error?.message||result.result.content[0]?.text||'The event could not be started.');
 return result.result.structuredContent;
}
export function tokenControls(container:HTMLElement){
 const reveal=document.createElement('button');reveal.type='button';reveal.textContent='Show MCP token';reveal.dataset.remote='';
 const token=document.createElement('input');token.type='text';token.readOnly=true;token.hidden=true;token.autocomplete='off';token.spellcheck=false;token.setAttribute('aria-label','Local MCP token');token.dataset.remote='';token.className='local-token';
 const copy=document.createElement('button');copy.type='button';copy.textContent='Copy token';copy.hidden=true;copy.dataset.remote='';
 const status=document.createElement('small');status.setAttribute('role','status');
 let generation=0;
 const hide=()=>{generation++;token.value='';token.hidden=copy.hidden=true;reveal.textContent='Show MCP token';reveal.disabled=false;status.textContent='';};
 reveal.onclick=async()=>{if(!token.hidden){hide();return;}const request=++generation;reveal.disabled=true;try{const value=await readLocalToken();if(request!==generation)return;token.value=value;token.hidden=copy.hidden=false;reveal.textContent='Hide MCP token';}catch(error){if(request===generation)status.textContent=(error as Error).message;}finally{if(request===generation)reveal.disabled=false;}};
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(token.value);status.textContent='Token copied.';}catch{token.focus();token.select();status.textContent='Press Ctrl+C or Command+C to copy.';}};
 container.append(reveal,token,copy,status);
 return hide;
}
