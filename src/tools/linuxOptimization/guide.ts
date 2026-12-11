// The steps themselves: one renderer per section of the view.
import { escapeHtml as esc } from '../../core/dom';
import { command, link, list, note, search, step, undo, warn } from '../windowsOptimization/ui';
import { type Family, type Profile, DISTROS, familyOf, isNvidia, recommend, targetDistro } from './data';

/** One command per package family; null where that family needs nothing. */
type PerFamily = Record<Family, string | null>;

const terminal = (p: Profile, cmd: string, title = DISTROS[targetDistro(p)].name): string =>
    command(`Terminal · ${title}`, cmd);

const perFamily = (p: Profile, cmds: PerFamily, otherwise = ''): string => {
    const cmd = cmds[familyOf(p)];
    return cmd ? terminal(p, cmd) : otherwise && note(otherwise);
};

const install = (p: Profile, packages: Record<Exclude<Family, 'atomic'>, string>): string => {
    const family = familyOf(p);
    if (family === 'atomic') return '';
    const verb = {
        apt: 'sudo apt install',
        dnf: 'sudo dnf install',
        pacman: 'sudo pacman -S --needed',
        zypper: 'sudo zypper install'
    };
    return terminal(p, `${verb[family]} ${packages[family]}`);
};

export function renderAdvisories(p: Profile): string {
    const alerts: string[] = [];
    if (p.distro === 'unknown') {
        const [id, why] = recommend(p);
        alerts.push(
            warn(
                `<strong>Suggested: ${DISTROS[id].name}</strong>, because ${why}. The commands below are written for it. Pick your own under <em>Your setup</em> if you prefer another.`,
                'info'
            )
        );
    }
    if (p.gpu === 'unknown') {
        alerts.push(warn('<strong>Graphics not set.</strong> Run the scan or choose it to see the right driver.', 'info'));
    }
    if (p.gpu === 'nvidia-old') {
        alerts.push(
            warn(
                '<strong>NVIDIA no longer supports this card.</strong> Use the built-in open driver (nouveau). Do not force an old NVIDIA package onto a new kernel.',
                'danger'
            )
        );
    }
    if (p.gpu === 'nvidia-new' && targetDistro(p) === 'debian') {
        alerts.push(
            warn(
                '<strong>Debian ships an older NVIDIA driver.</strong> RTX 50 cards need a newer one than Debian stable has; choose another distro for those.'
            )
        );
    }
    if (p.scan['FIRMWARE'] === 'Legacy') {
        alerts.push(
            warn(
                '<strong>Linux was started in legacy BIOS mode.</strong> That works, but firmware updates and Secure Boot need UEFI. Change it only when you reinstall.'
            )
        );
    }
    if (p.disk === 'hdd') {
        alerts.push(
            warn(
                '<strong>The system is on a hard drive.</strong> Moving to an SSD helps far more than anything else here.',
                'info'
            )
        );
    }
    return alerts.join('');
}

