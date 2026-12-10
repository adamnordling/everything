// Which graphics driver to get, by card generation. Versions go stale: update them together with CHECKED.
import { type GpuId, GPU_FAMILIES, type Profile } from './hardwareData';
import { classifyGpu, searchUrl } from './detect';
import { windowsName } from './ui';

export const CHECKED = 'December 2026';

const VERSION = {
    nvidiaCurrent: '621.47 (1 December 2026)',
    nvidiaPrevious: '617.42 (October 2026)',
    nvidiaMaxwellPascal: '581.80 game driver, or the newer 582.xx security releases',
    nvidiaKepler: '475.14',
    nvidiaFermi: '391.35',
    amdCurrent: '26.11.2 (18 November 2026)',
    amdPolaris: '26.5.2 for Polaris and Vega (May 2026)',
    amdGcn: '22.6.1 “Legacy” (June 2022)',
    amdTerascale: '15.7.1 (2015)',
    intelArc: '32.0.101.9175 (November 2026)',
    intelXe: '32.0.101.7xxx, “11th–14th Gen” package',
    intelGen7: '31.0.101.2145, “7th–10th Gen” package',
    intelGen4: '15.40 branch',
    intelGen3: '15.33 branch'
};

export interface DriverAdvice {
    /** What to install, in one line. */
    pick: string;
    version: string;
    why: string;
    updates: string;
    steps: string[];
    links: Array<[label: string, url: string]>;
    /** Windows installs this one itself, so there is nothing to clean and reinstall. */
    builtIn?: boolean;
}

const NVIDIA_PAGE = 'https://www.nvidia.com/en-us/drivers/';
const AMD_PAGE = 'https://www.amd.com/en/support/download/drivers.html';
const INTEL_ARC_PAGE = 'https://www.intel.com/content/www/us/en/download/785597/intel-arc-graphics-windows.html';
const INTEL_GEN7_PAGE =
    'https://www.intel.com/content/www/us/en/download/776137/intel-7th-10th-gen-processor-graphics-windows.html';

const NVIDIA_FIND = (name: string, os: string): string =>
    `On NVIDIA’s page choose your card (<strong>${name}</strong>), then ${os}, then download the .exe.`;
const NVIDIA_INSTALL =
    'Run the .exe and choose <strong>NVIDIA Graphics Driver</strong> only. Do not add the NVIDIA App or GeForce Experience: they run in the background and you do not need them to play. Then pick <strong>Custom</strong> and tick <em>Perform a clean installation</em>.';
const AMD_INSTALL =
    'Run it and choose <strong>Minimal Install</strong>: no extras, but you keep the settings app. “Driver Only” removes that app too.';

function nvidia(p: Profile, id: GpuId, name: string, os: string): DriverAdvice {
    const find = (version: string): Array<[string, string]> => [
        [`Search ${version} driver`, searchUrl(name, os, 'driver', version, 'site:nvidia.com')],
        ['NVIDIA drivers', NVIDIA_PAGE]
    ];

    if (id === 'nv-kepler' || id === 'nv-fermi') {
        const version = id === 'nv-kepler' ? VERSION.nvidiaKepler : VERSION.nvidiaFermi;
        return {
            pick: 'The last driver ever made for your card',
            version: id === 'nv-kepler' ? `${version} (branch 470)` : `${version} (GeForce 8 to 300 series: 342.01)`,
            why: 'NVIDIA no longer updates this generation, so there is nothing newer to chase. Current NVIDIA drivers will refuse to install.',
            updates: 'Install once. There will be no further updates.',
            steps: [
                NVIDIA_FIND(name, os),
                NVIDIA_INSTALL,
                'If it will not install on your Windows version, keep the driver Windows Update provides.'
            ],
            links: find(version)
        };
    }
    if (id === 'nv-gtx10' || id === 'nv-gtx900') {
        return {
            pick: 'The newest driver NVIDIA lists for your card (a 58x version)',
            version: VERSION.nvidiaMaxwellPascal,
            why: 'Game updates for this generation ended in 2025. Security-only releases were announced until October 2028, and those are worth having.',
            updates: 'Install once, then check for a security release about twice a year.',
            steps: [NVIDIA_FIND(name, os), NVIDIA_INSTALL],
            links: find('582')
        };
    }
    if (p.os === 'win10') {
        return {
            pick: 'The newest Windows 10 driver NVIDIA offers',
            version: VERSION.nvidiaPrevious,
            why: 'NVIDIA announced the end of Windows 10 game drivers for October 2026.',
            updates: 'Install once. Check occasionally for security releases.',
            steps: [NVIDIA_FIND(name, os), NVIDIA_INSTALL],
            links: find('Windows 10')
        };
    }
    return {
        pick: '<strong>Playing games:</strong> Game Ready Driver. <strong>Video, 3D or photo work:</strong> Studio Driver.',
        version: `Game Ready ${VERSION.nvidiaCurrent}; fallback ${VERSION.nvidiaPrevious}`,
        why: 'Both come from the same code. Game Ready is released often with new game fixes; Studio is released less often and tested with creative apps, so many people prefer it for stability. Some users reported black screens with 621.47 in a few Unreal Engine 5 games.',
        updates: 'Update when a new game needs it or something is broken. A driver that works fine can stay.',
        steps: [NVIDIA_FIND(name, os), 'In the <em>Download type</em> list pick Game Ready or Studio.', NVIDIA_INSTALL],
        links: find('Game Ready')
    };
}

