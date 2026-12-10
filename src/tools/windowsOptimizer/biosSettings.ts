// BIOS settings for this exact setup: board maker, chipset, processor, graphics and what the scan reported.
// Menu paths are the usual ones per brand; firmware versions move things around.
import { escapeHtml as esc } from '../../core/dom';
import { GPU_FAMILIES, type Profile, isAmdCpu, isLegacyGpu } from './hardwareData';
import { list, note, search } from './ui';

type Level = 'change' | 'optional' | 'leave';
type Board = 'asus' | 'msi' | 'gigabyte' | 'asrock';
type Paths = Record<Board, string> & { other: string };

interface Setting {
    level: Level;
    title: string;
    path: string;
    why: string;
    /** What the scan says about the current state. */
    found?: string;
}

const PATHS = {
    memory: {
        asus: 'Ai Tweaker ➔ Ai Overclock Tuner',
        msi: 'OC ➔ XMP / A-XMP / EXPO (or the button on the first screen)',
        gigabyte: 'Tweaker ➔ Extreme Memory Profile (XMP / EXPO)',
        asrock: 'OC Tweaker ➔ DRAM Profile / Load XMP Setting',
        other: 'Performance or Memory menu'
    },
    rebar: {
        asus: 'Advanced ➔ PCI Subsystem Settings',
        msi: 'Settings ➔ Advanced ➔ PCI Subsystem Settings',
        gigabyte: 'Settings ➔ IO Ports',
        asrock: 'Advanced ➔ Chipset Configuration (the BAR option is sometimes called C.A.M.)',
        other: 'Advanced ➔ PCI settings'
    },
    csm: {
        asus: 'Boot ➔ CSM (Compatibility Support Module)',
        msi: 'Settings ➔ Advanced ➔ Windows OS Configuration ➔ BIOS CSM/UEFI Mode',
        gigabyte: 'Boot ➔ CSM Support',
        asrock: 'Boot ➔ CSM',
        other: 'Boot menu'
    },
    secureBoot: {
        asus: 'Boot ➔ Secure Boot ➔ OS Type: Windows UEFI mode',
        msi: 'Settings ➔ Security ➔ Secure Boot',
        gigabyte: 'Boot ➔ Secure Boot',
        asrock: 'Security ➔ Secure Boot',
        other: 'Boot or Security menu'
    },
    ptt: {
        asus: 'Advanced ➔ PCH-FW Configuration ➔ PTT',
        msi: 'Settings ➔ Security ➔ Trusted Computing',
        gigabyte: 'Settings ➔ Miscellaneous ➔ Intel Platform Trust Technology',
        asrock: 'Security ➔ Intel Platform Trust Technology',
        other: 'Security menu ➔ PTT / TPM'
    },
    ftpm: {
        asus: 'Advanced ➔ AMD fTPM configuration',
        msi: 'Settings ➔ Security ➔ Trusted Computing ➔ AMD CPU fTPM',
        gigabyte: 'Settings ➔ Miscellaneous ➔ AMD CPU fTPM',
        asrock: 'Advanced ➔ CPU Configuration ➔ AMD fTPM switch',
        other: 'Security menu ➔ fTPM / TPM'
    },
    vtx: {
        asus: 'Advanced ➔ CPU Configuration ➔ Intel Virtualization Technology',
        msi: 'OC ➔ CPU Features ➔ Intel Virtualization Tech',
        gigabyte: 'Tweaker ➔ Advanced CPU Settings ➔ Intel Virtualization Technology',
        asrock: 'Advanced ➔ CPU Configuration ➔ Intel Virtualization Technology',
        other: 'CPU menu ➔ Virtualization (VT-x)'
    },
    svm: {
        asus: 'Advanced ➔ CPU Configuration ➔ SVM Mode',
        msi: 'OC ➔ Advanced CPU Configuration ➔ SVM Mode',
        gigabyte: 'Tweaker ➔ Advanced CPU Settings ➔ SVM Mode',
        asrock: 'Advanced ➔ CPU Configuration ➔ SVM Mode',
        other: 'CPU menu ➔ SVM / Virtualization'
    },
    cppc: {
        asus: 'Advanced ➔ AMD CBS ➔ SMU Common Options',
        msi: 'OC ➔ Advanced CPU Configuration ➔ AMD CBS',
        gigabyte: 'Settings ➔ AMD CBS ➔ SMU Common Options',
        asrock: 'Advanced ➔ AMD CBS ➔ SMU Common Options',
        other: 'Advanced ➔ AMD CBS'
    },
    intelDefaults: {
        asus: 'Ai Tweaker ➔ Intel Default Settings / performance profile',
        msi: 'OC ➔ CPU Cooler Tuning / Intel Default Settings',
        gigabyte: 'Tweaker ➔ Intel Default Settings',
        asrock: 'OC Tweaker ➔ Intel Default Settings',
        other: 'CPU or performance menu'
    },
    fans: {
        asus: 'Monitor ➔ Q-Fan Configuration (or F6)',
        msi: 'Hardware Monitor',
        gigabyte: 'Smart Fan (F6)',
        asrock: 'H/W Monitor ➔ Fan tuning',
        other: 'Hardware monitor or fan menu'
    }
} satisfies Record<string, Paths>;

