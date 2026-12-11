// Every distro the guide knows. Scores and verdicts are judgement calls, not measurements.
import type { Family, Use } from './data';

/** Distros of one lineage share most behaviour, so the top picks show only one of each. */
export type Lineage = 'ubuntu' | 'debian' | 'fedora' | 'rhel' | 'arch' | 'suse' | 'independent';

export type NvidiaKind =
    | 'ubuntu'
    | 'mint'
    | 'pop'
    | 'debian'
    | 'mx'
    | 'fedora'
    | 'nobara'
    | 'bazzite'
    | 'arch'
    | 'endeavour'
    | 'manjaro'
    | 'garuda'
    | 'cachyos'
    | 'tumbleweed'
    | 'leap'
    | 'docs';

export type DistroId =
    | 'ubuntu'
    | 'kubuntu'
    | 'xubuntu'
    | 'lubuntu'
    | 'mint'
    | 'zorin'
    | 'pop'
    | 'elementary'
    | 'neon'
    | 'lite'
    | 'studio'
    | 'debian'
    | 'mx'
    | 'kali'
    | 'parrot'
    | 'tails'
    | 'fedora'
    | 'nobara'
    | 'bazzite'
    | 'silverblue'
    | 'rocky'
    | 'alma'
    | 'opensuse'
    | 'leap'
    | 'arch'
    | 'endeavouros'
    | 'manjaro'
    | 'cachyos'
    | 'garuda'
    | 'void'
    | 'gentoo'
    | 'nixos'
    | 'alpine'
    | 'solus'
    | 'qubes'
    | 'slackware';

export interface Distro {
    name: string;
    family: Family;
    lineage: Lineage;
    url: string;
    /** Key into LOGO_PATHS and its brand colour, lightened where it would vanish on a dark page. */
    logo: [key: string, color: string];
    /** 3 suits beginners; 1 expects you to maintain the system yourself. */
    ease: 1 | 2 | 3;
    /** How well it suits each use: 3 is a main strength, absent is not its job. */
    fit: Partial<Record<Use, 1 | 2 | 3>>;
    look: 'windows' | 'mac' | 'other';
    updates: 'newest' | 'middle' | 'stable';
    about: string;
    better: string;
    worse: string;
    versus: string;
    tech: string;
    nvidia: NvidiaKind;
    /** Replaces the family's update command. */
    update?: string;
    light?: boolean;
    /** Wants a capable PC. */
    heavy?: boolean;
    flatpak?: boolean;
    zram?: boolean;
    secureBootOff?: boolean;
    noSystemd?: boolean;
    btrfs?: boolean;
    /** Aimed at a narrow audience; ranked down for everyone else. */
    niche?: boolean;
}

