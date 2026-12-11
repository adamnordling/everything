// The picker, the settings checklist and the app lists.
import { command, link, list, note, step, undo, warn } from '../windowsOptimization/ui';
import { brandColumns, syncColumns } from '../phoneOptimization/brandColumns';
import { type PlatformId, type Profile, APPS, BLOAT, BRANDS, LEVELS, PLATFORMS } from './data';
import { LOGO_PATHS } from './logos';
import { type Model, MODELS } from './models';
import { type Group, settingsFor } from './settings';

const modelOf = (p: Profile): Model | undefined => MODELS[p.brand].find(m => m.id === p.model);
const platformOf = (p: Profile): PlatformId => modelOf(p)?.platform ?? BRANDS[p.brand].platform;

const logo = ([key, color]: [string, string]): string =>
    `<svg class="lo-logo" viewBox="0 0 24 24" fill="${color}" aria-hidden="true"><path d="${LOGO_PATHS[key] ?? ''}"/></svg>`;

export function renderBrands(): string {
    return brandColumns(
        'Which TV or streaming box do you have?',
        Object.entries(BRANDS).map(([id, brand]) => ({
            id,
            name: brand.name,
            logo: logo(brand.logo),
            models: MODELS[id as keyof typeof MODELS]
        }))
    );
}

export function syncBrands(root: HTMLElement, p: Profile, open: Profile['brand'] | null): void {
    syncColumns(root, { brand: p.brand, model: p.model, name: modelOf(p)?.name ?? '' }, open);
}

export function renderPicker(p: Profile): string {
    const model = modelOf(p);
    return `
        ${note(`Software: <strong>${PLATFORMS[platformOf(p)].name}</strong>${model ? '' : ' (usual for this make). Pick your model to get its exact settings.'}`)}
        ${model?.traits.includes('old') ? warn('Older model: few or no updates. A new streaming stick in an HDMI port is the cheapest big upgrade.') : ''}`;
}

function groupsFor(p: Profile): Group[] {
    const model = modelOf(p);
    const platform = platformOf(p);
    const groups = settingsFor({
        brand: p.brand,
        platform,
        box: BRANDS[p.brand].box === true,
        has: trait => model?.traits.includes(trait) ?? false
    });
    const { dns } = PLATFORMS[platform];
    if (dns) {
        groups.push({
            title: 'Network',
            path: dns,
            items: [
                [
                    'DNS server',
                    '94.140.14.14',
                    'AdGuard: blocks many ads and trackers. 9.9.9.9 (Quad9) blocks malware only.'
                ]
            ]
        });
    }
    return groups;
}

// A tick belongs to the software, so it survives switching between similar models
const keyOf = (p: Profile, group: Group, name: string): string => `${platformOf(p)}|${group.title}|${name}`;

export function progressText(p: Profile): string {
    const keys = groupsFor(p).flatMap(group => group.items.map(([name]) => keyOf(p, group, name)));
    return `${String(keys.filter(key => p.done.includes(key)).length)} of ${String(keys.length)} done`;
}

export function renderSettings(p: Profile): string {
    const groups = groupsFor(p)
        .map(group =>
            step(
                group.title,
                `${note(group.path)}
                <div class="tv-settings">${group.items
                    .map(([name, value, why]) => {
                        const key = keyOf(p, group, name);
                        return `<label class="tv-setting">
                            <input type="checkbox" data-done="${key}"${p.done.includes(key) ? ' checked' : ''}>
                            <span class="tv-name">${name}${why ? `<small>${why}</small>` : ''}</span>
                            <strong class="tv-value">${value}</strong>
                        </label>`;
                    })
                    .join('')}</div>`
            )
        )
        .join('');
    return `
        <div class="wo-row"><span class="wo-note" id="tv-progress" role="status">${progressText(p)}</span><button type="button" class="btn-text-link" data-reset>Clear ticks</button></div>
        ${groups}
        ${PLATFORMS[platformOf(p)].dns ? '' : warn('<strong>This TV can’t access this:</strong> it has no DNS setting. Set DNS on your router instead.', 'info')}`;
}

function computerSteps(p: Profile): string {
    const platform = platformOf(p) === 'firetv' ? 'firetv' : 'google';
    const rows = BLOAT[platform]
        .map(
            ([pkg, what, without]) =>
                `<div>${command(what, `adb shell pm disable-user --user 0 ${pkg}`)}
                ${note(`${without} <button type="button" class="btn-text-link copy-btn-trigger" data-copy="adb shell pm enable ${pkg}">Copy restore command</button>`)}</div>`
        )
        .join('');
    const unlock =
        platform === 'firetv'
            ? 'My Fire TV ➔ About: press OK on the device name seven times, then Developer Options ➔ ADB debugging.'
            : 'System ➔ About: press OK on “Android TV OS build” seven times, then Developer options ➔ USB or wireless debugging.';
    const extra =
        platform === 'firetv'
            ? command('Faster animations', 'adb shell settings put global window_animation_scale 0.5')
            : `${command('Encrypted DNS (AdGuard)', 'adb shell settings put global private_dns_specifier dns.adguard-dns.com')}
               ${command('Switch encrypted DNS on', 'adb shell settings put global private_dns_mode hostname')}
               ${undo('Return DNS to automatic.', 'adb shell settings put global private_dns_mode opportunistic')}`;
    return [
        step(
            'Connect with ADB',
            `${warn('<strong>Debugging lets a computer control the TV.</strong> Use your own computer and network, and turn it off afterwards. Never disable the launcher, Settings, TV input or remote services.', 'danger')}
            ${list([unlock, 'Find the TV’s IP address in its network settings.', 'Run this and accept the prompt on the TV.'], 'ol')}
            ${command('Terminal on your computer', 'adb connect TV-IP-ADDRESS:5555')}
            ${note('Wireless debugging on newer versions shows its own port and needs <code>adb pair</code> first.')}
            <div class="links-action-bar">${link('platform-tools', 'https://developer.android.com/tools/releases/platform-tools')}</div>`
        ),
        step('Disable preinstalled apps', rows),
        step('Extra tweaks', extra)
    ].join('');
}

export function renderRemove(p: Profile): string {
    const platform = PLATFORMS[platformOf(p)];
    const byRemote = step(
        'With the remote',
        `${note(platform.remove)}
        ${list(platform.clutter.map(([name, why]) => `<strong>${name}.</strong> ${why}`))}`
    );
    if (!platform.adb) {
        return (
            byRemote +
            warn('<strong>This TV can’t access this:</strong> built-in apps cannot be removed from a computer.', 'info')
        );
    }
    const levels = Object.entries(LEVELS)
        .map(
            ([id, label]) =>
                `<button type="button" class="preset-chip-btn${p.level === id ? ' active' : ''}" aria-pressed="${String(p.level === id)}" data-pick="level:${id}">${label}</button>`
        )
        .join('');
    return `${byRemote}
        <div class="lo-chips tv-levels" role="group" aria-label="How far will you go?">${levels}</div>
        ${p.level === 'computer' ? computerSteps(p) : ''}`;
}

export function renderInstall(p: Profile): string {
    const platform = platformOf(p);
    const rows = APPS.filter(app => app.on.includes(platform))
        .map(
            app =>
                `<div class="wo-download"><span><strong>${app.name}</strong><small>${app.why}</small></span><div class="links-action-bar">${link('Get', app.url)}</div></div>`
        )
        .join('');
    return `
        ${rows || note(`No extra apps worth recommending for ${PLATFORMS[platform].name}.`)}
        ${warn('Never install “free TV”, IPTV or cracked apps: they are a common way TVs and boxes get malware.')}`;
}
