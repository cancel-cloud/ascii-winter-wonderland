export type Scene = 'alpine' | 'christmas' | 'overlook';
export type Settings = {
  skaterCount: number; density: number; brightness: number; motion: number; snow: number;
  christmasLights: number; scene: Scene; clock: string; seed: string;
  seasonal: boolean; shift: boolean; moon: 'lit' | 'dark' | 'off'; houseLights: number;
  trainEnabled: boolean; trainMinutes: number; villagersEnabled: boolean; villagersMinutes: number;
  yetiEnabled: boolean; yetiMinutes: number; giftsEnabled: boolean; fireworksEnabled: boolean; scheduleTimezone: string;
};
export const defaults: Settings = {
  skaterCount: 8, density: 340, brightness: 100, motion: 1, snow: 1, christmasLights: 0.6,
  scene: 'alpine', clock: 'local', seed: 'silent-valley', seasonal: true, shift: true, moon: 'lit', houseLights: 1,
  trainEnabled: true, trainMinutes: 15, villagersEnabled: true, villagersMinutes: 8,
  yetiEnabled: true, yetiMinutes: 60, giftsEnabled: true, fireworksEnabled: true, scheduleTimezone: 'Europe/Berlin',
};
export const schemaVersion = 1;
export type SettingsDocument = { schemaVersion: number; revision: number; initialized: boolean; settings: Settings };

/** Validate writes; old files can omit newly introduced fields without losing existing preferences. */
export function validatePatch(input: unknown): Partial<Settings> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Settings must be an object.');
  const patch: Partial<Settings> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!(key in defaults)) throw new Error(`Unknown setting: ${key}`);
    let valid = false;
    switch (key) {
      case 'skaterCount': valid = finiteBetween(value,1,25) && Number.isInteger(value); break;
      case 'density': valid = [240, 340, 440].includes(value as number); break;
      case 'brightness': valid = finiteBetween(value, 15, 120); break;
      case 'houseLights': valid = finiteBetween(value, 0, 1); break;
      case 'moon': valid = value === 'lit' || value === 'dark' || value === 'off'; break;
      case 'motion': valid = finiteBetween(value, 0, 1); break;
      case 'snow': valid = finiteBetween(value, 0, 2); break;
      case 'christmasLights': valid = finiteBetween(value, 0, 2); break;
      case 'scene': valid = value === 'alpine' || value === 'christmas' || value === 'overlook'; break;
      case 'clock': valid = typeof value === 'string' && (value === 'local' || (value.trim() !== '' && finiteBetween(Number(value), 0, 24))); break;
      case 'seed': valid = typeof value === 'string' && value.length <= 40; break;
      case 'trainMinutes': case 'villagersMinutes': case 'yetiMinutes': valid = finiteBetween(value, 1, 240) && Number.isInteger(value); break;
      case 'scheduleTimezone': try { if (typeof value === 'string' && value.length <= 64) { new Intl.DateTimeFormat('en', { timeZone: value }); valid = true; } } catch {} break;
      case 'trainEnabled': case 'villagersEnabled': case 'yetiEnabled': case 'giftsEnabled': case 'fireworksEnabled':
      case 'seasonal': case 'shift': valid = typeof value === 'boolean'; break;
    }
    if (!valid) throw new Error(`Invalid value for ${key}.`);
    Object.assign(patch, { [key]: value });
  }
  return patch;
}
function finiteBetween(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}
export function normalizeSettings(input: unknown, base: Settings = defaults): Settings {
  const result = { ...base };
  if (input && typeof input === 'object') {
    for (const [key, value] of Object.entries(input)) {
      try { Object.assign(result, validatePatch({ [key]: value })); } catch { /* Keep defaults for invalid/obsolete fields. */ }
    }
  }
  return result;
}