export function renderPrepare(p: Profile): string {
    const distro = DISTROS[targetDistro(p)];
    const image =
        distro.family === 'atomic' || (targetDistro(p) === 'pop' && isNvidia(p.gpu))
            ? ' Pick the image that matches your graphics card on the download page.'
            : '';
    const options = Object.values(DISTROS)
        .map(
            d =>
                `<div class="wo-download"><span><strong>${d.name}</strong><small>${d.about}</small></span><div class="links-action-bar">${link('Download', d.url)}</div></div>`
        )
        .join('');

    return [
        step(
            'Back up first',
            list([
                'Copy documents, photos, game saves and project folders to an external drive or cloud storage, then open a few to check them.',
                'Export browser passwords and bookmarks, or sign in to browser sync.',
                'Save licence keys and two-factor recovery codes somewhere off this PC.',
                p.dualboot === 'yes' &&
                    'Save the BitLocker recovery key from your Microsoft account. Changing boot settings can ask for it.'
            ])
        ),
        step(
            `Get ${distro.name}`,
            `${note(`${distro.about}${image} Compare the checksum on the download page with your file: <code>sha256sum file.iso</code> on Linux, or the Hash Calculator here.`)}
            <div class="links-action-bar">${link(distro.name, distro.url)}</div>
            <details class="wo-details"><summary>All distros in this guide</summary>${options}</details>`
        ),
        step(
            'Make the USB stick',
            `${list([
                'Use an 8 GB stick or larger. Everything on it is erased.',
                'Write the ISO with Fedora Media Writer, balenaEtcher or Rufus. Ventoy instead lets you copy several ISOs onto one stick.',
                'Start from the stick and try the live desktop first: check Wi-Fi, sound, screen and trackpad before installing.'
            ])}
            <div class="links-action-bar">${link('Fedora Media Writer', 'https://github.com/FedoraQt/MediaWriter/releases')}${link('balenaEtcher', 'https://etcher.balena.io/')}${link('Rufus', 'https://rufus.ie/')}${link('Ventoy', 'https://www.ventoy.net/')}</div>`
        )
    ].join('');
}

export function renderFirmware(p: Profile): string {
    const machine = (p.form === 'laptop' ? p.scan['MODEL'] : p.scan['MOBO']) ?? p.scan['MODEL'] ?? '';
    const secureBootOff = targetDistro(p) === 'arch' || targetDistro(p) === 'cachyos';
    return [
        step(
            'Open the firmware (BIOS) settings',
            `${note('Tap <kbd>Del</kbd> or <kbd>F2</kbd> while the PC starts, or run this from a working Linux:')}
            ${command('Terminal · restarts the PC immediately', 'systemctl reboot --firmware-setup')}`
        ),
        step(
            'Settings to check',
            list([
                'Boot mode <strong>UEFI</strong>, with CSM / Legacy off.',
                secureBootOff
                    ? 'Secure Boot <strong>off</strong>: this distro’s installer will not start with it on.'
                    : 'Secure Boot can stay <strong>on</strong>. If a third-party driver fails to load afterwards, see the graphics step.',
                'Storage mode <strong>AHCI</strong>, not RAID or Intel VMD, or the installer may not see the drive. With Windows installed, switch Windows to Safe Mode once before changing this.',
                'Fast Boot <strong>off</strong>, so the USB stick and boot menu are reachable.',
                'Memory profile <strong>XMP / EXPO</strong> on. Turn it back off if the PC becomes unstable.',
                'Virtualisation (<strong>VT-x</strong> or <strong>SVM</strong>) on, if you want virtual machines.',
                p.form === 'desktop' && isNvidia(p.gpu) && 'Above 4G Decoding and Resizable BAR on, where offered.'
            ])
        ),
        step(
            'Update the firmware',
            `${note('Many makers publish updates through <strong>fwupd</strong>. Plug in power first and do not switch off during an update.')}
            ${terminal(p, 'fwupdmgr refresh\nfwupdmgr get-updates\nfwupdmgr update')}
            ${note('Nothing listed? Get the update from the maker and flash it from the firmware menu.')}
            <div class="links-action-bar">${search('Find the firmware download', machine || 'motherboard', 'BIOS update')}</div>`
        )
    ].join('');
}

