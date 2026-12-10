// First boot: restore point, drivers and graphics settings.
import { escapeHtml as esc } from '../../core/dom';
import { GPU_FAMILIES, type Profile, isAmdCpu, isLegacyGpu, isReady } from './hardwareData';
import { isHybrid, renderGraphicsSettings } from './graphicsSettings';
import { adaptersOf, driverAdvice } from './gpuDrivers';
import { DDU_URL, command, link, list, needsHardware, note, step, undo, warn } from './ui';

/** Vendors whose driver the user downloads, and therefore cleans out first. */
function dduVendors(p: Profile): string[] {
    const vendors = adaptersOf(p)
        .filter(a => {
            const advice = driverAdvice(p, a.id, a.name);
            return advice && !advice.builtIn;
        })
        .map(a => GPU_FAMILIES[a.id].vendor);
    // Without a scan only the main card is known; a hybrid laptop has a second one
    if (vendors.length && isHybrid(p) && !p.scan['GPU']) vendors.push(isAmdCpu(p.cpu) ? 'amd' : 'intel');
    return [...new Set(vendors)].map(v => (v === 'nvidia' ? 'NVIDIA' : v === 'amd' ? 'AMD' : 'Intel'));
}

/** What to have on disk before going offline. */
function ready(p: Profile): string {
    const rows = adaptersOf(p).map(({ name, id }) => {
        const advice = driverAdvice(p, id, esc(name));
        if (!advice || advice.builtIn) return '';
        return `<div class="wo-download"><span><strong>${esc(name)} driver</strong><small>${advice.version}</small></span><div class="links-action-bar">${advice.links.map(([label, url]) => link(label, url)).join('')}</div></div>`;
    });
    if (!rows.some(Boolean)) return '';
    return step(
        'Have these ready first',
        `${note('Put them all in one folder, for example <code>C:\\Drivers</code> (copy it over from your USB stick). Missing one? Download it before you start, because you will be offline.')}
        ${rows.join('')}
        <div class="wo-download"><span><strong>DDU</strong><small>Run the downloaded file to unpack it into the same folder.</small></span><div class="links-action-bar">${link('Download DDU', DDU_URL)}</div></div>`
    );
}

function ddu(p: Profile): string {
    const vendors = dduVendors(p);
    if (!vendors.length) {
        return note(
            'Nothing to clean: your graphics uses the driver Windows installs itself. Skip DDU, because it would remove it.'
        );
    }
    const clean = vendors
        .map(
            (v, i) =>
                `<strong>${v}</strong> ➔ <em>${i === vendors.length - 1 ? 'Clean and restart' : 'Clean and do not restart'}</em>`
        )
        .join(', then ');

    return (
        note(
            'Windows may already have put its own graphics driver in, and old leftovers cause crashes and stutter. DDU removes all of it, so your driver goes onto a clean system. Do this even after a fresh install.'
        ) +
        list(
            [
                '<strong>Go offline now:</strong> unplug the network cable and turn Wi-Fi off. Stay offline until the new driver is installed, or Windows Update slips in its own.',
                'Know your account password (a PIN may not be accepted) and, if BitLocker is on, have the recovery key on another device.',
                'Hold <kbd>Shift</kbd> and click Start ➔ Power ➔ Restart. Then Troubleshoot ➔ Advanced options ➔ Startup Settings ➔ Restart ➔ press <kbd>4</kbd> (Safe Mode).',
                'Open the DDU folder and run <strong>Display Driver Uninstaller</strong>. Close the options window if one appears.',
                `On the right choose device type <strong>GPU</strong>, then clean every graphics maker in your PC: ${clean}.`,
                'The PC restarts into normal Windows by itself. Then install the new drivers (next step).'
            ],
            'ol'
        ) +
        warn(
            '<strong>This is normal:</strong> the screen flickers, goes black for a few seconds, or comes back in low resolution with everything large. Wait a minute and do not turn the PC off. It sharpens once the new driver is in.',
            'info'
        ) +
        note(
            'If DDU offered to stop Windows Update from downloading drivers and you accepted, you can switch that off again in DDU’s options later.'
        )
    );
}

