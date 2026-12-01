/** A single, sixteen-second ASCII yeti sighting. Coordinates are character cells;
 * the fir's trunk is at (0, 0), and the yeti's feet are on row 0. */
export const yetiDuration = 16;
export type YetiInk = (x: number, y: number, char: string, color: string, alpha?: number, scale?: number) => void;

const frames = [
  [
    '     .---.     ',
    '   .:/^^^\\:.   ',
    '  /:: O O ::\\  ',
    ' /::  ___  ::\\ ',
    '|::: \\_/ :::|',
    '|:::::::::::::|',
    '|::/::::::\\::|',
    '|:/::::::::\\:|',
    ' \\::::::::::/ ',
    '  |:::||:::|  ',
    '  |:::||:::|  ',
    '  /___/\\___\\ ',
  ],
  [
    '     .---.     ',
    '   .:/^^^\\:.   ',
    '  /:: O O ::\\  ',
    ' /::  ___  ::\\ ',
    '|::: \\_/ :::|',
    '|:::::::::::::|',
    '|::/::::::\\::|',
    '|:/::::::::\\:|',
    ' \\::::::::::/ ',
    '  |:::||:::|  ',
    '   \\::| |::/   ',
    '   /___|  \\__\\ ',
  ],
] as const;

/** Draw one frame. The caller should suppress marks hidden by the foreground fir. */
export function drawYeti(age: number, ink: YetiInk): void {
  if (!Number.isFinite(age) || age < 0 || age >= yetiDuration) return;
  const fade = Math.min(1, age / .7, (yetiDuration - age) / .7);
  let x: number;
  if (age < 2.5) x = -6 + age * 1.6;
  else if (age < 7) x = -2 + (age - 2.5) * 2.1;
  else if (age < 10) x = 7.45;
  else x = 7.45 - (age - 10) * 2.25;

  const walking = (age >= 2.5 && age < 7) || age >= 10;
  const frame = frames[walking ? Math.floor(age * 4) % 2 : 0];
  const left = Math.round(x);
  for (let row = 0; row < frame.length; row++) {
    for (let col = 0; col < frame[row].length; col++) {
      const char = frame[row][col];
      if (char === ' ') continue;
      const color = char === 'O' ? '#ffcf91' : char === ':' ? '#aec9dc' : char === '.' ? '#dae9f3' : '#eef7fa';
      ink(left + col, row - 11, char, color, (char === ':' ? .83 : 1) * fade);
    }
  }
  if (age >= 7 && age < 10) {
    const arm = Math.sin(age * 5) > 0 ? ['    o ', '   /  ', '  /   '] : ['  \\  ', '   \\_', '    o '];
    for (let row = 0; row < arm.length; row++) {
      for (let col = 0; col < arm[row].length; col++) {
        const char = arm[row][col];
        if (char !== ' ') ink(left + 12 + col, row - 8, char, char === 'o' ? '#e7f3fa' : '#d0e5f1', fade);
      }
    }
  }
}
