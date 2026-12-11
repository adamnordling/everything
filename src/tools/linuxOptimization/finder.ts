// "Find your distro": what the user does and knows, then every distro ranked for them.
import { link, note, warn } from '../windowsOptimization/ui';
import {
    type Match,
    type Profile,
    type Use,
    DISTROS,
    EXPERIENCE,
    LOOKS,
    UPDATES,
    USES,
    isNvidia,
    rankDistros
} from './data';
import { classifyDistro } from './detect';
import { LOGO_PATHS } from './logos';

const STEP = 6;
/** How many are on screen; a view setting, so it is not saved. */
let shown = STEP;

/** Things worth knowing before switching, per use. */
const CAVEATS: Partial<Record<Use, string>> = {
    everyday:
        '<strong>Office:</strong> Microsoft Office does not install on Linux. Use it in the browser, or OnlyOffice or LibreOffice. Some banking or ID apps are Windows-only.',
    gaming: '<strong>Anti-cheat:</strong> games with kernel-level anti-cheat mostly do not run on Linux, including Valorant and League of Legends (Vanguard), recent Call of Duty and Battlefield, and FACEIT. Fortnite arrived as a beta in December 2026: it needs Secure Boot, is verified on Ubuntu, Fedora, Bazzite and CachyOS, and does not run on Steam Deck. Check areweanticheatyet.com before switching.',
    dev: '<strong>Programming:</strong> Visual Studio does not run on Linux (VS Code and Rider do), and building iOS apps still needs a Mac.',
    audio: '<strong>Audio:</strong> check that your interface, DAW and plugins support Linux. Ableton Live, FL Studio and many VST plugins have no Linux version.',
    creative:
        '<strong>Creative work:</strong> Adobe and Affinity apps do not run natively. DaVinci Resolve (fussy about drivers), Kdenlive, GIMP, Krita and Inkscape do.',
    server: '<strong>Servers:</strong> pick a fixed release over a rolling one, and set up automatic security updates and backups.',
    privacy:
        '<strong>Privacy:</strong> no distro makes you anonymous by itself. For anonymity start Tails from a USB stick.',
    security: '<strong>Security testing:</strong> only test systems you own or have written permission to test.',
    learn: '<strong>Learning:</strong> try the hard ones in a virtual machine first, so a mistake costs nothing.',
    'old-pc':
        '<strong>Old PCs:</strong> a light distro helps, but modern websites are still heavy. An SSD and more memory matter most.'
};

function warnings(p: Profile): string {
    const list = p.uses.map(u => CAVEATS[u]).filter((c): c is string => Boolean(c));
    if (isNvidia(p.gpu) && p.hybrid) {
        list.push(
            '<strong>Laptop graphics:</strong> switching between two graphics chips can need extra setup and costs battery life.'
        );
    }
    if (p.dualboot === 'yes') {
        list.push('<strong>Dual boot:</strong> back up first, and keep your BitLocker recovery key at hand.');
    }
    return list.map(c => warn(c)).join('');
}

const chip = (key: string, label: string, active: boolean): string =>
    `<button type="button" class="preset-chip-btn${active ? ' active' : ''}" aria-pressed="${String(active)}" data-finder="${key}">${label}</button>`;

const question = (
    title: string,
    prefix: string,
    options: Record<string, string>,
    active: (id: string) => boolean
): string =>
    `<div class="lo-chips" role="group" aria-label="${title}">
        <span class="wo-step-title">${title}</span>
        ${Object.entries(options)
            .map(([id, label]) => chip(`${prefix}:${id}`, label, active(id)))
            .join('')}
    </div>`;

const logo = ([key, color]: [string, string]): string =>
    `<svg class="lo-logo" viewBox="0 0 24 24" fill="${color}" aria-hidden="true"><path d="${LOGO_PATHS[key] ?? ''}"/></svg>`;

