// What the guide knows about distros and hardware. Anything not recognised stays "unknown": never guess.

/** Distros that share a package manager and therefore most commands. */
export type Family = 'apt' | 'dnf' | 'pacman' | 'zypper' | 'atomic';

export type DistroId =
    | 'ubuntu'
    | 'mint'
    | 'pop'
    | 'debian'
    | 'fedora'
    | 'arch'
    | 'cachyos'
    | 'opensuse'
    | 'bazzite';

export interface Distro {
    name: string;
    family: Family;
    url: string;
    about: string;
}

export const DISTROS: Record<DistroId, Distro> = {
    ubuntu: {
        name: 'Ubuntu',
        family: 'apt',
        url: 'https://ubuntu.com/download/desktop',
        about: 'The most widely supported desktop. Take the LTS release.'
    },
    mint: {
        name: 'Linux Mint',
        family: 'apt',
        url: 'https://linuxmint.com/download.php',
        about: 'Familiar to Windows users and calm about updates. The Xfce edition is light enough for old PCs.'
    },
    pop: {
        name: 'Pop!_OS',
        family: 'apt',
        url: 'https://system76.com/pop/download/',
        about: 'Ubuntu base with an NVIDIA image and tiling windows.'
    },
    debian: {
        name: 'Debian',
        family: 'apt',
        url: 'https://www.debian.org/distrib/',
        about: 'Very stable, with older software. Best for machines that should just keep running.'
    },
    fedora: {
        name: 'Fedora',
        family: 'dnf',
        url: 'https://fedoraproject.org/workstation/download',
        about: 'Recent software on a polished base. A good developer desktop.'
    },
    arch: {
        name: 'Arch / EndeavourOS / Manjaro',
        family: 'pacman',
        url: 'https://endeavouros.com/',
        about: 'Rolling release that you maintain yourself. EndeavourOS is the easy way in.'
    },
    cachyos: {
        name: 'CachyOS',
        family: 'pacman',
        url: 'https://cachyos.org/download/',
        about: 'Arch base tuned for performance, with automatic driver setup.'
    },
    opensuse: {
        name: 'openSUSE Tumbleweed',
        family: 'zypper',
        url: 'https://get.opensuse.org/tumbleweed/',
        about: 'Rolling release with automatic snapshots you can roll back to.'
    },
    bazzite: {
        name: 'Bazzite',
        family: 'atomic',
        url: 'https://bazzite.gg/',
        about: 'A console-like gaming system. The core is read-only and updates can be rolled back.'
    }
};

export type Gpu = 'unknown' | 'nvidia-new' | 'nvidia-mid' | 'nvidia-old' | 'amd' | 'intel';

export const isNvidia = (gpu: Gpu): boolean => gpu.startsWith('nvidia');

export interface Profile {
    distro: DistroId | 'unknown';
    goal: 'everyday' | 'gaming' | 'dev' | 'old-pc';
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
    goal: 'everyday',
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

export type Field = Exclude<keyof Profile, 'hybrid' | 'scan'>;

export const LABELS: Record<Field, string> = {
    distro: 'Distro',
    goal: 'Main use',
    desktop: 'Desktop environment',
    form: 'Form factor',
    cpu: 'Processor',
    gpu: 'Graphics',
    ram: 'Memory',
    disk: 'System drive',
    dualboot: 'Keep Windows too'
};

export const FIELDS: Record<Field, Array<[value: string, label: string]>> = {
    distro: [['unknown', 'Not installed yet'], ...Object.entries(DISTROS).map(([id, d]): [string, string] => [id, d.name])],
    goal: [
        ['everyday', 'Everyday use'],
        ['gaming', 'Gaming'],
        ['dev', 'Programming'],
        ['old-pc', 'Reviving an old PC']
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

/** The distro to suggest when none is installed, with the reason. */
export function recommend(p: Profile): [id: DistroId, why: string] {
    if (p.gpu === 'nvidia-old') {
        return ['mint', 'your graphics card no longer gets NVIDIA drivers, and Mint runs the open driver without fuss'];
    }
    if (p.goal === 'old-pc' || p.ram === 4) return ['mint', 'its Xfce edition stays light on old hardware'];
    if (p.goal === 'gaming') {
        return p.gpu === 'nvidia-mid'
            ? ['mint', 'its Driver Manager picks the right NVIDIA branch for your older card']
            : ['bazzite', 'it ships with Steam and the graphics drivers already set up'];
    }
    if (p.goal === 'dev') return ['fedora', 'you get recent tools without maintaining a rolling system'];
    return ['mint', 'it is the easiest to learn coming from Windows'];
}

/** The distro the commands are written for: the installed one, otherwise the suggestion. */
export const targetDistro = (p: Profile): DistroId => (p.distro === 'unknown' ? recommend(p)[0] : p.distro);

export const familyOf = (p: Profile): Family => DISTROS[targetDistro(p)].family;
