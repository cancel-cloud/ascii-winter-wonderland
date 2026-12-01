import './connection.css';
import QRCode from 'qrcode';
import { tokenControls } from './local-tools';
const host=document.querySelector<HTMLElement>('#connection-content')!;
async function load(){
 try{const r=await fetch('/api/control-info');const info=await r.json();if(!info.enabled){host.textContent='Local MCP controls are disabled for this installation.';return;}}
 catch{host.textContent='The local settings service could not be reached.';return;}
 const endpoint=location.origin+'/mcp';const intro=document.createElement('p');intro.textContent='Streamable HTTP endpoint · bearer token required';
 const code=document.createElement('code');code.textContent=endpoint;
 const instructions=document.createElement('pre');instructions.textContent=`codex mcp add winter-wonderland-local \\\n  --url ${endpoint} \\\n  --bearer-token-env-var WINTER_MCP_TOKEN`;
 const detail=document.createElement('p');detail.textContent='Load WINTER_MCP_TOKEN from your private local token file in the environment that launches Codex. You can reveal and copy this installation’s token below. No public tunnel is needed.';
 const limitation=document.createElement('p');limitation.className='muted';limitation.textContent='This QR code only opens these instructions. ChatGPT mobile voice mode does not gain access to your private network by scanning it. With a localhost address, this page is reachable only from this computer; a phone needs an explicitly configured LAN address.';
 const qr=document.createElement('canvas');qr.setAttribute('aria-label','QR link to these local instructions');
 const access=document.createElement('section');access.className='token-access';
 host.replaceChildren(intro,code,instructions,detail,access,qr,limitation);tokenControls(access);
 await QRCode.toCanvas(qr,location.origin+'/connect',{width:180,margin:4,color:{dark:'#102132',light:'#edf2e8'}});
}
void load();
