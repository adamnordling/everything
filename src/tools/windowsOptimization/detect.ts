import {
    type CpuId,
    type GpuId,
    type MakerId,
    type Profile,
    GPU_FAMILIES,
    EMPTY_PROFILE,
    supportsWin11
} from './hardwareData';

/** Read-only PowerShell that prints one "KEY: value | …" line and copies it. */
export const SCAN_SCRIPT = String.raw`& {
$ErrorActionPreference = 'SilentlyContinue'
function clean($v) { ("$v" -replace '\|', '/' -replace '\s+', ' ' -replace 'To Be Filled By O\.E\.M\.|Default string|System Product Name|System Version|System Manufacturer', '').Trim() }
$cs = Get-CimInstance Win32_ComputerSystem
$bb = Get-CimInstance Win32_BaseBoard
$bios = Get-CimInstance Win32_BIOS
$os = Get-CimInstance Win32_OperatingSystem
$chassis = (Get-CimInstance Win32_SystemEnclosure).ChassisTypes
$laptop = $cs.PCSystemType -eq 2 -or [bool]($chassis | Where-Object { $_ -in 8,9,10,11,12,14,18,21,30,31,32 })
$gpus = Get-CimInstance Win32_VideoController | Where-Object { $_.Name -notmatch 'Parsec|Virtual|Meta |Remote|Citrix|DisplayLink|Idd' }
$mem = @(Get-CimInstance Win32_PhysicalMemory)
$gb = [Math]::Round(($mem | Measure-Object Capacity -Sum).Sum / 1GB)
$mhz = if ($mem[0].ConfiguredClockSpeed) { $mem[0].ConfiguredClockSpeed } else { $mem[0].Speed }
$ddr = switch ($mem[0].SMBIOSMemoryType) { 20{'DDR'} 21{'DDR2'} 24{'DDR3'} 26{'DDR4'} 29{'LPDDR3'} 30{'LPDDR4'} 34{'DDR5'} 35{'LPDDR5'} default{''} }
$sysDisk = Get-Partition -DriveLetter $env:SystemDrive[0] | Get-Disk
$phys = Get-PhysicalDisk | Where-Object { $_.DeviceId -eq "$($sysDisk.Number)" }
$type = if ($phys.BusType -eq 'NVMe') {'NVMe'} elseif ($phys.MediaType -eq 'SSD') {'SATA-SSD'} elseif ($phys.MediaType -eq 'HDD') {'HDD'} else {'Unknown'}
$secure = $(try { if (Confirm-SecureBootUEFI -ErrorAction Stop) {'On'} else {'Off'} } catch {'Unknown'})
$locker = $(try { "$((Get-BitLockerVolume -MountPoint $env:SystemDrive -ErrorAction Stop).ProtectionStatus)" } catch {'Unknown'})
$net = Get-NetAdapter -Physical | Where-Object { $_.InterfaceDescription -notmatch 'Bluetooth|Virtual' }
$wifi = $net | Where-Object { "$($_.PhysicalMediaType)" -match '802\.11|Wireless' }
$wired = $net | Where-Object { "$($_.PhysicalMediaType)" -match '802\.3' }
$audio = Get-CimInstance Win32_SoundDevice | Where-Object { $_.Name -notmatch 'Virtual|NVIDIA|AMD High Definition|Display Audio|Broadcast|Steam' }
$f = [ordered]@{
  FORM = if ($laptop) {'Laptop'} else {'Desktop'}
  MAKER = clean $cs.Manufacturer
  MODEL = clean "$($cs.SystemFamily) $($cs.Model)"
  MOBO = clean "$($bb.Manufacturer) $($bb.Product)"
  BIOS = clean $bios.SMBIOSBIOSVersion
  BIOSDATE = if ($bios.ReleaseDate) { $bios.ReleaseDate.ToString('yyyy-MM-dd') } else {''}
  SERIAL = clean $bios.SerialNumber
  OS = clean "$($os.Caption -replace 'Microsoft ', '') (Build $($os.BuildNumber))"
  FIRMWARE = "$env:firmware_type"
  PARTITION = "$($sysDisk.PartitionStyle)"
  SECUREBOOT = $secure
  BITLOCKER = $locker
  CPU = clean (Get-CimInstance Win32_Processor | Select-Object -First 1).Name
  GPU = ($gpus | ForEach-Object { clean $_.Name }) -join ' + '
  GPUDRIVER = ($gpus | ForEach-Object { clean $_.DriverVersion }) -join ' + '
  RAMGB = "$gb"
  RAMSTICKS = "$($mem.Count)"
  RAMTYPE = $ddr
  RAMMHZ = "$mhz"
  DISK = $type
  DISKNAME = clean $phys.FriendlyName
  WIFI = ($wifi | ForEach-Object { clean $_.InterfaceDescription }) -join ' + '
  ETHERNET = ($wired | ForEach-Object { clean $_.InterfaceDescription }) -join ' + '
  AUDIO = ($audio | ForEach-Object { clean $_.Name } | Select-Object -Unique) -join ' + '
}
$out = ($f.GetEnumerator() | ForEach-Object { "$($_.Key): $($_.Value)" }) -join ' | '
Write-Host ''
Write-Host $out -ForegroundColor Green
Set-Clipboard -Value $out
Write-Host ''
Write-Host 'Copied. Paste it into either optimization guide.' -ForegroundColor Cyan
}`;

