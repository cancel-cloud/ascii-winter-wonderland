export type Scene = 'alpine' | 'christmas' | 'overlook';
export type Settings = {
  density: number; brightness: number; motion: number; snow: number;
  christmasLights: number; scene: Scene; clock: string; seed: string;
  seasonal: boolean; shift: boolean; moon: 'lit' | 'dark' | 'off'; houseLights: number;
};
export const defaults: Settings = {
  density: 340, brightness: 100, motion: 1, snow: 1, christmasLights: 0.6,
  scene: 'alpine', clock: 'local', seed: 'silent-valley', seasonal: true, shift: true, moon: 'lit', houseLights: 1,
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
