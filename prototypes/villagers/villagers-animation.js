/** Local coordinates, relative to ground level. */
export const villagersAnimationBounds = { left: 0, right: 38, top: -10, bottom: 1 };
export const villagersBuildDuration = 24;
const ease = (value) => { const v = Math.max(0, Math.min(1, value)); return v * v * (3 - 2 * v); };
/** Two bundled villagers build a snowman, viewed from the elevated lakeshore. */
export function drawVillagers(age, ink) {
    if (age < 0)
        return;
    const write = (x, y, s, color, alpha = 1) => {
        for (let i = 0; i < s.length; i++)
            if (s[i] !== ' ')
                ink(x + i, y, s[i], color, alpha);
    };
    // Rounded caps and broad coats are seen from behind: no frontal faces or stick bodies.
    const person = (x, y, t, alpha, helper = false) => {
        const hat = helper ? '#b584ac' : '#c96e6c', coat = helper ? '#8a9db7' : '#6f93ad', scarf = helper ? '#efc581' : '#eccd96';
        write(x, y - 4, ' .^. ', hat, alpha);
        write(x, y - 3, ' (##)', hat, alpha);
        write(x, y - 2, '/===\\', scarf, alpha);
        write(x, y - 1, '|###|', coat, alpha);
        write(x, y, Math.floor(t * 3) % 2 ? ' / \\ ' : ' /_\\ ', coat, alpha);
    };
    const ball = (x, y, large, alpha = 1) => {
        const art = large ? ['  ___  ', ' /...\\ ', ' \\___/ '] : ['  _  ', ' /:\\ ', ' \\_/ '];
        art.forEach((s, i) => write(x - (large ? 3 : 2), y - 2 + i, s, i === 1 ? '#c7dded' : '#e5f1fb', alpha));
    };
    const snowman = (x, y) => {
        write(x - 2, y - 8, ' _^_ ', '#b67b72');
        write(x - 2, y - 7, ' (:) ', '#e4f2fb');
        write(x - 3, y - 6, '--|--', '#bca891');
        write(x - 2, y - 5, '( o )', '#d7eaf6');
        write(x - 3, y - 4, '  |  ', '#d7eaf6');
        write(x - 3, y - 3, ' /...\\ ', '#cee4f3');
        write(x - 3, y - 2, '(  o  )', '#e4f2fb');
        write(x - 3, y - 1, ' \\___/ ', '#eaf6ff');
        if (Math.sin(age * 1.6) > .96)
            ink(x + 5, y - 7, '+', '#fae9b5', .7);
    };
    const fade = ease(age / .8) * (1 - ease((age - 22) / 2));
    if (age < 3) {
        person(ease(age / 3) * 8, 0, age, fade);
        return;
    }
    if (age < 12) {
        const p = ease((age - 3) / 9), x = 14 + p * 10;
        // A slight change of ground depth makes the path recede into the village.
        const y = -p * .55;
        person(x - 7, y, age, fade);
        ball(x, y + 1, p > .55);
        return;
    }
    const x = 24;
    if (age < 24)
        person(16, -.5, age, fade);
    if (age >= 18)
        snowman(x, 0);
    else {
        ball(x, 0, true);
        const p = ease((age - 12) / 4);
        ball(x - 4 + p * 4, -1 - p * 3, false);
        if (age >= 16) {
            const q = ease((age - 16) / 2);
            ball(x + 7 - q * 7, -5 - q * 2, false);
        }
    }
    if (age >= 12 && age < 24) {
        const helperFade = ease((age - 12) / 1.2) * (1 - ease((age - 22) / 2));
        const p = ease((age - 12) / 4), helperX = 33 - p * 4, helperY = .8 - p * 2;
        person(helperX, helperY, age, helperFade, true);
        if (age < 16) {
            ball(helperX + 2, helperY - 5, false, helperFade);
            write(helperX - 1, helperY - 5, '\\', '#8a9db7', helperFade);
            write(helperX + 5, helperY - 5, '/', '#8a9db7', helperFade);
        }
    }
}
