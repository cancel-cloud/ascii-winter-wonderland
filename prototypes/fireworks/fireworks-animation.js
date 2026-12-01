export const fireworkVariants = ['Golden peony', 'Falling willow', 'Winter chrysanthemum', 'Twin rings', 'Crackling crown'];
export const FIREWORKS_DURATION = 15;
export const GRAND_FIREWORKS_DURATION = 900;
const DEFAULT_POINTS = [{ x: .29, y: .68 }, { x: .40, y: .58 }, { x: .53, y: .55 }, { x: .66, y: .58 }, { x: .76, y: .63 }];
const COLORS = [
    ['#ffcc6d', '#fff2c6', '#ff9c4a'],
    ['#fbe5a0', '#eac475', '#ffeccb'],
    ['#a1dcff', '#fff7df', '#c5abff'],
    ['#ff8b9b', '#d2bcff', '#fff0d6'],
    ['#ffe9a8', '#ffb971', '#ffffff'],
];
const COUNTS = [48, 40, 56, 48, 38];
const LIVES = [3.8, 5.3, 4.1, 4, 4.6];
// Short waves keep the nightly show moving for its entire fifteen seconds.
const NIGHTLY_LAUNCHES = [0, .65, 1.3, 3.8, 4.5, 5.2, 6.8, 7.5, 8.35];
// Alternate 18-second high-density and 27-second low-density waves. All
// launches are no more than 0.86 seconds apart until the natural final tail.
function grandHighWave(time) { return time >= GRAND_FIREWORKS_DURATION - 15 || time % 45 < 18; }
const GRAND_LAUNCHES = (() => {
    const times = [];
    const finalLaunch = GRAND_FIREWORKS_DURATION - 6.65;
    for (let t = 0;;) {
        times.push(t);
        const next = t + (grandHighWave(t) ? .48 : .86);
        if (next >= finalLaunch) {
            // Avoid two almost simultaneous last launches while preserving the cadence.
            if (finalLaunch - t < .4)
                times.pop();
            times.push(finalLaunch);
            return Object.freeze(times);
        }
        t = next;
    }
})();
/** Read-only schedule for timeline verification and coordination. */
export function fireworkLaunchTimes(grand) { return grand ? GRAND_LAUNCHES : NIGHTLY_LAUNCHES; }
function random(n) { const x = Math.sin(n * 127.1 + 34.8) * 43758.5453; return x - Math.floor(x); }
function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
/**
 * Draw a 15-second nightly celebration or 900-second grand celebration. `age`
 * may jump forward or backward: every spark is derived solely from that value.
 * Ground coordinates are normalized, allowing callers to select real village
 * positions. `sky` clips blooms to the skyline; `ink` renders complete launch trails.
 * The optional variant selects one of the five effects for every launch.
 */