export function renderInstall(p: Profile): string {
    const id = targetDistro(p);
    const filesystem =
        id === 'fedora' || id === 'opensuse' || id === 'bazzite' || id === 'cachyos'
            ? 'Keep the default <strong>Btrfs</strong>: it makes snapshots and compression possible.'
            : 'Keep the default <strong>ext4</strong>: simple and dependable.';

    const dualBoot =
        p.dualboot === 'yes'
            ? step(
                  'Before installing next to Windows',
                  `${list([
                      'Shrink the Windows partition from Windows itself: Disk Management ➔ Shrink Volume. Leave at least 60 GB free.',
                      'Turn off Fast Startup, or Linux may find the Windows drives locked. The command below also disables hibernation.',
                      'In the installer choose <strong>Install alongside</strong>, or the free space. Never “erase disk”.',
                      p.disk !== 'hdd' && 'With two drives, putting Linux on its own drive is the safest layout.'
                  ])}
                  ${command('Windows PowerShell (Administrator)', 'powercfg /hibernate off')}
                  ${undo('Turns hibernation and Fast Startup back on.', 'powercfg /hibernate on')}`
              )
            : '';

    return [
        dualBoot,
        step(
            'Run the installer',
            list([
                'Connect to the internet and allow third-party drivers and codecs if the installer asks.',
                p.dualboot === 'no' && 'Choose <strong>Erase disk</strong>, after checking it is the right drive.',
                filesystem,
                p.form === 'laptop'
                    ? 'Turn <strong>disk encryption</strong> on: laptops get lost. Without the passphrase the data is gone.'
                    : 'Disk encryption is optional on a desktop that stays at home.',
                'Give your user a strong password; it is also what <code>sudo</code> asks for.'
            ])
        )
    ].join('');
}

function nvidiaSteps(p: Profile): string {
    const id = targetDistro(p);
    const older = p.gpu === 'nvidia-mid';
    const title = 'NVIDIA driver';
    if (p.gpu === 'nvidia-old') {
        return step(title, note('Nothing to install: the open nouveau driver is already in use.'));
    }

    switch (id) {
        case 'ubuntu':
            return step(title, `${terminal(p, 'sudo ubuntu-drivers install')}${note('Restart afterwards.')}`);
        case 'mint':
            return step(
                title,
                note(
                    'Open <strong>Driver Manager</strong>, choose the recommended <code>nvidia-driver</code> and restart.'
                )
            );
        case 'pop':
            return step(
                title,
                note(
                    'The NVIDIA image already includes it. Otherwise install <code>system76-driver-nvidia</code> and restart.'
                )
            );
        case 'debian':
            return step(
                title,
                `${note('Enable the <code>contrib</code>, <code>non-free</code> and <code>non-free-firmware</code> components in your software sources first, then:')}
                ${terminal(p, 'sudo apt update\nsudo apt install linux-headers-amd64 nvidia-driver firmware-misc-nonfree')}`
            );
        case 'fedora':
            return step(
                title,
                `${note('Needs RPM Fusion (see <em>Updates and software sources</em> above).')}
                ${terminal(p, older ? 'sudo dnf install akmod-nvidia-580xx' : 'sudo dnf install akmod-nvidia')}
                ${note('Wait a few minutes before restarting: the module is still being built. With Secure Boot on, enrol a signing key first:')}
                ${terminal(p, 'sudo dnf install kmodtool akmods mokutil openssl\nsudo kmodgenca -a\nsudo mokutil --import /etc/pki/akmods/certs/public_key.der', 'Secure Boot key')}`
            );
        case 'arch':
            return step(
                title,
                older
                    ? `${note('Cards before the GTX 16 series use the 580 branch from the AUR:')}${terminal(p, 'yay -S nvidia-580xx-dkms nvidia-580xx-utils linux-headers')}`
                    : `${terminal(p, 'sudo pacman -S --needed nvidia-open-dkms nvidia-utils linux-headers')}${note('Use the headers matching your kernel (such as <code>linux-lts-headers</code>). Manjaro users: use its Hardware Detection tool instead.')}`
            );
        case 'cachyos':
            return step(
                title,
                `${note('CachyOS installs the right driver itself. To repeat the detection:')}${terminal(p, 'sudo chwd -a')}`
            );
        case 'opensuse':
            return step(
                title,
                terminal(
                    p,
                    'sudo zypper install openSUSE-repos-Tumbleweed-NVIDIA\nsudo zypper refresh\nsudo zypper install-new-recommends'
                )
            );
        case 'bazzite':
            return step(
                title,
                note(
                    'The driver is part of the NVIDIA image. With Secure Boot on, enrol the key at the blue screen on first boot; the password is <code>universalblue</code>.'
                )
            );
    }
}