const OPEN_KEY: Record<Board, string> = {
    asus: 'Delete or F2',
    msi: 'Delete',
    gigabyte: 'Delete',
    asrock: 'F2 or Delete'
};

interface Brand {
    match: RegExp;
    key: string;
    secureBoot: string;
    tpm: string;
    virtualization: string;
    storage?: string;
    battery: string;
}

const BRANDS: Brand[] = [
    {
        match: /dell|alienware/i,
        key: 'F2',
        secureBoot: 'Boot Configuration ➔ Secure Boot',
        tpm: 'Security ➔ TPM 2.0 Security',
        virtualization: 'Virtualization Support',
        storage: 'Storage ➔ SATA/NVMe Operation',
        battery: 'BIOS ➔ Power ➔ Primary Battery Charge Configuration ➔ “Primarily AC Use”'
    },
    {
        match: /\bhp\b|hewlett/i,
        key: 'F10 (or Esc, then F10)',
        secureBoot: 'Advanced or Security ➔ Secure Boot Configuration',
        tpm: 'Security ➔ TPM Embedded Security',
        virtualization: 'Advanced ➔ System Options ➔ Virtualization Technology',
        storage: 'Advanced ➔ System Options',
        battery: 'BIOS ➔ Power options ➔ Battery Health Manager (business models) or the HP app'
    },
    {
        match: /lenovo/i,
        key: 'F2 (ThinkPad: F1)',
        secureBoot: 'Security ➔ Secure Boot',
        tpm: 'Security ➔ Security Chip / TPM',
        virtualization: 'Security or Configuration ➔ Virtualization',
        storage: 'Configuration ➔ Storage',
        battery: 'Lenovo Vantage app ➔ Conservation mode or Charge threshold'
    },
    {
        match: /acer/i,
        key: 'F2',
        secureBoot: 'Boot ➔ Secure Boot (some models need a supervisor password set first)',
        tpm: 'Security menu',
        virtualization: 'Main or Advanced menu',
        storage: 'Main ➔ SATA / VMD mode (on some models hidden until you press Ctrl + S)',
        battery: 'AcerSense or Care Center ➔ battery charge limit'
    },
    {
        match: /asus/i,
        key: 'F2',
        secureBoot: 'Security ➔ Secure Boot',
        tpm: 'Security or Advanced menu',
        virtualization: 'Advanced menu',
        storage: 'Advanced ➔ VMD setup menu',
        battery: 'MyASUS app ➔ Battery Health / Care mode'
    },
    {
        match: /msi|micro-star/i,
        key: 'Delete or F2',
        secureBoot: 'Security ➔ Secure Boot',
        tpm: 'Security ➔ Trusted Computing',
        virtualization: 'Advanced menu',
        battery: 'MSI Center ➔ Battery Master'
    },
    {
        match: /microsoft/i,
        key: 'hold Volume Up while powering on',
        secureBoot: 'Security',
        tpm: 'Security',
        virtualization: 'On by default',
        battery: 'Surface app ➔ battery limit'
    }
];