const strip = (name: string): string =>
    name
        .toLowerCase()
        .replace(/\((r|tm|c)\)/g, '')
        .replace(/\s+/g, ' ')
        .trim();

export function classifyCpu(name: string): CpuId {
    const n = strip(name);

    if (/amd|ryzen|athlon|threadripper|epyc|phenom|sempron|turion|opteron|\bfx-\d/.test(n)) {
        const x3d = /\b[579](\d{3})h?x3d2?\b/.exec(n);
        if (x3d) return /\b(7900|7950|9900|9950)x3d|(7945|9955)hx3d/.test(n) ? 'amd-x3d-dual' : 'amd-x3d';
        if (
            /ryzen( threadripper)?( [3579])?( pro)? 1\d{3}(?!\d)/.test(n) ||
            /\b(2200g|2200ge|2400g|2400ge|2200u|2300u|2500u|2700u)\b|athlon (200|220|240)ge\b/.test(n)
        ) {
            return 'amd-ryzen1';
        }
        const modern =
            /ryzen(?: threadripper)?(?: pro)?(?: ai)?(?: max\+?)?(?: [3579])?(?: pro)?(?: hx)?(?: pro)? \d{3,4}(?!\d)|ryzen (?:ai )?z[12]\b|threadripper(?: pro)? \d{4}(?!\d)|athlon (?:silver|gold) \d{4}(?!\d)|athlon (?:pro )?3\d{3}ge?\b|epyc \d{4}(?!\d)/;
        if (modern.test(n)) return 'amd-ryzen';
        const old =
            /\b(?:fx|a4|a6|a8|a9|a10|a12|e1|e2)-\d{4}[a-z]*\b|\b(phenom|sempron|turion|opteron)\b|athlon(?:\(tm\))? (?:ii|64|x[24])\b/;
        return old.test(n) ? 'amd-old' : 'unknown';
    }

    if (!/intel|pentium|celeron|xeon|core/.test(n)) return 'unknown';
    if (n.includes('core ultra'))
        return /core ultra x?[3579] (?:x\d )?\d{3}[a-z]*\b/.test(n) ? 'intel-ultra' : 'unknown';
    if (/core [357] \d{3}(?!\d)/.test(n)) return 'intel-13';

    const model = /\bi[3579]-(\d{3,5})(?!\d)/.exec(n)?.[1];
    if (model) {
        const two = Number(model.slice(0, 2));
        const twoDigit = two >= 10 && two <= 14;
        // 5 digits and mobile 4-digit names (1065G7, 1355U) carry a two-digit generation
        if (model.length === 5 && !twoDigit) return 'unknown';
        const gen = model.length === 3 ? 1 : model.length === 5 || twoDigit ? two : Number(model.charAt(0));
        if (gen >= 13) return 'intel-13';
        if (gen === 12) return 'intel-12';
        return gen >= 8 ? 'intel-8' : 'intel-old';
    }
    if (/\bi[3579]-\d/.test(n)) return 'unknown';

    // First generation: "Core i5 CPU M 520"
    if (/core i[3579] cpu/.test(n)) return 'intel-old';
    if (n.includes('xeon')) return /\b(e[357]-\d{4}|[xelw]\d{4})\b/.test(n) ? 'intel-old' : 'unknown';
    if (/\bn\d{2,3}\b|\bi3-n\d|\b(g[5-7]\d{3}|[nj][4-6]\d{3}[a-z]?)\b|gold [5-8]\d{3}/.test(n)) return 'intel-8';
    return /pentium|celeron|core ?2|core duo/.test(n) ? 'intel-old' : 'unknown';
}