function amd(p: Profile, id: GpuId, name: string, os: string): DriverAdvice {
    const search = (version: string): [string, string] => [
        `Search ${version} driver`,
        searchUrl(name, os, 'driver', version, 'site:amd.com')
    ];
    const page: [string, string] = ['AMD drivers', AMD_PAGE];
    const choose = `On AMD’s page type your card (<strong>${name}</strong>) and pick ${os}.`;
    const laptop =
        p.form === 'laptop' ? 'On a laptop, if AMD’s installer refuses, use your laptop maker’s driver.' : '';
    const steps = (extra = ''): string[] => [choose, AMD_INSTALL, extra, laptop].filter(Boolean);

    if (id === 'amd-terascale') {
        return {
            pick: 'Usually the driver Windows installs by itself',
            version: `AMD’s last one is ${VERSION.amdTerascale}`,
            why: 'These cards are older than Windows 10. The built-in driver is often more reliable than AMD’s old package.',
            updates: 'Nothing to update. Leave Windows Update delivering drivers.',
            steps: [
                'Connect to the internet and run Windows Update first.',
                'Only if the screen resolution or video playback is wrong, try AMD’s last package or your PC maker’s driver.'
            ],
            links: [search('15.7.1'), page],
            builtIn: true
        };
    }
    if (id === 'amd-gcn') {
        return {
            pick: 'AMD’s last legacy driver for your card',
            version: VERSION.amdGcn,
            why: 'AMD stopped updating this generation. The current Adrenalin package does not support it.',
            updates: 'Install once.',
            steps: steps('Pick the version marked “Legacy” on your card’s own page.'),
            links: [search('22.6.1 legacy'), page]
        };
    }
    if (id === 'amd-polaris') {
        return {
            pick: 'The separate driver for Polaris and Vega cards',
            version: VERSION.amdPolaris,
            why: 'RX 400/500 and Vega get their own package with occasional fixes. It is not the same download as for newer RX cards.',
            updates: 'Install once; check a few times a year.',
            steps: steps('Download from your card’s page, not from the front-page “latest driver” button.'),
            links: [search('Polaris Vega'), page]
        };
    }
    if (id === 'amd-igpu') {
        const vega = /vega/i.test(name);
        const rdna = /\b\d{3}m\b/i.test(name);
        return {
            pick: 'The driver listed on your processor’s own page',
            version: vega
                ? VERSION.amdPolaris
                : rdna
                  ? VERSION.amdCurrent
                  : `Ryzen 6000 and newer: ${VERSION.amdCurrent}; Vega graphics (Ryzen 2000–5000): the Vega package`,
            why: 'Graphics built into a Ryzen follow the processor’s support track.',
            updates: 'Update a few times a year, or when something is broken.',
            steps: [`On AMD’s page search for your processor, then pick ${os}.`, AMD_INSTALL, laptop].filter(Boolean),
            links: [
                ['Search by processor', searchUrl(p.scan['CPU'] ?? name, 'graphics driver', os, 'site:amd.com')],
                page
            ]
        };
    }
    return {
        pick: 'The newest <strong>Recommended (WHQL)</strong> Adrenalin driver',
        version: VERSION.amdCurrent,
        why:
            id === 'amd-new'
                ? '“Recommended” releases are the tested ones; “Optional” releases are early fixes for particular games.'
                : 'Your series gets fixes and game support but few new features. “Recommended” releases are the tested ones.',
        updates: 'Update every few months, or when a new game needs it.',
        steps: steps(),
        links: [search('Adrenalin'), page]
    };
}

