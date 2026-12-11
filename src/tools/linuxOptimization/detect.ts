import { classifyGpu } from '../windowsOptimization/detect';
import { type DistroId, type Gpu, type Profile, EMPTY_PROFILE, isNvidia } from './data';

/**
 * Read-only script that prints one "KEY: value | …" line and copies it.
 * No single quotes inside, so the `bash -c` wrapper also works when pasted into fish.
 */
export const SCAN_SCRIPT = `bash -c '
d=/sys/class/dmi/id
if [ "$(uname -s)" != Linux ] || grep -qi microsoft /proc/version; then
  echo "This is Windows (Git Bash or WSL), so there is no Linux to scan. Choose your setup by hand."
  exit
fi
. /etc/os-release 2>/dev/null
clean() { tr "|" "/" | tr -s " "; }
pci() { lspci 2>/dev/null | grep -Ei "$1" | cut -d: -f3- | clean | paste -sd"~" - | sed "s/~/ + /g"; }
kb=$(grep MemTotal /proc/meminfo | tr -dc 0-9)
root=$(findmnt -no SOURCE / | cut -d"[" -f1)
disk=$(lsblk -rnso NAME,TYPE "$root" 2>/dev/null | grep " disk" | head -n1 | cut -d" " -f1)
type=Unknown
case "$disk" in
  "") ;;
  nvme*) type=NVMe ;;
  *) if [ "$(cat /sys/block/$disk/queue/rotational)" = 1 ]; then type=HDD; else type=SSD; fi ;;
esac
case "$(cat $d/chassis_type 2>/dev/null)" in 8|9|10|11|12|14|30|31|32) form=Laptop ;; *) form=Desktop ;; esac
if [ -d /sys/firmware/efi ]; then fw=UEFI; else fw=Legacy; fi
out="DISTRO: $ID | VARIANT: $VARIANT_ID | LIKE: $ID_LIKE | OS: $PRETTY_NAME | KERNEL: $(uname -r)"
out="$out | DESKTOP: $XDG_CURRENT_DESKTOP | SESSION: $XDG_SESSION_TYPE | FORM: $form"
out="$out | MODEL: $(cat $d/sys_vendor $d/product_name 2>/dev/null | paste -sd" " - | clean)"
out="$out | MOBO: $(cat $d/board_vendor $d/board_name 2>/dev/null | paste -sd" " - | clean)"
out="$out | BIOS: $(cat $d/bios_version 2>/dev/null) | FIRMWARE: $fw"
out="$out | SECUREBOOT: $(mokutil --sb-state 2>/dev/null | head -n1)"
out="$out | CPU: $(grep -m1 "model name" /proc/cpuinfo | cut -d: -f2 | clean)"
out="$out | GPU: $(pci "vga|3d controller|display controller")"
out="$out | RAMGB: $(( (kb + 524288) / 1048576 )) | DISK: $type"
out="$out | WIFI: $(pci "network controller") | ETHERNET: $(pci "ethernet controller")"
echo
echo "$out"
copied=
for c in wl-copy "xclip -selection clipboard" "xsel -ib"; do
  if printf %s "$out" | $c >/dev/null 2>&1; then copied=1; break; fi
done
# KDE has a clipboard service even without those programs
if [ -z "$copied" ]; then
  for q in qdbus6 qdbus; do
    if $q org.kde.klipper /klipper setClipboardContents "$out" >/dev/null 2>&1; then copied=1; break; fi
  done
fi
if [ -n "$copied" ]; then
  echo "Copied. Paste it into either optimization guide."
else
  # Some terminals copy on this escape sequence; the others ignore it
  printf "\\033]52;c;%s\\a" "$(printf %s "$out" | base64 | tr -d "\\n")"
  echo "If pasting does not work, select the line above, copy it with Ctrl+Shift+C and paste it into either optimization guide."
fi
'`;