function videoSteps(p: Profile): string {
    const intel = p.gpu === 'intel';
    const cmds: PerFamily = {
        apt:
            targetDistro(p) === 'mint'
                ? 'sudo apt install mint-meta-codecs'
                : targetDistro(p) === 'debian'
                  ? `sudo apt install ${intel ? 'intel-media-va-driver-non-free' : 'mesa-va-drivers'} vainfo`
                  : 'sudo apt install ubuntu-restricted-extras vainfo',
        dnf: `sudo dnf swap ffmpeg-free ffmpeg --allowerasing\n${
            intel ? 'sudo dnf install intel-media-driver' : 'sudo dnf swap mesa-va-drivers mesa-va-drivers-freeworld'
        }`,
        pacman: `sudo pacman -S --needed ffmpeg ${intel ? 'intel-media-driver' : 'libva-utils'}`,
        zypper: 'sudo zypper install opi\nopi codecs',
        atomic: null
    };
    return step(
        'Video playback and codecs',
        `${perFamily(p, cmds, 'Codecs and video acceleration are already included.')}
        ${note('Hardware decoding saves power in video. <code>vainfo</code> lists what your graphics can decode.')}`
    );
}

export function renderDrivers(p: Profile): string {
    const family = familyOf(p);
    const id = targetDistro(p);
    const sources: PerFamily = {
        apt: null,
        dnf: 'sudo dnf install https://mirrors.rpmfusion.org/free/fedora/rpmfusion-free-release-$(rpm -E %fedora).noarch.rpm https://mirrors.rpmfusion.org/nonfree/fedora/rpmfusion-nonfree-release-$(rpm -E %fedora).noarch.rpm',
        pacman: null,
        zypper: null,
        atomic: null
    };
    const update: PerFamily = {
        apt: 'sudo apt update && sudo apt full-upgrade',
        dnf: 'sudo dnf upgrade --refresh',
        pacman: 'sudo pacman -Syu',
        zypper: 'sudo zypper refresh && sudo zypper dup',
        atomic: 'ujust update'
    };

    const microcode =
        p.cpu !== 'unknown' && (family === 'pacman' || id === 'debian')
            ? step(
                  'Processor microcode',
                  `${note('Fixes processor bugs and security issues. Restart afterwards.')}
                  ${install(p, {
                      apt: p.cpu === 'amd' ? 'amd64-microcode' : 'intel-microcode',
                      dnf: '',
                      pacman: p.cpu === 'amd' ? 'amd-ucode' : 'intel-ucode',
                      zypper: ''
                  })}`
              )
            : '';

    let graphics = '';
    if (isNvidia(p.gpu)) graphics = nvidiaSteps(p);
    else if (p.gpu !== 'unknown') {
        graphics = step(
            'Graphics driver',
            note(
                `Nothing to download: the ${p.gpu === 'amd' ? 'AMD' : 'Intel'} driver is part of the kernel and Mesa, and updates with the system.`
            )
        );
    }

    const broadcom = /broadcom/i.test(p.scan['WIFI'] ?? '')
        ? step(
              'Broadcom Wi-Fi',
              `${note('This adapter often needs an extra driver. Connect by cable or phone tethering first.')}
              ${install(p, { apt: 'bcmwl-kernel-source', dnf: 'broadcom-wl', pacman: 'broadcom-wl-dkms', zypper: 'broadcom-wl' })}`
          )
        : '';

    return [
        step('Update everything', `${perFamily(p, update)}${note('Restart if the kernel or graphics driver changed.')}`),
        family === 'dnf' &&
            step('Add RPM Fusion', `${note('Holds the drivers and codecs Fedora cannot ship.')}${perFamily(p, sources)}`),
        microcode,
        graphics,
        videoSteps(p),
        broadcom,
        p.hybrid &&
            step(
                'Laptop with two graphics chips',
                `${note('Keep the on-demand (hybrid) mode for battery life, and send games to the NVIDIA card with this Steam launch option:')}
                ${command('Steam ➔ Properties ➔ Launch options', '__NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia %command%')}`
            )
    ]
        .filter(Boolean)
        .join('');
}

