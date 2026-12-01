export const newYearEntranceSeconds = 12;
/** A larger sky message flies in from the left, holds in the center, then flies out to the right. */
export function drawNewYearBanner(cols, rows, age, ink, durationSeconds = 900) {
    if (age < 0 || age >= durationSeconds)
        return;
    const message = 'HAPPY NEW YEAR', scale = Math.max(3, cols / 52), width = message.length * scale, center = (cols - width) / 2;
    const progress = Math.min(1, Math.max(0, age / newYearEntranceSeconds)), ease = 1 - (1 - progress) ** 3;
    const exit = Math.max(0, Math.min(1, (age - (durationSeconds - newYearEntranceSeconds)) / newYearEntranceSeconds));
    const x = -width + (center + width) * ease + (cols + scale - center) * exit * exit, y = rows * .12 + Math.sin(age * .3) * (1 - progress);
    for (let i = 0; i < message.length; i++)
        if (message[i] !== ' ')
            ink(x + i * scale, y, message[i], i % 2 ? '#ffe4a0' : '#b0e9e3', .95, scale);
}