const GENERIC: Brand = {
    match: /./,
    key: 'F2 or Delete',
    secureBoot: 'Boot or Security menu',
    tpm: 'Security menu',
    virtualization: 'Advanced or CPU menu',
    storage: 'Storage or Advanced menu',
    battery: 'The maker’s own app or the BIOS power menu'
};

const brandOf = (p: Profile): Brand => BRANDS.find(b => b.match.test(p.scan['MAKER'] ?? '')) ?? GENERIC;

const boardOf = (p: Profile): Board | null =>
    p.maker === 'asus' || p.maker === 'msi' || p.maker === 'gigabyte' || p.maker === 'asrock' ? p.maker : null;

/** "B650E" from "ASUSTeK … TUF GAMING B650E-PLUS". */
export const chipsetOf = (board: string): string =>
    /\b([ABHXZ]\d{2,3}E?)(?=M|I|\b|-)/i.exec(board)?.[1]?.toUpperCase() ?? '';

/** Whether the chipset can run memory above the processor's standard speed; null when unknown. */
function memoryProfileSupport(p: Profile, chipset: string): boolean | null {
    if (!chipset) return null;
    if (isAmdCpu(p.cpu)) return true;
    if (/^[ZX]/.test(chipset)) return true;
    if (['B560', 'H570', 'B660', 'H670', 'B760', 'H770', 'B860'].includes(chipset)) return true;
    return false;
}

function memorySpeed(p: Profile): string {
    const mhz = Number(p.scan['RAMMHZ'] ?? 0);
    const type = p.scan['RAMTYPE'] ?? '';
    if (!mhz) return '';
    const [standard, fast]: [number, number] =
        type === 'DDR5'
            ? [4800, 5600]
            : type === 'DDR4'
              ? [2666, 3200]
              : type === 'DDR3'
                ? [1333, 1600]
                : [0, Infinity];
    const base = `Your memory runs at ${mhz} MT/s now.`;
    if (mhz > fast) return `${base} The profile already seems to be on.`;
    if (mhz <= standard) return `${base} That is a default speed, so the profile is probably off.`;
    return `${base} Compare with the speed printed on the sticks.`;
}

/** Windows 11 needs TPM and Secure Boot; Windows 10 runs without them. */
const securityLevel = (p: Profile): Level => (p.os === 'win11' ? 'change' : 'optional');

const tpmReason = (p: Profile): string =>
    p.os === 'win11'
        ? 'The security chip Windows 11 and some anti-cheats require.'
        : 'A security chip. Windows 10 runs without it; some game anti-cheats ask for it.';