export function renderApps(p: Profile): string {
    const family = familyOf(p);
    const id = targetDistro(p);
    const flathub = 'flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo';
    const preinstalled = id === 'mint' || id === 'pop' || id === 'bazzite';

    const steam: PerFamily = {
        apt: 'sudo apt install steam-installer',
        dnf: 'sudo dnf install steam',
        pacman: 'sudo pacman -S --needed steam',
        zypper: 'sudo zypper install steam',
        atomic: null
    };

    return [
        step(
            'Flatpak and Flathub',
            preinstalled
                ? note('Already set up: search for apps in the software centre.')
                : `${note('One app store that works the same on every distro.')}
                  ${install(p, { apt: 'flatpak', dnf: 'flatpak', pacman: 'flatpak', zypper: 'flatpak' })}
                  ${terminal(p, flathub)}`
        ),
        p.goal === 'gaming' &&
            step(
                'Gaming',
                `${id === 'arch' || id === 'cachyos' ? note('Enable the <code>multilib</code> repository in <code>/etc/pacman.conf</code> first (CachyOS has it on).') : ''}
                ${family === 'dnf' ? note('Steam comes from RPM Fusion.') : ''}
                ${perFamily(p, steam, 'Steam is already installed.')}
                ${list([
                    'Steam ➔ Settings ➔ Compatibility: enable Proton for all titles.',
                    'Check ProtonDB before buying. Some anti-cheat games do not run on Linux at all.',
                    '<strong>GameMode</strong> and <strong>MangoHud</strong>: add <code>gamemoderun mangohud %command%</code> to a game’s launch options.'
                ])}
                ${install(p, { apt: 'gamemode mangohud', dnf: 'gamemode mangohud', pacman: 'gamemode mangohud', zypper: 'gamemode mangohud' })}
                <div class="links-action-bar">${link('ProtonDB', 'https://www.protondb.com/')}${link('Heroic (Epic, GOG)', 'https://heroicgameslauncher.com/')}</div>`
            ),
        p.goal === 'dev' &&
            step(
                'Programming basics',
                family === 'atomic'
                    ? note('Use a container so the system stays clean: <code>distrobox create</code>, then <code>distrobox enter</code>.')
                    : install(p, {
                          apt: 'git curl build-essential',
                          dnf: 'git curl gcc-c++ make',
                          pacman: 'git curl base-devel',
                          zypper: 'git curl gcc-c++ make'
                      })
            ),
        step(
            'Useful apps',
            `${note('All on Flathub:')}
            ${terminal(p, 'flatpak install flathub org.videolan.VLC org.onlyoffice.desktopeditors com.github.tchx84.Flatseal')}
            ${note('Flatseal controls what each Flatpak app is allowed to access.')}`
        )
    ]
        .filter(Boolean)
        .join('');
}

