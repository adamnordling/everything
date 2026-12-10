// What the playbook knows about hardware. Anything not recognised stays "unknown": never guess.

export type CpuId =
    | 'unknown'
    | 'intel-old'
    | 'intel-8'
    | 'intel-12'
    | 'intel-13'
    | 'intel-ultra'
    | 'amd-old'
    | 'amd-ryzen1'
    | 'amd-ryzen'
    | 'amd-x3d'
    | 'amd-x3d-dual';

export const CPU_NAMES: Record<CpuId, string> = {
    unknown: 'Not set',
    'intel-13': 'Intel 13th / 14th Gen',
    'intel-ultra': 'Intel Core Ultra',
    'intel-12': 'Intel 12th Gen',
    'intel-8': 'Intel 8th–11th Gen',
    'intel-old': 'Intel 7th Gen or older',
    'amd-x3d': 'AMD Ryzen X3D',
    'amd-x3d-dual': 'AMD Ryzen X3D (12/16-core)',
    'amd-ryzen': 'AMD Ryzen 2000 or newer',
    'amd-ryzen1': 'AMD Ryzen 1000',
    'amd-old': 'AMD FX / A-series or older'
};

export const isAmdCpu = (cpu: CpuId): boolean => cpu.startsWith('amd');

/** Whether Microsoft lists this processor generation for Windows 11; null when unknown. */
export function supportsWin11(cpu: CpuId): boolean | null {
    if (cpu === 'unknown') return null;
    return cpu !== 'intel-old' && cpu !== 'amd-old' && cpu !== 'amd-ryzen1';
}

export type GpuId =
    | 'unknown'
    | 'nv-rtx40'
    | 'nv-rtx30'
    | 'nv-rtx20'
    | 'nv-gtx10'
    | 'nv-gtx900'
    | 'nv-kepler'
    | 'nv-fermi'
    | 'amd-new'
    | 'amd-rx6000'
    | 'amd-rx5000'
    | 'amd-polaris'
    | 'amd-gcn'
    | 'amd-terascale'
    | 'amd-igpu'
    | 'intel-arc'
    | 'intel-igpu'
    | 'intel-hd';

export interface GpuFamily {
    name: string;
    vendor: 'nvidia' | 'amd' | 'intel' | 'unknown';
    integrated: boolean;
    /** Resizable BAR is officially supported. */
    rebar: boolean;
    /** Which control-panel table applies; null when the vendor software for it no longer exists. */
    panel: 'nvidia' | 'amd' | 'intel' | null;
    url: string;
}

const NVIDIA_URL = 'https://www.nvidia.com/en-us/drivers/';
const AMD_URL = 'https://www.amd.com/en/support/download/drivers.html';
const INTEL_URL = 'https://www.intel.com/content/www/us/en/support/detect.html';

const nv = (name: string, rebar = false, panel: 'nvidia' | null = 'nvidia'): GpuFamily => ({
    name,
    vendor: 'nvidia',
    integrated: false,
    rebar,
    panel,
    url: NVIDIA_URL
});
const amd = (name: string, rebar = false, integrated = false, panel: 'amd' | null = 'amd'): GpuFamily => ({
    name,
    vendor: 'amd',
    integrated,
    rebar,
    panel,
    url: AMD_URL
});
const intel = (name: string, integrated: boolean, panel: 'intel' | null): GpuFamily => ({
    name,
    vendor: 'intel',
    integrated,
    rebar: !integrated,
    panel,
    url: INTEL_URL
});

export const GPU_FAMILIES: Record<GpuId, GpuFamily> = {
    unknown: { name: 'Not set', vendor: 'unknown', integrated: false, rebar: false, panel: null, url: '' },
    'nv-rtx40': nv('NVIDIA RTX 40 / 50 series', true),
    'nv-rtx30': nv('NVIDIA RTX 30 series', true),
    'nv-rtx20': nv('NVIDIA RTX 20 / GTX 16'),
    'nv-gtx10': nv('NVIDIA GTX 10 / MX'),
    'nv-gtx900': nv('NVIDIA GTX 900 / 750'),
    'nv-kepler': nv('NVIDIA GTX 600 / 700', false, null),
    'nv-fermi': nv('NVIDIA GTX 500 or older', false, null),
    'amd-new': amd('AMD Radeon RX 7000 / 9000', true),
    'amd-rx6000': amd('AMD Radeon RX 6000', true),
    'amd-rx5000': amd('AMD Radeon RX 5000'),
    'amd-polaris': amd('AMD RX 400 / 500 / Vega'),
    'amd-gcn': amd('AMD HD 7000 / R7 / R9', false, false, null),
    'amd-terascale': amd('AMD HD 6000 or older', false, false, null),
    'amd-igpu': amd('AMD Ryzen integrated', false, true),
    'intel-arc': intel('Intel Arc graphics card', false, 'intel'),
    'intel-igpu': intel('Intel Iris Xe / new UHD', true, 'intel'),
    'intel-hd': intel('Intel HD / UHD 600', true, null)
};

/** Cards whose maker has stopped releasing drivers altogether. */
export const isLegacyGpu = (id: GpuId): boolean =>
    id === 'nv-kepler' || id === 'nv-fermi' || id === 'amd-gcn' || id === 'amd-terascale';

export type MakerId = 'unknown' | 'asus' | 'msi' | 'gigabyte' | 'asrock' | 'oem' | 'other';

export const MAKER_NAMES: Record<MakerId, string> = {
    unknown: 'Not set',
    asus: 'ASUS',
    msi: 'MSI',
    gigabyte: 'Gigabyte / AORUS',
    asrock: 'ASRock',
    oem: 'Brand PC or laptop',
    other: 'Another board maker'
};

export interface Profile {
    os: 'win10' | 'win11';
    form: 'unknown' | 'desktop' | 'laptop';
    maker: MakerId;
    cpu: CpuId;
    gpu: GpuId;
    /** An integrated GPU sits next to the graphics card. */
    hybrid: boolean;
    /** Total memory in GB, rounded to a common size; 0 when unknown. */
    ram: number;
    /** Memory modules fitted; 0 when unknown. */
    sticks: number;
    disk: 'unknown' | 'nvme' | 'sata-ssd' | 'hdd';
    net: 'unknown' | 'ethernet' | 'wifi' | 'both';
    /** Fields from the scan, by upper-case key. */
    scan: Record<string, string>;
}

export const EMPTY_PROFILE: Profile = {
    os: 'win11',
    form: 'unknown',
    maker: 'unknown',
    cpu: 'unknown',
    gpu: 'unknown',
    hybrid: false,
    ram: 0,
    sticks: 0,
    disk: 'unknown',
    net: 'unknown',
    scan: {}
};

/** Hardware-dependent steps are only shown once these three are known. */
export const isReady = (p: Profile): boolean => p.form !== 'unknown' && p.cpu !== 'unknown' && p.gpu !== 'unknown';