function desktopSettings(p: Profile): Setting[] {
    const board = boardOf(p) ?? 'other';
    const at = (key: keyof typeof PATHS): string => PATHS[key][board];
    const amd = isAmdCpu(p.cpu);
    const gpu = GPU_FAMILIES[p.gpu];
    const mobo = p.scan['MOBO'] ?? '';
    const chipset = chipsetOf(mobo);
    const cpuName = p.scan['CPU'] ?? '';
    const old = p.cpu === 'intel-old' || p.cpu === 'amd-old';
    const am5 =
        amd && (/^(A620|B650E?|B840|B850|X670E?|X870E?)$/.test(chipset) || /ryzen [3579] [789]\d{3}/i.test(cpuName));
    const x3d = p.cpu === 'amd-x3d' || p.cpu === 'amd-x3d-dual';
    const legacy = p.scan['FIRMWARE'] === 'Legacy';
    const s: Setting[] = [];

    const support = memoryProfileSupport(p, chipset);
    if (support === false) {
        s.push({
            level: 'leave',
            title: 'Memory profile (XMP): not available on your chipset',
            path: at('memory'),
            why: `${esc(chipset)} boards run memory at the processor’s standard speed. Faster sticks work, just not at the speed on the box.`
        });
    } else if (!old || support) {
        s.push({
            level: 'change',
            title: `Memory profile: ${am5 ? 'EXPO (or XMP) profile 1' : amd ? 'D.O.C.P. / A-XMP / XMP profile 1' : 'XMP profile 1'}`,
            path: at('memory'),
            why: `The biggest free gain here. Without it, memory runs at a slow default instead of its rated speed. If the PC then crashes or will not start, turn it off${p.cpu === 'amd-ryzen1' ? ' or pick a lower speed; first-generation Ryzen is picky about memory' : ''}.`,
            found: memorySpeed(p)
        });
    }

    if (p.cpu === 'intel-13') {
        s.push({
            level: 'change',
            title: 'Intel Default Settings: on',
            path: at('intelDefaults'),
            why: 'Keeps voltage and power within Intel’s limits. Together with a current BIOS (microcode 0x12F or newer) it protects 13th and 14th Gen chips from permanent damage. Do not undervolt or overclock a chip that has been crashing; contact Intel for a warranty replacement.'
        });
    }

    if (gpu.rebar && !gpu.integrated && !old && p.cpu !== 'amd-ryzen1' && !legacy) {
        s.push({
            level: 'change',
            title: 'Above 4G Decoding: Enabled, then Re-Size BAR: Enabled or Auto',
            path: at('rebar'),
            why:
                p.gpu === 'intel-arc'
                    ? 'Required for Arc cards: without it they lose a large part of their performance. CSM must be off.'
                    : `Lets the processor reach all of the graphics memory at once; some games run faster${gpu.vendor === 'amd' ? ' (AMD calls this Smart Access Memory)' : ''}. CSM must be off. If the option is missing, leave it.`
        });
    }

    if (!old) {
        if (legacy || isLegacyGpu(p.gpu) || p.gpu === 'nv-gtx900') {
            s.push({
                level: 'leave',
                title: 'CSM: leave it as it is',
                path: at('csm'),
                why: legacy
                    ? 'Windows boots in legacy mode on this PC; turning CSM off would stop it booting.'
                    : 'Older graphics cards can show a black screen with CSM off.'
            });
        } else {
            s.push({
                level: 'change',
                title: 'CSM: Disabled',
                path: at('csm'),
                why: 'CSM imitates very old boot methods. Off gives a clean UEFI install and is needed for Secure Boot. If the screen stays black afterwards, reset the BIOS (see the board manual).'
            });
            s.push({
                level: securityLevel(p),
                title: amd ? 'AMD fTPM: Enabled' : 'Intel PTT (TPM): Enabled',
                path: at(amd ? 'ftpm' : 'ptt'),
                why: `${tpmReason(p)} It is built into your processor.${amd ? ' Old BIOS versions could stutter with it on, which a BIOS update fixes.' : ''}`
            });
            s.push({
                level: securityLevel(p),
                title: 'Secure Boot: Enabled',
                path: at('secureBoot'),
                why: 'Only lets signed boot software start. Do not delete or reset the Secure Boot keys: Windows is replacing the 2011 certificates with 2023 ones, and a current BIOS plus Windows Update handles that.',
                found:
                    p.scan['SECUREBOOT'] === 'On'
                        ? 'Already on.'
                        : p.scan['SECUREBOOT'] === 'Off'
                          ? 'Currently off.'
                          : ''
            });
        }
    }

    if (gpu.vendor !== 'unknown' && !gpu.integrated) {
        s.push({
            level: 'change',
            title: 'Monitor cable in the graphics card',
            path: 'Not a BIOS setting',
            why: 'Use the ports on the card, not the ones next to the USB ports on the motherboard.'
        });
    }

    s.push({
        level: 'optional',
        title: `${amd ? 'SVM Mode' : 'Intel Virtualization (VT-x)'}: Enabled`,
        path: at(amd ? 'svm' : 'vtx'),
        why: 'Needed for WSL, Docker, virtual machines, Android emulators and Memory integrity. Harmless to leave on.'
    });
    s.push({
        level: 'optional',
        title: 'Fan curves',
        path: at('fans'),
        why: 'If the PC is loud when idle, pick the “Silent” or “Standard” curve. If it runs hot, a steeper one. Never set the CPU fan or pump to off.'
    });

    if (amd && !old && p.cpu !== 'amd-ryzen1') {
        s.push({
            level: 'leave',
            title:
                p.cpu === 'amd-x3d-dual'
                    ? 'CPPC and preferred cores: Auto'
                    : 'CPPC and preferred cores: Auto or Enabled',
            path: at('cppc'),
            why:
                p.cpu === 'amd-x3d-dual'
                    ? 'Your processor has two core groups and only one has the extra cache. Leave this and both groups on: AMD’s chipset driver and Xbox Game Bar send games to the right one.'
                    : 'Tells Windows which cores are fastest.'
        });
    }
    if (x3d) {
        s.push({
            level: 'leave',
            title: 'No manual overclock or voltage changes',
            path: 'CPU / overclocking menu',
            why: 'X3D chips are sensitive to voltage. Leave voltages and PBO on Auto, and leave “X3D Turbo” or similar modes off unless you have measured that they help your games.'
        });
    }
    if (am5) {
        s.push({
            level: 'leave',
            title: 'SoC voltage: Auto (never above 1.3 V)',
            path: 'Overclocking menu',
            why: 'AMD’s limit for Ryzen 7000 and later. Current BIOS versions keep within it, which is one reason to update.'
        });
        s.push({
            level: 'optional',
            title: 'Slow startup: Memory Context Restore and Power Down Enable',
            path: 'AMD CBS ➔ DDR options, or the memory timing menu',
            why: 'The first start after a change trains the memory and can take minutes: wait. If <em>every</em> start takes 30 seconds or more, enable both together; if the PC then becomes unstable, set them back to Auto.'
        });
    }

    if (p.cpu === 'intel-ultra' && chipset === 'Z890' && /ultra [579] 2\d{2}kf?\b/i.test(cpuName)) {
        s.push({
            level: 'optional',
            title: 'Intel 200S Boost',
            path: 'Overclocking menu (needs a current BIOS)',
            why: 'Intel’s own overclocking profile for your chip and board, covered by the processor warranty. It needs XMP memory, one stick per channel.'
        });
    }
    if (!amd && !old) {
        s.push({
            level: 'leave',
            title: `SpeedStep, Speed Shift and C-states: Enabled or Auto${p.cpu === 'intel-8' ? '' : '; all cores on'}`,
            path: 'CPU configuration menu',
            why: `They lower the clock when idle and raise it quickly under load.${p.cpu === 'intel-8' ? '' : ' Leave the efficiency cores and Hyper-Threading on; Windows schedules them properly.'}`
        });
    }
    return s;
}