function intel(p: Profile, id: GpuId, name: string, os: string): DriverAdvice {
    const search = (what: string): [string, string] => ['Search Intel', searchUrl(what, os, 'driver site:intel.com')];
    const maker =
        p.form === 'laptop' ? ['On a laptop, if Intel’s installer refuses, use your laptop maker’s driver.'] : [];
    const run = `Download the .exe or .zip for ${os}, run the installer, untick any optional extras and restart.`;

    if (id === 'intel-arc' || p.cpu === 'intel-ultra') {
        return {
            pick: 'The Intel Arc graphics driver',
            version: VERSION.intelArc,
            why: 'Arc cards and Core Ultra graphics get monthly updates with real game improvements.',
            updates: 'Keep it up to date; newer is usually better here.',
            steps: [
                run,
                ...(id === 'intel-arc' ? ['Turn on Resizable BAR in the BIOS (section 2). Arc needs it.'] : []),
                ...maker
            ],
            links: [['Intel Arc driver', INTEL_ARC_PAGE]]
        };
    }
    if (id === 'intel-igpu') {
        return {
            pick: 'Intel’s driver for 11th to 14th Gen processors',
            version: VERSION.intelXe,
            why: 'These moved to their own package with quarterly fixes. The Arc package is not for them.',
            updates: 'Once or twice a year is enough.',
            steps: [run, ...maker],
            links: [search('Intel 11th-14th Gen Processor Graphics')]
        };
    }

    const clean = name.replace(/\((r|tm)\)/gi, '');
    // Iris Plus G1/G4/G7 are 10th Gen chips without a model number
    const model = /iris plus graphics g[147]/i.test(clean)
        ? 650
        : Number(/(?:hd|uhd|iris(?: plus| pro)?) graphics (?:p)?(\d{3,4})\b/i.exec(clean)?.[1] ?? 0);
    if (model >= 500 && model < 700) {
        return {
            pick: 'Intel’s 7th–10th Gen driver',
            version: `${VERSION.intelGen7}${model < 600 ? ' (6th Gen: an older 31.0.101.21xx)' : ''}`,
            why: 'This is a maintenance-only package: security and bug fixes, no new features.',
            updates: 'Install once.',
            steps: [run, ...maker],
            links: [['Intel 7th–10th Gen driver', INTEL_GEN7_PAGE], search(name)]
        };
    }
    if (model === 2500 || model >= 4000) {
        const version = model >= 4200 ? VERSION.intelGen4 : VERSION.intelGen3;
        return {
            pick: 'Intel’s final driver for your graphics, or the one Windows installs',
            version,
            why: 'Intel stopped long ago. The driver from Windows Update or your PC maker usually works as well.',
            updates: 'Nothing to chase.',
            steps: [
                'Run Windows Update first.',
                'If something is still wrong, use your PC maker’s driver or Intel’s last one.'
            ],
            links: [search(`${name} ${version}`)]
        };
    }
    return {
        pick: 'The driver Windows installs by itself, or your PC maker’s',
        version: 'No separate Intel download worth looking for',
        why: 'Very old or entry-level Intel graphics are covered by Windows Update.',
        updates: 'Nothing to chase.',
        steps: ['Run Windows Update. Check your PC maker’s support page only if the picture is wrong.'],
        links: [search(name)],
        builtIn: true
    };
}

/** The scanned graphics adapters, or the chosen family when there is no scan. */
export function adaptersOf(p: Profile): Array<{ name: string; id: GpuId }> {
    const scanned = (p.scan['GPU'] ?? '').split(' + ').filter(Boolean);
    return scanned.length
        ? scanned.map(name => ({ name, id: classifyGpu(name) }))
        : [{ name: GPU_FAMILIES[p.gpu].name, id: p.gpu }];
}

/** Advice for one graphics adapter; null when it was not recognised. */
export function driverAdvice(p: Profile, id: GpuId, name: string): DriverAdvice | null {
    const os = windowsName(p);
    const vendor = GPU_FAMILIES[id].vendor;
    if (vendor === 'nvidia') return nvidia(p, id, name, os);
    if (vendor === 'amd') return amd(p, id, name, os);
    return vendor === 'intel' ? intel(p, id, name, os) : null;
}