/** The first pattern that matches wins; the model number must end where the pattern says it does. */
const match = (n: string, rules: Array<[GpuId, RegExp]>): GpuId => rules.find(([, re]) => re.test(n))?.[0] ?? 'unknown';

// A model number followed only by an optional suffix: "1660ti", "580x", but not "1523900"
const END = '(?:ti|super|xtx|xt|gre|le|se|m|d|x|s)?(?![a-z0-9])';
const model = (pattern: string): RegExp => new RegExp(`\\b(?:${pattern})${END}`);

const NVIDIA_RULES: Array<[GpuId, RegExp]> = [
    ['nv-rtx40', model('rtx ?[45]0[5-9]0')],
    ['nv-rtx40', / ada\b|\brtx pro \d{4}(?!\d)/],
    ['nv-rtx30', model('rtx ?30[5-9]0|rtx ?2050|rtx a\\d{3,4}')],
    ['nv-rtx20', model('rtx ?20[6-8]0|gtx ?16[3-6]0|mx ?(?:450|550|570)|quadro rtx ?\\d{4}|t(?:400|600|1000|1200)')],
    ['nv-gtx900', /\bgtx titan x(?![a-z])/],
    ['nv-gtx10', model('gtx ?10[5-8]0|gt ?10[13]0|mx ?(?:150|230|250|330|350)|titan x?p?|quadro p\\d{3,4}')],
    ['nv-gtx900', model('gtx ?9[5-8]0|gtx ?750|gtx ?8[56]0|9[34]0m|8[34]0|mx ?(?:110|130)|quadro m\\d{3,4}')],
    ['nv-kepler', model('gtx? ?[67]\\d{2}|8[0-2]0|8[78]0|[78][1-9]0|9[12]0|quadro k\\d{3,4}|gtx titan(?: black| z)?')],
    [
        'nv-fermi',
        model(
            '(?:gtx?|gts) ?[1-5]\\d{2}|geforce (?:210|310|405|505|510|520|530|605)|[6-9]\\d{3} ?(?:gt|gtx|gs|gts|gso)|quadro(?: fx| nvs)? \\d{3,4}|nvs ?\\d{3,4}'
        )
    ]
];

const AMD_RULES: Array<[GpuId, RegExp]> = [
    ['amd-new', model('rx ?(?:7[4-9]00|90[5-7]0)')],
    ['amd-rx6000', model('rx ?6[3-9][05]0')],
    ['amd-rx5000', model('rx ?5[3-7]00')],
    // Ryzen APUs first: "RX Vega 11" is built in, "RX Vega 56" is a card
    ['amd-igpu', /vega ?(3|6|7|8|9|10|11)(?!\d)|radeon graphics|\b(6[1678]0m|7[468]0m|8[4689]0m)\b/],
    ['amd-polaris', model('rx ?[45][5-9]0|vega(?: ?(?:56|64))?|radeon vii|radeon pro [45]\\d{2}|rx ?640')],
    // HD 7700+, 8500+ and the R series are GCN; the numbers below them are older TeraScale chips
    ['amd-terascale', /\br5 ?2[23]0(?!\d)|\bhd ?([2-6]\d{3}|7[0-6]\d{2}|8[0-4]\d{2})(?!\d)/],
    [
        'amd-gcn',
        /\bhd ?[78]\d{3}(?!\d)|\br[2-9](?: graphics\b| m?\d{3}x?(?![a-z0-9]))|\bfury\b|radeon (?:5|6)\d0x?(?![a-z0-9])/
    ]
];

const INTEL_RULES: Array<[GpuId, RegExp]> = [
    ['intel-arc', /arc ?(pro )?[ab]\d{3}(?!\d)/],
    // Iris and Iris Plus up to 10th gen belong to the older driver package
    [
        'intel-hd',
        /\bhd graphics(?: (?:p?\d{3,4}|family))?(?! ?\d)|uhd graphics 6\d{2}(?!\d)|iris(?: plus| pro)? graphics(?: p?\d{3,4}| g[147])?(?! ?\d)/
    ],
    [
        'intel-igpu',
        /iris xe|uhd graphics(?: 7\d{2})?(?! ?\d)|arc(?: pro)? graphics|arc 1[34]0[tv]\b|intel graphics(?! ?\d)/
    ]
];

export function classifyGpu(name: string): GpuId {
    const n = strip(name);
    if (/nvidia|geforce|quadro/.test(n)) return match(n, NVIDIA_RULES);
    if (/amd|radeon|\bati\b/.test(n)) return match(n, AMD_RULES);
    return /intel|iris|uhd graphics|hd graphics/.test(n) ? match(n, INTEL_RULES) : 'unknown';
}