/** Laptops and brand-name desktops expose few settings; their names depend on the brand. */
function brandedSettings(p: Profile): Setting[] {
    const brand = brandOf(p);
    const old = p.cpu === 'intel-old' || p.cpu === 'amd-old';
    const legacy = p.scan['FIRMWARE'] === 'Legacy';
    const intelWithVmd =
        !isAmdCpu(p.cpu) &&
        (p.cpu === 'intel-8' || p.cpu === 'intel-12' || p.cpu === 'intel-13' || p.cpu === 'intel-ultra');
    const s: Setting[] = [];

    if (intelWithVmd && brand.storage) {
        s.push({
            level: 'change',
            title: 'Storage mode: AHCI (VMD / RAID off), only if you are reinstalling',
            path: brand.storage,
            why: 'With Intel RST / VMD on, Windows setup may find no drive at all. Switch right before the clean install (an installed Windows will not boot after switching), or leave it and load your maker’s Intel RST driver during setup.'
        });
    }
    if (!old && !legacy) {
        s.push({
            level: securityLevel(p),
            title: 'Secure Boot: Enabled',
            path: brand.secureBoot,
            why: `${p.os === 'win11' ? 'Required by Windows 11 and some anti-cheats.' : 'Blocks tampered boot software, and some anti-cheats require it.'} Do not clear the Secure Boot keys.`,
            found:
                p.scan['SECUREBOOT'] === 'On' ? 'Already on.' : p.scan['SECUREBOOT'] === 'Off' ? 'Currently off.' : ''
        });
        s.push({
            level: securityLevel(p),
            title: 'TPM: Enabled',
            path: brand.tpm,
            why: `${tpmReason(p)} If BitLocker is on, never clear the TPM without your recovery key.`
        });
    }
    if (p.form === 'laptop') {
        s.push({
            level: 'change',
            title: 'Battery charge limit (about 80%) if it is mostly plugged in',
            path: brand.battery,
            why: 'A battery held at 100% all the time wears out faster. Switch back to 100% before travelling. Not every model has it.'
        });
    }
    s.push({
        level: 'optional',
        title: 'Virtualization: Enabled',
        path: brand.virtualization,
        why: 'Needed for WSL, Docker, virtual machines and Memory integrity.'
    });
    if (GPU_FAMILIES[p.gpu].vendor !== 'unknown' && !GPU_FAMILIES[p.gpu].integrated) {
        s.push({
            level: 'leave',
            title: 'Graphics switching / hybrid mode: as it is',
            path: 'Video or Graphics menu, or the maker’s app',
            why: 'The built-in graphics usually drives the screen. Forcing “discrete only” drains the battery, and disabling the built-in chip can leave a black screen.'
        });
    }
    s.push({
        level: 'leave',
        title: 'Processor, memory and power menus: factory settings',
        path: 'Everything else',
        why: 'Your maker tuned these to the cooling and power supply in this machine.'
    });
    return s;
}

