// What the guide knows about distros and hardware. Anything not recognised stays "unknown": never guess.

import { classifyCpu } from '../windowsOptimization/detect';
import { type DistroId, DISTROS } from './distros';

export { type DistroId, DISTROS };

/** Distros that share a package manager and therefore most commands; "other" gets pointed to its own docs. */
export type Family = 'apt' | 'dnf' | 'pacman' | 'zypper' | 'atomic' | 'other';

export const USES = {
    everyday: 'Everyday & office',
    gaming: 'Gaming',
    dev: 'Programming',
    audio: 'Music & audio',
    creative: 'Video, photo & design',
    server: 'Server / homelab',
    privacy: 'Privacy',
    security: 'Security testing',
    learn: 'Learning how Linux works',
    'old-pc': 'Reviving an old PC'
} as const;

export type Use = keyof typeof USES;

export const EXPERIENCE = {
    new: 'New to Linux',
    some: 'Some experience',
    expert: 'Comfortable in a terminal'
} as const;

export type Experience = keyof typeof EXPERIENCE;

export const LOOKS = { any: 'Any look', windows: 'Like Windows', mac: 'Like macOS' } as const;
export type Look = keyof typeof LOOKS;

export const UPDATES = { any: 'No preference', newest: 'Newest software', stable: 'Rarely changes' } as const;
export type Updates = keyof typeof UPDATES;

export type Gpu = 'unknown' | 'nvidia-new' | 'nvidia-mid' | 'nvidia-old' | 'amd' | 'intel';

export const isNvidia = (gpu: Gpu): boolean => gpu.startsWith('nvidia');

export interface Profile {
    distro: DistroId | 'unknown';
    uses: Use[];
    experience: Experience;
    look: Look;
    updates: Updates;
    desktop: 'unknown' | 'gnome' | 'kde' | 'cinnamon' | 'xfce' | 'other';
    form: 'unknown' | 'desktop' | 'laptop';
    cpu: 'unknown' | 'intel' | 'amd';
    gpu: Gpu;
    /** An integrated GPU sits next to the graphics card. */
    hybrid: boolean;
    /** Total memory in GB, rounded to a common size; 0 when unknown. */
    ram: number;
    disk: 'unknown' | 'nvme' | 'ssd' | 'hdd';
    dualboot: 'no' | 'yes';
    /** Fields from the scan, by upper-case key. */
    scan: Record<string, string>;
}

export const EMPTY_PROFILE: Profile = {
    distro: 'unknown',
    uses: [],
    experience: 'new',
    look: 'any',
    updates: 'any',
    desktop: 'unknown',
    form: 'unknown',
    cpu: 'unknown',
    gpu: 'unknown',
    hybrid: false,
    ram: 0,
    disk: 'unknown',
    dualboot: 'no',
    scan: {}
};

/** The choices made with a dropdown. */
export type Field = Exclude<keyof Profile, 'hybrid' | 'scan' | 'uses' | 'experience' | 'look' | 'updates'>;

export const LABELS: Record<Field, string> = {
    distro: 'Distro',
    desktop: 'Desktop environment',
    form: 'Form factor',
    cpu: 'Processor',
    gpu: 'Graphics',
    ram: 'Memory',
    disk: 'System drive',
    dualboot: 'Keep Windows too'
};

export const FIELDS: Record<Field, Array<[value: string, label: string]>> = {
    distro: [
        ['unknown', 'Not installed yet'],
        ...Object.entries(DISTROS).map(([id, d]): [string, string] => [id, d.name])
    ],
    desktop: [
        ['unknown', 'Not set'],
        ['gnome', 'GNOME'],
        ['kde', 'KDE Plasma'],
        ['cinnamon', 'Cinnamon'],
        ['xfce', 'Xfce'],
        ['other', 'Another']
    ],
    form: [
        ['unknown', 'Not set'],
        ['desktop', 'Desktop PC'],
        ['laptop', 'Laptop']
    ],
    cpu: [
        ['unknown', 'Not set'],
        ['intel', 'Intel'],
        ['amd', 'AMD']
    ],
    gpu: [
        ['unknown', 'Not set'],
        ['nvidia-new', 'NVIDIA GTX 16 / RTX 20 or newer'],
        ['nvidia-mid', 'NVIDIA GTX 750 – GTX 10'],
        ['nvidia-old', 'NVIDIA GTX 700 or older'],
        ['amd', 'AMD Radeon'],
        ['intel', 'Intel graphics']
    ],
    ram: [
        ['0', 'Not set'],
        ['4', '4 GB or less'],
        ['8', '6–12 GB'],
        ['16', '16–24 GB'],
        ['32', '32 GB or more']
    ],
    disk: [
        ['unknown', 'Not set'],
        ['nvme', 'NVMe SSD'],
        ['ssd', 'SATA SSD'],
        ['hdd', 'Hard drive']
    ],
    dualboot: [
        ['no', 'No'],
        ['yes', 'Yes, dual boot']
    ]
};

export interface Match {
    id: DistroId;
    score: number;
    pros: string[];
    cons: string[];
    /** The hardware cannot run it properly. */
    blocker: string;
}