export function renderDrivers(p: Profile): string {
    if (!isReady(p)) return needsHardware();
    const g = GPU_FAMILIES[p.gpu];
    const hybrid = isHybrid(p);
    const oldCpu = p.cpu === 'intel-old' || p.cpu === 'amd-old';

    let chipset =
        '<strong>Chipset:</strong> run the Intel chipset and Management Engine installers from your maker’s page, then restart.';
    if (oldCpu) {
        chipset =
            '<strong>Chipset:</strong> Windows has these built in for hardware this age. Right-click Start ➔ Device Manager and only install what shows a yellow warning.';
    } else if (isAmdCpu(p.cpu)) {
        chipset = '<strong>Chipset:</strong> run the AMD chipset installer, then restart.';
    }

    const order = list(
        [
            chipset,
            hybrid &&
                '<strong>Built-in graphics</strong> next (the Intel or AMD one), then restart. This order matters on laptops.',
            `<strong>Graphics card:</strong> run the ${g.name} driver you downloaded in section 1, then restart.`,
            g.vendor === 'nvidia' &&
                !isLegacyGpu(p.gpu) &&
                'In the NVIDIA installer choose <strong>NVIDIA Graphics Driver</strong> only (not the NVIDIA App), then Custom ➔ <em>Perform a clean installation</em>.',
            g.vendor === 'amd' && 'In the AMD installer choose <strong>Minimal Install</strong>.',
            hybrid &&
                g.vendor === 'nvidia' &&
                'If NVIDIA’s installer says no compatible hardware, use your laptop maker’s driver.',
            '<strong>Network, audio</strong> and (on laptops) <strong>touchpad and hotkeys</strong>.',
            'Now go back online.',
            'Check Device Manager: no yellow warning signs means you are done.',
            p.cpu === 'amd-x3d-dual' &&
                'Keep <strong>Xbox Game Bar</strong> installed: AMD uses it to put games on the cores with the extra cache.',
            p.cpu === 'intel-ultra' && 'Core Ultra: also install the NPU driver from your maker.'
        ],
        'ol'
    );

    const lockDrivers = p.form === 'desktop' && p.maker !== 'oem' && !g.integrated && g.panel !== null;
    const policyKey = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate';

    return `
        ${hybrid ? warn(`<strong>Laptop with two graphics chips:</strong> the built-in one drives your screen and the ${g.name} runs games. Never disable the built-in one.`, 'info') : ''}
        ${ready(p)}
        ${step(
            '1. Create a restore point',
            note(
                'A snapshot you can go back to if a driver or tweak causes trouble. Run this before changing anything.'
            ) +
                command(
                    'PowerShell (Admin)',
                    "Enable-ComputerRestore -Drive 'C:\\'; Checkpoint-Computer -Description 'FreshInstall' -RestorePointType 'MODIFY_SETTINGS'"
                ) +
                undo(
                    'Press <kbd>Win</kbd>+<kbd>R</kbd>, run <code>SystemPropertiesProtection</code> and click System Restore.'
                )
        )}
        ${step('2. Remove old graphics drivers with DDU', ddu(p))}
        ${step('3. Install drivers in this order', note('Still offline, back in normal Windows:') + order + `<div class="links-action-bar">${link('Official graphics driver page', g.url)}</div>`)}
        ${step(
            '4. Windows Update and drivers',
            lockDrivers
                ? note(
                      'Optional. Windows Update sometimes replaces the graphics driver you chose with an older one. This stops it from delivering drivers; you then update them yourself.'
                  ) +
                      command(
                          'Command Prompt (Admin)',
                          `reg add "${policyKey}" /v ExcludeWUDriversInQualityUpdate /t REG_DWORD /d 1 /f`
                      ) +
                      undo(
                          'Lets Windows Update deliver drivers again.',
                          `reg delete "${policyKey}" /v ExcludeWUDriversInQualityUpdate /f`
                      )
                : note(
                      'Nothing to do here: leave Windows Update delivering drivers. On laptops, brand PCs and older hardware it is often the only source for some of them.'
                  )
        )}
        ${renderGraphicsSettings(p)}`;
}