/** Scanned parts whose names we could not place, so the user has to choose them. */
export function unrecognised(scan: Record<string, string>): Array<'CPU' | 'GPU'> {
    const cpu = scan['CPU'] && classifyCpu(scan['CPU']) === 'unknown';
    const gpu = 'GPU' in scan && scan['GPU'].split(' + ').some(name => classifyGpu(name) === 'unknown');
    return [...(cpu ? (['CPU'] as const) : []), ...(gpu ? (['GPU'] as const) : [])];
}

function classifyMaker(board: string, system: string): MakerId {
    const text = `${system} ${board}`.toLowerCase();
    // A branded PC keeps its own firmware even when the board is made by someone else
    if (
        /\b(dell|alienware|hp|hewlett|lenovo|acer|medion|fujitsu|samsung|toshiba|dynabook|microsoft|razer|huawei)\b/.test(
            system.toLowerCase()
        )
    ) {
        return 'oem';
    }
    if (/asustek|\basus\b/.test(text)) return 'asus';
    if (/micro-star|\bmsi\b/.test(text)) return 'msi';
    if (/gigabyte|aorus/.test(text)) return 'gigabyte';
    if (text.includes('asrock')) return 'asrock';
    return board || system ? 'other' : 'unknown';
}

const bucket = (gb: number): number => (gb <= 0 ? 0 : gb <= 5 ? 4 : gb <= 12 ? 8 : gb <= 24 ? 16 : gb <= 48 ? 32 : 64);

/** Reads the scan line; null when the text is not scan output. */
export function parseScan(raw: string): Profile | null {
    const scan: Record<string, string> = {};
    for (const part of raw.trim().split('|')) {
        const colon = part.indexOf(':');
        if (colon === -1) continue;
        const value = part.slice(colon + 1).trim();
        if (value) scan[part.slice(0, colon).trim().toUpperCase()] = value;
    }
    const { FORM, CPU, GPU } = scan;
    if (!FORM || !CPU || !GPU) return null;

    const adapters = GPU.split(' + ').map(classifyGpu);
    const rank = (id: GpuId): number => {
        const g = GPU_FAMILIES[id];
        if (g.vendor === 'unknown') return 0;
        if (!g.integrated) return g.vendor === 'nvidia' ? 5 : 4;
        return g.vendor === 'amd' ? 2 : 1;
    };
    // One unplaced adapter may be the real graphics card, so never fall back to another one
    const gpu = adapters.includes('unknown')
        ? 'unknown'
        : ([...adapters].sort((a, b) => rank(b) - rank(a))[0] ?? 'unknown');
    const form = FORM.toLowerCase() === 'laptop' ? 'laptop' : 'desktop';
    // The Linux scan says SSD for a SATA drive
    const disk = (scan['DISK'] ?? '').toLowerCase().replace(/^ssd$/, 'sata-ssd');
    const wifi = Boolean(scan['WIFI']);
    const wired = Boolean(scan['ETHERNET']);
    const cpu = classifyCpu(CPU);
    const ram = bucket(Number(scan['RAMGB'] ?? 0));
    const supported = supportsWin11(cpu);
    const installed = /windows (?!11)/i.test(scan['OS'] ?? '') ? 'win10' : 'win11';

    return {
        ...EMPTY_PROFILE,
        // The recommended version, not the installed one: old processors and 4 GB machines are better on 10
        os: supported === null ? installed : supported && ram !== 4 ? 'win11' : 'win10',
        form,
        maker: classifyMaker(scan['MOBO'] ?? '', scan['MAKER'] ?? scan['MODEL'] ?? ''),
        cpu,
        gpu,
        hybrid:
            !GPU_FAMILIES[gpu].integrated &&
            adapters.length > 1 &&
            (form === 'laptop' || adapters.some(a => GPU_FAMILIES[a].integrated)),
        ram,
        sticks: Math.min(Number(scan['RAMSTICKS'] ?? 0) || 0, 2),
        disk: disk === 'nvme' || disk === 'sata-ssd' || disk === 'hdd' ? disk : 'unknown',
        net: wifi && wired ? 'both' : wifi ? 'wifi' : wired ? 'ethernet' : 'unknown',
        scan
    };
}

export const searchUrl = (...words: string[]): string =>
    `https://www.google.com/search?q=${encodeURIComponent(words.filter(Boolean).join(' '))}`;
