import QRCode from 'qrcode';
export async function showConnectionHint(){
 if(location.pathname==='/connect')return;
 try{if(localStorage.getItem('winter-mcp-intro'))return;}catch{return;}
 const hint=document.createElement('aside');hint.className='connection-hint';hint.setAttribute('aria-label','Optional local Codex controls');
 const title=document.createElement('strong');title.textContent='A little winter, on cue.';
 const link=document.createElement('a');link.href='/connect';link.textContent='Connect local Codex';
 const note=document.createElement('small');note.textContent='Local instructions · not a ChatGPT app connector';
 const qr=document.createElement('canvas');qr.setAttribute('aria-label','QR link to local connection instructions');
 const close=document.createElement('button');close.textContent='Dismiss';close.onclick=()=>{hint.remove();try{localStorage.setItem('winter-mcp-intro','seen')}catch{/* Hint remains dismissed for this visit. */}};
 hint.append(title,qr,link,note,close);document.body.append(hint);
 await QRCode.toCanvas(qr,location.origin+'/connect',{width:112,margin:4,color:{dark:'#102132',light:'#edf2e8'}});
 // The introduction never stays over the landscape continuously.
 setTimeout(()=>close.click(),14000);
}