export function drawFireworks(cols, rows, age, grand, ink, sky, launchPoints = DEFAULT_POINTS, selectedVariant) {
    if (!Number.isFinite(age) || age < 0 || cols <= 0 || rows <= 0)
        return;
    const duration = grand ? GRAND_FIREWORKS_DURATION : FIREWORKS_DURATION;
    if (age >= duration)
        return;
    const points = launchPoints.length ? launchPoints : DEFAULT_POINTS;
    const launches = grand ? GRAND_LAUNCHES : NIGHTLY_LAUNCHES;
    // Binary search and a bounded active window keep frame cost independent of
    // the fifteen-minute duration, even when seeking near the end.
    let lo = 0, hi = launches.length;
    while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (launches[mid] <= age)
            lo = mid + 1;
        else
            hi = mid;
    }
    const last = lo - 1;
    let first = last;
    while (first > 0 && age - launches[first - 1] <= 7.5)
        first--;
    first = Math.max(first, last - (grand ? 15 : 7), 0);
    for (let shot = first; shot <= last; shot++) {
        const t = age - launches[shot];
        if (t < 0 || t > 7.5)
            continue;
        // The final shell uses a complete 5.3-second bloom, so it fades naturally
        // at expiry even when the caller selects a specific variant.
        const finalShot = shot === launches.length - 1;
        const variant = Number.isInteger(selectedVariant) ? clamp(selectedVariant, 0, 4) : finalShot ? 1 : shot % 5, life = finalShot ? 5.3 : LIVES[variant], vcolors = COLORS[variant], point = points[shot % points.length];
        const startX = clamp(point.x, .1, .9) * cols, startY = clamp(point.y, .40, .85) * rows;
        const targetX = clamp(point.x + (random(shot * 43 + 2) - .5) * .07, .15, .85) * cols;
        const targetY = (.115 + random(shot * 29 + 5) * .075) * rows;
        const ascent = 1.35;
        if (t < ascent) {
            const p = t / ascent, q = 1 - (1 - p) ** 1.35, x = startX + (targetX - startX) * p, y = startY - (startY - targetY) * q;
            const plot = ink;
            for (let k = 6; k > 0; k--)
                plot(x + Math.sin(k * 2 + shot) * cols * .0018, y + k * rows * .0106, k % 2 ? '.' : ':', k < 3 ? '#ffecc5' : '#eda357', (.8 - k * .1) * (1 - p * .45));
            plot(x, y, '*', '#fff9df', 1, 1.3);
            plot(x, y + rows * .015, '|', '#ffd582', .9);
            continue;
        }
        const u = (t - ascent) / life;
        if (u > 1)
            continue;
        if (u < .13) {
            const flash = 1 - u / .13;
            sky(targetX, targetY, '*', '#fff9e2', flash, 1.5);
            sky(targetX - 1, targetY, '+', '#fff9e2', flash, 1.3);
            sky(targetX + 1, targetY, '+', '#fff9e2', flash, 1.3);
            sky(targetX, targetY - 1, '.', '#fff9e2', flash);
            sky(targetX, targetY + 1, '.', '#fff9e2', flash);
        }
        const ease = 1 - Math.exp(-u * 3.1), fade = Math.min(1, (1 - u) * 2.1), gravity = (variant === 1 ? .164 : .074) * rows * u * u, count = COUNTS[variant];
        const radius = (variant === 1 ? .055 : variant === 2 ? .071 : variant === 4 ? .058 : .065) * cols * (grand && grandHighWave(launches[shot]) ? 1.23 : 1);
        for (let i = 0; i < count; i++) {
            const ring = variant === 3 && i >= count / 2 ? 1 : 0, n = ring ? i - count / 2 : i, ringCount = variant === 3 ? count / 2 : count;
            const angle = n / ringCount * Math.PI * 2 + (ring ? .14 : 0), noise = .88 + random(shot * 108 + i) * .24;
            const ray = variant === 2 ? (i % 2 ? .80 : 1.10) : 1;
            const distance = radius * ease * (variant === 3 ? (ring ? .58 : 1) : noise * ray);
            const x = targetX + Math.cos(angle) * distance * 1.65, y = targetY + Math.sin(angle) * distance * .61 * (rows / cols) * 2.95 + gravity;
            const alpha = fade * (.68 + random(i * 17 + shot) * .32), color = vcolors[(i + (ring ? 1 : 0)) % vcolors.length];
            if (variant !== 3) {
                for (let k = 1; k <= 3; k++) {
                    const q = Math.max(0, u - k * (variant === 1 ? .12 : .08)), spread = radius * (1 - Math.exp(-q * 3.1)) * noise * ray;
                    const tx = targetX + Math.cos(angle) * spread * 1.65, ty = targetY + Math.sin(angle) * spread * .61 * (rows / cols) * 2.95 + (variant === 1 ? .164 : .074) * rows * q * q;
                    sky(tx, ty, k === 3 ? '.' : "'", color, alpha * (.36 - k * .07));
                }
            }
            sky(x, y, u < .3 ? '*' : u < .65 ? (i % 3 ? '+' : '*') : (i % 4 ? '.' : "'"), color, alpha, 1.08);
            if (variant === 4 && u > .28 && u < .86 && random(i * 23 + Math.floor(t * 5)) > .52)
                sky(x + (random(i * 3) - .5) * cols * .014, y + (random(i * 5) - .5) * rows * .025, i % 2 ? '+' : '.', '#fff9da', alpha * .8);
        }
    }
}