const GROUPS: Array<[Level, string]> = [
    ['change', 'Set these'],
    ['optional', 'Only if it applies to you'],
    ['leave', 'Leave these alone']
];

export function renderBiosSettings(p: Profile): string {
    const branded = p.form === 'laptop' || p.maker === 'oem';
    const board = boardOf(p);
    const key = branded ? brandOf(p).key : board ? OPEN_KEY[board] : 'Delete or F2';
    const mobo = p.scan['MOBO'] ?? '';
    const settings = branded ? brandedSettings(p) : desktopSettings(p);
    const chipset = chipsetOf(mobo);

    const groups = GROUPS.map(([level, heading]) => {
        const items = settings
            .filter(s => s.level === level)
            .map(
                s =>
                    `<li class="bios-setting-tree-item"><strong>${s.title}</strong><div class="bios-breadcrumb-tag">${s.path}</div><div class="bios-subtext">${s.why}${s.found ? ` <em>${s.found}</em>` : ''}</div></li>`
            );
        return items.length ? `<div class="wo-subhead">${heading}</div><ul>${items.join('')}</ul>` : '';
    }).join('');

    const machine = branded ? [p.scan['MAKER'], p.scan['MODEL']].filter(Boolean).join(' ') : mobo;
    const intro = list([
        `Restart and tap <kbd>${key}</kbd>. Or from Windows: Settings ➔ System ➔ Recovery ➔ Advanced startup ➔ Restart now ➔ Troubleshoot ➔ Advanced options ➔ <strong>UEFI Firmware Settings</strong>.`,
        'Switch to <strong>Advanced mode</strong> if the first screen is a simple one (often <kbd>F7</kbd> or <kbd>F2</kbd>).',
        'After updating the BIOS, load the default (optimized) settings first, then change what is listed here.',
        'Save and exit, usually with <kbd>F10</kbd>.'
    ]);

    return `
        ${intro}
        ${machine ? `${note(`Matched to <strong>${esc(machine)}</strong>${!branded && chipset ? ` (${esc(chipset)} chipset)` : ''}.`)}<div class="links-action-bar">${search('Search its BIOS manual', machine, 'BIOS manual')}</div>` : note('Run the scan at the top to match this list to your exact board.')}
        <div id="p2-bios-settings-list">${groups}</div>
        ${note('Menu names differ between BIOS versions; most have a search function. If you cannot find an option, leave it.')}`;
}
