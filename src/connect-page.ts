import './connection.css';
import QRCode from 'qrcode';
import { tokenControls } from './local-tools';
const host=document.querySelector<HTMLElement>('#connection-content')!;
async function load(){
 try{const r=await fetch('/api/control-info');const info=await r.json();if(!info.enabled){host.textContent='Local MCP controls are disabled for this installation.';return;}}
 catch{host.textContent='The local settings service could not be reached.';return;}
 const endpoint=location.origin+'/mcp';const intro=document.createElement('p');intro.textContent='Streamable HTTP endpoint · bearer token required';
 const code=document.createElement('code');code.textContent=endpoint;
 const instructions=document.createElement('pre');instructions.textContent='HTTP MCP endpoint\nTransport: Streamable HTTP (JSON responses)\nAuthorization: Bearer <your token>';
 const detail=document.createElement('p');detail.textContent='This is a web MCP server. Nothing is installed or registered in Codex. Connect an HTTP MCP client explicitly when you want to use it, or use the event buttons and keyboard shortcuts in the display. Reveal and copy the token below.';
 const limitation=document.createElement('p');limitation.className='muted';limitation.textContent='This QR code only opens these instructions. ChatGPT mobile voice mode does not gain access to your private network by scanning it. With a localhost address, this page is reachable only from this computer; a phone needs an explicitly configured LAN address.';
 const qr=document.createElement('canvas');qr.setAttribute('aria-label','QR link to these local instructions');
 const access=document.createElement('section');access.className='token-access';
 host.replaceChildren(intro,code,instructions,detail,access,qr,limitation);tokenControls(access);
 await QRCode.toCanvas(qr,location.origin+'/connect',{width:180,margin:4,color:{dark:'#102132',light:'#edf2e8'}});
}
void load();
