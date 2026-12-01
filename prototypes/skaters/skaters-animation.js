export const skaterRoutes = [
    'Lakeside circuit', 'Long diagonal', 'Wide figure eight', 'North shore sweep', 'South shore sweep',
    'Twin arcs', 'Winding S', 'Long traverse', 'Snowflake loop', 'Slow waltz',
    'Eastward loop', 'Westward loop', 'Crossing ribbons', 'Dancing curves', 'Broad crescent',
    'Double turn', 'Ice ribbons', 'Diamond glide', 'Open wings', 'Moonlit circuit'
];
const tau = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
function hash(s) { let h = 2166136261; for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
} h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return h >>> 0; }
function random(seed, n) { return hash(seed + ':' + n) / 4294967296; }
/** Authored smooth, closed paths in canvas-normalized coordinates before lake fitting. */
export function skaterRoutePoint(route, progress) {
    const t = progress * tau, s = Math.sin(t), c = Math.cos(t), s2 = Math.sin(2 * t), c2 = Math.cos(2 * t), s3 = Math.sin(3 * t), c3 = Math.cos(3 * t);
    let x = 0, y = 0;
    switch (skaterRoutes.indexOf(route)) {
        case 0:
            x = .187 * c;
            y = .091 * s;
            break;
        case 1:
            x = .190 * c + .020 * s2;
            y = .068 * c + .035 * s;
            break;
        case 2:
            x = .180 * s;
            y = .086 * s2;
            break;
        case 3:
            x = .185 * c;
            y = -.035 + .058 * s + .015 * c2;
            break;
        case 4:
            x = .185 * c;
            y = .035 + .058 * s - .015 * c2;
            break;
        case 5:
            x = .176 * c + .035 * c3;
            y = .075 * s + .020 * s2;
            break;
        case 6:
            x = .192 * c;
            y = .043 * s + .062 * s2;
            break;
        case 7:
            x = .192 * c + .020 * s3;
            y = .072 * c + .025 * s3;
            break;
        case 8:
            x = .148 * c + .044 * c3;
            y = .065 * s + .024 * s3;
            break;
        case 9:
            x = .170 * c + .024 * s2;
            y = .080 * s + .018 * s3;
            break;
        case 10:
            x = .035 + .145 * c + .022 * s2;
            y = .087 * s;
            break;
        case 11:
            x = -.035 + .145 * c - .022 * s2;
            y = .087 * s;
            break;
        case 12:
            x = .180 * s + .020 * s3;
            y = .070 * s2 + .018 * c;
            break;
        case 13:
            x = .175 * c + .020 * c3;
            y = .055 * s + .036 * s2;
            break;
        case 14:
            x = .19 * c;
            y = .066 * c2 + .028 * s;
            break;
        case 15:
            x = .170 * c + .028 * c3;
            y = .083 * s2;
            break;
        case 16:
            x = .185 * s + .020 * s3;
            y = .060 * s2 + .025 * c3;
            break;
        case 17:
            x = .175 * c + .021 * c3;
            y = .085 * s + .016 * s3;
            break;
        case 18:
            x = .190 * s;
            y = .055 * c + .042 * c2;
            break;
        default:
            x = .185 * c + .020 * s2;
            y = .090 * s + .014 * s3;
    }
    return { x: .64 + x, y: .765 + y };
}
/** Fixed event seeds select repeatable routes, with route-N available to inspect one. */
export function skaterRouteForSeed(seed) {
    const s = String(seed), forced = /^route-(\d+)$/.exec(s);
    return skaterRoutes[forced ? Number(forced[1]) % skaterRoutes.length : hash(s) % skaterRoutes.length];
}
export function skaterPosition(route, age, duration, phase = 0) {
    return skaterRoutePoint(route, phase + age / Math.max(1, duration));
}
/** Keep the entire body inside the supplied irregular water mask at all densities. */
export function fitSkaterToLake(p, cols, rows, water) {
    const center = { x: .64, y: .765 };
    const size = (y) => clamp(.65 + (y - .64) * 1.15, .62, 1.0);
    const at = (f) => ({ x: center.x + (p.x - center.x) * f, y: center.y + (p.y - center.y) * f });
    // The irregular shore is not convex: corners alone can miss an indentation.
    // Sample the whole buffered silhouette, including its moving limbs and wake.
    const fits = (q) => { const s = size(q.y); for (const oy of [-6, -4, -2, 0, 2])
        for (const ox of [-4, -2, 0, 2, 4])
            if (!water(q.x + ox * s / cols, q.y + oy * s / rows))
                return false; return true; };
    if (fits(p))
        return { ...p, scale: size(p.y) };
    let lo = 0, hi = 1;
    for (let k = 0; k < 10; k++) {
        const m = (lo + hi) / 2;
        if (fits(at(m)))
            lo = m;
        else
            hi = m;
    }
    const q = at(lo * .997);
    return { ...q, scale: size(q.y) };
}
/** Up to 25 individually routed, animated people on the real lake. */
export function drawSkaters(cols, rows, age, duration, count, seed, ink, water) {
    if (age < 0 || duration <= 0 || age >= duration || cols <= 0 || rows <= 0)
        return;
    const total = Math.min(25, Math.max(1, Math.floor(count))), event = String(seed), forced = /^route-\d+$/.test(event);
    const alpha = smooth(age / 2) * smooth((duration - age) / 3);
    for (let i = 0; i < total; i++) {
        const key = event + ':' + i, route = forced ? skaterRouteForSeed(event) : skaterRoutes[Math.floor(random(key, 1) * skaterRoutes.length)];
        const speed = 22 + random(key, 2) * 41, phase = random(key, 3), reverse = random(key, 4) < .5 ? -1 : 1;
        const progress = phase + reverse * age / speed;
        const p = fitSkaterToLake(skaterRoutePoint(route, progress), cols, rows, water);
        const q = fitSkaterToLake(skaterRoutePoint(route, progress + reverse * .002), cols, rows, water);
        const x = p.x * cols, y = p.y * rows, s = p.scale, dx = q.x - p.x, dy = q.y - p.y;
        const right = dx >= 0, pace = age * (3.3 + random(key, 5) * 1.7) + i * 2.7;
        const stride = Math.sin(pace), bob = Math.sin(pace * 2) * .10, lean = clamp(dx * 320, -.5, .5) + Math.sin(pace * .5) * .12;
        const turn = Math.abs(dx) < .0008 && Math.abs(dy) > .0001, coat = ['#8cafd1', '#a5c9d6', '#b18da8', '#9ab0d4', '#a8b7b0'][i % 5], hat = ['#d78388', '#e4b96c', '#b7a3d8', '#dfab86', '#8ec6bc'][i % 5];
        const mark = (ox, oy, c, color, a = 1) => ink(x + (ox + lean) * s, y + (oy + bob) * s, c, color, alpha * a, s);
        // Body follows a subtle lean; arms, scarf, head and legs each move independently.
        mark(-1, -4, '.', hat);
        mark(0, -4, turn ? '^' : '-', hat);
        mark(1, -4, '.', hat);
        mark(-1, -3, '(', hat);
        mark(0, -3, '#', hat);
        mark(1, -3, ')', hat);
        mark(-1, -2, right ? '/' : '<', coat);
        mark(0, -2, '#', coat);
        mark(1, -2, right ? '>' : '\\', coat);
        mark(right ? 2 : -2, -2 + stride * .22, right ? (stride > 0 ? '/' : '-') : (stride > 0 ? '\\' : '-'), coat, .9);
        mark(right ? -1 : 1, -1, '=', hat, .9);
        mark(0, -1, '#', coat);
        mark(1, -1, '|', coat);
        mark(-1 + stride * .4, 0, stride > 0 ? '/' : '_', '#d8ebf8');
        mark(1 - stride * .4, 0, stride > 0 ? '_' : '\\', '#d8ebf8');
        // A short wake follows the previous trajectory without drawing over shore.
        const trail = fitSkaterToLake(skaterRoutePoint(route, progress - reverse * .012), cols, rows, water);
        for (let n = 1; n <= 3; n++) {
            const tx = (p.x + (trail.x - p.x) * n / 4) * cols, ty = (p.y + (trail.y - p.y) * n / 4) * rows + s;
            if (water(tx / cols, ty / rows))
                ink(tx, ty, n % 2 ? '_' : '.', '#afcfe5', alpha * (.16 - n * .03), s * .8);
        }
    }
}