/** Scores one distro against what the user does, knows and owns. */
function match(id: DistroId, p: Profile): Match {
    const d = DISTROS[id];
    const uses: Use[] = p.uses.length ? p.uses : ['everyday'];
    const pros: string[] = [];
    const cons: string[] = [];
    let score = 0;
    const weigh = (points: number, reason: string): void => {
        score += points;
        (points > 0 ? pros : cons).push(reason);
    };
    const named = (list: Use[]): string => list.map(u => USES[u].toLowerCase()).join(', ');

    const strong = uses.filter(u => d.fit[u] === 3);
    const fine = uses.filter(u => d.fit[u] === 2);
    const weak = uses.filter(u => !d.fit[u]);
    // Averaged, so ticking many boxes does not drown out experience and hardware
    score += (uses.reduce((sum, u) => sum + (d.fit[u] ?? 0), 0) / uses.length) * 5;
    if (strong.length) pros.push(`Strong for ${named(strong)}`);
    if (fine.length) pros.push(`Good for ${named(fine)}`);
    if (weak.length) cons.push(`Not built for ${named(weak)}`);

    if (p.experience === 'new') {
        if (d.ease === 3) weigh(4, 'Easy to start with');
        if (d.ease === 1) weigh(-9, 'Hard as a first distro');
    } else if (p.experience === 'expert' && d.ease === 1) {
        weigh(3, 'Gives you full control');
    }
    // Narrow-purpose systems only compete when that purpose was asked for
    if (d.niche && !strong.length) weigh(-6, 'Made for a narrow purpose');

    if (p.look !== 'any' && d.look === p.look) weigh(2, `Feels like ${p.look === 'mac' ? 'macOS' : 'Windows'}`);
    if (p.updates === 'newest') {
        if (d.updates === 'newest') weigh(3, 'Ships the newest software');
        if (d.updates === 'stable') weigh(-3, 'Software is on the older side');
    }
    if (p.updates === 'stable') {
        if (d.updates === 'stable') weigh(3, 'Changes rarely');
        if (d.updates === 'newest') weigh(-3, 'Updates often');
    }

    const blocker = weighHardware(id, p, weigh);
    return { id, score: blocker ? score - 100 : score, pros, cons, blocker };
}

/** Adds what the PC itself favours or rules out; returns why it cannot run the distro, if it cannot. */
function weighHardware(id: DistroId, p: Profile, weigh: (points: number, reason: string) => void): string {
    const d = DISTROS[id];
    const cpu = classifyCpu(p.scan['CPU'] ?? '');
    const oldCpu = cpu === 'intel-old' || cpu === 'amd-old';
    const oldPc = p.ram === 4 || p.uses.includes('old-pc');
    const strongPc = p.ram >= 16 && (p.gpu === 'nvidia-new' || p.gpu === 'amd');

    if (p.gpu === 'nvidia-old') {
        if (d.nvidia === 'mint' || d.nvidia === 'mx') weigh(3, 'Runs the open driver your old graphics card needs');
        else if (d.updates === 'newest' || d.nvidia === 'pop') weigh(-6, 'A poor match for your old NVIDIA card');
    }
    if (p.gpu === 'nvidia-mid') {
        if (d.lineage === 'ubuntu') weigh(2, 'Installs the older NVIDIA driver your card needs');
        if (d.family === 'pacman') weigh(-3, 'Your NVIDIA card needs a driver from the AUR here');
    }
    if (p.gpu === 'nvidia-new') {
        if (['pop', 'bazzite', 'nobara', 'cachyos', 'garuda'].includes(id))
            weigh(2, 'Sets up your NVIDIA driver for you');
        if (d.nvidia === 'debian') weigh(-3, 'Its NVIDIA driver is too old for the newest cards');
    }

    if (oldPc) {
        if (d.light) weigh(5, 'Light enough for your hardware');
        else weigh(d.heavy ? -10 : -4, 'Heavy for an old or low-memory PC');
    } else if (strongPc) {
        if (['cachyos', 'nobara', 'bazzite', 'garuda'].includes(id))
            weigh(2, 'Makes good use of your powerful hardware');
        if (d.fit['old-pc'] === 3 && !d.fit.server) weigh(-3, 'Built for much weaker PCs than yours');
    }
    if (p.ram === 8 && d.heavy) weigh(-2, 'Tight with your amount of memory');
    if (p.disk === 'hdd' && (d.heavy || d.family === 'atomic')) weigh(-3, 'Slow on a hard drive');
    if (oldCpu && d.heavy) weigh(-3, 'Demanding for your older processor');
    if (/enabled|^on$/i.test(p.scan['SECUREBOOT'] ?? '') && d.secureBootOff) weigh(-1, 'Needs Secure Boot turned off');

    if (id === 'qubes' && p.ram > 0 && p.ram < 16)
        return 'Qubes runs many virtual machines and needs about 16 GB of memory.';
    if (p.ram === 4 && d.heavy) return 'This will struggle badly with 4 GB of memory or less.';
    if (cpu === 'amd-old' && d.lineage === 'rhel') return 'Current releases may not start on a processor this old.';
    return '';
}

/** Every distro, best match first. */
export const rankDistros = (p: Profile): Match[] =>
    (Object.keys(DISTROS) as DistroId[]).map(id => match(id, p)).sort((a, b) => b.score - a.score);

/** The distro the commands are written for: the chosen or installed one, otherwise the best match. */
export const targetDistro = (p: Profile): DistroId =>
    p.distro === 'unknown' ? (rankDistros(p)[0]?.id ?? 'mint') : p.distro;

export const familyOf = (p: Profile): Family => DISTROS[targetDistro(p)].family;
