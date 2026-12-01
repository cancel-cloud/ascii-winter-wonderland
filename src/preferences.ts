import { defaults, normalizeSettings, type Settings, type SettingsDocument } from './settings';
type Status = 'loading' | 'saving' | 'saved' | 'offline';
export function localPreferences(): Settings {
  try { return normalizeSettings(JSON.parse(localStorage.getItem('winter-valley') || '{}')); } catch { return { ...defaults }; }
}
export class Preferences {
  private revision = 0;
  private pending: Partial<Settings> = {};
  private saving = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private booted = false;
  private current: Settings;
  constructor(initial: Settings, private change: (settings: Settings) => void, private status: (status: Status) => void) { this.current = initial; }
  private apply(settings: Settings) {
    this.current = settings; this.change(settings);
    try { localStorage.setItem('winter-valley', JSON.stringify(settings)); } catch { /* The server remains the durable store. */ }
  }
  private async request(method = 'GET', patch?: Partial<Settings>, keepalive = false): Promise<SettingsDocument> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
    const response = await fetch('/api/settings', { method, cache: 'no-store', signal: controller.signal, keepalive,
      headers: patch ? { 'Content-Type': 'application/json', 'If-Match': `"${this.revision}"` } : {}, body: patch ? JSON.stringify(patch) : undefined });
    if (response.status === 409) {
      const latest: SettingsDocument = await response.json(); this.revision = latest.revision;
      throw new Error('conflict');
    }
    if (!response.ok) throw new Error('Settings service unavailable');
    return await response.json();
    } finally { clearTimeout(timer); }
  }
  async start() {
    this.status('loading');
    // Read migration evidence before apply() writes the local recovery cache.
    let legacy: unknown;
    try { legacy = JSON.parse(localStorage.getItem('winter-valley') || 'null'); } catch { /* Nothing to migrate. */ }
    try {
      const doc = await this.request(); this.revision = doc.revision; this.booted = true;
      const oldBrowser = legacy && typeof legacy === 'object' && !('scene' in legacy);
      const untouched = doc.revision <= 1 && JSON.stringify(normalizeSettings(doc.settings)) === JSON.stringify(defaults);
      const migrate = !!legacy && (!doc.initialized || !!oldBrowser && untouched);
      const loaded = migrate ? normalizeSettings(legacy, doc.settings) : normalizeSettings(doc.settings);
      this.apply(normalizeSettings({ ...loaded, ...this.pending }));
      if (!doc.initialized || migrate) {
        if (!legacy && matchMedia('(prefers-reduced-motion: reduce)').matches) this.current.motion = 0;
        this.pending = { ...this.current }; await this.flush();
      } else if (Object.keys(this.pending).length) await this.flush();
      else this.status('saved');
    } catch { this.status('offline'); }
    setInterval(() => { void this.poll(); }, 4000);
    addEventListener('online', () => { void this.poll(); });
    addEventListener('pagehide', () => { void this.flush(true); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void this.poll(); });
  }
  set(patch: Partial<Settings>) {
    this.apply(normalizeSettings({ ...this.current, ...patch }));
    Object.assign(this.pending, patch); this.status('saving');
    clearTimeout(this.timer); this.timer = setTimeout(() => { void this.flush(); }, 300);
  }
  async refresh() { await this.poll(); }
  private async poll() {
    if (this.saving) return;
    if (Object.keys(this.pending).length) { await this.flush(); return; }
    try {
      const doc = await this.request();
      if (this.saving || Object.keys(this.pending).length || this.booted && doc.revision < this.revision) return;
      if (!this.booted || doc.revision !== this.revision) { this.apply(normalizeSettings(doc.settings)); this.revision = doc.revision; }
      this.booted = true; this.status('saved');
    } catch { this.status('offline'); }
  }
  private async flush(keepalive = false) {
    if (this.saving || !Object.keys(this.pending).length) return;
    this.saving = true; const patch = this.pending; this.pending = {};
    let retry = false;
    try {
      if (!this.booted) { const doc = await this.request(); this.revision = doc.revision; this.booted = true; }
      const doc = await this.request('PATCH', patch, keepalive); this.revision = doc.revision;
      this.apply(normalizeSettings({ ...doc.settings, ...this.pending }));
      this.status(Object.keys(this.pending).length ? 'saving' : 'saved');
    } catch (error) {
      this.pending = { ...patch, ...this.pending }; retry = true;
      this.status((error as Error).message === 'conflict' ? 'saving' : 'offline');
    } finally {
      this.saving = false;
      if (Object.keys(this.pending).length) { clearTimeout(this.timer); this.timer = setTimeout(() => { void this.flush(); }, retry ? 2500 : 100); }
    }
  }
}