function card(m: Match, rank: number, p: Profile): string {
    const d = DISTROS[m.id];
    const chosen = p.distro === m.id;
    // From the scan, not the choice: the user may be looking at moving to another one
    const current = classifyDistro(p.scan['DISTRO'] ?? '', p.scan['LIKE'] ?? '', p.scan['VARIANT']) === m.id;
    const tags = [rank === 1 ? 'Best match' : '', current ? 'Detected on this PC' : ''].filter(Boolean);
    const facts: Array<[string, string]> = [
        ['Better at', d.better],
        ['Worse at', d.worse],
        ['Why this over that', d.versus],
        ['Under the hood', d.tech]
    ];
    return `<li class="lo-distro${chosen ? ' is-chosen' : ''}">
        <div class="lo-name">
            <span class="lo-rank font-mono">${String(rank)}</span>
            ${logo(d.logo)}
            <strong class="wo-step-title">${d.name}</strong>
            ${tags.map(t => `<span class="status-indicator on">${t}</span>`).join('')}
        </div>
        ${m.blocker ? warn(m.blocker, 'danger') : ''}
        ${note(d.about)}
        <ul class="lo-reasons" aria-label="For your setup">
            ${m.pros.map(r => `<li class="is-pro">${r}</li>`).join('')}
            ${m.cons.map(r => `<li class="is-con">${r}</li>`).join('')}
        </ul>
        <dl class="lo-facts">${facts.map(([term, text]) => `<dt>${term}</dt><dd>${text}</dd>`).join('')}</dl>
        <div class="links-action-bar">
            <button type="button" class="btn-action-pill${chosen ? ' highlight' : ''}" aria-pressed="${String(chosen)}" data-finder="pick:${m.id}">${chosen ? '✓ Chosen' : 'Choose'}</button>
            ${link('Download', d.url)}
        </div>
    </li>`;
}

export function renderFinder(p: Profile): string {
    const ranked = rankDistros(p);
    const rank = ranked.findIndex(m => m.id === p.distro) + 1;
    const chosen =
        p.distro === 'unknown'
            ? ''
            : ` You chose <strong>${DISTROS[p.distro].name}</strong>, number ${String(rank)} for you.`;
    const hardware = p.gpu === 'unknown' && !p.ram ? ' Scan or set your hardware above for a sharper ranking.' : '';
    const left = ranked.length - shown;

    return `
        ${question('What do you do on it? Pick any.', 'use', USES, id => p.uses.includes(id as Use))}
        ${question('How well do you know Linux?', 'exp', EXPERIENCE, id => p.experience === id)}
        ${question('How should it look?', 'look', LOOKS, id => p.look === id)}
        ${question('Newest features, or few changes?', 'upd', UPDATES, id => p.updates === id)}
        ${warnings(p)}
        ${note(`All ${String(ranked.length)} distros, ranked for your answers and hardware. <strong>Choose</strong> one and the steps below follow it.${chosen}${hardware}`)}
        <ol class="lo-distros">${ranked
            .slice(0, shown)
            .map((m, i) => card(m, i + 1, p))
            .join('')}</ol>
        <div class="lo-more">
            <button type="button" class="btn-action-pill" data-finder="more">${left > 0 ? `Show more (${String(left)} left)` : 'Show less'}</button>
        </div>`;
}

/** The profile change for a clicked finder button; clicking the chosen distro again releases it. */
export function applyFinder(p: Profile, action: string): Partial<Profile> {
    const [kind, value = ''] = action.split(':');
    if (kind === 'more') shown = shown < Object.keys(DISTROS).length ? shown + STEP : STEP;
    if (kind === 'use' && value in USES) {
        const use = value as Use;
        return { uses: p.uses.includes(use) ? p.uses.filter(u => u !== use) : [...p.uses, use] };
    }
    if (kind === 'exp' && value in EXPERIENCE) return { experience: value as Profile['experience'] };
    if (kind === 'look' && value in LOOKS) return { look: value as Profile['look'] };
    if (kind === 'upd' && value in UPDATES) return { updates: value as Profile['updates'] };
    if (kind === 'pick' && value in DISTROS) {
        return { distro: p.distro === value ? 'unknown' : (value as Profile['distro']) };
    }
    return {};
}