const IDS: Record<string, DistroId> = {
    ubuntu: 'ubuntu',
    linuxmint: 'mint',
    zorin: 'zorin',
    pop: 'pop',
    elementary: 'elementary',
    neon: 'neon',
    linuxlite: 'lite',
    debian: 'debian',
    mx: 'mx',
    kali: 'kali',
    parrot: 'parrot',
    fedora: 'fedora',
    nobara: 'nobara',
    bazzite: 'bazzite',
    rocky: 'rocky',
    almalinux: 'alma',
    'opensuse-tumbleweed': 'opensuse',
    'opensuse-leap': 'leap',
    arch: 'arch',
    endeavouros: 'endeavouros',
    manjaro: 'manjaro',
    cachyos: 'cachyos',
    garuda: 'garuda',
    void: 'void',
    gentoo: 'gentoo',
    nixos: 'nixos',
    alpine: 'alpine',
    solus: 'solus',
    slackware: 'slackware'
};

/** Derivatives such as Zorin name their parent in ID_LIKE. */
export function classifyDistro(id: string, like: string, variant = ''): DistroId | 'unknown' {
    // Fedora’s image-based editions share its ID but not its commands
    if (variant === 'silverblue' || variant === 'kinoite') return 'silverblue';
    for (const name of [id, ...like.split(' ')]) {
        const found = IDS[name.toLowerCase()];
        if (found) return found;
    }
    return 'unknown';
}

function classifyAdapter(name: string): Gpu {
    // lspci names AMD and Intel chips by code name, and the guide only needs their vendor
    if (!/nvidia/i.test(name)) {
        if (/\bamd\b|\bati\b|radeon/i.test(name)) return 'amd';
        return /intel/i.test(name) ? 'intel' : 'unknown';
    }
    const family = classifyGpu(name);
    if (family === 'nv-rtx40' || family === 'nv-rtx30' || family === 'nv-rtx20') return 'nvidia-new';
    if (family === 'nv-gtx10' || family === 'nv-gtx900') return 'nvidia-mid';
    return family === 'nv-kepler' || family === 'nv-fermi' ? 'nvidia-old' : 'unknown';
}

const bucket = (gb: number): number => (gb <= 0 ? 0 : gb <= 5 ? 4 : gb <= 12 ? 8 : gb <= 24 ? 16 : 32);

function classifyDesktop(name: string): Profile['desktop'] {
    if (!name) return 'unknown';
    const n = name.toLowerCase();
    return (['gnome', 'kde', 'cinnamon', 'xfce'] as const).find(d => n.includes(d)) ?? 'other';
}

/** Reads either scan line; null when the text is neither. Keeps the choices the scan cannot know. */
export function parseScan(raw: string, current: Profile): Profile | null {
    const scan: Record<string, string> = {};
    for (const part of raw.trim().split('|')) {
        const colon = part.indexOf(':');
        if (colon === -1) continue;
        const value = part.slice(colon + 1).trim();
        if (value) scan[part.slice(0, colon).trim().toUpperCase()] = value;
    }
    const { DISTRO, CPU, FORM } = scan;
    if (!CPU || !FORM || !('GPU' in scan)) return null;

    const adapters = (scan['GPU'] ?? '').split(' + ').filter(Boolean).map(classifyAdapter);
    const gpu =
        adapters.find(isNvidia) ?? adapters.find(g => g === 'amd') ?? adapters.find(g => g === 'intel') ?? 'unknown';
    const disk = (scan['DISK'] ?? '').toLowerCase().replace('sata-ssd', 'ssd');

    return {
        ...EMPTY_PROFILE,
        uses: current.uses,
        experience: current.experience,
        look: current.look,
        updates: current.updates,
        dualboot: current.dualboot,
        // The Windows scan names no distro or desktop, so a chosen target is kept
        distro: DISTRO ? classifyDistro(DISTRO, scan['LIKE'] ?? '', scan['VARIANT']) : current.distro,
        desktop: DISTRO ? classifyDesktop(scan['DESKTOP'] ?? '') : current.desktop,
        form: FORM.toLowerCase() === 'laptop' ? 'laptop' : 'desktop',
        cpu: /amd/i.test(CPU) ? 'amd' : /intel/i.test(CPU) ? 'intel' : 'unknown',
        gpu,
        hybrid: adapters.length > 1 && isNvidia(gpu),
        ram: bucket(Number(scan['RAMGB'] ?? 0)),
        disk: disk === 'nvme' || disk === 'ssd' || disk === 'hdd' ? disk : 'unknown',
        scan
    };
}