export function renderTweaks(p: Profile): string {
    const family = familyOf(p);
    const id = targetDistro(p);
    const steps: string[] = [];

    if (p.disk !== 'hdd') {
        steps.push(
            step(
                'Weekly SSD trim',
                `${note('Keeps the SSD fast. Most distros enable it already; running this again is harmless.')}
                ${terminal(p, 'sudo systemctl enable --now fstrim.timer')}
                ${undo('Stops the weekly trim.', 'sudo systemctl disable --now fstrim.timer')}`
            )
        );
    }

    const hasZram = id === 'fedora' || id === 'pop' || id === 'bazzite' || id === 'cachyos';
    if (!hasZram && p.ram > 0 && p.ram <= 16) {
        const pkg = family === 'apt' ? 'systemd-zram-generator' : 'zram-generator';
        steps.push(
            step(
                'Compressed swap (zram)',
                `${note('Compresses memory instead of writing to disk, so a full RAM no longer freezes the desktop.')}
                ${install(p, { apt: pkg, dnf: pkg, pacman: pkg, zypper: pkg })}
                ${terminal(p, 'printf "[zram0]\\nzram-size = min(ram / 2, 8192)\\n" | sudo tee /etc/systemd/zram-generator.conf\nsudo systemctl daemon-reload\nsudo systemctl start systemd-zram-setup@zram0.service')}
                ${undo('Remove the package and restart.')}`
            )
        );
    }

    const ufw = family === 'apt' || family === 'pacman';
    steps.push(
        step(
            'Firewall',
            ufw
                ? `${note('Blocks incoming connections. If you reach this PC over SSH, run <code>sudo ufw allow ssh</code> first.')}
                  ${install(p, { apt: 'ufw', dnf: 'ufw', pacman: 'ufw', zypper: 'ufw' })}
                  ${terminal(p, 'sudo systemctl enable --now ufw\nsudo ufw enable')}
                  ${undo('Turns the firewall off.', 'sudo ufw disable')}`
                : `${note('firewalld is on by default here. Check it:')}${terminal(p, 'sudo firewall-cmd --state')}`
        )
    );

    steps.push(
        step(
            'Slow startup',
            `${note('Find what takes the time. Disable only services you recognise and do not use.')}
            ${terminal(p, 'systemd-analyze\nsystemd-analyze blame | head -n 15')}
            ${note('Common candidates: <code>NetworkManager-wait-online.service</code> (not needed unless a service waits for the network) and Bluetooth on a PC without it.')}
            ${terminal(p, 'sudo systemctl disable NetworkManager-wait-online.service')}
            ${undo('Turns the service back on.', 'sudo systemctl enable NetworkManager-wait-online.service')}`
        )
    );

    if (p.form === 'laptop') {
        steps.push(
            step(
                'Battery life',
                `${list([
                    'Use the power mode switch in the desktop’s quick settings: Power Saver on battery.',
                    'Lower the screen brightness and refresh rate; they matter more than any tweak.',
                    'Only one power manager at a time: do not add TLP while power-profiles-daemon is running.',
                    'Set a charge limit in the power or firmware settings if your laptop offers one.'
                ])}
                ${terminal(p, 'powerprofilesctl')}`
            )
        );
    }

    if (p.dualboot === 'yes') {
        steps.push(
            step(
                'Clock wrong after switching to Windows',
                `${note('Windows and Linux read the hardware clock differently. This makes Linux behave like Windows:')}
                ${terminal(p, 'timedatectl set-local-rtc 1 --adjust-system-clock')}
                ${undo('Back to the Linux default.', 'timedatectl set-local-rtc 0')}`
            )
        );
    }

    steps.push(
        step(
            'What not to do',
            list([
                'Do not paste commands you do not understand, especially ones piping a download into <code>sudo</code>.',
                'Do not add random repositories or PPAs; they are what usually breaks upgrades.',
                'Skip “RAM cleaners” and swappiness recipes: the kernel already manages memory well.',
                family === 'pacman' && 'Never <code>pacman -Sy package</code>: always upgrade the whole system.'
            ])
        )
    );
    return steps.join('');
}

