export type AsciiPortrait = { lines: string[]; colors: string[][] };
export type WinterEvent = { id: string; kind: 'skater' | 'santa' | 'portrait' | 'banner'; startsAt: number; expiresAt: number; durationSeconds: number; count?: number; passes?: number; text?: string; portrait?: AsciiPortrait };
