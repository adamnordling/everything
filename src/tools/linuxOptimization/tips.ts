// What differs per distro below the finder: its desktop, its own commands and the habits worth knowing.
import type { Profile } from './data';
import type { DistroId } from './distros';

interface Notes {
    /** The desktop it ships with, used until the user picks one. */
    desktop: Profile['desktop'];
    tips: string[];
    /** Install and cleanup commands for distros outside the common package families. */
    install?: string;
    clean?: string;
}

export const NOTES: Record<DistroId, Notes> = {
    ubuntu: {
        desktop: 'gnome',
        tips: [
            'Ubuntu Pro is free for personal use on a few machines and adds security fixes for many more packages: <code>sudo pro attach</code>.',
            'Firefox is a Snap. If it starts slowly, install it from Flathub or Mozilla’s own repository instead.',
            'Stay on LTS releases unless you need something newer; upgrade after the first point release.'
        ]
    },
    kubuntu: {
        desktop: 'kde',
        tips: [
            'KDE Connect links your phone: clipboard, files and notifications.',
            'Press <kbd>Alt</kbd>+<kbd>Space</kbd> to search apps, files and do quick sums with KRunner.'
        ]
    },
    xubuntu: {
        desktop: 'xfce',
        tips: [
            'Panel preferences let you move the taskbar and imitate a Windows layout.',
            'Remove startup items you do not need; on small machines each one counts.'
        ]
    },
    lubuntu: {
        desktop: 'other',
        tips: [
            'Keep browser tabs and extensions few; the browser will use more memory than the whole desktop.',
            'Session Settings ➔ Autostart controls what runs at login.'
        ]
    },
    mint: {
        desktop: 'cinnamon',
        tips: [
            'Work through the <strong>Welcome ➔ First Steps</strong> screen: snapshots, drivers, updates and firewall are all there.',
            'In Update Manager, choose a fast local mirror when it offers one.',
            'Right-click the panel ➔ Applets to add things without extra software.'
        ]
    },
    zorin: {
        desktop: 'gnome',
        tips: [
            'Zorin Appearance switches between Windows-like and macOS-like layouts.',
            'Look for a native app before running a Windows installer; it will work far better.'
        ]
    },
    pop: {
        desktop: 'other',
        tips: [
            '<kbd>Super</kbd>+<kbd>Y</kbd> turns automatic tiling on and off.',
            'Settings ➔ Power switches graphics modes on laptops.',
            'The recovery partition can repair or reinstall without a USB stick.'
        ]
    },
    elementary: {
        desktop: 'other',
        tips: [
            'AppCenter lists a small curated set; add Flathub for everything else.',
            'System Settings ➔ Security &amp; Privacy shows what each app may access.'
        ]
    },
    neon: {
        desktop: 'kde',
        tips: [
            'Update with Discover or <code>pkcon</code>, not <code>apt upgrade</code>, which can break Plasma.',
            'Avoid piling on PPAs: neon already replaces many Ubuntu packages.',
            'If <code>pkcon</code> is missing after a base upgrade, update from Discover.'
        ]
    },
    lite: {
        desktop: 'xfce',
        tips: [
            'The Lite Welcome screen handles updates, drivers and restore points in order.',
            'Lite Software installs common programs without the terminal.'
        ]
    },
    studio: {
        desktop: 'kde',
        tips: [
            'Open Ubuntu Studio’s audio configuration to choose your interface and buffer size.',
            'Start with a buffer of 256 samples and lower it until you hear crackles, then go one step back.'
        ]
    },
    debian: {
        desktop: 'gnome',
        tips: [
            'No <code>sudo</code>? That happens if you set a root password. Run <code>su -</code>, then <code>usermod -aG sudo yourname</code>, and sign in again.',
            'Need something newer? Use Flatpak or <em>backports</em>, never mix in testing or Ubuntu repositories.'
        ]
    },
    mx: {
        desktop: 'xfce',
        tips: [
            '<strong>MX Snapshot</strong> turns your set-up system into a bootable ISO: an excellent backup.',
            '<strong>MX Package Installer</strong> offers tested newer versions of popular apps.',
            'If you picked sysvinit instead of systemd, <code>systemctl</code> commands will not work.'
        ]
    },
    kali: {
        desktop: 'xfce',
        tips: [
            'Run <code>kali-tweaks</code> to choose tool sets, shell and virtualisation settings.',
            'Use it in a virtual machine unless you truly need real hardware, and take a snapshot before experiments.'
        ]
    },
    parrot: {
        desktop: 'other',
        tips: [
            'Always update with <code>parrot-upgrade</code>.',
            'Pick the Home edition for daily use and add only the tools you need.'
        ]
    },
    tails: {
        desktop: 'gnome',
        tips: [
            'Set up Persistent Storage only for what you must keep.',
            'Do not install extensions into Tor Browser; they make you easier to recognise.'
        ]
    },
    fedora: {
        desktop: 'gnome',
        tips: [
            'Faster downloads: add <code>max_parallel_downloads=10</code> to <code>/etc/dnf/dnf.conf</code>.',
            'A bad update? <code>sudo dnf history list</code>, then <code>sudo dnf history undo</code> with its number.',
            'Upgrade to each new release from the software centre within a few months of it appearing.'
        ]
    },
    nobara: {
        desktop: 'kde',
        tips: [
            'Use the <strong>Update System</strong> and <strong>Driver Manager</strong> apps rather than general Fedora instructions.',
            'The Nobara welcome screen installs OBS, Resolve helpers and Proton tools.'
        ]
    },
    bazzite: {
        desktop: 'kde',
        tips: [
            'Run <code>ujust</code> to list ready-made tweaks and installers.',
            'Install apps from the software store (Flatpak). Layering with <code>rpm-ostree install</code> is the last resort.',
            'Command-line tools belong in a Distrobox container.',
            'Missed the Secure Boot key at first boot? Run <code>ujust enroll-secure-boot-key</code>; the password is <code>universalblue</code>.'
        ]
    },
    silverblue: {
        desktop: 'gnome',
        tips: [
            '<code>rpm-ostree status</code> shows what is installed on top of the base image.',
            'Do your development inside <code>toolbox create</code>; the system stays untouched.'
        ]
    },
    rocky: {
        desktop: 'gnome',
        install: 'sudo dnf install',
        clean: 'sudo dnf autoremove\nsudo dnf clean all',
        tips: [
            'Add the EPEL repository for extra packages: <code>sudo dnf install epel-release</code>.',
            'Manage it from a browser with Cockpit: <code>sudo systemctl enable --now cockpit.socket</code>, port 9090.',
            'Leave SELinux enforcing; read its denials rather than switching it off.'
        ]
    },
    alma: {
        desktop: 'gnome',
        install: 'sudo dnf install',
        clean: 'sudo dnf autoremove\nsudo dnf clean all',
        tips: [
            'Add the EPEL repository for extra packages: <code>sudo dnf install epel-release</code>.',
            'Leave SELinux enforcing; read its denials rather than switching it off.'
        ]
    },
    opensuse: {
        desktop: 'kde',
        tips: [
            'Update with <code>zypper dup</code>, never plain <code>zypper up</code>.',
            '<code>sudo snapper list</code> shows the snapshots you can go back to.',
            '<code>zypper ps -s</code> shows what needs restarting after an update.'
        ]
    },
    leap: {
        desktop: 'kde',
        tips: [
            'Use <code>zypper up</code> within a release, and follow the official guide to move to the next one.',
            '<code>sudo snapper list</code> shows the snapshots you can go back to.'
        ]
    },
    arch: {
        desktop: 'unknown',
        tips: [
            'Read the news on archlinux.org before a large update.',
            'Keep <code>linux-lts</code> installed as a second kernel to boot if an update breaks.',
            'Review config changes after updates with <code>pacdiff</code> (from <code>pacman-contrib</code>).',
            'Clean the package cache automatically: <code>sudo systemctl enable --now paccache.timer</code>.'
        ]
    },
    endeavouros: {
        desktop: 'kde',
        tips: [
            '<code>yay</code> is already installed for the AUR. Read a package’s build file before installing it.',
            'The Welcome app has mirror updates and after-install tasks.'
        ]
    },
    manjaro: {
        desktop: 'kde',
        tips: [
            'Manjaro Settings Manager switches kernels; keep one LTS kernel installed.',
            'Use AUR packages sparingly, as they can expect newer libraries than Manjaro ships.'
        ]
    },
    cachyos: {
        desktop: 'kde',
        tips: [
            'CachyOS Hello installs gaming packages and applies common fixes in a click.',
            'Refresh mirrors with <code>sudo cachyos-rate-mirrors</code>.',
            'Add <code>game-performance %command%</code> to a Steam game for the performance power profile.'
        ]
    },
    garuda: {
        desktop: 'kde',
        tips: [
            'Update with <code>garuda-update</code>, which also handles known problems.',
            'Turn off visual effects you do not enjoy to get memory back.'
        ]
    },
    void: {
        desktop: 'xfce',
        install: 'sudo xbps-install -S',
        clean: 'sudo xbps-remove -Oo',
        tips: [
            'Enable a service by linking it: <code>sudo ln -s /etc/sv/NAME /var/service/</code>.',
            'Check services with <code>sudo sv status /var/service/*</code>.'
        ]
    },
    gentoo: {
        desktop: 'unknown',
        install: 'sudo emerge -av',
        clean: 'sudo emerge -a --depclean',
        tips: [
            'Read <code>eselect news read</code> after syncing.',
            'Use the official binary host for large packages to save hours of compiling.',
            'Keep the previous kernel in the boot menu until the new one has proved itself.'
        ]
    },
    nixos: {
        desktop: 'unknown',
        clean: 'sudo nix-collect-garbage --delete-older-than 14d',
        tips: [
            'Add programs to <code>environment.systemPackages</code> in <code>/etc/nixos/configuration.nix</code>, then rebuild.',
            'Keep that file in Git: it is your whole system.',
            'Try a program without installing it: <code>nix-shell -p NAME</code>.'
        ]
    },
    alpine: {
        desktop: 'unknown',
        install: 'doas apk add',
        clean: 'doas apk cache clean',
        tips: [
            'Enable the <em>community</em> repository in <code>/etc/apk/repositories</code>.',
            'Start a service at boot with <code>doas rc-update add NAME</code>.'
        ]
    },
    solus: {
        desktop: 'other',
        install: 'sudo eopkg install',
        clean: 'sudo eopkg remove-orphans\nsudo eopkg delete-cache',
        tips: [
            '<code>eopkg history</code> lists changes and can take the system back to an earlier one.',
            'Update from the software centre after the weekly sync.'
        ]
    },
    qubes: {
        desktop: 'xfce',
        tips: [
            'Open unknown files in a disposable qube.',
            'Install software in templates, never in <code>dom0</code>.',
            'Keep password storage in a qube with no network.'
        ]
    },
    slackware: {
        desktop: 'kde',
        tips: [
            'Choose one mirror in <code>/etc/slackpkg/mirrors</code> before the first update.',
            'SlackBuilds.org covers extra software; <code>sbopkg</code> makes it easier.'
        ]
    }
};
