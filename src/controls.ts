import {snowmanAloneSeconds,formatSnowmanTime} from './snowman-timing';
import type { Settings } from './settings';
type Element = HTMLInputElement | HTMLSelectElement;
export function controls(get: () => Settings, update: (patch: Partial<Settings>) => void, pause: () => void, isPaused: () => boolean = () => false) {
  const dialog = document.querySelector<HTMLDialogElement>('#settings')!;
  const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
  const launcher = document.querySelector<HTMLButtonElement>('#settings-launcher')!;
  const percent = ['snow', 'motion', 'christmasLights', 'houseLights'];
  const fields = ['moon', 'houseLights', 'skaterCount', 'scene', 'density', 'brightness', 'motion', 'snow', 'christmasLights', 'clock', 'seed', 'seasonal', 'shift', 'trainEnabled', 'trainMinutes', 'villagersEnabled', 'villagersMinutes', 'yetiEnabled', 'yetiMinutes', 'giftsEnabled', 'fireworksEnabled', 'scheduleTimezone'] as const;
  function sync() {
    document.querySelector('#snowman-duration')!.textContent=`Finished snowman stays alone for ${formatSnowmanTime(snowmanAloneSeconds(get().villagersMinutes))} — 80% of the selected ${get().villagersMinutes}-minute spawn interval. Then it collapses over 5 seconds. Building takes 24 seconds.`;
    const houses=document.querySelector<HTMLButtonElement>('#house-toggle');if(houses)houses.textContent=get().houseLights>0?'Turn house lights off':'Turn house lights on';
    for (const key of fields) {
      const el = document.getElementById(key) as Element;
      const value = get()[key];
      if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = value as boolean;
      else { if(['clock','trainMinutes','villagersMinutes','yetiMinutes'].includes(key) && el instanceof HTMLSelectElement && ![...el.options].some(o=>o.value===String(value))) { const option=new Option(key==='clock'?`${String(value)} h`:`${String(value)} minutes`,String(value));el.add(option); } el.value = String(percent.includes(key) ? Math.round((value as number) * 100) : value); }
      const output = document.getElementById(key + '-value');
      if (output) output.textContent = key === 'motion' && isPaused() ? 'Paused' : key==='skaterCount'?`${value} skaters`:`${percent.includes(key) ? Math.round((value as number) * 100) : value}%`;
    }
  }
  for (const key of fields) {
    const el = document.getElementById(key) as Element;
    el.addEventListener(key==='scheduleTimezone'?'change':'input', () => {
      let value: string | number | boolean = el.value;
      if (el instanceof HTMLInputElement && el.type === 'checkbox') value = el.checked;
      else if (percent.includes(key)) value = +el.value / 100;
      else if (key === 'density' || key === 'brightness' || key === 'skaterCount' || key.endsWith('Minutes')) value = +el.value;
      if(key==='scheduleTimezone'){try{new Intl.DateTimeFormat('en',{timeZone:String(value)});el.setCustomValidity('');}catch{el.setCustomValidity('Enter an IANA timezone, e.g. Europe/Berlin');el.reportValidity();return;}}
      update({ [key]: value });
    });
  }
  function open() {
    if (dialog.open) return;
    document.body.classList.add('controls'); dialog.showModal();
    document.querySelector<HTMLSelectElement>('#scene')!.focus({ preventScroll: true });
  }
  launcher.addEventListener('click', open);
  dialog.addEventListener('close', () => { document.body.classList.remove('controls', 'pointer'); canvas.focus({ preventScroll: true }); });
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else { await document.documentElement.requestFullscreen(); if (dialog.open) dialog.close(); }
      document.querySelector('#display-status')!.textContent = '';
    } catch { open(); document.querySelector('#display-status')!.textContent = 'Fullscreen was not allowed. Use your TV browser’s fullscreen or kiosk mode.'; }
  }
  document.querySelector('#fullscreen')!.addEventListener('click', fullscreen);
  addEventListener('fullscreenchange', () => { document.querySelector('#fullscreen')!.textContent = document.fullscreenElement ? 'Leave fullscreen' : 'Enter fullscreen'; });
  addEventListener('keydown', e => {
    const legacy: Record<number, string> = { 13: 'Enter', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 461: 'GoBack', 10009: 'GoBack' };
    const key = !e.key || e.key === 'Unidentified' ? legacy[e.keyCode] : e.key;
    const target = e.target as HTMLElement;
    const typing = target instanceof HTMLInputElement && target.type === 'text';
    const back = ['Escape', 'GoBack', 'BrowserBack'].includes(key) || key === 'Backspace' && !typing;
    if (dialog.open) {
      if (back || e.keyCode === 461 || e.keyCode === 10009) { e.preventDefault(); dialog.close(); return; }
      if (typing && key !== 'ArrowUp' && key !== 'ArrowDown') return;
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        e.preventDefault();
        const items = [...dialog.querySelectorAll<HTMLElement>('[data-remote]')].filter(el => el.getClientRects().length && !el.hasAttribute('disabled'));
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = items[(index + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
        next?.focus({ preventScroll: true }); next?.scrollIntoView({ block: 'nearest' }); return;
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const direction = key === 'ArrowRight' ? 1 : -1;
        if (target instanceof HTMLInputElement && target.type === 'range') {
          e.preventDefault(); if (direction > 0) target.stepUp(); else target.stepDown(); target.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (target instanceof HTMLSelectElement) {
          e.preventDefault(); target.selectedIndex = Math.max(0, Math.min(target.options.length - 1, target.selectedIndex + direction)); target.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return;
      }
      if (['Enter', 'Select', 'Accept', 'OK'].includes(key)) {
        if (target instanceof HTMLSelectElement || target instanceof HTMLInputElement && target.type === 'range') e.preventDefault();
        else if (key !== 'Enter') { e.preventDefault(); target.click(); }
        else if (target instanceof HTMLInputElement && target.type === 'checkbox') { e.preventDefault(); target.click(); }
      }
      return;
    }
    if (['Enter', 'Select', 'Accept', 'OK', 'ArrowUp', 'ArrowDown'].includes(key) || key?.toLowerCase() === 's') { e.preventDefault(); open(); }
    else if (key?.toLowerCase() === 'f') { e.preventDefault(); void fullscreen(); }
    else if (e.code === 'Space') { e.preventDefault(); pause(); }
  });
  canvas.addEventListener('dblclick', fullscreen);
  let longPress: ReturnType<typeof setTimeout> | undefined;
  canvas.addEventListener('pointerdown', () => { longPress = setTimeout(open, 850); });
  for (const event of ['pointerup', 'pointercancel', 'pointerleave', 'pointermove']) canvas.addEventListener(event, () => clearTimeout(longPress));
  let cursorTimer: ReturnType<typeof setTimeout> | undefined;
  addEventListener('pointermove', () => {
    clearTimeout(cursorTimer); document.body.classList.add('pointer');
    cursorTimer = setTimeout(() => document.body.classList.remove('pointer'), 3000);
  });
  sync();
  return { sync, open, status(state: string) {
    const el = document.querySelector<HTMLElement>('#save-status')!;
    const labels: Record<string, string> = { loading: 'Loading saved settings…', saving: 'Saving to this installation…', saved: 'Saved to this installation', offline: 'Not saved to the stack yet. Retrying… Keep this page open.' };
    if (el.textContent !== labels[state]) el.textContent = labels[state]; el.dataset.state = state;
  } };
}