export const DISTROS: Record<DistroId, Distro> = {
    ubuntu: {
        name: 'Ubuntu',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://ubuntu.com/download/desktop',
        logo: ['ubuntu', '#e95420'],
        ease: 3,
        fit: { everyday: 3, dev: 3, server: 3, creative: 2, gaming: 2, audio: 1, learn: 1 },
        look: 'other',
        updates: 'middle',
        about: 'Canonical’s distro and the usual reference point for Linux on desktops and cloud servers. Software vendors build and test for it first, so printers, VPN clients and developer tools tend to just work.',
        better: 'Third-party support: proprietary apps ship .deb packages tested here first. LTS releases get five years of fixes.',
        worse: 'Pushes Snap packages (Firefox is one), which start slower and update on their own schedule.',
        versus: 'Over Debian: newer kernel and drivers, easier setup. Over Fedora: you upgrade every two years, not yearly.',
        tech: 'Debian base · LTS every 2 years · GNOME · apt + snap',
        nvidia: 'ubuntu'
    },
    kubuntu: {
        name: 'Kubuntu',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://kubuntu.org/getkubuntu/',
        logo: ['kubuntu', '#0079c1'],
        ease: 3,
        fit: { everyday: 3, dev: 2, creative: 2, gaming: 2 },
        look: 'windows',
        updates: 'middle',
        about: 'Ubuntu’s packages and release schedule with the KDE Plasma desktop. You get a taskbar and start menu out of the box, and can reshape almost every part of it without installing extensions.',
        better: 'Far more adjustable than Ubuntu: panels, shortcuts and window rules without add-ons.',
        worse: 'Plasma on an LTS release lags behind the newest version, and the many settings can overwhelm.',
        versus: 'Over Ubuntu: a Windows-like layout and HDR / VRR controls. Over KDE neon: calmer updates.',
        tech: 'Ubuntu base · KDE Plasma · apt + snap',
        nvidia: 'ubuntu'
    },
    xubuntu: {
        name: 'Xubuntu',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://xubuntu.org/download/',
        logo: ['xubuntu', '#3f8fd2'],
        ease: 3,
        fit: { everyday: 2, 'old-pc': 3 },
        look: 'windows',
        updates: 'middle',
        about: 'The official Ubuntu flavour with Xfce, a desktop that has stayed small and predictable for years. It leaves noticeably more memory for your programs than the main edition.',
        better: 'Uses clearly less memory than Ubuntu while keeping the same packages and guides.',
        worse: 'Looks dated, and Xfce is weaker with mixed-scaling or high-DPI screens.',
        versus: 'Over Lubuntu: more complete desktop. Over Mint Xfce: newer hardware enablement, fewer extras.',
        tech: 'Ubuntu base · Xfce · apt + snap',
        nvidia: 'ubuntu',
        light: true
    },
    lubuntu: {
        name: 'Lubuntu',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://lubuntu.me/downloads/',
        logo: ['lubuntu', '#0a84d6'],
        ease: 3,
        fit: { 'old-pc': 3, everyday: 1 },
        look: 'windows',
        updates: 'middle',
        about: 'The official Ubuntu flavour with LXQt, built to be as small as a complete desktop reasonably can. It can give a machine that crawls under Windows a second life.',
        better: 'Among the lowest memory use of the beginner-friendly options.',
        worse: 'Sparse: fewer settings screens, so some things need a terminal.',
        versus: 'Over Xubuntu: lighter still. Choose it when 4 GB or less is the real limit.',
        tech: 'Ubuntu base · LXQt · apt + snap',
        nvidia: 'ubuntu',
        light: true
    },
    mint: {
        name: 'Linux Mint',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://linuxmint.com/download.php',
        logo: ['linuxmint', '#86be43'],
        ease: 3,
        fit: { everyday: 3, 'old-pc': 2, gaming: 2, dev: 2, privacy: 2, creative: 1 },
        look: 'windows',
        updates: 'stable',
        about: 'A community distro on Ubuntu LTS with its own Cinnamon desktop. It favours graphical tools and consistency: updates are explained, snapshots are one click, and the layout does not move between releases.',
        better: 'Graphical tools for drivers, updates and snapshots; no Snap; nothing changes under your feet.',
        worse: 'Cinnamon trails on Wayland, HDR and mixed refresh rates, and the kernel is older.',
        versus: 'Over Ubuntu: familiar layout and no Snap. Over Zorin: everything is free and simpler.',
        tech: 'Ubuntu LTS base (LMDE: Debian) · Cinnamon, MATE or Xfce · apt + Flatpak',
        nvidia: 'mint',
        light: true,
        flatpak: true
    },
    zorin: {
        name: 'Zorin OS',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://zorin.com/os/download/',
        logo: ['zorin', '#15a6f0'],
        ease: 3,
        fit: { everyday: 3, creative: 1, gaming: 1 },
        look: 'windows',
        updates: 'stable',
        about: 'An Ubuntu LTS system designed for people arriving from Windows or macOS. A layout switcher changes the whole desktop, and it recognises many Windows installers and suggests the Linux equivalent.',
        better: 'The gentlest first impression, with built-in help for running some Windows installers.',
        worse: 'Some layouts are paid (Pro), and it follows Ubuntu LTS releases late.',
        versus: 'Over Mint: more modern look. Over Ubuntu: feels like what a Windows user expects.',
        tech: 'Ubuntu LTS base · customised GNOME · apt + Flatpak',
        nvidia: 'ubuntu',
        flatpak: true
    },
    pop: {
        name: 'Pop!_OS',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://system76.com/pop/download/',
        logo: ['popos', '#48b9c7'],
        ease: 3,
        fit: { dev: 3, everyday: 2, gaming: 2, creative: 2 },
        look: 'other',
        updates: 'middle',
        about: 'Made by the computer maker System76. COSMIC, its own desktop, can tile windows automatically on each workspace, and the NVIDIA image has the driver ready on first boot.',
        better: 'Built-in tiling per workspace, a separate NVIDIA image and easy graphics switching on laptops.',
        worse: 'COSMIC is young, so expect missing polish and the odd bug.',
        versus: 'Over Ubuntu: tiling and no Snap. Over Fedora: NVIDIA works from the installer.',
        tech: 'Ubuntu base · COSMIC (written in Rust) · apt + Flatpak · systemd-boot',
        nvidia: 'pop',
        flatpak: true,
        zram: true
    },
    elementary: {
        name: 'elementary OS',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://elementary.io/',
        logo: ['elementary', '#64baff'],
        ease: 3,
        fit: { everyday: 2, privacy: 2, learn: 1 },
        look: 'mac',
        updates: 'stable',
        about: 'A small project with its own desktop, apps and design rules. A dock, a top panel and per-app permissions make it feel closer to macOS than any other distro here.',
        better: 'The most consistent design here, with per-app permission controls.',
        worse: 'Few settings, a small app store, and major upgrades have often meant reinstalling.',
        versus: 'Over Zorin: a true dock-based design rather than a skin. Choose it for looks and simplicity.',
        tech: 'Ubuntu LTS base · Pantheon · apt + Flatpak',
        nvidia: 'ubuntu',
        flatpak: true
    },
    neon: {
        name: 'KDE neon',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://neon.kde.org/download',
        logo: ['kdeneon', '#27ae60'],
        ease: 2,
        fit: { everyday: 2, dev: 2, learn: 1 },
        look: 'windows',
        updates: 'newest',
        about: 'Published by KDE itself: an Ubuntu LTS base where only Plasma and KDE’s apps move quickly. A way to see new KDE work as soon as it is released.',
        better: 'New Plasma features arrive here straight from KDE.',
        worse: 'Only the desktop is new; the rest is LTS, and KDE does not pitch it as an everyday distro.',
        versus: 'Over Kubuntu: newer Plasma. Over Fedora KDE: stays on a familiar apt base.',
        tech: 'Ubuntu LTS base · KDE Plasma · pkcon',
        nvidia: 'ubuntu',
        update: 'sudo pkcon refresh && sudo pkcon update',
        flatpak: true
    },
    lite: {
        name: 'Linux Lite',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://www.linuxliteos.com/download.php',
        logo: ['linux', '#fcc624'],
        ease: 3,
        fit: { 'old-pc': 3, everyday: 2 },
        look: 'windows',
        updates: 'stable',
        about: 'An Xfce system on Ubuntu LTS aimed squarely at people rescuing an older Windows PC. A welcome screen walks through updates, drivers and common programs.',
        better: 'Ready-made helpers for updates, drivers and software, with a familiar menu.',
        worse: 'A small team and community, so help is thinner than for Mint or Xubuntu.',
        versus: 'Over Xubuntu: more hand-holding. Over Mint Xfce: a little leaner.',
        tech: 'Ubuntu LTS base · Xfce · apt',
        nvidia: 'ubuntu',
        light: true
    },
    studio: {
        name: 'Ubuntu Studio',
        family: 'apt',
        lineage: 'ubuntu',
        url: 'https://ubuntustudio.org/download/',
        logo: ['ubuntu', '#4a9fd8'],
        ease: 2,
        fit: { audio: 3, creative: 3, everyday: 1 },
        look: 'windows',
        updates: 'middle',
        about: 'The official Ubuntu flavour for creators. Real-time audio settings and PipeWire / JACK are preconfigured, and a large set of music, video and graphics programs is preinstalled.',
        better: 'Low-latency audio set up out of the box, with Ardour, Kdenlive, Krita and plugins included.',
        worse: 'A large install full of tools you may never open.',
        versus: 'Over Ubuntu: the audio tuning is done for you. Over Fedora: more production tools ready.',
        tech: 'Ubuntu base · KDE Plasma · PipeWire / JACK · apt',
        nvidia: 'ubuntu',
        heavy: true
    },
    debian: {
        name: 'Debian',
        family: 'apt',
        lineage: 'debian',
        url: 'https://www.debian.org/distrib/',
        logo: ['debian', '#d70a53'],
        ease: 2,
        fit: { server: 3, privacy: 3, 'old-pc': 3, dev: 2, everyday: 1 },
        look: 'other',
        updates: 'stable',
        about: 'A volunteer project dating from 1993 and the base for Ubuntu, Mint, Kali and many more. Stable freezes package versions and then only fixes security and serious bugs.',
        better: 'Extremely predictable, no company agenda, and very low overhead.',
        worse: 'Software and graphics drivers are old by the end of a release, so new hardware can struggle.',
        versus: 'Over Ubuntu: leaner, no Snap, more conservative. Over Arch: changes only when you upgrade.',
        tech: 'Independent · release about every 2 years · choice of desktop · apt',
        nvidia: 'debian',
        light: true
    },
    mx: {
        name: 'MX Linux',
        family: 'apt',
        lineage: 'debian',
        url: 'https://mxlinux.org/download-links/',
        logo: ['mxlinux', '#c9ced6'],
        ease: 3,
        fit: { 'old-pc': 3, everyday: 2, learn: 1 },
        look: 'windows',
        updates: 'stable',
        about: 'A Debian stable system with Xfce, KDE or Fluxbox and its own set of MX Tools for drivers, codecs, boot repair and turning your installation into a bootable ISO.',
        better: 'Excellent tools to snapshot the whole system into a bootable ISO and to install drivers.',
        worse: 'Busy, old-fashioned interface, and its init setup differs from most guides.',
        versus: 'Over Debian: ready to use. Over Mint Xfce: lighter, with better live-USB tools.',
        tech: 'Debian stable base · Xfce, KDE or Fluxbox · apt',
        nvidia: 'mx',
        light: true,
        flatpak: true,
        noSystemd: true
    },
    kali: {
        name: 'Kali Linux',
        family: 'apt',
        lineage: 'debian',
        url: 'https://www.kali.org/get-kali/',
        logo: ['kalilinux', '#557c94'],
        ease: 1,
        fit: { security: 3, learn: 1 },
        look: 'windows',
        updates: 'newest',
        about: 'Maintained by OffSec for penetration testers. It ships and updates the scanners, proxies and exploitation tools used in security courses. Only test systems you have permission to test.',
        better: 'Hundreds of testing tools packaged and maintained, plus VM and USB images.',
        worse: 'Not meant as a daily system; tool-heavy and tuned for testing, not for comfort.',
        versus: 'Over Parrot: the tool set courses and certificates assume. Run it in a VM if unsure.',
        tech: 'Debian testing base · Xfce · apt',
        nvidia: 'debian',
        niche: true
    },
    parrot: {
        name: 'Parrot Security',
        family: 'apt',
        lineage: 'debian',
        url: 'https://parrotsec.org/download/',
        logo: ['parrotsecurity', '#15e0ed'],
        ease: 2,
        fit: { security: 3, privacy: 2, dev: 1 },
        look: 'other',
        updates: 'middle',
        about: 'A Debian-based system for security work and privacy. The Home edition is an ordinary desktop; the Security edition adds the testing tools.',
        better: 'Lighter than Kali and more comfortable to use day to day.',
        worse: 'Smaller community, so fewer tutorials match it exactly.',
        versus: 'Over Kali: nicer on modest laptops, with a Home edition without the attack tools.',
        tech: 'Debian base · MATE or KDE · parrot-upgrade',
        nvidia: 'debian',
        update: 'sudo parrot-upgrade',
        niche: true
    },
    tails: {
        name: 'Tails',
        family: 'other',
        lineage: 'independent',
        url: 'https://tails.net/install/',
        logo: ['tails', '#9d7bd8'],
        ease: 2,
        fit: { privacy: 3, security: 1 },
        look: 'other',
        updates: 'stable',
        about: 'A live system that runs from a USB stick and routes all traffic through Tor. Nothing is written to the computer, and memory is cleared when you shut down.',
        better: 'Sends all traffic through Tor and leaves no trace on the computer.',
        worse: 'Slow browsing, nothing is saved unless you set up persistent storage, not for gaming or work.',
        versus: 'Over any installed distro: when you need anonymity, not just privacy settings.',
        tech: 'Debian base · GNOME · Tor · live USB only',
        nvidia: 'docs',
        niche: true
    },
    fedora: {
        name: 'Fedora',
        family: 'dnf',
        lineage: 'fedora',
        url: 'https://fedoraproject.org/workstation/download',
        logo: ['fedora', '#51a2da'],
        ease: 2,
        fit: { dev: 3, everyday: 2, creative: 2, privacy: 2, gaming: 2, audio: 2, learn: 1 },
        look: 'other',
        updates: 'newest',
        about: 'The community distro sponsored by Red Hat, where much of modern Linux is introduced first. Only free software by default, a plain desktop, and a new release about every six months.',
        better: 'Current kernel, Mesa and GNOME, Wayland and PipeWire done well, SELinux on by default.',
        worse: 'Codecs and NVIDIA need the extra RPM Fusion source; each release lives about 13 months.',
        versus: 'Over Ubuntu: newer and no Snap. Over Arch: new software without maintaining it yourself.',
        tech: 'Independent (upstream of RHEL) · 6-month releases · GNOME or KDE · dnf',
        nvidia: 'fedora',
        zram: true,
        btrfs: true
    },
    nobara: {
        name: 'Nobara',
        family: 'dnf',
        lineage: 'fedora',
        url: 'https://nobaraproject.org/',
        logo: ['nobaralinux', '#e6e8eb'],
        ease: 2,
        fit: { gaming: 3, creative: 3, everyday: 1 },
        look: 'windows',
        updates: 'newest',
        about: 'Fedora reworked by the developer behind Proton-GE. Codecs, kernel patches, gaming dependencies and streaming tools are applied for you.',
        better: 'Codecs, NVIDIA image, patched Proton, OBS and Resolve helpers without hunting for them.',
        worse: 'A very small team; updates must go through its own tool, and Secure Boot is unsupported.',
        versus: 'Over Fedora: no post-install work. Over Bazzite: a normal, writable system.',
        tech: 'Fedora base · KDE or GNOME · dnf · patched kernel',
        nvidia: 'nobara',
        heavy: true,
        flatpak: true,
        zram: true,
        secureBootOff: true
    },
    bazzite: {
        name: 'Bazzite',
        family: 'atomic',
        lineage: 'fedora',
        url: 'https://bazzite.gg/',
        logo: ['fedora', '#a77bf3'],
        ease: 3,
        fit: { gaming: 3, everyday: 1 },
        look: 'windows',
        updates: 'newest',
        about: 'An image-based system built on Fedora Atomic that boots into a console-like gaming setup. It suits living-room PCs and handhelds such as the Steam Deck or ROG Ally.',
        better: 'Steam, drivers and handheld controls preinstalled; a bad update is one rollback away.',
        worse: 'The core is read-only, so low-level tweaks and some drivers or VPN clients are awkward.',
        versus: 'Over Nobara or CachyOS: you cannot easily break it. Over SteamOS: runs on ordinary PCs.',
        tech: 'Fedora Atomic base · KDE or GNOME · image updates + Flatpak',
        nvidia: 'bazzite',
        heavy: true,
        update: 'ujust update',
        flatpak: true,
        zram: true,
        btrfs: true
    },
    silverblue: {
        name: 'Fedora Silverblue',
        family: 'atomic',
        lineage: 'fedora',
        url: 'https://fedoraproject.org/atomic-desktops/silverblue/',
        logo: ['fedora', '#7aa2f7'],
        ease: 2,
        fit: { dev: 2, privacy: 2, everyday: 2 },
        look: 'other',
        updates: 'newest',
        about: 'Fedora’s image-based GNOME desktop. The system files are read-only and updated as a whole, so every machine on a given version is identical.',
        better: 'Updates are all-or-nothing and reversible; apps and dev tools stay in Flatpaks and containers.',
        worse: 'Installing system packages means layering and rebooting.',
        versus: 'Over Fedora: much harder to break. Over Bazzite: plain GNOME without gaming extras.',
        tech: 'Fedora base · GNOME · rpm-ostree + Flatpak + Toolbx',
        nvidia: 'docs',
        update: 'rpm-ostree upgrade',
        flatpak: true,
        zram: true,
        btrfs: true
    },
    rocky: {
        name: 'Rocky Linux',
        family: 'other',
        lineage: 'rhel',
        url: 'https://rockylinux.org/download',
        logo: ['rockylinux', '#10b981'],
        ease: 2,
        fit: { server: 3 },
        look: 'other',
        updates: 'stable',
        about: 'A community rebuild of Red Hat Enterprise Linux, started after CentOS changed direction. Made for servers and workstations that must behave the same for years.',
        better: 'Ten years of fixes and the same behaviour as the enterprise system companies run.',
        worse: 'Old desktop software, few consumer packages, and version 10 needs a fairly recent processor.',
        versus: 'Over Debian: longer support and RHEL skills. Over Alma: aims to match RHEL exactly.',
        tech: 'RHEL base · dnf · SELinux',
        nvidia: 'docs',
        update: 'sudo dnf upgrade --refresh',
        niche: true
    },
    alma: {
        name: 'AlmaLinux',
        family: 'other',
        lineage: 'rhel',
        url: 'https://almalinux.org/get-almalinux/',
        logo: ['almalinux', '#5aa7e8'],
        ease: 2,
        fit: { server: 3 },
        look: 'other',
        updates: 'stable',
        about: 'A RHEL-compatible system governed by a non-profit foundation. Popular on web servers and hosting panels.',
        better: 'Ten-year support, with builds for older processors that Rocky 10 leaves out.',
        worse: 'Built for servers; the desktop is basic.',
        versus: 'Over Rocky: wider hardware support and a little more independence from RHEL.',
        tech: 'RHEL-compatible · dnf · SELinux',
        nvidia: 'docs',
        update: 'sudo dnf upgrade --refresh',
        niche: true
    },
    opensuse: {
        name: 'openSUSE Tumbleweed',
        family: 'zypper',
        lineage: 'suse',
        url: 'https://get.opensuse.org/tumbleweed/',
        logo: ['opensuse', '#73ba25'],
        ease: 2,
        fit: { dev: 3, server: 1, privacy: 1, learn: 1, creative: 1 },
        look: 'windows',
        updates: 'newest',
        about: 'SUSE’s community rolling release. Each snapshot is tested automatically before publication, and Snapper takes a Btrfs snapshot around every update.',
        better: 'Automatic Btrfs snapshots from day one and the YaST / Cockpit admin tools.',
        worse: 'Large frequent updates, and codecs need the Packman source.',
        versus: 'Over Arch: tested snapshots and an installer. Over Fedora: no big version upgrades.',
        tech: 'Independent · rolling · KDE or GNOME · zypper · Snapper',
        nvidia: 'tumbleweed',
        btrfs: true
    },
    leap: {
        name: 'openSUSE Leap',
        family: 'zypper',
        lineage: 'suse',
        url: 'https://get.opensuse.org/leap/',
        logo: ['opensuse', '#35b9ab'],
        ease: 2,
        fit: { server: 2, everyday: 1 },
        look: 'windows',
        updates: 'stable',
        about: 'openSUSE’s fixed-release edition, built from SUSE Linux Enterprise sources. Changes arrive slowly, with the same snapshot rollback as Tumbleweed.',
        better: 'Enterprise-grade stability with snapshot rollback.',
        worse: 'Old applications and a small desktop community.',
        versus: 'Over Tumbleweed: few changes. Over Debian: rollback built in.',
        tech: 'SUSE Linux Enterprise base · zypper · Snapper',
        nvidia: 'leap',
        update: 'sudo zypper refresh && sudo zypper update',
        btrfs: true
    },
    arch: {
        name: 'Arch Linux',
        family: 'pacman',
        lineage: 'arch',
        url: 'https://archlinux.org/download/',
        logo: ['archlinux', '#1793d1'],
        ease: 1,
        fit: { learn: 3, dev: 3, privacy: 2, gaming: 2, audio: 1 },
        look: 'other',
        updates: 'newest',
        about: 'A rolling distro that starts you with a command line and lets you add each piece. The wiki and the user-maintained AUR are the reasons many people stay.',
        better: 'Only what you chose, the newest versions, the AUR and the best wiki in Linux.',
        worse: 'You set up everything and must read the news before some updates.',
        versus: 'Over EndeavourOS: full control and understanding. Over Gentoo: no compiling.',
        tech: 'Independent · rolling · pacman + AUR',
        nvidia: 'arch',
        secureBootOff: true
    },
    endeavouros: {
        name: 'EndeavourOS',
        family: 'pacman',
        lineage: 'arch',
        url: 'https://endeavouros.com/',
        logo: ['endeavouros', '#a78bfa'],
        ease: 2,
        fit: { dev: 3, learn: 2, gaming: 2, everyday: 1 },
        look: 'other',
        updates: 'newest',
        about: 'A friendly installer and a small, helpful community around what is essentially Arch. You choose a desktop at install time and get a light, clean system.',
        better: 'Arch in half an hour, using Arch’s own repositories.',
        worse: 'Still expects you to use a terminal; no graphical software store by default.',
        versus: 'Over Manjaro: no delayed repositories, so the AUR matches. Over Arch: far quicker to start.',
        tech: 'Arch base · rolling · choice of desktop · pacman + AUR',
        nvidia: 'endeavour',
        secureBootOff: true
    },
    manjaro: {
        name: 'Manjaro',
        family: 'pacman',
        lineage: 'arch',
        url: 'https://manjaro.org/products/download/x86',
        logo: ['manjaro', '#35bf5c'],
        ease: 2,
        fit: { everyday: 2, gaming: 2, dev: 2 },
        look: 'windows',
        updates: 'middle',
        about: 'An Arch-derived distro with its own repositories, where updates wait for extra testing. It offers graphical tools for choosing kernels and drivers.',
        better: 'Graphical driver and kernel manager.',
        worse: 'Holding packages back can break AUR builds, and the project has had upkeep slip-ups.',
        versus: 'Over Arch: easier. EndeavourOS or CachyOS are usually the safer Arch-based choice.',
        tech: 'Arch-derived · own staged repos · pacman',
        nvidia: 'manjaro',
        secureBootOff: true
    },
    cachyos: {
        name: 'CachyOS',
        family: 'pacman',
        lineage: 'arch',
        url: 'https://cachyos.org/download/',
        logo: ['cachyos', '#00ccb1'],
        ease: 2,
        fit: { gaming: 3, dev: 2, creative: 2, learn: 1 },
        look: 'windows',
        updates: 'newest',
        about: 'An Arch-based distro built around performance: packages compiled for newer processor instruction sets, a choice of CPU schedulers and automatic hardware setup.',
        better: 'Packages compiled for x86-64-v3 / v4, scheduler-tuned kernels and automatic driver setup.',
        worse: 'Gains are modest in many tasks, and it is still a rolling system you maintain.',
        versus: 'Over Arch: faster to set up and tuned. Over Bazzite: writable and closer to the metal.',
        tech: 'Arch base · x86-64-v3/v4 repos · BORE-based kernels · pacman',
        nvidia: 'cachyos',
        zram: true,
        btrfs: true,
        secureBootOff: true
    },
    garuda: {
        name: 'Garuda Linux',
        family: 'pacman',
        lineage: 'arch',
        url: 'https://garudalinux.org/editions',
        logo: ['garudalinux', '#e26ee5'],
        ease: 2,
        fit: { gaming: 3, everyday: 1 },
        look: 'mac',
        updates: 'newest',
        about: 'An Arch-based desktop with a bold theme, a performance kernel, Btrfs snapshots and a gaming assistant. Made to be impressive on first boot.',
        better: 'Snapshots in the boot menu and one-click gaming setup.',
        worse: 'Heavy theme and many background extras; needs a capable PC.',
        versus: 'Over CachyOS: more ready-made tools and a showier look.',
        tech: 'Arch base · Zen kernel · Btrfs + Snapper · pacman',
        nvidia: 'garuda',
        heavy: true,
        zram: true,
        btrfs: true,
        secureBootOff: true
    },
    void: {
        name: 'Void Linux',
        family: 'other',
        lineage: 'independent',
        url: 'https://voidlinux.org/download/',
        logo: ['voidlinux', '#5fa86b'],
        ease: 1,
        fit: { learn: 3, 'old-pc': 2, dev: 1 },
        look: 'other',
        updates: 'newest',
        about: 'Written from scratch, not derived from another distro. It uses the runit init system and its own xbps package manager, and stays deliberately small.',
        better: 'Very fast boot, tiny footprint, a quick and simple package manager.',
        worse: 'Fewer packages, and guides assuming systemd do not apply.',
        versus: 'Over Arch: simpler internals with runit. Over Alpine: a glibc build for normal desktop apps.',
        tech: 'Independent · rolling · runit · xbps · glibc or musl',
        nvidia: 'docs',
        update: 'sudo xbps-install -Su',
        light: true,
        noSystemd: true,
        niche: true
    },
    gentoo: {
        name: 'Gentoo',
        family: 'other',
        lineage: 'independent',
        url: 'https://www.gentoo.org/downloads/',
        logo: ['gentoo', '#a79ee0'],
        ease: 1,
        fit: { learn: 3, dev: 1 },
        look: 'other',
        updates: 'newest',
        about: 'You compile the system from source and choose features with USE flags. Binary packages exist for the heaviest programs, but control is the point.',
        better: 'Unmatched control over features and compiler settings.',
        worse: 'Installing takes hours and large updates can compile for a long time.',
        versus: 'Over Arch: control over how software is built, not just which. Choose it to learn.',
        tech: 'Independent · rolling · Portage · OpenRC or systemd',
        nvidia: 'docs',
        update: 'sudo emaint sync -a\nsudo emerge -avuDN @world',
        noSystemd: true,
        niche: true
    },
    nixos: {
        name: 'NixOS',
        family: 'other',
        lineage: 'independent',
        url: 'https://nixos.org/download/',
        logo: ['nixos', '#7ebae4'],
        ease: 1,
        fit: { dev: 3, server: 3, learn: 2 },
        look: 'other',
        updates: 'middle',
        about: 'Packages, services and settings are declared in configuration files and built by the Nix package manager. Each rebuild creates a generation you can boot again.',
        better: 'Rebuild an identical machine from your config, and boot any earlier generation.',
        worse: 'Its own language and layout; many ordinary Linux instructions fail.',
        versus: 'Over Silverblue: reproducible, not just reversible. Over Debian for servers: config as code.',
        tech: 'Independent · 6-month or unstable channel · Nix · systemd',
        nvidia: 'docs',
        update: 'sudo nixos-rebuild switch --upgrade',
        niche: true
    },
    alpine: {
        name: 'Alpine Linux',
        family: 'other',
        lineage: 'independent',
        url: 'https://alpinelinux.org/downloads/',
        logo: ['alpinelinux', '#3a9ad9'],
        ease: 1,
        fit: { server: 3, 'old-pc': 1, learn: 1 },
        look: 'other',
        updates: 'middle',
        about: 'A very small, security-focused system using musl and BusyBox. It is the base of a huge number of container images.',
        better: 'A few hundred megabytes, security-minded and very quick.',
        worse: 'Uses musl, so many proprietary desktop apps and games will not run.',
        versus: 'Over Debian for small servers: far smaller. Not a gaming or office desktop.',
        tech: 'Independent · musl + BusyBox · OpenRC · apk',
        nvidia: 'docs',
        update: 'doas apk upgrade -U',
        light: true,
        noSystemd: true,
        niche: true
    },
    solus: {
        name: 'Solus',
        family: 'other',
        lineage: 'independent',
        url: 'https://getsol.us/download/',
        logo: ['solus', '#7c9fd6'],
        ease: 3,
        fit: { everyday: 2, gaming: 2 },
        look: 'windows',
        updates: 'middle',
        about: 'A desktop-only distro built independently, with its own eopkg repositories and the Budgie desktop. Updates are gathered into a weekly sync.',
        better: 'Coherent and quick, made for home computers only.',
        worse: 'Small team and package selection.',
        versus: 'Over Manjaro: a calmer rolling model. Over Mint: newer software.',
        tech: 'Independent · curated rolling · Budgie, GNOME or KDE · eopkg',
        nvidia: 'docs',
        update: 'sudo eopkg upgrade',
        flatpak: true
    },
    qubes: {
        name: 'Qubes OS',
        family: 'other',
        lineage: 'independent',
        url: 'https://www.qubes-os.org/downloads/',
        logo: ['qubesos', '#5c8ff0'],
        ease: 1,
        fit: { security: 3, privacy: 3 },
        look: 'other',
        updates: 'stable',
        about: 'A security system where each activity runs in a separate virtual machine, called a qube, shown as colour-coded windows on one desktop.',
        better: 'A compromised browser or document cannot reach the rest of your system.',
        worse: 'Wants 16 GB of memory and specific virtualisation support; no real gaming.',
        versus: 'Over any normal distro: when isolation matters more than convenience.',
        tech: 'Xen hypervisor · Fedora and Debian templates',
        nvidia: 'docs',
        heavy: true,
        niche: true
    },
    slackware: {
        name: 'Slackware',
        family: 'other',
        lineage: 'independent',
        url: 'http://www.slackware.com/getslack/',
        logo: ['slackware', '#8ea2d8'],
        ease: 1,
        fit: { learn: 2 },
        look: 'other',
        updates: 'stable',
        about: 'First released in 1993. Configuration is plain text files and scripts, with very little done behind your back.',
        better: 'Plain, unmodified software and no hidden automation.',
        worse: 'No dependency resolution and rare releases.',
        versus: 'Over Gentoo: no compiling. Choose it to see how Unix-like systems used to be run.',
        tech: 'Independent · BSD-style init · pkgtool / slackpkg',
        nvidia: 'docs',
        light: true,
        update: 'sudo slackpkg update\nsudo slackpkg upgrade-all',
        noSystemd: true,
        niche: true
    }
};