export function renderDesktop(p: Profile): string {
    const shared = [
        'Display settings: set the screen’s full refresh rate. It is often left at 60 Hz.',
        'Set display scaling so text is comfortable, and turn on Night Light for evenings.',
        'Choose default apps and your keyboard layout.'
    ];
    const specific: Record<Profile['desktop'], string[]> = {
        gnome: [
            'Install <strong>Extension Manager</strong> and <strong>GNOME Tweaks</strong> for extensions, fonts and window buttons.',
            'Mouse ➔ Acceleration profile: <strong>Flat</strong> for gaming.',
            'Search ➔ turn off locations you never search, so indexing does less.'
        ],
        kde: [
            'Display ➔ enable <strong>Adaptive Sync</strong> if the monitor supports it.',
            'Search ➔ File Search: limit or disable indexing if disk activity bothers you.',
            'Mouse ➔ turn pointer acceleration off for gaming.'
        ],
        cinnamon: [
            'Update Manager ➔ turn on automatic updates and set up snapshots when it asks.',
            'Effects ➔ switch them off on older hardware.'
        ],
        xfce: [
            'Window Manager Tweaks ➔ Compositor: turn it off on very old graphics, or on if you see tearing.',
            'Session and Startup ➔ untick programs you do not need at login.'
        ],
        other: ['Check the startup applications list and remove what you do not use.'],
        unknown: ['Choose your desktop environment above for settings specific to it.']
    };
    return step('Settings worth changing', list([...shared, ...specific[p.desktop]]));
}

export function renderCleanup(p: Profile): string {
    const clean: PerFamily = {
        apt: 'sudo apt autoremove --purge\nsudo apt clean',
        dnf: 'sudo dnf autoremove\nsudo dnf clean all',
        pacman: 'sudo pacman -S --needed pacman-contrib\nsudo paccache -r',
        zypper: 'sudo zypper clean --all',
        atomic: 'rpm-ostree cleanup -m'
    };
    return [
        step(
            'Package leftovers',
            `${note('Read the list a command proposes before confirming it.')}${perFamily(p, clean)}`
        ),
        step(
            'Unused Flatpak runtimes and old logs',
            terminal(p, 'flatpak uninstall --unused\nsudo journalctl --vacuum-size=200M')
        ),
        step(
            'See what fills the drive',
            note('Open <strong>Disk Usage Analyzer</strong> (GNOME) or <strong>Filelight</strong> (KDE) before deleting anything.')
        )
    ].join('');
}

export function renderFinish(p: Profile): string {
    const id = targetDistro(p);
    let snapshots: string;
    if (id === 'bazzite') {
        snapshots = `${note('The previous system is kept automatically. To go back after a bad update:')}${terminal(p, 'rpm-ostree rollback')}`;
    } else if (id === 'opensuse') {
        snapshots = note(
            'Snapshots are already on. Pick an older one in the boot menu, then run <code>sudo snapper rollback</code>.'
        );
    } else if (id === 'fedora') {
        snapshots = `${note('Btrfs Assistant gives you snapshots with Snapper.')}${install(p, { apt: '', dnf: 'btrfs-assistant snapper', pacman: '', zypper: '' })}`;
    } else {
        snapshots = `${note('Timeshift saves system snapshots. It does not back up your personal files.')}${install(p, { apt: 'timeshift', dnf: 'timeshift', pacman: 'timeshift', zypper: 'timeshift' })}`;
    }

    return [
        step('System snapshots', snapshots),
        step(
            'Back up your files',
            note(
                'Use <strong>Déjà Dup</strong>, <strong>Pika Backup</strong> or <strong>Kup</strong> to an external drive on a schedule, and restore one file to prove it works.'
            )
        ),
        step(
            'If something breaks',
            `${note('Read the errors from this start, then search the exact message together with your distro’s name.')}
            ${terminal(p, 'journalctl -p err -b\nsystemctl --failed')}
            <div class="links-action-bar">${link('Arch Wiki (useful on every distro)', 'https://wiki.archlinux.org/')}${search(`${esc(DISTROS[id].name)} help`, DISTROS[id].name, 'forum')}</div>`
        )
    ].join('');
}
