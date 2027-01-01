// Stands in for the engine's icon-art.js (scripts/build.mjs registers this file under that name and
// the original as classic-icon-art.js). icon-page.js reads the sets below once, at load time, so a
// theme is switched by refilling the same objects: call useTheme() before each search.

const classic = require('./classic-icon-art.js');
const taiwan = require('./taiwan-art.js');

const pick = (set, names) => Object.fromEntries(names.map((name) => [name, set[name]]));

const THEMES = {
    classic,
    taiwan: {
        // Taiwan icons, with a few plain shapes from the classic set so that every cell has a choice.
        ICONS: { ...taiwan.ICONS, ...pick(classic.ICONS, ['heart', 'star', 'smile', 'sun', 'moon', 'leaf', 'umbrella', 'fish', 'balloon']) },
        SMALL: classic.SMALL,
        WIDE: { ...taiwan.WIDE, ...pick(classic.WIDE, ['bicycle']) },
        TALL: { ...taiwan.TALL, ...pick(classic.TALL, ['pineapple', 'lighthouse']) },
        HOSTS: { ...taiwan.HOSTS, ...pick(classic.HOSTS, ['flower', 'bigsun']) },
    },
};

const live = { ICONS: {}, SMALL: {}, WIDE: {}, TALL: {}, HOSTS: {} };
let current = null;

/** Makes `name` ('classic' or 'taiwan') the set that icon pages are drawn from. */
function useTheme(name) {
    const theme = THEMES[name] ? name : 'classic';
    if (theme === current) return;
    for (const [kind, set] of Object.entries(live)) {
        for (const key of Object.keys(set)) delete set[key];
        Object.assign(set, THEMES[theme][kind]);
    }
    current = theme;
}
useTheme('classic');

module.exports = { ...live, THEMES, useTheme };
